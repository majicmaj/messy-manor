import { Farewell } from "../../../shared/farewells.ts";
import type { RoundTable, Wire } from "../../../shared/round-table.ts";
import type { Pairing } from "./pairing.ts";

const FULLEST_LANE_BYTES = 65_536;
const PARTING_MILLISECONDS = 1000;
const finalFarewells: ReadonlySet<number> = new Set([Farewell.SeatedElsewhere, Farewell.HouseFull]);
const GUEST_KEY = /^\d{1,20}$/;

export type Report = (key: string, isMissing: boolean) => void;

export class Visitor implements Wire {
  private readonly pairing: Pairing;
  private readonly table: RoundTable;
  private readonly report: Report;
  private key = "";
  private isSeated = false;

  constructor(pairing: Pairing, table: RoundTable, report: Report) {
    this.pairing = pairing;
    this.table = table;
    this.report = report;
  }

  approach(): void {
    const { connection, lane } = this.pairing;
    lane.addEventListener("message", ({ data }) => this.listen(data));
    lane.addEventListener("close", () => this.vanish());
    connection.addEventListener("connectionstatechange", () => {
      if (connection.connectionState === "failed") this.vanish();
    });
  }

  speak(report: Uint8Array): void {
    const { lane } = this.pairing;
    const isFlowing = lane.readyState === "open" && lane.bufferedAmount < FULLEST_LANE_BYTES;
    if (isFlowing) lane.send(report as Uint8Array<ArrayBuffer>);
  }

  close(farewell: number): void {
    const { connection, lane } = this.pairing;
    if (this.isSeated && farewell !== Farewell.SeatedElsewhere) this.report(this.key, true);
    this.isSeated = false;
    if (lane.readyState === "open") lane.send(String(farewell));
    if (finalFarewells.has(farewell)) setTimeout(() => connection.close(), PARTING_MILLISECONDS);
  }

  private listen(message: unknown): void {
    if (this.isSeated) {
      if (message !== this.key) this.table.hear(BigInt(this.key), this, message);
      return;
    }
    if (typeof message !== "string" || !GUEST_KEY.test(message)) return;
    this.key = message;
    this.isSeated = this.table.welcome(BigInt(message), this);
    if (this.isSeated) this.report(this.key, false);
  }

  private vanish(): void {
    if (this.isSeated) this.table.depart(BigInt(this.key), this);
    this.pairing.connection.close();
  }
}
