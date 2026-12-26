import { DurableObject } from "cloudflare:workers";
import { Farewell } from "../../shared/farewells.ts";
import compiledTable from "./room.wasm";
import { closeLine, speak } from "./lines.ts";
import { Metronome } from "./metronome.ts";
import { RoomTable, Seating } from "./room-table.ts";

const KEEPSAKE = "keepsake";
const TICKS_BETWEEN_KEEPSAKES = 60;
const QUIET_MILLISECONDS = 60_000;
const ROOM_LIFETIME_MILLISECONDS = 12 * 60 * 60 * 1000;
const NORMAL_CLOSURE = 1000;
const INTERNAL_ERROR = 1011;

interface Seated {
  socket: WebSocket;
  heardAt: number;
}

export class Room extends DurableObject {
  private readonly seated = new Map<bigint, Seated>();
  private readonly metronome = new Metronome(() => this.guard(() => this.advance()));
  private table: RoomTable | null = null;
  private ticks = 0;

  override async fetch(request: Request): Promise<Response> {
    const { searchParams } = new URL(request.url);
    const guest = BigInt.asUintN(64, BigInt(searchParams.get("guest") ?? "0"));
    if (request.headers.get("Upgrade") !== "websocket") return this.answerWhetherExpected(guest);
    const { 0: client, 1: socket } = new WebSocketPair();
    socket.binaryType = "arraybuffer";
    socket.accept();
    if (searchParams.get("edition") === EDITION) this.guard(() => this.welcome(guest, socket));
    else closeLine(socket, Farewell.NewEdition);
    await this.ctx.storage.setAlarm(Date.now() + ROOM_LIFETIME_MILLISECONDS);
    return new Response(null, { status: 101, webSocket: client });
  }

  override async alarm(): Promise<void> {
    if (this.seated.size > 0) {
      await this.ctx.storage.setAlarm(Date.now() + ROOM_LIFETIME_MILLISECONDS);
      return;
    }
    this.table = null;
    await this.ctx.storage.deleteAll();
  }

  private answerWhetherExpected(guest: bigint): Response {
    const isKnownRoom = this.table !== null || this.ctx.storage.kv.get(KEEPSAKE) !== undefined;
    const isExpected = isKnownRoom && this.openTable().holdsSeatFor(guest);
    return Response.json({ isExpected }, { headers: { "Cache-Control": "no-store" } });
  }

  private openTable(): RoomTable {
    const seed = crypto.getRandomValues(new BigUint64Array(1))[0] ?? 0n;
    this.table ??= new RoomTable(compiledTable, seed, this.ctx.storage.kv.get<Uint8Array>(KEEPSAKE));
    return this.table;
  }

  private welcome(guest: bigint, socket: WebSocket): void {
    const seating = this.openTable().seat(guest);
    if (seating !== Seating.Seated) {
      closeLine(socket, seating === Seating.AskedToWait ? Farewell.EveningUnderway : Farewell.HouseFull);
      return;
    }
    const place = { socket, heardAt: Date.now() };
    const previous = this.seated.get(guest);
    if (previous) closeLine(previous.socket, Farewell.SeatedElsewhere);
    this.seated.set(guest, place);
    socket.addEventListener("message", ({ data }) => this.guard(() => this.hear(guest, place, data)));
    socket.addEventListener("close", () => this.guard(() => this.depart(guest, place)));
    socket.addEventListener("error", () => this.guard(() => this.depart(guest, place)));
    speak(socket, this.openTable().reportFor(guest));
    this.keep();
    this.metronome.start();
  }

  private hear(guest: bigint, place: Seated, message: unknown): void {
    if (this.seated.get(guest) !== place) return;
    place.heardAt = Date.now();
    if (message instanceof ArrayBuffer) this.openTable().takeOrder(guest, message);
    if (typeof message === "string") this.openTable().introduce(guest, message);
  }

  private depart(guest: bigint, place: Seated): void {
    if (this.seated.get(guest) !== place) return;
    this.seated.delete(guest);
    this.openTable().release(guest);
    closeLine(place.socket, NORMAL_CLOSURE);
    if (this.seated.size > 0) return;
    this.metronome.stop();
    this.keep();
  }

  private advance(): void {
    const table = this.openTable();
    if (table.advance()) {
      for (const [guest, { socket }] of this.seated) speak(socket, table.reportFor(guest));
    }
    this.ticks += 1;
    if (this.ticks % TICKS_BETWEEN_KEEPSAKES > 0) return;
    this.keep();
    this.dismissQuietGuests();
  }

  private dismissQuietGuests(): void {
    const quietSince = Date.now() - QUIET_MILLISECONDS;
    for (const [guest, place] of this.seated) {
      if (place.heardAt >= quietSince) continue;
      closeLine(place.socket, Farewell.TooQuiet);
      this.depart(guest, place);
    }
  }

  private keep(): void {
    this.ctx.storage.kv.put(KEEPSAKE, this.openTable().keep());
  }

  private guard(act: () => void): void {
    try {
      act();
    } catch (problem) {
      console.error("The table collapsed", problem);
      this.metronome.stop();
      this.ctx.storage.kv.delete(KEEPSAKE);
      this.table = null;
      const sockets = Array.from(this.seated.values(), ({ socket }) => socket);
      this.seated.clear();
      for (const socket of sockets) closeLine(socket, INTERNAL_ERROR);
    }
  }
}
