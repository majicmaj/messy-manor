import { note, prop } from "../shelf.mjs";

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

export const house = {
  "step-wood": [
    { layers: [prop("shoe", { semis: 3 }), prop("tick", { gain: 0.35, semis: -2, length: 0.07 })], loud: 0.13 },
    { layers: [prop("heel", { semis: 5 }), prop("tock", { gain: 0.4, semis: -7, length: 0.09 })], loud: 0.13 },
  ],
  "step-carpet": [
    {
      layers: [prop("rug", { semis: 2, low: 2600 }), prop("lowDrum", { gain: 0.3, length: 0.09, low: 500 })],
      loud: 0.1,
    },
    { layers: [prop("carpet", { semis: 4, low: 2200 }), prop("pat", { gain: 0.3, semis: -5, low: 900 })], loud: 0.1 },
  ],
  "step-grass": [
    { layers: [prop("grass", { semis: 2, high: 400 }), prop("rug", { gain: 0.3, low: 900 })], loud: 0.11 },
    { layers: [prop("leaf", { semis: 1, high: 300 }), prop("carpet", { gain: 0.35, low: 800 })], loud: 0.11 },
  ],
  door: [
    {
      layers: [
        prop("creak", {
          semis: 4,
          bend: [
            [0, -3],
            [0.7, 4],
          ],
          length: 0.72,
        }),
        prop("latch", { at: 0.7 }),
        prop("lowDrum", { at: 0.74, gain: 0.5, semis: -4, length: 0.2 }),
      ],
      loud: 0.19,
    },
    {
      layers: [
        prop("hinge", {
          semis: 7,
          bend: [
            [0, 0],
            [0.25, 5],
            [0.55, -2],
          ],
          length: 0.6,
          gain: 0.8,
        }),
        prop("doorShut", { at: 0.56, semis: 2 }),
        prop("tock", { at: 0.6, gain: 0.35, semis: -5 }),
      ],
      loud: 0.19,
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
      loud: 0.2,
    },
    {
      layers: [
        prop("drawer", { semis: 6, length: 0.32, gain: 0.8 }),
        ...scurry,
        prop("doorShut", { at: 0.6, semis: 5, gain: 0.9 }),
      ],
      loud: 0.2,
    },
  ],
  vacuum: [
    {
      layers: [
        prop("hoover", { semis: 4, wobble: [1.25, 0.8], length: 1.9, rise: 0.3, fall: 0.3 }),
        note("bassoon", "G3", { at: 0.02, length: 0.4, gain: 0.05 }),
      ],
      loop: 1.6,
      loud: 0.13,
      echo: 0,
    },
    {
      layers: [
        prop("carpetCleaner", { semis: 7, wobble: [1.25, 1.6], length: 1.9, rise: 0.3, fall: 0.3 }),
        prop("spoon", { at: 0.5, gain: 0.12, semis: 4 }),
        prop("click", { at: 1.12, gain: 0.16, semis: -3 }),
      ],
      loop: 1.6,
      loud: 0.13,
      echo: 0,
    },
  ],
  mower: [
    {
      layers: [prop("motorMower", { semis: 5, wobble: [1, 0.7], length: 2.3, rise: 0.3, fall: 0.3 })],
      loop: 2,
      loud: 0.14,
      echo: 0,
    },
    {
      layers: [prop("idleMower", { semis: 3, wobble: [1.5, 0.9], length: 2.3, rise: 0.3, fall: 0.3 })],
      loop: 2,
      loud: 0.14,
      echo: 0,
    },
  ],
};
