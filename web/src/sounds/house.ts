import { air, knock, reed, repeat, tone, type Pair } from "./voices.ts";

function hinge(pitch: number, count: number, delay: number) {
  return repeat(count, (index) => {
    const start = delay * index;
    const note = pitch + index * 13 + 21 * Math.sin(index);
    return [reed(start, 68, note, note * 1.07, 0.39, 5), air(start, 34, 920, 670, 0.27, 3)];
  });
}
function reel(count: number, pitch: number) {
  return repeat(count, (index) => {
    const start = (index * 1600) / count;
    const level = 0.47 + 0.24 * Math.cos((index * 12.566) / count);
    return [...knock(start, pitch + (index % 3) * 32, level, 64), air(start + 16, 108, 3200, 850, level * 1.6, 21)];
  });
}
export const house = {
  "step-wood": [
    [...knock(0, 221), ...knock(64, 370, 0.42, 76)],
    [air(0, 65, 940, 460), ...knock(33, 310), tone(38, 120, 184, 144)],
  ],
  "step-carpet": [
    [air(0, 128, 720, 340, 1, 22), tone(16, 104, 201, 126, 0.32, 12)],
    [air(0, 72, 520, 990), air(46, 118, 1100, 510, 0.78, 16), tone(44, 80, 238, 155, 0.26)],
  ],
  "step-grass": [
    [air(0, 105, 2600, 640), air(31, 106, 770, 460), air(52, 39, 3200)],
    [air(0, 120, 640, 1100), air(70, 99, 3300, 1400), air(32, 42, 1900), tone(8, 93, 242, 152, 0.29)],
  ],
  door: [
    [...hinge(321, 11, 29), ...knock(365, 155, 1, 248), ...knock(407, 535, 0.45)],
    [...hinge(517, 6, 41), air(184, 180, 1650, 400), ...knock(298, 252), ...knock(370, 183, 0.8, 183)],
  ],
  "panel-crawl": [
    [...knock(0, 420), air(31, 400, 390, 1330, 1, 122), reed(77, 303, 156, 255, 0.3, 56), ...knock(383, 198)],
    [
      air(0, 539, 1420, 270, 1, 133),
      ...repeat(7, (index) => knock(index * 47, 330 - index * 23, 0.33, 91)),
      ...knock(449, 283),
    ],
  ],
  vacuum: [
    [air(0, 1850, 740, 990, 1, 250), reed(0, 1850, 235, 244, 0.25, 250), tone(0, 1850, 705, 732, 0.14, 250)],
    [air(0, 1850, 1580, 950, 1, 250), air(650, 1270, 560, 400, 0.8, 320), reed(0, 1850, 366, 339, 0.32, 250)],
    1600,
  ],
  mower: [
    [...reel(18, 276), air(0, 1900, 700, 430, 1, 300)],
    [...reel(25, 411), reed(0, 1900, 135, 161, 0.32, 300), air(0, 1900, 1200, 720, 1, 300)],
    1600,
  ],
} satisfies Record<string, Pair>;
