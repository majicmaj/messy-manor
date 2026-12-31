import { Farewell } from "../../../shared/farewells.ts";
import { guestKey } from "../guest-book.ts";
import type { Line, LineListeners } from "../room-line.ts";
import { Eye } from "./eye.ts";
import { Greeting, openGreeting, sealGreeting } from "./greeting.ts";
import { type Pairing, replyTo, thisEdition } from "./pairing.ts";
import { Porch } from "./porch.ts";

const KNOCK_MILLISECONDS = 1000;
const SILENCE_MILLISECONDS = 5000;
const LOST_MILLISECONDS = 25_000;
const finalFarewells: ReadonlySet<number> = new Set([Farewell.SeatedElsewhere, Farewell.HouseFull]);

export const JOINING = "#join";

export function scanAgain(): void {
  history.replaceState(null, "", `/${JOINING}`);
  location.reload();
}

class Search {
  private readonly porch: Porch;
  private readonly found: (pairing: Pairing) => void;
  private tag = -1;
  private current: Pairing | null = null;

  constructor(porch: Porch, found: (pairing: Pairing) => void) {
    this.porch = porch;
    this.found = found;
  }

  async read(text: string): Promise<void> {
    const invitation = openGreeting(text.slice(text.lastIndexOf("#") + 1));
    if (invitation?.kind !== Greeting.Invitation || invitation.tag === this.tag) return;
    this.tag = invitation.tag;
    if (invitation.edition === thisEdition) await this.answer(invitation);
    else this.porch.search("Update!");
  }

  private async answer(invitation: Greeting): Promise<void> {
    this.current?.connection.close();
    const reply = await replyTo(invitation);
    if (invitation.tag !== this.tag) return reply.connection.close();
    this.current = reply;
    reply.lane.addEventListener("open", () => this.found(reply));
    this.porch.show("Show", sealGreeting(reply.greeting));
  }
}

export async function findHost(overlay: HTMLElement, address: string): Promise<Pairing> {
  const porch = new Porch(overlay, () => location.assign("/"));
  porch.search("Scan");
  const eye = await Eye.open().catch(() => null);
  porch.look(eye);
  if (!eye && !address) porch.search("Camera!");
  const pairing = await new Promise<Pairing>((resolve) => {
    const search = new Search(porch, resolve);
    eye?.watch((text) => void search.read(text));
    void search.read(address);
  });
  eye?.close();
  porch.close();
  history.replaceState(null, "", "/");
  return pairing;
}

export class GuestLine implements Line {
  isLive = false;
  private readonly pairing: Pairing;
  private readonly listeners: LineListeners;
  private heardAt = performance.now();
  private readonly watch: number;

  constructor(pairing: Pairing, listeners: LineListeners) {
    const { connection, lane } = pairing;
    this.pairing = pairing;
    this.listeners = listeners;
    lane.addEventListener("message", ({ data }) => this.receive(data as ArrayBuffer | string));
    lane.addEventListener("close", () => this.lose());
    addEventListener("pagehide", () => connection.close());
    this.watch = window.setInterval(() => this.checkPulse(), KNOCK_MILLISECONDS);
    this.knock();
  }

  send(message: Uint8Array<ArrayBuffer> | string): void {
    const { lane } = this.pairing;
    if (this.isLive && lane.readyState === "open") lane.send(message as string);
  }

  private knock(): void {
    const { lane } = this.pairing;
    if (lane.readyState === "open") lane.send(BigInt.asUintN(64, BigInt(guestKey())).toString());
  }

  private receive(message: ArrayBuffer | string): void {
    this.heardAt = performance.now();
    if (typeof message === "string") return this.obey(Number(message));
    if (!this.isLive) {
      this.isLive = true;
      this.listeners.arrive();
    }
    this.listeners.hear(new Uint8Array(message));
  }

  private obey(farewell: number): void {
    this.isLive = false;
    if (finalFarewells.has(farewell)) {
      clearInterval(this.watch);
      this.listeners.end(farewell);
    } else if (farewell === Farewell.EveningUnderway) this.listeners.wait();
    else this.listeners.drop();
  }

  private checkPulse(): void {
    const silence = performance.now() - this.heardAt;
    if (!this.isLive) this.knock();
    if (document.hidden || silence < SILENCE_MILLISECONDS) return;
    this.isLive = false;
    this.listeners.drop();
    if (silence > LOST_MILLISECONDS) this.lose();
  }

  private lose(): void {
    clearInterval(this.watch);
    scanAgain();
  }
}
