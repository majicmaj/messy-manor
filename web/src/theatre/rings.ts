import type { Stage } from "./stage.ts";
import { share } from "./timing.ts";

const PUFFS = 9;
const PUFF_COLOR = 0xfff4dc;
const FLATNESS = 0.6;

interface Bead {
  x: number;
  y: number;
}

export interface Ring {
  x: number;
  y: number;
  across: number;
  deep: number;
}

export interface Cloud {
  x: number;
  y: number;
  age: number;
  spread: number;
}

export function encircle(
  ring: Ring,
  turns: number[],
  paintBead: (bead: Bead, place: number) => void,
  paintFigure: () => void,
): void {
  const beads = turns
    .map((turn, place) => ({ place, depth: Math.sin(turn), x: ring.x + Math.cos(turn) * ring.across }))
    .toSorted((one, other) => one.depth - other.depth);
  const paint = (isNear: boolean): void => {
    for (const { place, depth, x } of beads) {
      if (depth >= 0 === isNear) paintBead({ x, y: ring.y + depth * ring.deep }, place);
    }
  };
  paint(false);
  paintFigure();
  paint(true);
}

export function paintSmoke(stage: Stage, cloud: Cloud, paintFigure: () => void): void {
  const { x, y, age, spread } = cloud;
  const part = share(age, 0, 0.7);
  if (part <= 0 || part >= 1) return paintFigure();
  const across = spread * (0.35 + part * 0.75);
  const turns = Array.from({ length: PUFFS }, (_, puff) => puff * 0.698 + 0.3);
  const paintPuff = (bead: Bead, puff: number): void => {
    const size = (0.95 - (puff % 3) * 0.18) * (1 - part);
    stage.disc(bead.x, bead.y, size, PUFF_COLOR, Math.min(size * 0.2, 0.08));
  };
  encircle({ x, y, across, deep: across * FLATNESS }, turns, paintPuff, paintFigure);
}
