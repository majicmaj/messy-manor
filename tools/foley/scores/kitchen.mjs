import { note, prop } from "../shelf.mjs";

const steady = { rise: 0.3, fall: 0.3, length: 2.3 };
const blips = (times, shape) => times.map((at, index) => prop("bloop", { at, semis: 2 + ((index * 5) % 7), ...shape }));
const glug = (times, shape) =>
  times.map((at, index) =>
    prop("drip", {
      at,
      semis: -9 + ((index * 3) % 5),
      bend: [
        [0, 0],
        [0.12, 5],
      ],
      ...shape,
    }),
  );

export const kitchen = {
  "egg-catch": [
    {
      layers: [prop("hen", { semis: 2, length: 0.62 }), prop("pop", { at: 0.56, semis: 5, gain: 0.6 })],
      loud: 0.18,
    },
    {
      layers: [
        prop("rug", { gain: 0.4, semis: 3, length: 0.15 }),
        prop("bantam", { at: 0.05, semis: 5, length: 0.55 }),
      ],
      loud: 0.18,
    },
  ],
  splash: [
    {
      layers: [prop("bucket", { semis: 4, length: 0.8 }), prop("bloop", { at: 0.32, semis: 3, gain: 0.7 })],
      loud: 0.19,
    },
    {
      layers: [prop("bathSplash", { semis: 6, length: 0.55, gain: 0.8 }), ...blips([0.2, 0.32, 0.41], { gain: 0.5 })],
      loud: 0.19,
    },
  ],
  "water-pour": [
    {
      layers: [
        prop("pour", { semis: 5, high: 500, ...steady, gain: 0.6 }),
        ...blips([0.2, 0.7, 1.05, 1.6], { gain: 0.35 }),
      ],
      loop: 2,
      loud: 0.12,
      echo: 0,
    },
    {
      layers: [prop("glassPour", { semis: 7, ...steady, gain: 0.8 }), ...glug([0.35, 0.95, 1.4], { gain: 0.3 })],
      loop: 2,
      loud: 0.12,
      echo: 0,
    },
  ],
  "kettle-pour": [
    {
      layers: [
        prop("drinkPour", { semis: 2, ...steady, gain: 0.8 }),
        ...glug([0.1, 0.45, 0.8, 1.15, 1.5, 1.8], { gain: 0.4 }),
      ],
      loop: 2,
      loud: 0.13,
      echo: 0,
    },
    {
      layers: [
        prop("kettle", { semis: 3, ...steady, gain: 0.7 }),
        note("flute", "E5", { length: 2.3, rise: 0.3, fall: 0.3, wobble: [5, 0.3], gain: 0.07 }),
      ],
      loop: 2,
      loud: 0.13,
      echo: 0,
    },
  ],
  "tea-stir": [
    {
      layers: [0, 0.17, 0.33, 0.52].map((at, index) => prop("spoon", { at, semis: [0, 3, 1, 5][index], gain: 0.7 })),
      loud: 0.15,
    },
    {
      layers: [prop("teacup", { semis: 3, length: 0.9 }), note("glock", "E6", { at: 0.82, length: 0.4, gain: 0.25 })],
      loud: 0.15,
    },
  ],
  "match-strike": [
    {
      layers: [prop("match", { semis: 2, length: 0.8 }), prop("spoonSwish", { at: 0.12, semis: 3, gain: 0.5 })],
      loud: 0.18,
    },
    {
      layers: [
        prop("guiro", { semis: 7, gain: 0.35, length: 0.12 }),
        prop("ignite", { at: 0.08, semis: 4, length: 0.55 }),
        note("flute", "C5", {
          at: 0.1,
          length: 0.22,
          bend: [
            [0, 0],
            [0.2, 14],
          ],
          gain: 0.25,
        }),
      ],
      loud: 0.18,
    },
  ],
  "fire-crackle": [
    { layers: [prop("hearth", { semis: 2, ...steady, length: 3.3 })], loop: 3, loud: 0.13, echo: 0 },
    { layers: [prop("bonfire", { semis: 4, ...steady, length: 3.3 })], loop: 3, loud: 0.13, echo: 0 },
  ],
  "flame-pat": [
    {
      layers: [
        prop("pat", { semis: -2 }),
        prop("lowDrum", { gain: 0.5, length: 0.12 }),
        prop("sizzle", { at: 0.06, semis: 4, gain: 0.45, length: 0.4, fall: 0.35 }),
      ],
      loud: 0.18,
    },
    {
      layers: [
        prop("slap", { semis: 1, gain: 0.8 }),
        prop("slap", { at: 0.14, semis: 4, gain: 0.8 }),
        prop("sizzle", {
          at: 0.18,
          semis: 7,
          gain: 0.5,
          length: 0.4,
          bend: [
            [0, 0],
            [0.4, -8],
          ],
          fall: 0.35,
        }),
      ],
      loud: 0.18,
    },
  ],
  "cutlery-clink": [
    { layers: [prop("forks", { semis: 2 }), prop("knives", { at: 0.08, semis: 5, gain: 0.7 })], loud: 0.15 },
    {
      layers: [
        prop("cutlery", { length: 0.35, semis: 3 }),
        prop("triangle", { at: 0.1, length: 0.5, gain: 0.25, semis: 4 }),
      ],
      loud: 0.15,
    },
  ],
  "dish-place": [
    {
      layers: [prop("dinnerPlate", { semis: 2 }), prop("saucer", { at: 0.02, semis: 3, gain: 0.6 })],
      loud: 0.16,
    },
    {
      layers: [0, 0.13, 0.22, 0.28, 0.32].map((at, index) =>
        prop("dinnerPlate", { at, cut: [0, 0.17], semis: 3 + index, gain: 0.9 / (index + 1) }),
      ),
      loud: 0.16,
    },
  ],
  tap: [
    { layers: [prop("tock", { semis: 5, length: 0.08 }), note("pizz", "G5", { gain: 0.3, length: 0.12 })], loud: 0.11 },
    { layers: [prop("drip", { semis: 3, length: 0.12 }), prop("tick", { gain: 0.4, length: 0.05 })], loud: 0.11 },
  ],
};
