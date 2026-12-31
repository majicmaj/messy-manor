import { paintRow } from "./crowd.ts";
import { paintGlint, paintGlow, paintNight, paintParlour } from "./scenery.ts";
import { paintSmoke } from "./rings.ts";
import type { Scene } from "./scene.ts";
import { Mood, Role, type Stage } from "./stage.ts";
import { arc, mix, overshoot, share, wobble } from "./timing.ts";

export const TALLY_SECONDS = 3.4;

interface Sentence {
  banished: number | null;
  isGuilty: boolean;
  others: number[];
}

const STONE = 0x2a2048;
const HOME_X = -1.6;
const LAMPLIGHT = 0xffc02e;

function paintManor(stage: Stage, kick: number): void {
  const jolt = HOME_X + wobble(stage.time - kick, 30, 6) * 0.08;
  const wing = (x: number, y: number, width: number, height: number): void =>
    stage.shape({ x: x + jolt, y, width, height, color: STONE, ink: 0.1 });
  wing(-1.7, 0.3, 4.6, 3.6);
  wing(-2.7, -1.8, 1.7, 3);
  wing(-0.5, -1.2, 1.5, 1.6);
  stage.shape({ x: -2.7 + jolt, y: -3.4, width: 1.5, height: 1.5, color: STONE, turn: 0.785, ink: 0.1 });
  stage.shape({ x: -0.5 + jolt, y: -2.1, width: 1.3, height: 1.3, color: STONE, turn: 0.785, ink: 0.1 });
  for (const [x, y] of [
    [-2.7, -2.1],
    [-0.5, -1.1],
    [-2.6, 0],
    [-1.2, -0.1],
  ] as const) {
    stage.shape({ x: x + jolt, y, width: 0.5, height: 0.75, color: LAMPLIGHT, round: 0.12, ink: 0.08 });
  }
  const isOpen = stage.time > kick - 0.1;
  const color = isOpen ? LAMPLIGHT : 0x7a4020;
  if (isOpen) paintGlow(stage, HOME_X + 0.1, 1.2, 4, LAMPLIGHT);
  stage.shape({ x: jolt, y: 1.25, width: 1.05, height: 1.7, color, round: 0.15, ink: 0.1 });
}

function paintExile(stage: Stage, seat: number, kick: number, vanish: number): void {
  const { time } = stage;
  if (time < kick) return;
  const part = share(time, kick, vanish);
  const x = mix(HOME_X, 3.1, part);
  const y = mix(1.6, -2.7, part) - arc(part, 1.4);
  const size = mix(1.9, 0.12, part ** 1.6);
  if (time > vanish) {
    const glint = share(time, vanish, vanish + 0.5);
    if (glint < 1) paintGlint(stage, 3.1, -2.9, arc(glint, 2.6));
    return;
  }
  for (let puff = 1; puff < 6; puff += 1) {
    const past = part - puff * 0.05;
    if (past <= 0) continue;
    const trail = mix(1.6, -2.7, past) - arc(past, 1.4);
    stage.disc(mix(HOME_X, 3.1, past), trail - 0.3, (0.6 - puff * 0.09) * (1 - part * 0.6), 0xfff4dc, 0.05);
  }
  const spin = { turn: time * 13, hop: 0.15 + part * 0.2 };
  stage.act(Role.Visitor, { seat, x, y, size, mood: Mood.Shocked, pace: time * 30, vigour: 1, ...spin });
}

function paintGrounds(stage: Stage, kick: number): void {
  paintNight(stage);
  stage.backdrop(() => {
    for (const x of [-7.6, 0.4, 2, 3.7, 5.2, 7]) stage.act(Role.Tree, { x, y: 1.5, size: 1.1 + Math.abs(x % 1) * 0.6 });
  });
  paintManor(stage, kick);
  stage.backdrop(() => stage.shape({ x: 0, y: 6.9, width: 40, height: 10, color: 0x1f5a3a, ink: 0.1, label: -7 }));
}

function paintBanishment(stage: Stage, sentence: Sentence): void {
  const [kick, vanish] = [0.45, 1.85];
  const { time } = stage;
  const { banished, isGuilty, others } = sentence;
  const chase = arc(share(time, kick, vanish + 0.6), 0.5);
  stage.look(chase, -chase * 0.5, 1.02 + chase * 0.1);
  stage.shake(time > kick ? 0.28 * (1 - share(time, kick, kick + 0.4)) : 0);
  paintGrounds(stage, kick);
  paintSmoke(stage, { x: HOME_X + 0.4, y: 1.5, age: time - kick, spread: 1.6 }, () => {
    if (banished !== null) paintExile(stage, banished, kick, vanish);
  });
  const mood = time < vanish || !isGuilty ? Mood.Shocked : Mood.Happy;
  const bounce = isGuilty && time > vanish ? 0.45 : 0.05;
  paintRow(stage, { seats: others, mood, start: 0.6, y: 3.6, size: 1.2, gazeX: 0.8, bounce });
}

function paintIndecision(stage: Stage, { others }: Sentence): void {
  const { time } = stage;
  paintParlour(stage, 0x33406a);
  const gazeX = Math.sin(time * 4.5) > 0 ? 1 : -1;
  paintRow(stage, { seats: others, mood: time > 1.5 ? Mood.Sleepy : Mood.Calm, start: 0, gazeX, size: 1.6 });
  const roll = mix(-6, 6, share(time, 0.5, 2.6));
  const y = 1.6 - Math.abs(Math.sin(time * 6)) * 0.7;
  stage.disc(roll, y, 0.8 * overshoot(share(time, 0.4, 0.6)), 0xc8a05a, 0.08);
  for (const turn of [0, 1.05, 2.1]) {
    stage.shape({ x: roll, y, width: 0.75, height: 0.07, color: 0x6b4128, turn: turn + time * 5 });
  }
}

export function sentenceScene(sentence: Sentence): Scene {
  const isBanishing = sentence.banished !== null;
  return {
    seconds: isBanishing ? 3.4 : 2.6,
    wait: TALLY_SECONDS,
    cues: isBanishing ? [[0.35, "ejected"]] : [],
    draw: (stage) => (isBanishing ? paintBanishment(stage, sentence) : paintIndecision(stage, sentence)),
  };
}
