import { paintAlarmed, paintGhost, paintGiggling, paintMerry, type Pair, SIZE } from "./rogues.ts";
import { flash, GROUND, paintBurst, paintGlove, paintParlour, paintShadow } from "./scenery.ts";
import { encircle, paintSmoke } from "./rings.ts";
import type { Scene } from "./scene.ts";
import { Mood, Role, type Stage } from "./stage.ts";
import { arc, isDuring, mix, overshoot, rush, settle, share, wobble } from "./timing.ts";

const STARTLE = 0.9;
const BLOWS = [1.35, 1.8, 2.25];
const HEIGHTS = [1, 0.68, 0.42, 0.2];
const FINISH = 2.25;
const VICTIM_X = 1.1;
const HAND_X = -1.15;
const MALLET = 1.9;
const BODY_HEIGHT = 2.2;

const blowsBy = (time: number): number => BLOWS.filter((blow) => time >= blow).length;

function paintSwing(stage: Stage, seat: number): void {
  const { time } = stage;
  const landed = blowsBy(time);
  const last = BLOWS[landed - 1] ?? 0;
  const next = BLOWS[landed] ?? 9;
  const swing = rush(share(time, next - 0.14, next));
  const lift = landed === 0 ? settle(share(time, 0.5, 0.9)) : settle(share(time, last + 0.08, last + 0.28));
  const turn = mix(landed === 0 ? -0.2 : 1.57, -0.65, lift) + swing * 2.22;
  const top = GROUND - BODY_HEIGHT * (HEIGHTS[landed + (swing > 0 ? 1 : 0)] ?? 0.2) - 1.1;
  const handY = mix(mix(top, -0.2, lift), top, swing);
  const reach = 0.7 * MALLET;
  const lean = mix(-0.12, 0.3, swing);
  paintShadow(stage, -2, 1.8);
  stage.act(Role.Visitor, { seat, x: -2, y: GROUND, size: SIZE, turn: lean, mood: Mood.Sly, gazeX: 1 });
  const head = { x: HAND_X + Math.sin(turn) * reach, y: handY - Math.cos(turn) * reach };
  stage.act(Role.Mallet, { ...head, size: MALLET, turn });
  paintGlove(stage, HAND_X, handY);
}

function paintNail(stage: Stage, seat: number): void {
  const { time } = stage;
  const landed = blowsBy(time);
  const age = time - (BLOWS[landed - 1] ?? 0);
  const height = (HEIGHTS[landed] ?? 0.2) * (1 + wobble(age, 34, 6) * 0.5);
  const body = { size: SIZE, tall: height, wide: 1 + (1 - height) * 0.75 };
  const role = landed === BLOWS.length ? Role.Fallen : Role.Visitor;
  paintShadow(stage, VICTIM_X, 2.6);
  stage.act(role, { seat, x: VICTIM_X, y: GROUND, ...body, mood: Mood.Shocked, gazeY: -1 });
}

function paintDizziness(stage: Stage, paintFigure: () => void): void {
  const age = stage.time - FINISH;
  if (age <= 0) return paintFigure();
  const size = 0.36 * overshoot(share(age, 0.1, 0.4));
  const turns = [0, 1, 2, 3].map((star) => age * 6 + star * 1.571);
  const ring = { x: VICTIM_X, y: 0.9, across: 1.4, deep: 0.35 };
  const paintStar = (spot: { x: number; y: number }): void => {
    for (const slant of [age * 6, age * 6 + 0.785]) {
      stage.shape({ ...spot, width: size, height: size, color: 0xffde2e, turn: slant, ink: 0.06 });
    }
  };
  encircle(ring, turns, paintStar, paintFigure);
}

function paintBlows(stage: Stage, { victim, killer }: Pair): void {
  const { time } = stage;
  const landed = blowsBy(time);
  const blow = BLOWS[landed - 1] ?? 9;
  const top = GROUND - BODY_HEIGHT * (HEIGHTS[landed] ?? 0.2);
  if (isDuring(time, blow, blow + 0.12)) paintBurst(stage, VICTIM_X, top, 2.6 + arc(share(time, blow, blow + 0.12), 1));
  if (time < STARTLE) paintMerry(stage, victim, VICTIM_X);
  else if (landed === 0) paintAlarmed(stage, victim, VICTIM_X, STARTLE, -1);
  else paintNail(stage, victim);
  if (time > FINISH + 0.45) paintGiggling(stage, killer, -2, 1);
  else paintSwing(stage, killer);
  paintGhost(stage, victim, VICTIM_X, 3.4);
}

function paintBonk(stage: Stage, pair: Pair): void {
  const { time } = stage;
  const landed = blowsBy(time);
  const blow = BLOWS[landed - 1] ?? 9;
  stage.look(0, 0, 1 + landed * 0.05);
  if (time > blow) stage.shake(0.32 * (1 - share(time, blow, blow + 0.25)));
  paintParlour(stage);
  const smoke = { x: VICTIM_X, y: GROUND, age: time - FINISH, spread: 2.4 };
  paintSmoke(stage, smoke, () => paintDizziness(stage, () => paintBlows(stage, pair)));
  flash(stage, FINISH, 0.1);
}

export function bonkScene(pair: Pair): Scene {
  return {
    seconds: 4.7,
    cues: [
      [0.85, "wrong"],
      [1.33, "bonk"],
      [1.78, "bonk"],
      [2.08, "strike"],
      [3.4, "ghost"],
    ],
    draw: (stage) => paintBonk(stage, pair),
  };
}
