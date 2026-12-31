import { paintGhost, paintGiggling, type Pair, SIZE } from "./rogues.ts";
import { flash, GROUND, paintBurst, paintGlove, paintParlour, paintShadow } from "./scenery.ts";
import { Mood, Role, type Stage } from "./stage.ts";
import { arc, isDuring, mix, overshoot, rush, settle, share, wobble } from "./timing.ts";
import { paintSmoke } from "./rings.ts";
import type { Scene } from "./scene.ts";

function paintRope(stage: Stage, cut: number, pianoY: number): void {
  if (stage.time < cut) stage.shape({ x: -2.35, y: -3.2, width: 0.1, height: 8, color: 0xe8c890, ink: 0.05 });
  const loose = Math.min(pianoY - 1.4, 0);
  stage.shape({ x: 0.9, y: loose - 5, width: 0.1, height: 10, color: 0xe8c890, ink: 0.05 });
}

function paintRopeCutter(stage: Stage, seat: number, cut: number): void {
  const { time } = stage;
  const saw = time < cut ? Math.sin(time * 22) * 0.25 : 0;
  if (time > cut + 1) paintGiggling(stage, seat, -3, 1);
  else {
    const gazeY = time > cut ? -1 : -0.2;
    paintShadow(stage, -3, 1.8);
    stage.act(Role.Visitor, { seat, x: -3, y: GROUND, size: SIZE, mood: Mood.Sly, gazeX: 1, gazeY, turn: saw * 0.1 });
  }
  stage.shape({ x: -1.6 + saw, y: 0.3, width: 1.5, height: 0.34, color: 0xc8d4e4, round: 0.1, ink: 0.08 });
  paintGlove(stage, -2.3 + saw, 0.35);
}

function paintDancer(stage: Stage, seat: number, cut: number): void {
  const beat = stage.time * 7;
  const dance = Math.sin(beat);
  const lift = Math.abs(dance);
  const body = { size: SIZE, tall: 1 + lift * 0.12, wide: 1 - lift * 0.12, turn: dance * 0.16 };
  paintShadow(stage, 0.9, 1.8 + share(stage.time, cut, cut + 0.25));
  const step = { pace: beat, vigour: 0.8, hop: lift * 0.15 };
  stage.act(Role.Visitor, { seat, x: 0.9, y: GROUND - lift * 0.25, ...body, ...step, mood: Mood.Happy });
}

function paintDoomed(stage: Stage, seat: number, start: number, crash: number): void {
  const tall = 1 + wobble(stage.time - start, 26, 3) * 0.2;
  paintShadow(stage, 0.9, 2.8 + share(stage.time, start, crash) * 2);
  const body = { size: SIZE, tall, wide: 2 - tall };
  stage.act(Role.Visitor, { seat, x: 0.9, y: GROUND, ...body, mood: Mood.Shocked, gazeY: -1 });
}

function paintPianoKeys(stage: Stage, age: number): void {
  if (age < 0) return;
  for (let key = 0; key < 14; key += 1) {
    const x = 0.9 + (key - 6.5) * 0.55 * settle(share(age, 0, 1.2)) * 1.3;
    const y = GROUND - arc(share(age, 0, 0.7 + (key % 4) * 0.12), 1.6 + (key % 3)) - 0.1;
    const color = key % 3 === 0 ? 0x1a0c1c : 0xffffff;
    stage.shape({ x, y, width: 0.2, height: 0.62, color, turn: age * (key - 6), ink: 0.05, round: 0.05 });
  }
}

function paintPancake(stage: Stage, seat: number, start: number): void {
  const slide = overshoot(share(stage.time, start, start + 0.45));
  if (stage.time < start) return;
  const ripple = wobble(stage.time - start, 20, 3) * 0.12;
  const flat = { wide: 1.65 + ripple, tall: 0.24 - ripple * 0.5 };
  stage.act(Role.Fallen, { seat, x: mix(0.9, 3, slide), y: GROUND + 0.55, size: SIZE * 0.9, ...flat });
}

function paintPianoDrop(stage: Stage, { victim, killer }: Pair): void {
  const [cut, crash] = [1.25, 2];
  const { time } = stage;
  const drop = rush(share(time, cut + 0.25, crash));
  const squash = wobble(time - crash, 26, 6) * 0.3;
  const pianoY = mix(-6.4, 0.75, drop);
  stage.look(
    settle(share(time, 2.9, 3.4)),
    share(time, cut, cut + 0.3) * -0.5 + drop * 0.5,
    1 + 0.1 * share(time, 0, crash),
  );
  if (time > crash) stage.shake(0.45 * (1 - share(time, crash, crash + 0.6)));
  paintParlour(stage, 0x2b4a56);
  paintRope(stage, cut, pianoY);
  paintRopeCutter(stage, killer, cut);
  if (time < cut + 0.25) paintDancer(stage, victim, cut);
  else if (time < crash) paintDoomed(stage, victim, cut + 0.25, crash);
  if (isDuring(time, crash, crash + 0.22)) paintBurst(stage, 0.9, 0.6, 6);
  paintSmoke(stage, { x: 0.9, y: GROUND, age: time - crash, spread: 3 }, () => {
    paintPancake(stage, victim, 2.9);
    if (time > cut) stage.act(Role.Piano, { x: 0.9, y: pianoY, size: 2, tall: 1 - squash, wide: 1 + squash });
    paintPianoKeys(stage, time - crash);
  });
  paintGhost(stage, victim, 3, 3.45);
  flash(stage, crash);
}

export function pianoScene(pair: Pair): Scene {
  return {
    seconds: 4.8,
    cues: [
      [1.25, "switch-flip"],
      [1.95, "strike"],
      [3.5, "ghost"],
    ],
    draw: (stage) => paintPianoDrop(stage, pair),
  };
}
