import { note, prop, tune } from "../shelf.mjs";

export const parlour = {
  "piano-note": [
    { layers: [note("piano", "C4", { length: 1.1, fall: 0.6 })], loud: 0.19, echo: 0.2 },
    {
      layers: [note("piano", "C4", { length: 0.9, fall: 0.5 }), note("glock", "C6", { gain: 0.3, length: 0.7 })],
      loud: 0.19,
      echo: 0.2,
    },
  ],
  "clock-strike": [
    {
      layers: [prop("shipBell", { semis: -5, length: 1.5, fall: 0.9 }), prop("tock", { semis: -4, gain: 0.6 })],
      loud: 0.18,
      echo: 0.35,
    },
    {
      layers: [...tune("glock", "G5 C5", 0.16, { length: 1, fall: 0.5 }), prop("gong", { gain: 0.3, length: 1.2 })],
      loud: 0.18,
      echo: 0.35,
    },
  ],
  "clock-tick": [
    {
      layers: [prop("tick", { gain: 0.8, length: 0.15 }), prop("tock", { at: 0.9, semis: -3, length: 0.18 })],
      loop: 1.8,
      loud: 0.09,
      echo: 0,
    },
    {
      layers: [prop("click", { semis: 4 }), prop("woodHit", { at: 0.9, semis: 5, length: 0.15 })],
      loop: 1.8,
      loud: 0.09,
      echo: 0,
    },
  ],
};
