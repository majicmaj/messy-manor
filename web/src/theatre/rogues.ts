import { GROUND, paintShadow } from "./scenery.ts";
import { Mood, Role, type Stage } from "./stage.ts";
import { arc, mix, overshoot, settle, share, wobble } from "./timing.ts";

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

export function paintMerry(stage: Stage, seat: number, x: number, y = GROUND): void {
  const beat = stage.time * 7;
  const dance = Math.sin(beat);
  const lift = Math.abs(dance);
  const body = { size: SIZE, tall: 1 + lift * 0.12, wide: 1 - lift * 0.12, turn: dance * 0.14 };
  stage.act(Role.Visitor, { seat, x, y: y - lift * 0.25, ...body, pace: beat, vigour: 0.8, mood: Mood.Happy });
}

export function paintAlarmed(stage: Stage, seat: number, x: number, start: number, gaze: number): void {
  const age = stage.time - start;
  const jump = arc(share(age, 0, 0.35), 0.8);
  const tall = 1 + wobble(age, 24, 4) * 0.25;
  const body = { size: SIZE, tall, wide: 2 - tall };
  stage.act(Role.Visitor, { seat, x, y: GROUND - jump, ...body, mood: Mood.Shocked, gazeX: gaze });
  stage.act(Role.Badge, { x, y: -1.8 - jump, size: 1.7 * overshoot(share(age, 0, 0.2)) });
}
