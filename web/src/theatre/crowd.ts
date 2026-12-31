import { GROUND, paintShadow } from "./scenery.ts";
import { Role, type Stage } from "./stage.ts";
import { overshoot, share } from "./timing.ts";

export interface Troupe {
  seats: number[];
  mood: number;
  start: number;
  size?: number;
  y?: number;
  gazeX?: number;
  bounce?: number;
  parting?: number;
}

const WIDEST_ROW = 6.2;

export function paintRow(stage: Stage, troupe: Troupe): void {
  const { seats, mood, start, size = 1.25, y = GROUND, gazeX = 0, bounce = 0, parting = 0 } = troupe;
  const gap = Math.min(size * 1.1, WIDEST_ROW / Math.max(seats.length, 1));
  seats.forEach((seat, place) => {
    const entrance = overshoot(share(stage.time, start + place * 0.06, start + place * 0.06 + 0.3));
    if (entrance < 0.2) return;
    const beat = Math.sin(stage.time * 8 + place * 1.57);
    const jump = Math.abs(beat) * bounce;
    const offset = (place - (seats.length - 1) / 2) * gap;
    const x = offset + (offset < 0 ? -parting : parting);
    const tall = (0.94 + jump * 0.25) * entrance;
    paintShadow(stage, x, size * 0.9, y);
    const dance = { turn: beat * bounce * 0.25, pace: stage.time * 8 + place, vigour: Math.min(bounce * 2, 1) };
    stage.act(Role.Visitor, {
      seat,
      x,
      y: y - jump,
      size,
      tall,
      wide: Math.min(2 - tall, 1.25),
      mood,
      gazeX,
      hop: jump * 0.25,
      ...dance,
    });
  });
}
