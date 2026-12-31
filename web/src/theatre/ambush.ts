import { paintGhost, paintGiggling, type Pair, SIZE } from "./rogues.ts";
import {
  flash,
  GROUND,
  paintBurst,
  paintGlint,
  paintGlove,
  paintParlour,
  paintRays,
  paintShadow,
  paintSmoke,
} from "./scenery.ts";
import { Mood, Role, type Stage } from "./stage.ts";
import { arc, isDuring, mix, overshoot, rush, settle, share, wobble } from "./timing.ts";
import type { Scene } from "./scene.ts";

const STARTLE = 1.4;
const BLOW = 2.25;
const GIGGLE = 3.1;

function paintStabbed(stage: Stage, seat: number, start: number): number {
  const flight = share(stage.time, start, start + 0.55);
  const bounce = share(stage.time, start + 0.55, start + 0.85);
  const x = mix(0.9, 2, settle(flight)) + bounce * 0.25;
  const y = GROUND - arc(flight, 2.4) - arc(bounce, 0.5);
  const landed = share(stage.time, start + 0.55, start + 0.8);
  if (landed > 0) stage.act(Role.Splat, { x: x - 0.2, y: GROUND, size: 1.6 * overshoot(landed), tall: 0.5 });
  const turn = flight < 1 ? flight * 7.8 : 1.45;
  stage.act(Role.Fallen, { seat, x, y: y - landed * 0.3, size: SIZE, turn, hop: arc(flight, 0.7) });
  paintSmoke(stage, x, GROUND, stage.time - start - 0.55);
  return x;
}

function creepingX(time: number): number {
  const steps = share(time, 0, 1.25) * 4;
  return mix(-6.2, -1.25, (Math.floor(steps) + settle(steps % 1)) / 4);
}

function paintSweeper(stage: Stage, seat: number): void {
  const sweep = Math.sin(stage.time * 9) * 0.3;
  const tall = 1 + Math.abs(sweep) * 0.12;
  paintShadow(stage, 0.9, 1.8);
  stage.act(Role.Broom, { x: 2.1 + sweep, y: 0.8, size: 1.15, turn: sweep });
  const body = { size: SIZE, tall, wide: 2 - tall, turn: sweep * 0.2 };
  stage.act(Role.Visitor, { seat, x: 0.9, y: GROUND, ...body, mood: Mood.Happy, gazeX: 0.7 });
  paintGlove(stage, 1.95 + sweep * 0.7, 0.75);
}

function paintStartled(stage: Stage, seat: number): void {
  const age = stage.time - STARTLE;
  const jump = arc(share(age, 0, 0.4), 0.9);
  const tall = 1 + wobble(age, 24, 4) * 0.25;
  paintShadow(stage, 0.9, 1.8 - jump * 0.6);
  const body = { size: SIZE, tall, wide: 2 - tall };
  stage.act(Role.Visitor, { seat, x: 0.9, y: GROUND - jump, ...body, mood: Mood.Shocked, gazeX: -1 });
  stage.act(Role.Badge, { x: 0.9, y: -1.9 - jump, size: 1.8 * overshoot(share(age, 0, 0.2)) });
}

function paintKnifeArm(stage: Stage, x: number): void {
  const lift = settle(share(stage.time, 1.5, 1.85));
  const swing = rush(share(stage.time, BLOW - 0.12, BLOW));
  const turn = mix(-0.5, 1.9, swing);
  const handX = x + mix(0.8, 0.5, lift) + swing * 1.3;
  const handY = mix(1.1, -1.1, lift) + swing * 1.7;
  stage.act(Role.Knife, { x: handX + Math.sin(turn) * 0.7, y: handY - Math.cos(turn) * 0.7, size: 1.5, turn });
  paintGlove(stage, handX, handY);
  const glint = share(stage.time, 1.85, 2.1);
  if (glint > 0 && glint < 1) paintGlint(stage, handX, handY - 1.4, arc(glint, 1.5));
}

function paintCreeper(stage: Stage, seat: number, x: number): void {
  const pace = share(stage.time, 0, 1.25) * 12.6;
  const crouch = 0.08 * Math.sin(pace * 2);
  const turn = stage.time < BLOW - 0.12 ? 0.08 : 0.25;
  const body = { size: SIZE, tall: 0.93 + crouch, wide: 1.07 - crouch, turn };
  paintShadow(stage, x, 1.8);
  stage.act(Role.Visitor, { seat, x, y: GROUND, ...body, mood: Mood.Sly, gazeX: 1, pace, vigour: 0.9 });
}

function aimAtAmbush(stage: Stage): void {
  const { time } = stage;
  const lunge = settle(share(time, 1.2, BLOW));
  stage.look(
    settle(share(time, BLOW, BLOW + 0.5)) * 0.8,
    0,
    mix(1, 1.22, lunge) - share(time, BLOW, BLOW + 0.2) * 0.15,
  );
  if (time > BLOW) stage.shake(0.3 * (1 - share(time, BLOW, BLOW + 0.5)));
  if (isDuring(time, BLOW - 0.05, GIGGLE)) paintRays(stage, 0xc81e3c, 0x7a1030, 1.2);
  else paintParlour(stage);
}

function paintAmbush(stage: Stage, { victim, killer }: Pair): void {
  const { time } = stage;
  aimAtAmbush(stage);
  const x = creepingX(time) + rush(share(time, BLOW - 0.12, BLOW)) * 0.6;
  if (time < STARTLE) paintSweeper(stage, victim);
  else if (time < BLOW) paintStartled(stage, victim);
  if (time > GIGGLE) paintGiggling(stage, killer, x, 1);
  else {
    paintCreeper(stage, killer, x);
    paintKnifeArm(stage, x);
  }
  if (time < BLOW) return;
  const bodyX = paintStabbed(stage, victim, BLOW);
  if (time < BLOW + 0.3) paintBurst(stage, 0.9, 0.5, 3.4 + (time - BLOW) * 6);
  paintGhost(stage, victim, bodyX, 3.35);
  flash(stage, BLOW);
}

export function ambushScene(pair: Pair): Scene {
  return {
    seconds: 4.7,
    cues: [
      [1.4, "wrong"],
      [2.16, "strike"],
      [3.4, "ghost"],
    ],
    draw: (stage) => paintAmbush(stage, pair),
  };
}
