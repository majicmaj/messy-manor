import { paintGhost, paintGiggling, paintMerry, type Pair, SIZE } from "./rogues.ts";
import { GROUND, paintGlove, paintParlour, paintShadow } from "./scenery.ts";
import { encircle, paintSmoke } from "./rings.ts";
import type { Scene } from "./scene.ts";
import { Mood, Role, type Stage } from "./stage.ts";
import { arc, isDuring, mix, settle, share, wobble } from "./timing.ts";

const PULL = 1;
const GONE = 2.7;
const BURP = 3.2;
const TOILET_X = 1.1;
const WATER_Y = 0.55;
const CHINA = 0xf4f0ff;
const CHAIN_X = -0.75;
const RIPPLES = 7;

function paintCistern(stage: Stage, jolt: number): void {
  const x = TOILET_X + jolt;
  stage.shape({ x, y: -1.1, width: 2.7, height: 2.1, color: 0xd8d4ea, round: 0.25, ink: 0.11 });
  stage.shape({ x, y: -2.15, width: 3, height: 0.4, color: CHINA, round: 0.15, ink: 0.11 });
  stage.shape({ x, y: WATER_Y, width: 3.5, height: 1, color: CHINA, round: 0.5, ink: 0.11 });
  stage.shape({ x, y: WATER_Y, width: 2.9, height: 0.66, color: 0x4aa8d8, round: 0.33, ink: 0.07 });
}

function paintBowl(stage: Stage, jolt: number): void {
  const x = TOILET_X + jolt;
  stage.shape({ x, y: 1.3, width: 3.2, height: 0.9, color: CHINA, round: 0.42, ink: 0.11 });
  stage.shape({ x, y: 1.85, width: 1.7, height: 1.1, color: CHINA, round: 0.3, ink: 0.11 });
  stage.shape({ x, y: 1.55, width: 1.5, height: 0.8, color: CHINA, round: 0.3 });
  stage.shape({ x, y: 0.93, width: 3.5, height: 0.32, color: 0xffffff, round: 0.16, ink: 0.1 });
}

function paintWhirl(stage: Stage, paintFigure: () => void): void {
  const { time } = stage;
  const strength = share(time, PULL, PULL + 0.3) * (1 - share(time, GONE, GONE + 0.3));
  const turns = Array.from({ length: RIPPLES }, (_, ripple) => time * 11 + ripple * 0.9);
  const ring = { x: TOILET_X, y: WATER_Y, across: 1.2, deep: 0.24 };
  encircle(ring, turns, ({ x, y }) => stage.disc(x, y, 0.3 * strength, 0xffffff, 0.04), paintFigure);
}

function paintSwirling(stage: Stage, seat: number): void {
  const { time } = stage;
  const down = share(time, PULL + 0.2, GONE);
  const turn = time * mix(8, 20, down);
  const reach = 0.8 * (1 - down) * share(time, PULL, PULL + 0.4);
  const x = TOILET_X + Math.cos(turn) * reach;
  const y = WATER_Y + 0.3 + Math.sin(turn) * reach * 0.2 + down ** 2 * 1.1;
  const size = mix(SIZE, 0.9, down ** 2);
  const body = { tall: 1 + down * 0.35, wide: Math.cos(turn) * 0.25 + 0.8, turn: Math.sin(turn) * 0.35 };
  stage.act(Role.Visitor, { seat, x, y, size, ...body, mood: Mood.Shocked, gazeX: Math.cos(turn) });
}

function paintPlumber(stage: Stage, seat: number): void {
  const { time } = stage;
  const tug = arc(share(time, PULL - 0.15, PULL + 0.35), 0.8);
  const handleY = -0.6 + tug;
  stage.shape({ x: CHAIN_X, y: handleY / 2 - 2.6, width: 0.09, height: handleY + 5.2, color: 0xc8c4d8, ink: 0.04 });
  stage.shape({ x: CHAIN_X, y: handleY, width: 0.3, height: 0.55, color: 0xb56c30, round: 0.12, ink: 0.08 });
  if (time > PULL + 0.6) return paintGiggling(stage, seat, -2.2, 1);
  const tall = 1 - tug * 0.15;
  paintShadow(stage, -2.2, 1.8);
  stage.act(Role.Visitor, { seat, x: -2.2, y: GROUND, size: SIZE, tall, wide: 2 - tall, mood: Mood.Sly, gazeX: 1 });
  paintGlove(stage, CHAIN_X - 0.1, handleY);
}

function paintFlush(stage: Stage, { victim, killer }: Pair): void {
  const { time } = stage;
  const gurgle = isDuring(time, GONE, BURP) ? Math.sin(time * 60) * 0.06 : 0;
  const jolt = gurgle + wobble(time - BURP, 26, 5) * 0.12;
  stage.look(0, 0, 1 + settle(share(time, PULL, GONE)) * 0.08);
  if (time > BURP) stage.shake(0.25 * (1 - share(time, BURP, BURP + 0.3)));
  paintParlour(stage, 0x2b4a56, 0x6a7080);
  paintShadow(stage, TOILET_X, 3, 2.35);
  paintCistern(stage, jolt);
  if (time < PULL) paintMerry(stage, victim, TOILET_X, WATER_Y + 0.45);
  else paintWhirl(stage, () => time < GONE && paintSwirling(stage, victim));
  paintSmoke(stage, { x: TOILET_X, y: WATER_Y, age: time - BURP, spread: 2.2 }, () => {
    paintGhost(stage, victim, TOILET_X, BURP);
    paintBowl(stage, jolt);
  });
  paintPlumber(stage, killer);
}

export function flushScene(pair: Pair): Scene {
  return {
    seconds: 4.8,
    cues: [
      [0.85, "switch-flip"],
      [1, "flush"],
      [3.15, "burp"],
      [3.5, "ghost"],
    ],
    draw: (stage) => paintFlush(stage, pair),
  };
}
