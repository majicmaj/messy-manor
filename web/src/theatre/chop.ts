import { paintGiggling, paintMerry, type Pair, SIZE } from "./rogues.ts";
import { flash, GROUND, paintGlove, paintParlour, paintRays, paintShadow } from "./scenery.ts";
import { paintSmoke } from "./rings.ts";
import type { Scene } from "./scene.ts";
import { Mood, type Pose, Role, type Stage } from "./stage.ts";
import { arc, isDuring, mix, overshoot, rush, settle, share } from "./timing.ts";

const LEAP = 1.15;
const SLASH = 1.5;
const LANDING = 1.8;
const SPLIT = 2.6;
const FALLEN = 3;
const VICTIM_X = -0.4;
const LANDING_X = 2.7;
const SIDES = [-1, 1] as const;

function paintHeadbandTails(stage: Stage, pose: Pose): void {
  const flap = Math.sin(stage.time * 14) * 0.15;
  for (const [y, turn] of [
    [-0.12, 0.5],
    [-0.02, 0.1],
  ] as const) {
    stage.attach({ x: -0.6, y, width: 0.36, height: 0.1, color: 0xe03040, turn: turn + flap, ink: 0.03 }, pose);
  }
}

function paintMaster(stage: Stage, seat: number): void {
  const { time } = stage;
  const flight = share(time, LEAP, LANDING);
  const x = mix(-2.9, LANDING_X, flight);
  const wave = time < LEAP ? 1 : 0;
  const crouch = 0.12 * settle(share(time, LEAP - 0.25, LEAP)) * wave;
  const y = GROUND - arc(flight, 3.2);
  const body = { size: SIZE, tall: 1 - crouch, wide: 1 + crouch, turn: arc(flight, 0.5) };
  const pose = { seat, x, y, ...body, mood: flight > 0 ? Mood.Shocked : Mood.Focused, gazeX: flight < 1 ? 1 : -1 };
  paintShadow(stage, x, 1.8 - arc(flight, 0.8));
  paintHeadbandTails(stage, pose);
  stage.act(Role.Visitor, pose);
  stage.attach({ x: 0, y: -0.15, width: 0.9, height: 0.13, color: 0xe03040, round: 0.03, ink: 0.03 }, pose);
  const swing = rush(share(time, SLASH - 0.15, SLASH + 0.1));
  for (const side of SIDES) {
    const dance = wave * Math.sin(time * 9 + side) * 0.5;
    const handX = x + side * 1.1 + dance;
    paintGlove(stage, handX, y - 1.2 + Math.cos(time * 9 + side) * 0.5 * wave + (side < 0 ? swing * 1.6 : 0));
  }
}

function paintSlash(stage: Stage): void {
  const cut = share(stage.time, SLASH, SLASH + 0.3);
  if (cut <= 0 || cut >= 1) return;
  const slash = { x: VICTIM_X, y: 0.4, width: 0.3 * (1 - cut), height: 7 * settle(cut) };
  stage.shape({ ...slash, color: 0xffffff, round: 0.15, turn: 0.08 });
}

function paintHalves(stage: Stage, seat: number): void {
  const fall = rush(share(stage.time, SPLIT, FALLEN));
  for (const half of SIDES) {
    const wobbled = overshoot(share(stage.time, FALLEN, FALLEN + 0.3));
    const pose = { seat, x: VICTIM_X + half * fall * 0.85, y: GROUND, size: SIZE, turn: half * fall * 1.35, half };
    stage.act(Role.Fallen, { ...pose, wide: 1 + (1 - wobbled) * 0.15 * fall });
    if (fall <= 0) continue;
    const slab = { x: half * 0.03, y: 0.1, width: 0.18, height: 0.86, round: 0.06, ink: 0.035 };
    stage.attach({ ...slab, color: 0xff8a96 }, pose);
    stage.attach({ ...slab, y: 0.12, width: 0.07, height: 0.24, round: 0.035, color: 0xfff8e8 }, pose);
  }
}

function paintHalfGhosts(stage: Stage, seat: number, start: number): void {
  const part = share(stage.time, start, start + 1.1);
  if (part <= 0) return;
  for (const half of SIDES) {
    const x = VICTIM_X + half * (0.15 + Math.abs(Math.sin(stage.time * 5)) * 0.3);
    const pose = { seat, x, y: mix(GROUND, -0.3, settle(part)), size: SIZE * overshoot(share(part, 0, 0.4)) };
    stage.act(Role.Spectre, { ...pose, half, turn: half * 0.1, mood: Mood.Shocked, gazeX: -half });
  }
}

function paintHall(stage: Stage): void {
  const { time } = stage;
  const hold = settle(share(time, LANDING, SPLIT)) * (1 - share(time, SPLIT, SPLIT + 0.2));
  stage.look(0, 0, 1 + hold * 0.12);
  if (time > FALLEN) stage.shake(0.25 * (1 - share(time, FALLEN, FALLEN + 0.35)));
  if (isDuring(time, LEAP, LANDING)) paintRays(stage, 0x70707c, 0x34343c, 1.4);
  else paintParlour(stage, 0x2f3358);
  paintShadow(stage, VICTIM_X, 1.8);
}

function paintUnsuspecting(stage: Stage, seat: number): void {
  const { time } = stage;
  if (time < LEAP) return paintMerry(stage, seat, VICTIM_X);
  const look = time < LANDING ? { mood: Mood.Shocked, gazeX: -1 } : { mood: Mood.Calm, gazeX: Math.sin(time * 9) };
  stage.act(Role.Visitor, { seat, x: VICTIM_X, y: GROUND, size: SIZE, ...look });
}

function paintChop(stage: Stage, { victim, killer }: Pair): void {
  const { time } = stage;
  paintHall(stage);
  paintSmoke(stage, { x: VICTIM_X, y: GROUND, age: time - FALLEN + 0.05, spread: 2.6 }, () => {
    if (time < SPLIT) paintUnsuspecting(stage, victim);
    else paintHalves(stage, victim);
  });
  if (time > FALLEN + 0.2) paintGiggling(stage, killer, LANDING_X, -1);
  else paintMaster(stage, killer);
  paintSlash(stage);
  paintHalfGhosts(stage, victim, 3.6);
  flash(stage, SLASH, 0.12);
}

export function chopScene(pair: Pair): Scene {
  return {
    seconds: 4.9,
    cues: [
      [0.95, "karate"],
      [2.85, "splat"],
      [3.6, "ghost"],
    ],
    draw: (stage) => paintChop(stage, pair),
  };
}
