import { note, prop, tune } from "../shelf.mjs";

export const night = {
  "lights-out": [
    {
      layers: [
        prop("toggle", { semis: -4, length: 0.3 }),
        note("clarinet", "G4", {
          at: 0.1,
          length: 0.95,
          bend: [
            [0, 0],
            [0.9, -22],
          ],
          wobble: [7, 0.4],
          gain: 0.55,
        }),
        prop("lowDrum", { at: 1.02, semis: -6, gain: 0.8, length: 0.3 }),
      ],
      loud: 0.2,
    },
    {
      layers: [
        prop("click", { semis: -5 }),
        prop("fanStop", {
          at: 0.06,
          semis: 6,
          bend: [
            [0, 4],
            [1, -12],
          ],
          length: 1.1,
          gain: 0.8,
        }),
        note("tuba", "F2", { at: 1.02, length: 0.4, gain: 0.6 }),
      ],
      loud: 0.2,
    },
  ],
  "lights-on": [
    {
      layers: [
        prop("toggle", { semis: 2, length: 0.2 }),
        ...tune("glock", "C6 E6 G6 C7", 0.05, { at: 0.08, gain: 0.5, length: 0.6 }),
      ],
      loud: 0.18,
    },
    {
      layers: [prop("click"), ...tune("harp", "C4 E4 G4 C5 E5 G5 C6", 0.04, { at: 0.05, gain: 0.6, length: 0.8 })],
      loud: 0.18,
    },
  ],
  ghost: [
    {
      layers: [
        note("flute", "A4", {
          length: 1.7,
          bend: [
            [0, 0],
            [0.45, 7],
            [0.9, 7],
            [1.6, -3],
          ],
          wobble: [5.5, 0.7],
          rise: 0.15,
          fall: 0.5,
        }),
        note("flute", "E5", {
          at: 0.3,
          length: 1.5,
          bend: [
            [0, 0],
            [0.4, 5],
            [1.4, -6],
          ],
          gain: 0.25,
          rise: 0.3,
          fall: 0.5,
        }),
      ],
      echo: 0.5,
      loud: 0.16,
    },
    {
      layers: [
        prop("moan", { semis: 5, length: 1.6, wobble: [5, 0.8], rise: 0.1, fall: 0.5 }),
        prop("flexatoneLong", { gain: 0.2, length: 1.4, fall: 0.5 }),
      ],
      echo: 0.5,
      loud: 0.16,
    },
  ],
  wail: [
    {
      layers: [
        prop("moan", { semis: 8, length: 1.9, wobble: [6, 1.2], rise: 0.05, fall: 0.7 }),
        note("flute", "D5", {
          length: 1.8,
          bend: [
            [0, 0],
            [0.35, 9],
            [0.8, 8],
            [1.7, -7],
          ],
          wobble: [7, 1.2],
          gain: 0.7,
          rise: 0.05,
          fall: 0.6,
        }),
        prop("bowedCymbal", { gain: 0.35, length: 1.6, fall: 0.6 }),
      ],
      echo: 0.6,
      loud: 0.24,
    },
    {
      layers: [
        prop("shriek", { semis: -3, length: 1.3, wobble: [7, 1], fall: 0.6 }),
        prop("moan", { semis: 3, at: 0.1, gain: 0.7, length: 1.8, wobble: [5, 1], fall: 0.6 }),
      ],
      echo: 0.6,
      loud: 0.24,
    },
  ],
};
