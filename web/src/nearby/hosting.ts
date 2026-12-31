import { RoomTable } from "../../../shared/room-table.ts";
import { RoundTable, type Wire } from "../../../shared/round-table.ts";
import { guestKey } from "../guest-book.ts";
import type { Line, LineListeners } from "../room-line.ts";
import { Picture, picture, pictureButton } from "../pictures.ts";
import { Eye } from "./eye.ts";
import { Greeting, openGreeting, sealGreeting } from "./greeting.ts";
import { admit, invite, type Pairing } from "./pairing.ts";
import { Porch } from "./porch.ts";
import { Visitor } from "./visitor.ts";

declare const ROOM_FILE: string;

const PATIENCE_MILLISECONDS = 6000;

export async function layTable(): Promise<RoundTable> {
  const compiled = await WebAssembly.compileStreaming(fetch(ROOM_FILE));
  const seed = crypto.getRandomValues(new BigUint64Array(1))[0] ?? 0n;
  return new RoundTable({
    patienceMilliseconds: PATIENCE_MILLISECONDS,
    lay: () => new RoomTable(compiled, seed, undefined),
    keep: () => undefined,
    discard: () => location.reload(),
  });
}

export function sitAtOwnTable(table: RoundTable, listeners: LineListeners): Line {
  const guest = BigInt.asUintN(64, BigInt(guestKey()));
  const wire: Wire = { speak: (report) => listeners.hear(report), close: () => setTimeout(sit) };
  const sit = (): boolean => table.welcome(guest, wire);
  queueMicrotask(sit);
  listeners.arrive();
  return {
    isLive: true,
    send: (message) => table.hear(guest, wire, typeof message === "string" ? message : message.buffer),
  };
}

export class Doorman {
  private readonly overlay: HTMLElement;
  private readonly table: RoundTable;
  private readonly bell: HTMLButtonElement;
  private porch: Porch | null = null;
  private eye: Eye | null = null;
  private waiting: Pairing | null = null;
  private readonly missing = new Set<string>();

  constructor(overlay: HTMLElement, table: RoundTable) {
    this.overlay = overlay;
    this.table = table;
    this.bell = pictureButton(picture(Picture.Envelope), {
      name: "Bring them back",
      className: "doorbell",
      press: () => void this.openDoor(),
    });
    this.bell.hidden = true;
    overlay.append(this.bell);
  }

  async openDoor(): Promise<void> {
    if (this.porch) return;
    const porch = new Porch(this.overlay, () => this.closeDoor());
    this.porch = porch;
    porch.search("Join");
    const eye = await Eye.open().catch(() => null);
    if (this.porch !== porch) return eye?.close();
    this.eye = eye;
    porch.look(eye);
    eye?.watch((text) => void this.read(text));
    await this.inviteNext();
  }

  private closeDoor(): void {
    this.eye?.close();
    this.porch?.close();
    this.waiting?.connection.close();
    this.eye = this.porch = this.waiting = null;
  }

  private async inviteNext(): Promise<void> {
    const { porch } = this;
    const pairing = await invite();
    if (this.porch !== porch) return pairing.connection.close();
    this.waiting = pairing;
    porch?.show("Join", `${location.origin}/#${sealGreeting(pairing.greeting)}`);
  }

  private async read(text: string): Promise<void> {
    const { waiting } = this;
    const reply = openGreeting(text);
    if (!waiting || reply?.kind !== Greeting.Reply || reply.tag !== waiting.greeting.tag) return;
    this.waiting = null;
    new Visitor(waiting, this.table, (key, isMissing) => this.count(key, isMissing)).approach();
    this.porch?.cheer();
    await admit(waiting, reply).catch(console.warn);
    await this.inviteNext();
  }

  private count(key: string, isMissing: boolean): void {
    if (isMissing) this.missing.add(key);
    else this.missing.delete(key);
    this.bell.hidden = this.missing.size === 0;
  }
}
