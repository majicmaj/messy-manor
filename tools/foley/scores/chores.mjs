import { note, prop, tune } from "../shelf.mjs";

const strokes = (name, times, shape) => {
  return times.map((at, index) =>
    prop(name, { at, semis: index % 2 ? 5 : 2, rise: 0.05, fall: 0.12, length: 0.3, ...shape }),
  );
};
const beats = [0, 0.4, 0.8, 1.2];

export const chores = {
  "pick-up": [
    { layers: [prop("pop", { semis: -4, low: 1500 }), prop("pat", { gain: 0.5, low: 900 })], echo: 0 },
    { layers: [prop("cork", { semis: -2, length: 0.2, low: 1600 })], echo: 0 },
  ],
  "put-down": [
    { layers: [prop("thump", { semis: -1, length: 0.2, low: 900, rise: 0.006 })], echo: 0 },
    { layers: [prop("woodHit", { semis: -4, low: 1100 })], echo: 0 },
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
    },
  ],
  "chore-done": [
    {
      layers: [
        ...tune("xylo", "C5 E5 G5 C6", 0.075, { gain: 0.7, length: 0.4 }),
        ...tune("pizz", "C4 - G4 C5", 0.075, { gain: 0.5 }),
        prop("triangle", { at: 0.225, gain: 0.35, length: 0.9 }),
      ],
    },
    {
      layers: [
        ...tune("glock", "G5 C6 E6 G6", 0.08, { gain: 0.6, length: 0.7 }),
        prop("pop", { at: 0.32, semis: 9, gain: 0.5 }),
        ...tune("harp", "C5 E5 G5", 0.08, { gain: 0.5, length: 0.6 }),
      ],
    },
  ],
  "cloth-fold": [
    {
      layers: [prop("clothes", { semis: 5, length: 0.28 }), prop("pat", { at: 0.22, semis: -4, gain: 0.7 })],
    },
    {
      layers: [
        prop("swish", { semis: -3, gain: 0.6 }),
        prop("sack", { semis: 8, length: 0.3 }),
        prop("rug", { at: 0.22, length: 0.2 }),
      ],
    },
  ],
  "laundry-drop": [
    {
      layers: [
        prop("clothes", { semis: 3, length: 0.4, gain: 0.8 }),
        prop("thump", { at: 0.24, semis: -1, low: 1800 }),
      ],
    },
    {
      layers: [
        prop("swoop", { semis: -2, gain: 0.5 }),
        prop("sack", { at: 0.12, semis: 5, length: 0.35 }),
        prop("thud", { at: 0.2, semis: 5, gain: 0.7, length: 0.3 }),
      ],
    },
  ],
  scrub: [
    {
      layers: [...strokes("brush", beats, { low: 2200 })],
      loop: 1.6,
      echo: 0,
    },
    {
      layers: [
        ...strokes("bristles", beats, { gain: 0.6, high: 700 }),
        prop("bubbles", { semis: 9, length: 1.1, gain: 0.3, at: 0.1, rise: 0.1, fall: 0.2 }),
      ],
      loop: 1.6,
      echo: 0,
    },
  ],
  dust: [
    { layers: [prop("duster", { semis: 4, length: 1.9, rise: 0.3, fall: 0.3 })], loop: 1.6, echo: 0 },
    { layers: [prop("wipe", { semis: 2, length: 1.9, rise: 0.3, fall: 0.3 })], loop: 1.6, echo: 0 },
  ],
};
