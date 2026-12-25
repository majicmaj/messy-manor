import { air, knock, pluck, reed, repeat, ring, tone, tune, type Pair } from "./voices.ts";

function stream(count: number, pitch: number, width: number) {
  return repeat(count, (index) => {
    const scatter = Math.sin(index * 379);
    const start = ((index + 0.35 * scatter) * width) / count;
    const note = pitch * (1 + 0.38 * scatter);
    return [
      tone(start, 63, note, note * 1.65, 0.21 + 0.11 * Math.cos(index * 7), 6),
      air(start, 112, note * 2, note, 0.49),
    ];
  });
}
function fire(count: number, pitch: number) {
  return [
    air(0, 2140, pitch, 353, 1, 340),
    ...repeat(count, (index) => {
      const start = (index * 1800) / count + 39 * Math.cos(index * 11);
      const note = pitch * (2 + Math.sin(index * 4));
      const snap = 0.76 + 0.49 * Math.sin(index * 8);
      return [air(start, 45, note * 2, note, snap, 1), tone(start, 39, note, note * 0.51, snap * 0.39, 1)];
    }),
  ];
}
function cluck(at: number, pitch: number) {
  return [
    reed(at, 84, pitch, pitch * 1.36, 0.9, 6),
    reed(at + 55, 117, pitch * 1.38, pitch * 0.71, 1, 8),
    air(at + 47, 82, 1760, 830, 0.64, 2),
    tone(at + 54, 96, pitch * 2.76, pitch * 1.42, 0.42),
  ];
}
export const chores = {
  "pick-up": [
    [tone(0, 119, 329, 715), ...pluck(62, 690, 157, 0.53)],
    [...knock(0, 490), ...pluck(48, 988, 182)],
  ],
  "put-down": [
    [...knock(0, 343), tone(2, 128, 405, 158, 0.7)],
    [air(0, 74, 1130, 412), ...knock(21, 205), ...knock(74, 405, 0.4)],
  ],
  wrong: [
    [reed(0, 141, 332, 295), reed(118, 238, 275, 197)],
    [...knock(0, 423), reed(12, 298, 205, 153), reed(19, 260, 219, 146, 0.52)],
  ],
  "chore-done": [tune(75, 523, 784), [...pluck(0, 392, 272), ...pluck(51, 494, 258), ...pluck(96, 659, 301, 0.74)]],
  "cloth-fold": [
    [air(0, 222, 836, 2700, 1, 83), air(167, 143, 1610, 466, 1, 12)],
    [air(0, 170, 2200, 590), air(127, 214, 1950, 545, 1, 43), tone(181, 99, 215, 142, 0.19)],
  ],
  "laundry-drop": [
    [air(0, 314, 1660, 340, 1, 98), tone(155, 191, 205, 96, 0.52, 13), air(159, 142, 705, 290)],
    [air(0, 224, 730, 1530), air(97, 258, 918, 404), ...knock(121, 181, 0.5, 192), air(247, 136, 1220, 441)],
  ],
  scrub: [
    [air(0, 354, 760, 2330, 1, 88), air(305, 309, 2040, 719, 1, 79)],
    [...repeat(3, (index) => [air(index * 200, 212, 1630, 670, 1, 47), tone(index * 200, 177, 555, 358, 0.13, 47)])],
    600,
  ],
  dust: [
    [air(0, 533, 1240, 3610, 1, 198), air(449, 474, 3150, 1280, 0.86, 142)],
    [air(0, 331, 3250, 1210, 1, 84), air(296, 258, 3150, 1760, 1, 66), air(483, 465, 920, 2680, 1, 161)],
    900,
  ],
  "egg-catch": [
    [...knock(0, 439), ...cluck(72, 539)],
    [...cluck(0, 388), ...cluck(161, 472), ...knock(279, 673, 0.5)],
  ],
  splash: [
    [air(0, 344, 3500, 690, 1, 31), ...stream(24, 716, 337)],
    [tone(0, 137, 232, 478), air(35, 447, 730, 2420), ...stream(17, 425, 478)],
  ],
  "water-pour": [
    [air(0, 1730, 2550, 1620, 1, 230), ...stream(54, 868, 1500)],
    [air(0, 1730, 1210, 880, 1, 230), ...stream(33, 531, 1500)],
    1500,
  ],
  "kettle-pour": [
    [air(0, 1690, 980, 1960, 1, 290), ...stream(42, 384, 1400), tone(0, 1690, 381, 503, 0.17, 290)],
    [air(0, 1690, 1190, 2430, 1, 290), ...stream(61, 662, 1400), ...ring(141, 998, 421, 0.23)],
    1400,
  ],
  "tea-stir": [
    [...ring(0, 1215, 291), ...ring(184, 1198, 405, 0.73), air(8, 210, 1390)],
    [...ring(0, 824, 483), ...ring(85, 1647, 313, 0.37)],
  ],
  "match-strike": [
    [air(0, 125, 1100, 3910, 1, 23), air(94, 352, 2550, 517, 1, 8)],
    [...knock(0, 610, 0.47, 44), air(17, 204, 3210, 1220, 1, 45), air(153, 260, 738, 320)],
  ],
  "fire-crackle": [fire(12, 524), fire(21, 880), 1800],
  "flame-pat": [
    [air(0, 120, 1900, 412), tone(0, 110, 312, 125, 0.51), air(63, 210, 3050, 1200, 0.47)],
    [air(0, 98, 1080, 461), air(96, 148, 1380, 370), ...knock(104, 233, 0.58)],
  ],
  "photo-straighten": [
    [reed(0, 118, 533, 614, 0.48), ...knock(93, 426)],
    [air(0, 144, 1300, 690), ...knock(92, 376), ...pluck(142, 740, 169)],
  ],
  "switch-flip": [
    [...knock(0, 829, 0.8, 42), ...knock(43, 434, 1, 71)],
    [air(0, 34, 2170, 830, 1, 1), ...knock(12, 595, 1, 64)],
  ],
  "cutlery-clink": [
    [...ring(0, 1573, 183), ...ring(44, 1196, 226), ...ring(103, 1940, 147, 0.47)],
    [air(0, 198, 2600, 1620), ...ring(24, 937, 356), ...ring(49, 1327, 271, 0.71)],
  ],
  "dish-place": [
    [...knock(0, 299), ...ring(6, 790, 331, 0.74)],
    [...ring(0, 1026, 274), ...knock(51, 399), ...ring(78, 998, 189, 0.51)],
  ],
  "book-slide": [
    [air(0, 310, 386, 1140, 1, 64), ...knock(259, 210, 0.76)],
    [air(0, 214, 1710, 421, 1, 58), air(113, 173, 1110, 344), ...knock(217, 326, 0.52)],
  ],
  "log-drop": [
    [...knock(0, 167, 1, 229), ...knock(82, 275, 0.6), ...knock(149, 225, 0.35)],
    [air(0, 170, 738, 279), ...knock(35, 315), ...knock(172, 147, 0.9, 200)],
  ],
  "toy-block": [
    [...knock(0, 529), ...knock(64, 671, 0.63)],
    [...knock(0, 364), ...knock(112, 439, 0.57), ...knock(173, 517, 0.36)],
  ],
  "heirloom-chime": [
    [...ring(0, 784, 1031), ...ring(106, 1175, 879, 0.52)],
    [...tune(94, 659, 988, 1319), ...ring(284, 830, 782)],
  ],
} satisfies Record<string, Pair>;
