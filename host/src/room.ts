import { DurableObject } from "cloudflare:workers";
import { Farewell } from "../../shared/farewells.ts";
import { RoomTable } from "../../shared/room-table.ts";
import { RoundTable, type Wire } from "../../shared/round-table.ts";
import compiledTable from "./room.wasm";
import { closeLine, speak } from "./lines.ts";

const KEEPSAKE = "keepsake";
const QUIET_MILLISECONDS = 60_000;
const ROOM_LIFETIME_MILLISECONDS = 12 * 60 * 60 * 1000;

export class Room extends DurableObject {
  private readonly table = new RoundTable({
    patienceMilliseconds: QUIET_MILLISECONDS,
    lay: () => this.layTable(),
    keep: (table) => this.ctx.storage.kv.put(KEEPSAKE, table.keep()),
    discard: () => this.ctx.storage.kv.delete(KEEPSAKE),
  });

  override async fetch(request: Request): Promise<Response> {
    const { searchParams } = new URL(request.url);
    const guest = BigInt.asUintN(64, BigInt(searchParams.get("guest") ?? "0"));
    if (request.headers.get("Upgrade") !== "websocket") return this.answerWhetherExpected(guest);
    const { 0: client, 1: socket } = new WebSocketPair();
    socket.binaryType = "arraybuffer";
    socket.accept();
    if (searchParams.get("edition") === EDITION) this.welcome(guest, socket);
    else closeLine(socket, Farewell.NewEdition);
    await this.ctx.storage.setAlarm(Date.now() + ROOM_LIFETIME_MILLISECONDS);
    return new Response(null, { status: 101, webSocket: client });
  }

  override async alarm(): Promise<void> {
    if (!this.table.isEmpty) {
      await this.ctx.storage.setAlarm(Date.now() + ROOM_LIFETIME_MILLISECONDS);
      return;
    }
    this.table.clear();
    await this.ctx.storage.deleteAll();
  }

  private answerWhetherExpected(guest: bigint): Response {
    const isKnownRoom = this.table.isLaid || this.ctx.storage.kv.get(KEEPSAKE) !== undefined;
    const isExpected = isKnownRoom && this.table.expects(guest);
    return Response.json({ isExpected }, { headers: { "Cache-Control": "no-store" } });
  }

  private layTable(): RoomTable {
    const seed = crypto.getRandomValues(new BigUint64Array(1))[0] ?? 0n;
    return new RoomTable(compiledTable, seed, this.ctx.storage.kv.get<Uint8Array>(KEEPSAKE));
  }

  private welcome(guest: bigint, socket: WebSocket): void {
    const wire: Wire = {
      speak: (report) => speak(socket, report),
      close: (farewell) => closeLine(socket, farewell),
    };
    socket.addEventListener("message", ({ data }) => this.table.hear(guest, wire, data));
    socket.addEventListener("close", () => this.table.depart(guest, wire));
    socket.addEventListener("error", () => this.table.depart(guest, wire));
    this.table.welcome(guest, wire);
  }
}
