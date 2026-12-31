export const share = (time: number, from: number, to: number): number =>
  Math.min(Math.max((time - from) / (to - from), 0), 1);
export const mix = (from: number, to: number, part: number): number => from + (to - from) * part;
export const settle = (part: number): number => 1 - (1 - part) ** 3;
export const rush = (part: number): number => part ** 3;
export const overshoot = (part: number): number => 1 + 2.7 * (part - 1) ** 3 + 1.7 * (part - 1) ** 2;
export const arc = (part: number, height: number): number => 4 * part * (1 - part) * height;
export const wobble = (time: number, speed: number, calming: number): number =>
  time < 0 ? 0 : Math.sin(time * speed) * Math.exp(-time * calming);
export const isDuring = (time: number, from: number, to: number): boolean => time >= from && time < to;
