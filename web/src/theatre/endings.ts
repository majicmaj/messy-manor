import { paintRow } from "./crowd.ts";
import {
  flash,
  GROUND,
  paintConfetti,
  paintGlint,
  paintGlove,
  paintParlour,
  paintRays,
  paintShadow,
} from "./scenery.ts";
import type { Scene } from "./scene.ts";
import { Mood, Role, type Stage } from "./stage.ts";
import { mix, overshoot, settle, share } from "./timing.ts";

interface Ending {
  guests: number[];
  murderers: number[];
  isMurderous: boolean;
}

function paintCage(stage: Stage, seats: number[]): void {
  const fall = overshoot(share(stage.time, 0.5, 0.85));
  const width = 1.3 + seats.length * 1.2;
  const y = mix(-7, 0, fall);
  paintRow(stage, { seats, mood: Mood.Scared, start: 0, y: 0.95, size: 1.25, bounce: 0.06 });
  for (let bar = 0; bar <= seats.length * 3 + 2; bar += 1) {
    const x = (bar / (seats.length * 3 + 2) - 0.5) * width;
    stage.shape({ x, y, width: 0.11, height: 2.2, color: 0xb8c0d8, ink: 0.05, round: 0.05 });
  }
  for (const rail of [-1.1, 1.1]) {
    stage.shape({ x: 0, y: y + rail, width: width + 0.3, height: 0.22, color: 0xe8a63c, ink: 0.07, round: 0.1 });
  }
}

function paintParty(stage: Stage, { guests, murderers }: Ending): void {
  const { time } = stage;
  stage.look(0, 0, 1 + Math.abs(Math.sin(time * 8)) * 0.015);
  if (time < 0.35) paintParlour(stage);
  else paintRays(stage, 0xffd23f, 0xffa21f, 0.35);
  paintCage(stage, murderers);
  const half = Math.ceil(guests.length / 2);
  paintRow(stage, { seats: guests.slice(half), mood: Mood.Happy, start: 0.3, y: 2.35, size: 1.3, bounce: 0.6 });
  paintRow(stage, { seats: guests.slice(0, half), mood: Mood.Happy, start: 0.15, y: 3.45, size: 1.5, bounce: 0.7 });
  for (const side of [-1, 1]) {
    const turn = side * (0.3 + Math.sin(time * 8) * 0.35);
    stage.act(Role.Broom, { x: side * 3.5, y: 1.2 - Math.abs(Math.sin(time * 8)) * 0.4, size: 1.2, turn });
  }
  paintConfetti(stage);
  flash(stage, 0.35);
}

function paintVillain(stage: Stage, seat: number, x: number): void {
  const { time } = stage;
  const laugh = Math.abs(Math.sin(time * 15)) * share(time, 0.9, 1.1);
  const grown = 2.3 * overshoot(share(time, 0.2, 0.6));
  const tall = 1.05 - laugh * 0.13;
  const pose = { seat, x, y: GROUND, size: grown, tall, wide: 2 - tall, turn: Math.sin(time * 3) * 0.06 };
  paintShadow(stage, x, 2.4);
  stage.act(Role.Visitor, { ...pose, mood: Mood.Sly, gazeX: Math.sin(time * 2), hop: laugh * 0.1 });
  const lift = settle(share(time, 0.6, 0.9));
  const [handX, handY] = [x + 1.45, mix(2.6, 0.1, lift) - laugh * 0.12];
  stage.act(Role.Mallet, { x: handX + 0.1, y: handY - 0.75, size: 1.5, turn: 0.12 });
  paintGlove(stage, handX, handY);
  const glint = share(time, 1, 1.35);
  if (glint > 0 && glint < 1) paintGlint(stage, handX + 0.15, handY - 1.4, 4 * glint * (1 - glint) * 1.8);
}

function paintDefeated(stage: Stage, guests: number[], isInFront: boolean): void {
  guests.slice(0, 8).forEach((seat, place) => {
    const side = place % 2 === 0 ? -1 : 1;
    const row = place >> 1;
    const y = 1.25 + row * 0.55;
    if (y > GROUND !== isInFront) return;
    stage.act(Role.Fallen, { seat, x: side * (3.7 - row * 0.75), y, size: 1.3, turn: side * -1.45 });
  });
}

function paintTriumphOfEvil(stage: Stage, { guests, murderers }: Ending): void {
  const { time } = stage;
  stage.look(0, 0, 1 + settle(share(time, 0, 3)) * 0.12);
  paintRays(stage, 0x5a1440, 0x1c1240, 0.12);
  paintDefeated(stage, guests, false);
  murderers.forEach((seat, place) => paintVillain(stage, seat, (place - (murderers.length - 1) / 2) * 2.7 - 0.3));
  paintDefeated(stage, guests, true);
  flash(stage, 0.2, 0.3);
  flash(stage, 1.7, 0.12);
  flash(stage, 1.9, 0.25);
}

export function endingScene(ending: Ending): Scene {
  const { isMurderous } = ending;
  return {
    seconds: 4.2,
    cues: [[0.1, isMurderous ? "win-murderer" : "win-household"]],
    draw: (stage) => (isMurderous ? paintTriumphOfEvil(stage, ending) : paintParty(stage, ending)),
  };
}
