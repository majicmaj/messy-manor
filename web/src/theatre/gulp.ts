import { paintAlarmed, paintGhost, paintMerry, type Pair, SIZE } from "./rogues.ts";
import { flash, GROUND, paintParlour, paintRays, paintShadow } from "./scenery.ts";
import { paintSmoke } from "./rings.ts";
import type { Scene } from "./scene.ts";
import { paintDung, paintSkeleton } from "./skeleton.ts";
import { Mood, type Pose, Role, type Stage } from "./stage.ts";
import { arc, isDuring, mix, overshoot, rush, settle, share, wobble } from "./timing.ts";

const YAWN = 0.6;
const LUNGE = 1.2;
const CHOMP = 1.42;
const BURP = 1.95;
const STRAIN = 2.45;
const RELIEF = 2.95;
const PREY_X = 1.4;
const HUNTER_X = -2;
const FULL_X = 1.1;
const DUNG_X = -1.7;

function paintMaw(stage: Stage, pose: Pose, open: number): void {
  if (open <= 0.02) return;
  const [width, height] = [0.74 * Math.min(open * 1.6, 1), 0.66 * open];
  const at = { x: 0, y: 0.26 };
  stage.attach({ ...at, width, height, color: 0x3a0a1c, round: Math.min(width, height) / 2, ink: 0.045 }, pose);
  const tongue = { x: 0, y: 0.26 + height * 0.3, width: width * 0.55, height: height * 0.3, color: 0xff5a8a };
  stage.attach({ ...tongue, round: height * 0.15 }, pose);
  for (const tooth of [-1.5, -0.5, 0.5, 1.5]) {
    const fang = { x: tooth * width * 0.19, y: 0.26 - height * 0.36, width: width * 0.17, height: height * 0.26 };
    stage.attach({ ...fang, color: 0xffffff, round: 0.02, ink: 0.02 }, pose);
  }
}

function hunterPose(seat: number, time: number): Pose {
  const grown = settle(share(time, YAWN, LUNGE));
  const lunge = rush(share(time, LUNGE, CHOMP));
  const tall = 1 + wobble(time - YAWN, 26, 4) * 0.12 + lunge * 0.05;
  const x = mix(HUNTER_X, FULL_X, lunge);
  const size = mix(SIZE, 4.3, grown);
  return { seat, x, y: GROUND, size, tall, wide: 2 - tall, turn: lunge * 0.12, mood: Mood.Sly, gazeX: 1 };
}

function paintHunt(stage: Stage, { victim, killer }: Pair): void {
  const { time } = stage;
  const hunter = hunterPose(killer, time);
  const open = settle(share(time, YAWN + 0.1, LUNGE)) * (1 - rush(share(time, CHOMP - 0.06, CHOMP)));
  if (time < YAWN + 0.15) paintMerry(stage, victim, PREY_X);
  else if (time < LUNGE) paintAlarmed(stage, victim, PREY_X, YAWN + 0.15, -1);
  paintShadow(stage, hunter.x, (hunter.size ?? 1) * 0.9);
  stage.act(Role.Visitor, hunter);
  paintMaw(stage, hunter, open);
  if (time < LUNGE) return;
  const sucked = share(time, LUNGE, CHOMP);
  const flight = { x: mix(PREY_X, FULL_X, sucked), y: mix(GROUND, 1.4, sucked), size: mix(SIZE, 0.5, sucked) };
  stage.act(Role.Visitor, { seat: victim, ...flight, turn: sucked * 5, mood: Mood.Shocked });
}

function digesterPose(seat: number, time: number): Pose {
  const strain = share(time, STRAIN, RELIEF);
  const shiver = Math.sin(time * 70) * 0.05 * strain;
  const gurgle = Math.sin(time * 15) * 0.07 * (1 - strain);
  const relief = overshoot(share(time, RELIEF, RELIEF + 0.3));
  const wide = mix(1.35 + gurgle, 1, relief) + strain * 0.15 * (1 - relief);
  const tall = mix(1 - gurgle - strain * 0.22, 1, relief);
  const effort = strain > 0 ? Mood.Scared : Mood.Sleepy;
  const mood = time > RELIEF ? Mood.Happy : effort;
  const y = GROUND - arc(share(time, RELIEF, RELIEF + 0.3), 0.6);
  return { seat, x: FULL_X + shiver, y, size: mix(2.7, SIZE, relief), wide, tall, mood, turn: strain * 0.1 };
}

function paintBelch(stage: Stage): void {
  for (let puff = 0; puff < 5; puff += 1) {
    const age = share(stage.time, BURP + puff * 0.05, BURP + 0.5 + puff * 0.05);
    if (age <= 0 || age >= 1) continue;
    const [x, y] = [FULL_X - 0.3 + age * (1.6 + puff * 0.3), 0.7 - age * (0.3 + puff * 0.25)];
    stage.disc(x, y, 0.75 * arc(age, 1), 0xb8d86a, 0.08);
  }
}

function paintDelivery(stage: Stage): void {
  const flight = share(stage.time, RELIEF, RELIEF + 0.45);
  if (flight <= 0) return;
  const landed = stage.time - RELIEF - 0.45;
  const squash = Math.max(wobble(landed, 26, 6), 0) * 0.35;
  const [x, y] = [mix(FULL_X - 0.6, DUNG_X, flight), mix(1.4, GROUND - 0.55, flight) - arc(flight, 1.9)];
  paintDung(stage, DUNG_X, GROUND, overshoot(share(flight, 0.4, 1)));
  const turn = (1 - flight) * -7 + wobble(landed, 12, 3) * 0.2;
  paintSkeleton(stage, { x, y, size: 2.3, turn, tall: 1 - squash, wide: 1 + squash });
}

function paintDigestion(stage: Stage, { victim, killer }: Pair): void {
  const { time } = stage;
  const eater = digesterPose(killer, time);
  paintShadow(stage, FULL_X, (eater.size ?? 1) * 1.1);
  paintSmoke(stage, { x: FULL_X - 1, y: 1.5, age: time - RELIEF, spread: 1.4 }, () => {
    paintDelivery(stage);
    stage.act(Role.Visitor, eater);
  });
  paintMaw(stage, eater, arc(share(time, BURP, BURP + 0.45), 0.7));
  paintBelch(stage);
  paintGhost(stage, victim, DUNG_X, 4.2);
}

function paintGulp(stage: Stage, pair: Pair): void {
  const { time } = stage;
  stage.look(0, 0, 1 + 0.1 * settle(share(time, STRAIN, RELIEF)) * (1 - share(time, RELIEF, RELIEF + 0.2)));
  for (const jolt of [CHOMP, RELIEF]) if (time > jolt) stage.shake(0.3 * (1 - share(time, jolt, jolt + 0.35)));
  if (isDuring(time, YAWN, CHOMP)) paintRays(stage, 0x8a3050, 0x401828, 0.9);
  else paintParlour(stage, 0x36543a);
  if (time < CHOMP) paintHunt(stage, pair);
  else paintDigestion(stage, pair);
  flash(stage, CHOMP, 0.1);
}

export function gulpScene(pair: Pair): Scene {
  return {
    seconds: 4.95,
    cues: [
      [0.65, "wrong"],
      [1.32, "chomp"],
      [1.92, "burp"],
      [2.8, "poop"],
      [4.25, "ghost"],
    ],
    draw: (stage) => paintGulp(stage, pair),
  };
}
