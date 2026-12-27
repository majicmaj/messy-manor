import { prop } from "../shelf.mjs";

const scurry = [0, 1, 2, 3, 4, 5, 6].map((beat) =>
  prop(beat % 2 ? "highLog" : "lowLog", { at: 0.14 + beat * 0.058, gain: 0.6, semis: 5 + beat, length: 0.12 }),
);
const drums = [0, 1, 2, 3, 4, 5, 6, 7].map((beat) =>
  prop(beat % 2 ? "highDrum" : "lowDrum", {
    at: 0.16 + beat * 0.062,
    gain: 0.45 + beat * 0.05,
    semis: 3,
    length: 0.14,
  }),
);
const sole = { semis: -3, low: 1100 };
const tread = (name, shape) => prop(name, { length: 0.16, rise: 0.012, fall: 0.09, ...shape });
const engine = (name, length, shape) => prop(name, { length, rise: 0.3, fall: 0.3, ...shape });

export const house = {
  "step-wood": [
    {
      layers: [tread("shoe", sole), tread("lowDrum", { semis: -5, gain: 0.15, low: 300 })],
      echo: 0,
    },
    {
      layers: [tread("heel", sole), tread("lowDrum", { semis: -7, gain: 0.15, low: 300 })],
      echo: 0,
    },
  ],
  "step-carpet": [
    { layers: [tread("rug", { semis: -4, low: 800 })], echo: 0 },
    { layers: [tread("carpet", { semis: -3, low: 800 })], echo: 0 },
  ],
  "step-grass": [
    { layers: [tread("grass", { semis: -3, low: 1500, gain: 0.7 }), tread("rug", { semis: -4, low: 800 })], echo: 0 },
    { layers: [tread("leaf", { semis: -4, low: 1400, gain: 0.6 }), tread("carpet", { semis: -3, low: 800 })], echo: 0 },
  ],
  door: [
    {
      layers: [
        prop("hinge", { semis: 1, length: 0.3, gain: 0.35, low: 1800, rise: 0.03 }),
        prop("doorShut", { at: 0.24, semis: -1, low: 2200 }),
      ],
    },
    {
      layers: [
        prop("creak", { semis: -2, length: 0.45, gain: 0.5, low: 1600, rise: 0.03 }),
        prop("latch", { at: 0.42, low: 2500 }),
        prop("lowDrum", { at: 0.43, gain: 0.5, semis: -4, length: 0.2 }),
      ],
    },
  ],
  "panel-crawl": [
    {
      layers: [
        prop("panel", { semis: 5, length: 0.35, gain: 0.7 }),
        ...drums,
        prop("swoop", { at: 0.62, semis: 4, gain: 0.7 }),
        prop("pop", { at: 0.78, semis: 3 }),
      ],
    },
    {
      layers: [
        prop("drawer", { semis: 6, length: 0.32, gain: 0.8 }),
        ...scurry,
        prop("doorShut", { at: 0.6, semis: 5, gain: 0.9 }),
      ],
    },
  ],
  vacuum: [
    { layers: [engine("hoover", 1.9, { semis: -1, low: 1000 })], loop: 1.6, echo: 0 },
    { layers: [engine("carpetCleaner", 1.9, { semis: 0, low: 1100 })], loop: 1.6, echo: 0 },
  ],
  mower: [
    { layers: [engine("motorMower", 2.3, { semis: -2, low: 850 })], loop: 2, echo: 0 },
    { layers: [engine("idleMower", 2.3, { semis: -1, low: 900 })], loop: 2, echo: 0 },
  ],
};
