import { Farewell } from "./farewells.ts";
import { Metronome } from "./metronome.ts";
import { type RoomTable, Seating } from "./room-table.ts";

const TICKS_BETWEEN_KEEPSAKES = 60;
const NORMAL_CLOSURE = 1000;
const INTERNAL_ERROR = 1011;

export interface Wire {
  speak(report: Uint8Array): void;
  close(farewell: number): void;
}

export interface Upkeep {
  patienceMilliseconds: number;
  lay(): RoomTable;
  keep(table: RoomTable): void;
  discard(): void;
}

interface Place {
  wire: Wire;
  heardAt: number;
}

export class RoundTable {
  private readonly places = new Map<bigint, Place>();
  private readonly metronome = new Metronome(() => this.guard(() => this.advance()));
  private readonly upkeep: Upkeep;
  private laid: RoomTable | null = null;
  private ticks = 0;

  constructor(upkeep: Upkeep) {
    this.upkeep = upkeep;
  }

  get isLaid(): boolean {
    return this.laid !== null;
  }

  get isEmpty(): boolean {
    return this.places.size === 0;
  }

  clear(): void {
    this.laid = null;
  }

  expects(guest: bigint): boolean {
    return this.table().holdsSeatFor(guest);
  }

  welcome(guest: bigint, wire: Wire): boolean {
    this.guard(() => this.seat(guest, wire));
    return this.places.get(guest)?.wire === wire;
  }

  hear(guest: bigint, wire: Wire, message: unknown): void {
    const place = this.places.get(guest);
    if (place?.wire !== wire) return;
    place.heardAt = Date.now();
    this.guard(() => {
      if (message instanceof ArrayBuffer) this.table().takeOrder(guest, message);
      if (typeof message === "string") this.table().introduce(guest, message);
    });
  }

  depart(guest: bigint, wire: Wire): void {
    if (this.places.get(guest)?.wire !== wire) return;
    this.guard(() => {
      this.places.delete(guest);
      this.table().release(guest);
      wire.close(NORMAL_CLOSURE);
      if (this.places.size > 0) return;
      this.metronome.stop();
      this.upkeep.keep(this.table());
    });
  }

  private table(): RoomTable {
    this.laid ??= this.upkeep.lay();
    return this.laid;
  }

  private seat(guest: bigint, wire: Wire): void {
    const seating = this.table().seat(guest);
    if (seating !== Seating.Seated) {
      wire.close(seating === Seating.AskedToWait ? Farewell.EveningUnderway : Farewell.HouseFull);
      return;
    }
    const previous = this.places.get(guest);
    this.places.set(guest, { wire, heardAt: Date.now() });
    if (previous && previous.wire !== wire) previous.wire.close(Farewell.SeatedElsewhere);
    wire.speak(this.table().reportFor(guest));
    this.upkeep.keep(this.table());
    this.metronome.start();
  }

  private advance(): void {
    const table = this.table();
    if (table.advance()) {
      for (const [guest, { wire }] of this.places) wire.speak(table.reportFor(guest));
    }
    this.ticks += 1;
    if (this.ticks % TICKS_BETWEEN_KEEPSAKES > 0) return;
    this.upkeep.keep(table);
    this.dismissQuietGuests();
  }

  private dismissQuietGuests(): void {
    const quietSince = Date.now() - this.upkeep.patienceMilliseconds;
    for (const [guest, { wire, heardAt }] of this.places) {
      if (heardAt >= quietSince) continue;
      wire.close(Farewell.TooQuiet);
      this.depart(guest, wire);
    }
  }

  private guard(act: () => void): void {
    try {
      act();
    } catch (problem) {
      console.error("The table collapsed", problem);
      this.metronome.stop();
      this.upkeep.discard();
      this.laid = null;
      const wires = Array.from(this.places.values(), ({ wire }) => wire);
      this.places.clear();
      for (const wire of wires) wire.close(INTERNAL_ERROR);
    }
  }
}
