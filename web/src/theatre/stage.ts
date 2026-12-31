import type { Manor } from "../manor.ts";
import type { Show } from "../renderer.ts";

const FLOATS_PER_STROKE = 12;
const NEAREST_VIEW = 4;
const SHORTEST_BAR = 5.6;
const FEET = 0.6;
const PLAIN = -1;
const HUSHED_COLOR = 0.4;
const HUSHED_LIGHT = 0.62;

export const Role = {
  Visitor: 0,
  Fallen: 1,
  Spectre: 2,
  Mallet: 3,
  Piano: 4,
  Bell: 5,
  Broom: 6,
  Door: 7,
  Tree: 8,
  Window: 9,
  Candles: 10,
  Kettle: 11,
  Dish: 12,
  Splat: 13,
  Badge: 14,
  Flame: 15,
  Sofa: 16,
  Bookcase: 17,
  Table: 18,
  Barrel: 19,
} as const;

export const Mood = { Calm: 0, Shocked: 1, Scared: 2, Sly: 3, Focused: 4, Sleepy: 5, Happy: 6 } as const;

export interface Shape {
  x: number;
  y: number;
  width: number;
  height: number;
  color: number;
  round?: number;
  turn?: number;
  ink?: number;
  alpha?: number;
  label?: number;
}

export interface Pose {
  x: number;
  y: number;
  size?: number;
  turn?: number;
  wide?: number;
  tall?: number;
  seat?: number;
  mood?: number;
  gazeX?: number;
  gazeY?: number;
  pace?: number;
  vigour?: number;
  hop?: number;
  half?: -1 | 1;
}

export class Stage {
  time = 0;
  eyeX = 0;
  eyeY = 0;
  zoom = 1;
  private readonly manor: Manor;
  private floats = new Float32Array(FLOATS_PER_STROKE * 1024);
  private length = 0;
  private aspect = 1;
  private isBackdrop = false;

  constructor(manor: Manor) {
    this.manor = manor;
  }

  open(time: number, aspect: number): void {
    this.time = time;
    this.aspect = aspect;
    this.length = 0;
    this.look(0, 0, 1);
  }

  look(x: number, y: number, zoom: number): void {
    this.eyeX = x;
    this.eyeY = y;
    this.zoom = zoom;
  }

  shake(strength: number): void {
    this.eyeX += Math.sin(this.time * 97) * strength;
    this.eyeY += Math.cos(this.time * 83) * strength;
  }

  get halfHeight(): number {
    return Math.max(NEAREST_VIEW, NEAREST_VIEW / this.aspect) / this.zoom;
  }

  backdrop(paint: () => void): void {
    this.isBackdrop = true;
    paint();
    this.isBackdrop = false;
  }

  shape(shape: Shape): void {
    this.push(strokeOf(shape));
  }

  attach(shape: Shape, pose: Pose): void {
    this.push(placed(strokeOf(shape), pose, FEET));
  }

  disc(x: number, y: number, size: number, color: number, ink = 0): void {
    this.shape({ x, y, width: size, height: size, color, round: size / 2, ink });
  }

  act(role: number, pose: Pose): void {
    const { seat = 0, mood = 0, gazeX = 0, gazeY = 0, pace = 0, vigour = 0, hop = 0 } = pose;
    const strokes = this.manor.act(role, seat, mood, [gazeX, gazeY, pace, vigour, hop, this.time + seat]);
    const foot = role <= Role.Spectre ? FEET : 0;
    for (let start = 0; start < strokes.length; start += FLOATS_PER_STROKE) {
      const stroke = [...strokes.subarray(start, start + FLOATS_PER_STROKE)];
      if (!pose.half || halve(stroke, pose.half)) this.push(placed(stroke, pose, foot));
    }
  }

  frame(): void {
    const { eyeX, eyeY, halfHeight } = this;
    const line = Math.min(halfHeight * 0.88, SHORTEST_BAR / this.zoom);
    const bar = { x: eyeX, width: 99, height: 40, color: 0x0f0817, turn: -0.025 };
    this.shape({ ...bar, y: eyeY - line - 20 });
    this.shape({ ...bar, y: eyeY + line + 20 });
  }

  close(): Show {
    const { eyeX, eyeY, halfHeight } = this;
    return { floats: this.floats.subarray(0, this.length), eyeX, eyeY, halfHeight };
  }

  private push(stroke: number[]): void {
    if (this.isBackdrop) hush(stroke);
    if (this.length + stroke.length > this.floats.length) {
      const larger = new Float32Array(this.floats.length * 2);
      larger.set(this.floats);
      this.floats = larger;
    }
    this.floats.set(stroke, this.length);
    this.length += stroke.length;
  }
}

function strokeOf(shape: Shape): number[] {
  const { x, y, width, height, color, round = 0, turn = 0, ink = 0, alpha = 1, label = PLAIN } = shape;
  const [red = 0, green = 0, blue = 0] = [color >> 16, (color >> 8) & 255, color & 255].map((part) => part / 255);
  return [x, y, width, height, red, green, blue, alpha, round, label, turn, ink];
}

function hush(stroke: number[]): void {
  const [red = 0, green = 0, blue = 0] = stroke.slice(4, 7);
  const light = red * 0.3 + green * 0.6 + blue * 0.1;
  stroke.splice(4, 3, ...[red, green, blue].map((part) => (light + (part - light) * HUSHED_COLOR) * HUSHED_LIGHT));
}

function halve(stroke: number[], side: -1 | 1): boolean {
  const [x = 0, , width = 0] = stroke;
  const [turn = 0, round = 0] = [stroke[10], stroke[8]];
  if (Math.abs(turn) > 0.01) return x * side > 0;
  const near = Math.max(x * side - width / 2, 0);
  const far = x * side + width / 2;
  if (far - near < 0.01) return false;
  stroke[0] = ((near + far) / 2) * side;
  stroke[2] = far - near;
  stroke[8] = Math.min(round, (far - near) / 2);
  return true;
}

function placed(stroke: number[], pose: Pose, foot: number): number[] {
  const { x, y, size = 1, turn = 0, wide = 1, tall = 1 } = pose;
  const [strokeX = 0, strokeY = 0, width = 0, height = 0, red = 0, green = 0, blue = 0, alpha = 0, ...rest] = stroke;
  const [round = 0, label = 0, ownTurn = 0, ink = 0] = rest;
  const across = strokeX * wide;
  const down = (strokeY - foot) * tall + foot;
  const [sine, cosine] = [Math.sin(turn), Math.cos(turn)];
  const centerX = x + (across * cosine - down * sine) * size;
  const centerY = y + (across * sine + down * cosine - foot) * size;
  const reach = [width * size * wide, height * size * tall] as const;
  const trim = size * Math.min(wide, tall);
  return [centerX, centerY, ...reach, red, green, blue, alpha, round * trim, label, ownTurn + turn, ink * size];
}
