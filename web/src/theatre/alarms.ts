import { paintRow } from "./crowd.ts";
import { flash, GROUND, paintGlow, paintParlour, paintRays, paintShadow } from "./scenery.ts";
import { paintSmoke } from "./rings.ts";
import type { Scene } from "./scene.ts";
import { Mood, Role, type Stage } from "./stage.ts";
import { arc, mix, overshoot, settle, share, wobble } from "./timing.ts";

interface Alarm {
  caller: number;
  victim: number | null;
  others: number[];
}

function paintRinger(stage: Stage, seat: number, ring: number): void {
  const { time } = stage;
  const leap = share(time, ring - 0.3, ring + 0.25);
  const x = mix(-6, -0.4, settle(share(time, 0, ring)));
  const landed = time > ring + 0.25;
  const tall = landed ? 1 + wobble(time - ring - 0.25, 24, 5) * 0.3 : 1.05;
  const run = { pace: time * 26, vigour: leap > 0 ? 0 : 1, turn: leap > 0 ? arc(leap, 0.25) : 0.2 };
  const pose = { seat, x, y: GROUND - arc(leap, 2.1), size: 1.8, tall, wide: 2 - tall, mood: Mood.Scared, gazeX: 1 };
  paintShadow(stage, x, 1.7);
  stage.act(Role.Visitor, { ...pose, ...run });
}

function paintBellRinging(stage: Stage, { caller, others }: Alarm): void {
  const ring = 0.65;
  const { time } = stage;
  const swing = wobble(time - ring, 19, 1.5);
  stage.look(0, 0, 1.12 - 0.12 * settle(share(time, 0, ring)));
  if (time > ring) stage.shake(0.2 * (1 - share(time, ring, ring + 0.5)));
  if (time > ring) paintRays(stage, 0xffc21f, 0xff8a1f, 0.7);
  else paintParlour(stage);
  if (time > ring) paintGlow(stage, 1.6, -0.6, 8 + Math.abs(swing) * 3, 0xffffff);
  const squash = Math.max(wobble(time - ring, 32, 7), 0) * 0.25;
  stage.act(Role.Bell, {
    x: 1.6 + swing * 0.3,
    y: 0.4,
    size: 2.6,
    turn: swing * 0.35,
    tall: 1 - squash,
    wide: 1 + squash,
  });
  paintRinger(stage, caller, ring);
  paintRow(stage, { seats: others, mood: Mood.Shocked, start: ring + 0.35, y: 3.5, size: 1.4, bounce: 0.12 });
  flash(stage, ring);
}

function paintFinder(stage: Stage, seat: number, halt: number): void {
  const { time } = stage;
  const isShocked = time > halt + 0.25;
  const x = mix(-6, -1.6, share(time, 0, halt)) + settle(share(time, halt, halt + 0.25)) * 0.5;
  const jump = arc(share(time, halt + 0.25, halt + 0.65), 1.3);
  const skid = share(time, halt, halt + 0.25);
  const stretch = isShocked ? 1.08 + wobble(time - halt - 0.25, 28, 4) * 0.3 : 1 - arc(skid, 0.2);
  const walk = { pace: time * 14, vigour: isShocked ? 0 : 1 - skid, turn: isShocked ? 0 : 0.06 - arc(skid, 0.35) };
  const body = { tall: stretch, wide: 2 - stretch, hop: jump * 0.25 };
  paintShadow(stage, x, 1.7);
  const mood = isShocked ? Mood.Shocked : Mood.Happy;
  const pose = { seat, x, y: GROUND - jump, size: 1.8, mood, gazeX: 1, gazeY: 0.5, ...body, ...walk };
  const smoke = { x: x + 0.5, y: GROUND, age: time - halt, spread: 0.9 };
  paintSmoke(stage, smoke, () => stage.act(Role.Visitor, pose));
  if (isShocked) {
    const grown = 1.9 * overshoot(share(time, halt + 0.25, halt + 0.45));
    stage.act(Role.Badge, { x, y: -1.8 - jump, size: grown, turn: wobble(time - halt, 20, 3) * 0.3 });
  }
}

function paintDiscovery(stage: Stage, { caller, victim, others }: Alarm): void {
  const halt = 0.85;
  const { time } = stage;
  const isShocked = time > halt + 0.25;
  const lunge = overshoot(share(time, halt + 0.25, halt + 0.5));
  stage.look(lunge * 0.1, isShocked ? 0.15 : 0, 1 + lunge * 0.13);
  if (isShocked) stage.shake(0.25 * (1 - share(time, halt + 0.25, halt + 0.7)));
  if (isShocked) paintRays(stage, 0xe0263c, 0x8a1030, 0.7);
  else paintParlour(stage, 0x33305c, 0x5a4a60);
  stage.act(Role.Splat, { x: 1.9, y: GROUND, size: 1.7, tall: 0.5 });
  if (victim !== null) stage.act(Role.Fallen, { seat: victim, x: 2.5, y: 1.5, size: 1.75, turn: -1.45 });
  paintFinder(stage, caller, halt);
  paintRow(stage, { seats: others, mood: Mood.Shocked, start: halt + 0.8, y: 3.5, size: 1.4, bounce: 0.12 });
  flash(stage, halt + 0.25);
}

export function alarmScene(alarm: Alarm): Scene {
  const isBell = alarm.victim === null;
  return {
    seconds: isBell ? 2.3 : 2.9,
    cues: [isBell ? [0.6, "meeting-bell"] : [0.75, "body-found"]],
    draw: (stage) => (isBell ? paintBellRinging(stage, alarm) : paintDiscovery(stage, alarm)),
  };
}
