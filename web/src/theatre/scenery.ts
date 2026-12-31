import type { Stage } from "./stage.ts";
import { Role } from "./stage.ts";
import { share } from "./timing.ts";

export const GROUND = 1.9;
const PAPER = 0xfff4dc;
const INK = 0x0f0817;
const GLOVE = 0xffffff;
const planks = -2;
const wallpaper = -8;
const glow = -9;

export function paintRays(stage: Stage, light: number, dark: number, speed = 0.25): void {
  stage.shape({ x: 0, y: 0, width: 60, height: 60, color: dark });
  for (let ray = 0; ray < 8; ray += 1) {
    stage.shape({ x: 0, y: 0, width: 60, height: 1.5, color: light, turn: ray * 0.393 + stage.time * speed });
  }
}

export function paintParlour(stage: Stage, wall = 0x5b2436, floor = 0x9a6038): void {
  stage.shape({ x: 0, y: -4, width: 40, height: 10.4, color: wall, label: wallpaper });
  stage.shape({ x: 0, y: 6.2, width: 40, height: 10, color: floor, label: planks });
  stage.shape({ x: 0, y: 1.15, width: 40, height: 0.3, color: 0x2c1420, ink: 0.06 });
  for (const x of [-7.4, -3.1, 3.1, 7.4]) stage.act(Role.Window, { x, y: -1.5, size: 1.9 });
}

export function paintNight(stage: Stage): void {
  stage.shape({ x: 0, y: 0, width: 60, height: 60, color: 0x17164a });
  for (let star = 0; star < 26; star += 1) {
    const size = 0.05 + 0.05 * Math.abs(Math.sin(stage.time * 3 + star));
    stage.disc(((star * 37) % 160) / 10 - 8, -((star * 23) % 58) / 10 + 1, size, PAPER);
  }
  paintGlow(stage, 2.4, -1.7, 7, 0xfff4b0);
  stage.disc(2.4, -1.7, 2.7, 0xfff4b0, 0.09);
  stage.disc(1.9, -2.1, 0.5, 0xe6d68a);
  stage.disc(3, -1.2, 0.35, 0xe6d68a);
}

export function paintGlow(stage: Stage, x: number, y: number, size: number, color: number): void {
  stage.shape({ x, y, width: size, height: size, color, label: glow, alpha: 0.8 });
}

export function paintShadow(stage: Stage, x: number, width: number, y = GROUND): void {
  stage.shape({ x, y, width, height: 0.3, color: INK, alpha: 0.4, round: 0.15 });
}

export function paintGlove(stage: Stage, x: number, y: number, size = 0.62): void {
  stage.disc(x, y, size, GLOVE, 0.11);
  stage.disc(x + size * 0.38, y - size * 0.32, size * 0.42, GLOVE, 0.09);
}

export function paintBurst(stage: Stage, x: number, y: number, size: number): void {
  for (const [reach, color] of [
    [1, 0xffde2e],
    [0.62, 0xff5a24],
    [0.34, 0xffffff],
  ] as const) {
    for (const turn of [0.2, 0.72, 1.25]) {
      stage.shape({ x, y, width: size * reach, height: size * reach, color, turn: turn + reach, ink: 0.1 });
    }
  }
}

export function paintGlint(stage: Stage, x: number, y: number, size: number): void {
  for (const turn of [0, 1.571]) {
    stage.shape({ x, y, width: size, height: size * 0.16, color: 0xffffff, round: size * 0.08, turn, ink: 0.05 });
  }
}

export function paintSmoke(stage: Stage, x: number, y: number, age: number, spread = 2): void {
  const part = share(age, 0, 0.7);
  if (part <= 0 || part >= 1) return;
  for (let puff = 0; puff < 9; puff += 1) {
    const turn = puff * 0.698 + 0.3;
    const reach = spread * (0.35 + part * 0.75);
    const size = (0.95 - (puff % 3) * 0.18) * (1 - part);
    stage.disc(x + Math.cos(turn) * reach, y + Math.sin(turn) * reach * 0.6, size, PAPER, 0.08);
  }
}

export function paintConfetti(stage: Stage): void {
  const colors = [0xffde2e, 0xff4a5e, 0x35b4ff, 0x5cc83c, 0xff70c8];
  for (let piece = 0; piece < 60; piece += 1) {
    const fall = (stage.time * (1.6 + (piece % 5) * 0.3) + piece * 0.37) % 9;
    const x = ((piece * 53) % 150) / 10 - 7.5 + Math.sin(stage.time * 2 + piece) * 0.3;
    const color = colors[piece % colors.length] ?? PAPER;
    stage.shape({ x, y: fall - 4.5, width: 0.24, height: 0.14, color, turn: stage.time * 4 + piece, ink: 0.03 });
  }
}

export function flash(stage: Stage, start: number, seconds = 0.14): void {
  const alpha = stage.time < start ? 0 : 1 - share(stage.time, start, start + seconds);
  if (alpha > 0) stage.shape({ x: 0, y: 0, width: 60, height: 60, color: 0xffffff, alpha });
}

export function paintSpeedLines(stage: Stage, color = PAPER): void {
  for (let line = 0; line < 16; line += 1) {
    const x = 12 - ((stage.time * 46 + line * 7.3) % 24);
    stage.shape({ x, y: ((line * 29) % 80) / 10 - 4, width: 3.4, height: 0.07, color, alpha: 0.75 });
  }
}
