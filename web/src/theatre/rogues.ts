import { GROUND, paintShadow } from "./scenery.ts";
import { Mood, Role, type Stage } from "./stage.ts";
import { mix, overshoot, settle, share } from "./timing.ts";

export const SIZE = 1.9;
export interface Pair {
  victim: number;
  killer: number;
}

export function paintGhost(stage: Stage, seat: number, x: number, start: number): void {
  const part = share(stage.time, start, start + 1.1);
  if (part <= 0) return;
  const grown = SIZE * overshoot(share(part, 0, 0.4));
  const y = mix(GROUND, -0.4, settle(part));
  const sway = Math.sin(stage.time * 5) * 0.12;
  stage.act(Role.Spectre, { seat, x: x + sway, y, size: grown, turn: sway, mood: Mood.Shocked, gazeY: 1 });
}

export function paintGiggling(stage: Stage, seat: number, x: number, gazeX: number): void {
  const shake = Math.abs(Math.sin(stage.time * 17)) * 0.08;
  paintShadow(stage, x, 1.8);
  const body = { wide: 1 + shake, tall: 1 - shake };
  stage.act(Role.Visitor, { seat, x, y: GROUND, size: SIZE, ...body, mood: Mood.Sly, gazeX, hop: shake });
}
