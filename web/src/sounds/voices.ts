export type Layer = [
  kind: "tone" | "noise" | "reed",
  at: number,
  length: number,
  from: number,
  to: number,
  level: number,
  attack: number,
];
export type Pair = [first: Layer[], second: Layer[], period?: number];

export function tone(at: number, length: number, from: number, to = from, level = 1, attack = 3): Layer {
  return ["tone", at, length, from, to, level, attack];
}
export function air(at: number, length: number, from: number, to = from, level = 1, attack = 9): Layer {
  return ["noise", at, length, from, to, level, attack];
}
export function reed(at: number, length: number, from: number, to = from, level = 1, attack = 15): Layer {
  return ["reed", at, length, from, to, level, attack];
}
export function repeat(count: number, make: (index: number) => Layer[]): Layer[] {
  return Array.from({ length: count }, (_, index) => make(index)).flat();
}
export function knock(at: number, pitch: number, level = 1, length = 125): Layer[] {
  return [
    tone(at, length, pitch * 1.13, pitch * 0.83, level),
    tone(at, length * 0.57, pitch * 2.31, pitch * 2.12, level * 0.51),
    air(at, 38, pitch * 4, pitch * 2, level * 0.84, 1),
  ];
}
export function ring(at: number, pitch: number, length = 520, level = 1): Layer[] {
  return [
    tone(at, length, pitch, pitch, level),
    tone(at, length * 0.63, pitch * 1.48, pitch * 1.48, level * 0.38),
    tone(at, length * 0.44, pitch * 2.63, pitch * 2.62, level * 0.29),
    air(at, 34, 2350, 1850, level * 0.37, 1),
  ];
}
export function pluck(at: number, pitch: number, length = 310, level = 1): Layer[] {
  return [
    tone(at, length, pitch * 1.012, pitch, level, 7),
    tone(at, length * 0.6, pitch * 2, pitch * 2, level * 0.31),
    tone(at, length * 0.31, pitch * 3, pitch * 3, level * 0.14),
  ];
}
export function tune(interval: number, ...notes: number[]): Layer[] {
  return notes.flatMap((pitch, index) => pluck(index * interval, pitch, interval * 3));
}
