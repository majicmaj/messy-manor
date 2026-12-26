import { note, prop, tune } from "../shelf.mjs";

const zip = (name, from, to, shape) =>
  note("flute", name, {
    length: 0.24,
    bend: [
      [0, from],
      [0.2, to],
    ],
    gain: 0.55,
    rise: 0.015,
    ...shape,
  });
const strokes = (name, times, shape) => {
  return times.map((at, index) =>
    prop(name, { at, semis: index % 2 ? 5 : 2, rise: 0.05, fall: 0.12, length: 0.3, ...shape }),
  );
};
const beats = [0, 0.4, 0.8, 1.2];

export const chores = {
  "pick-up": [
    { layers: [zip("C5", 0, 9), prop("pop", { at: 0.17, semis: 7, gain: 0.8 })], loud: 0.17 },
    {
      layers: [prop("cork", { semis: 5, length: 0.2 }), ...tune("pizz", "G4 C5", 0.07, { at: 0.05, gain: 0.7 })],
      loud: 0.17,
    },
  ],
  "put-down": [
    { layers: [zip("G5", 0, -10), prop("thump", { at: 0.2, semis: 5, length: 0.2 })], loud: 0.17 },
    { layers: [prop("woodHit", { semis: 3 }), ...tune("pizz", "C5 G4", 0.07, { at: 0.02, gain: 0.6 })], loud: 0.17 },
  ],
  wrong: [
    {
      layers: [
        note("mutedTrumpet", "D#4", {
          length: 0.24,
          bend: [
            [0, -1],
            [0.08, 0],
            [0.24, -1],
          ],
          gain: 0.8,
        }),
        note("mutedTrumpet", "D4", {
          at: 0.27,
          length: 0.5,
          bend: [
            [0, 0],
            [0.5, -3],
          ],
          wobble: [7, 0.7],
          gain: 0.8,
        }),
      ],
      loud: 0.17,
    },
    {
      layers: [
        note("trombone", "A#3", { length: 0.22 }),
        note("trombone", "A3", {
          at: 0.25,
          length: 0.6,
          bend: [
            [0, 0],
            [0.6, -4],
          ],
          wobble: [6, 0.8],
          fall: 0.2,
        }),
        prop("elastic", {
          at: 0.62,
          bend: [
            [0, 3],
            [0.4, -9],
          ],
          wobble: [13, 2],
          length: 0.45,
          gain: 0.3,
        }),
      ],
      loud: 0.17,
    },
  ],
  "chore-done": [
    {
      layers: [
        ...tune("xylo", "C5 E5 G5 C6", 0.075, { gain: 0.7, length: 0.4 }),
        ...tune("pizz", "C4 - G4 C5", 0.075, { gain: 0.5 }),
        prop("triangle", { at: 0.225, gain: 0.35, length: 0.9 }),
      ],
      loud: 0.2,
    },
    {
      layers: [
        ...tune("glock", "G5 C6 E6 G6", 0.08, { gain: 0.6, length: 0.7 }),
        prop("pop", { at: 0.32, semis: 9, gain: 0.5 }),
        ...tune("harp", "C5 E5 G5", 0.08, { gain: 0.5, length: 0.6 }),
      ],
      loud: 0.2,
    },
  ],
  "cloth-fold": [
    {
      layers: [prop("clothes", { semis: 5, length: 0.28 }), prop("pat", { at: 0.22, semis: -4, gain: 0.7 })],
      loud: 0.15,
    },
    {
      layers: [
        prop("swish", { semis: -3, gain: 0.6 }),
        prop("sack", { semis: 8, length: 0.3 }),
        prop("rug", { at: 0.22, length: 0.2 }),
      ],
      loud: 0.15,
    },
  ],
  "laundry-drop": [
    {
      layers: [
        prop("clothes", { semis: 3, length: 0.4, gain: 0.8 }),
        prop("thump", { at: 0.24, semis: -1, low: 1800 }),
      ],
      loud: 0.17,
    },
    {
      layers: [
        prop("swoop", { semis: -2, gain: 0.5 }),
        prop("sack", { at: 0.12, semis: 5, length: 0.35 }),
        prop("thud", { at: 0.2, semis: 5, gain: 0.7, length: 0.3 }),
      ],
      loud: 0.17,
    },
  ],
  scrub: [
    {
      layers: [
        ...strokes("brush", beats, { gain: 0.6 }),
        prop("squeak", { at: 0.42, gain: 0.3, semis: -2 }),
        prop("squeak", { at: 1.22, gain: 0.3, semis: 1 }),
      ],
      loop: 1.6,
      loud: 0.13,
      echo: 0,
    },
    {
      layers: [
        ...strokes("bristles", beats, { gain: 0.6, high: 700 }),
        prop("bubbles", { semis: 9, length: 1.1, gain: 0.3, at: 0.1, rise: 0.1, fall: 0.2 }),
      ],
      loop: 1.6,
      loud: 0.13,
      echo: 0,
    },
  ],
  dust: [
    { layers: [prop("duster", { semis: 4, length: 1.9, rise: 0.3, fall: 0.3 })], loop: 1.6, loud: 0.1, echo: 0 },
    { layers: [prop("wipe", { semis: 2, length: 1.9, rise: 0.3, fall: 0.3 })], loop: 1.6, loud: 0.1, echo: 0 },
  ],
};
