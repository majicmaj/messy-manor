import { paintRow } from "./crowd.ts";
import { flash, GROUND, paintBurst, paintGlint, paintGlove, paintParlour, paintRays, paintShadow } from "./scenery.ts";
import { paintSmoke } from "./rings.ts";
import type { Scene } from "./scene.ts";
import { Mood, Role, type Stage } from "./stage.ts";
import { isDuring, mix, overshoot, rush, settle, share, wobble } from "./timing.ts";

interface Arrival {
  seat: number;
  others: number[];
  accomplices: number[];
  isMurderer: boolean;
}

const LANDING = 0.4;
const REVEAL = 1.35;

function paintLanding(stage: Stage, seat: number, isSly: boolean): void {
  const { time } = stage;
  const drop = rush(share(time, 0.05, LANDING));
  const bend = time < LANDING ? 0.15 : wobble(time - LANDING, -22, 4.5) * 0.4;
  const idle = Math.sin(time * 6) * 0.02;
  const tall = 1 + bend + idle;
  const y = mix(-6, GROUND, drop);
  paintShadow(stage, 0, 2.4 * drop);
  const mood = isSly ? Mood.Sly : Mood.Happy;
  const gazeX = isSly ? Math.sin(time * 5) : 0;
  const pose = { seat, x: 0, y, size: 2.5, tall, wide: 2 - tall, mood, gazeX, hop: (1 - drop) * 0.3 };
  const smoke = { x: 0, y: GROUND, age: time - LANDING, spread: 2 };
  paintSmoke(stage, smoke, () => stage.act(Role.Visitor, pose));
}

function paintReveal(stage: Stage, accomplices: number[]): void {
  const { time } = stage;
  const lift = overshoot(share(time, REVEAL, REVEAL + 0.35));
  const handY = mix(4, 0.2, lift);
  stage.act(Role.Mallet, { x: 1.85, y: handY - 0.95, size: 1.9, turn: 0.15 + wobble(time - REVEAL, 18, 3) * 0.3 });
  paintGlove(stage, 1.75, handY, 0.8);
  const glint = share(time, REVEAL + 0.35, REVEAL + 0.75);
  if (glint > 0 && glint < 1) paintGlint(stage, 1.95, handY - 1.9, 4 * glint * (1 - glint) * 2.2);
  accomplices.forEach((seat, place) => {
    const x = mix(-7, -2.5 - place, settle(share(time, REVEAL + 0.2, REVEAL + 0.6)));
    stage.act(Role.Visitor, { seat, x, y: GROUND, size: 1.9, mood: Mood.Sly, gazeX: 1 });
  });
}

function paintRoom(stage: Stage, isRevealed: boolean): void {
  if (isRevealed) paintRays(stage, 0xb01838, 0x4a0c28, 0.3);
  else if (stage.time > REVEAL) paintRays(stage, 0x7a5cd0, 0x4a2f9c, 0.25);
  else paintParlour(stage);
}

function paintCompany(stage: Stage, others: number[], paintHero: () => void): void {
  const half = Math.ceil(others.length / 2);
  const back = { seats: others.slice(0, half), mood: Mood.Calm, start: 0.6, y: 1.35, size: 1.1 };
  paintRow(stage, { ...back, bounce: 0.1, parting: 1 });
  paintHero();
  paintRow(stage, { seats: others.slice(half), mood: Mood.Happy, start: 0.75, y: 3.5, size: 1.2, bounce: 0.15 });
}

function paintArrival(stage: Stage, { seat, others, accomplices, isMurderer }: Arrival): void {
  const { time } = stage;
  const isRevealed = isMurderer && time > REVEAL;
  stage.look(0, 0, 1 + settle(share(time, REVEAL, 3)) * 0.12);
  stage.shake(time > LANDING ? 0.22 * (1 - share(time, LANDING, LANDING + 0.35)) : 0);
  paintRoom(stage, isRevealed);
  paintCompany(stage, isRevealed ? [] : others, () => {
    if (isDuring(time, LANDING, LANDING + 0.15)) paintBurst(stage, 0, GROUND, 3);
    paintLanding(stage, seat, isRevealed);
  });
  if (isRevealed) paintReveal(stage, accomplices);
  if (isMurderer) flash(stage, REVEAL);
}

export function arrivalScene(arrival: Arrival): Scene {
  return { seconds: 3.4, cues: [[0.1, "round-start"]], draw: (stage) => paintArrival(stage, arrival) };
}
