import { note, prop, tune } from "../shelf.mjs";

export const tidying = {
  "photo-straighten": [
    {
      layers: [
        prop("frame", { semis: 4, length: 0.3 }),
        prop("tock", { at: 0.27, gain: 0.8 }),
        prop("latch", { at: 0.27, semis: 5, gain: 0.5, length: 0.2 }),
      ],
      loud: 0.16,
    },
    {
      layers: [
        prop("wood", { semis: 7, length: 0.26 }),
        prop("woodHit", { at: 0.24, semis: 5 }),
        note("glock", "E6", { at: 0.27, gain: 0.25, length: 0.4 }),
      ],
      loud: 0.16,
    },
  ],
  "switch-flip": [
    {
      layers: [prop("click", { semis: -3 }), prop("tock", { at: 0.02, gain: 0.7, semis: 3, length: 0.1 })],
      loud: 0.16,
    },
    {
      layers: [prop("toggle", { length: 0.25 }), prop("ruler", { at: 0.05, semis: 9, gain: 0.45, length: 0.25 })],
      loud: 0.16,
    },
  ],
  "book-slide": [
    {
      layers: [
        prop("panel", { semis: 7, length: 0.24, gain: 0.7 }),
        prop("woodHit", { at: 0.22, semis: -2 }),
        prop("thump", { at: 0.22, gain: 0.5, length: 0.2 }),
      ],
      loud: 0.16,
    },
    {
      layers: [
        prop("pages", { semis: -2, length: 0.25, gain: 0.6 }),
        prop("thud", { at: 0.2, semis: 9, length: 0.25 }),
        prop("tick", { at: 0.21, gain: 0.4 }),
      ],
      loud: 0.16,
    },
  ],
  "log-drop": [
    {
      layers: [
        prop("logSplit", { semis: -1 }),
        prop("lowLog", { gain: 0.6, length: 0.3 }),
        prop("highLog", { at: 0.15, gain: 0.4, semis: 2, length: 0.2 }),
      ],
      loud: 0.19,
    },
    {
      layers: [0, 0.16, 0.27, 0.34].map((at, index) =>
        prop("woodHit", { at, semis: -3 + index * 2, gain: 1 / (index + 1) }),
      ),
      loud: 0.19,
    },
  ],
  "toy-block": [
    {
      layers: [
        prop("woodHit", { semis: 9, length: 0.12 }),
        prop("tock", { at: 0.09, semis: 4, gain: 0.8, length: 0.15 }),
      ],
      loud: 0.16,
    },
    {
      layers: [prop("blocks", { semis: 2, length: 0.2 }), prop("highLog", { semis: 7, gain: 0.6, length: 0.18 })],
      loud: 0.16,
    },
  ],
  "heirloom-chime": [
    {
      layers: [
        ...tune("glock", "E6 G6 C7 G6", 0.13, { gain: 0.5, length: 0.9 }),
        ...tune("harp", "C5 E5 G5", 0.13, { gain: 0.35, length: 1 }),
      ],
      loud: 0.17,
      echo: 0.35,
    },
    {
      layers: [
        prop("chimesUp", { length: 1.5, fall: 0.8, gain: 0.6 }),
        note("glock", "C6", { at: 0.5, gain: 0.5, length: 0.9 }),
      ],
      loud: 0.17,
      echo: 0.35,
    },
  ],
};
