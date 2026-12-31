import { Farewell } from "../../shared/farewells.ts";
import { guestKey } from "./guest-book.ts";
import { refreshOnce } from "./refreshing.ts";

declare const EDITION: string;

const SHORTEST_WAIT_MILLISECONDS = 250;
const LONGEST_WAIT_MILLISECONDS = 4000;
const DOORSTEP_WAIT_MILLISECONDS = 2000;
const SILENCE_MILLISECONDS = 5000;
const WATCH_MILLISECONDS = 1000;
const finalFarewells: ReadonlySet<number> = new Set([Farewell.SeatedElsewhere, Farewell.HouseFull]);

export interface LineListeners {
  arrive(): void;
  hear(report: Uint8Array): void;
  drop(): void;
  wait(): void;
  end(farewell: number): void;
}

export interface Line {
  readonly isLive: boolean;
  send(message: Uint8Array<ArrayBuffer> | string): void;
}

export class RoomLine implements Line {
  isLive = false;
  private readonly address: string;
  private readonly listeners: LineListeners;
  private socket: WebSocket | null = null;
  private failures = 0;
  private heardAt = 0;
  private retry = 0;
  private readonly watch: number;

  constructor(room: string, listeners: LineListeners) {
    const scheme = location.protocol === "https:" ? "wss" : "ws";
    this.address = `${scheme}://${location.host}/table/${room}?guest=${guestKey()}&edition=${EDITION}`;
    this.listeners = listeners;
    this.watch = window.setInterval(() => this.checkPulse(), WATCH_MILLISECONDS);
    window.addEventListener("online", () => this.checkPulse());
    document.addEventListener("visibilitychange", () => this.checkPulse());
    this.dial();
  }

  send(message: Uint8Array<ArrayBuffer> | string): void {
    if (this.isLive && this.socket?.readyState === WebSocket.OPEN) this.socket.send(message);
  }

  hangUp(): void {
    clearInterval(this.watch);
    clearTimeout(this.retry);
    this.abandonSocket();
  }

  private dial(): void {
    this.abandonSocket();
    const socket = new WebSocket(this.address);
    socket.binaryType = "arraybuffer";
    socket.addEventListener("message", ({ data }) => this.receive(socket, new Uint8Array(data as ArrayBuffer)));
    socket.addEventListener("close", ({ code }) => this.lose(socket, code));
    this.socket = socket;
    this.heardAt = performance.now();
  }

  private abandonSocket(): void {
    const abandoned = this.socket;
    this.socket = null;
    this.isLive = false;
    abandoned?.close();
  }

  private receive(socket: WebSocket, report: Uint8Array): void {
    if (socket !== this.socket) return;
    this.heardAt = performance.now();
    if (!this.isLive) {
      this.isLive = true;
      this.failures = 0;
      this.listeners.arrive();
    }
    this.listeners.hear(report);
  }

  private lose(socket: WebSocket, code: number): void {
    if (socket !== this.socket) return;
    this.abandonSocket();
    if (finalFarewells.has(code)) {
      this.hangUp();
      this.listeners.end(code);
      return;
    }
    if (code === Farewell.EveningUnderway) {
      this.listeners.wait();
      this.retry = window.setTimeout(() => this.dial(), DOORSTEP_WAIT_MILLISECONDS);
      return;
    }
    this.listeners.drop();
    const wait = Math.min(SHORTEST_WAIT_MILLISECONDS * 2 ** this.failures, LONGEST_WAIT_MILLISECONDS);
    this.failures += 1;
    const redial = code === Farewell.NewEdition ? () => this.renew() : () => this.dial();
    this.retry = window.setTimeout(redial, wait);
  }

  private renew(): void {
    if (!refreshOnce()) this.dial();
  }

  private checkPulse(): void {
    const isSilent = performance.now() - this.heardAt > SILENCE_MILLISECONDS;
    if (document.hidden || !isSilent || !this.socket) return;
    this.listeners.drop();
    this.dial();
  }
}
