import { note, prop } from "../shelf.mjs";

const chord = (instrument, names, shape) => names.split(" ").map((name) => note(instrument, name, shape));
const ding = (at) => prop("shipBell", { at, semis: 5, length: 0.55, gain: 0.9 });

export const drama = {
  strike: [
    {
      layers: [
        prop("swoop", { semis: 3, gain: 0.7 }),
        prop("slapstick", { at: 0.17 }),
        prop("skillet", { at: 0.18, semis: 3, length: 1.1, gain: 0.9, decay: 2 }),
        prop("flexatone", { at: 0.3, gain: 0.35, length: 0.8 }),
      ],
      loud: 0.26,
    },
    {
      layers: [
        prop("swish", { semis: -2, gain: 0.7 }),
        prop("pan", { at: 0.16, semis: -2, length: 0.6 }),
        prop("splat", { at: 0.17, gain: 0.5 }),
        prop("tweets", { at: 0.55, gain: 0.3, semis: 5, length: 0.9 }),
        prop("tweets", { at: 0.95, gain: 0.25, semis: 7, length: 0.6 }),
      ],
      loud: 0.26,
    },
  ],
  "body-found": [
    {
      layers: [
        prop("gasp", { semis: 4, gain: 0.7 }),
        ...[0.42, 0.66].flatMap((at) =>
          chord("trombone", "D3 F3 A3", { at, length: 0.2, gain: 0.45 }).concat(
            prop("timpani", { at, gain: 0.6, length: 0.3 }),
          ),
        ),
        ...chord("tremolo", "B4 D5 F5 G#5", { at: 0.92, length: 1.3, gain: 0.3, fall: 0.5 }),
        ...chord("trombone", "G#2 D3 F3 B3", { at: 0.92, length: 1.3, gain: 0.5, wobble: [6, 0.35], fall: 0.5 }),
        prop("highTimpani", { at: 0.92, length: 1.2, gain: 0.8 }),
        prop("cymbalClash", { at: 0.92, length: 1.2, gain: 0.4, decay: 2 }),
      ],
      loud: 0.26,
    },
    {
      layers: [
        prop("shriek", { semis: 5, length: 0.85, gain: 0.8, fall: 0.2 }),
        ...chord("piano", "C3 F#3 A3 C4", { at: 0.72, length: 1.5, gain: 0.5, fall: 0.6 }),
        prop("vibraslap", { at: 0.72, length: 1.4, gain: 0.55 }),
        prop("bassDrum", { at: 0.72, length: 0.8, gain: 0.8 }),
      ],
      loud: 0.26,
    },
  ],
  "meeting-bell": [
    { layers: [prop("copperBell", { length: 2, fall: 0.6 })], loud: 0.24, echo: 0.2 },
    { layers: [0, 0.17, 0.34, 0.51, 0.68, 0.85].map(ding), loud: 0.24, echo: 0.2 },
  ],
  vote: [
    {
      layers: [
        prop("ruler", { semis: 12, gain: 0.2, length: 0.08 }),
        prop("thump", { at: 0.05, semis: 4, length: 0.25 }),
        prop("doorShut", { at: 0.05, gain: 0.5, semis: 4, length: 0.2 }),
      ],
      loud: 0.19,
    },
    {
      layers: [
        prop("squeak", { semis: -3, gain: 0.45, length: 0.12 }),
        prop("doorShut", { at: 0.1, semis: 7, length: 0.25 }),
        prop("triangle", { at: 0.12, gain: 0.25, length: 0.6 }),
      ],
      loud: 0.19,
    },
  ],
  ejected: [
    {
      layers: [
        note("flute", "C6", {
          length: 1.15,
          bend: [
            [0, 0],
            [0.12, 2],
            [1.15, -26],
          ],
          wobble: [7, 0.4],
          gain: 0.7,
        }),
        prop("crockery", { at: 1.2, length: 1.1, gain: 0.9, semis: 2 }),
        prop("bassDrum", { at: 1.2, length: 0.4, gain: 0.7 }),
        prop("cowbell", { at: 1.62, gain: 0.35, length: 0.4 }),
      ],
      loud: 0.23,
    },
    {
      layers: [
        prop("shriek", {
          semis: 6,
          bend: [
            [0, 2],
            [1, -14],
          ],
          length: 1,
          gain: 0.8,
          low: 3000,
          fall: 0.35,
        }),
        prop("thud", { at: 1.02, semis: 3 }),
        prop("splat", { at: 1.03, semis: -2, gain: 0.8 }),
        prop("twang", { at: 1.2, semis: 5, gain: 0.6, wobble: [9, 2] }),
      ],
      loud: 0.23,
    },
  ],
  "fire-alarm": [
    { layers: [prop("oldAlarm", { length: 1.5, rise: 0.3, fall: 0.3, semis: -2 })], loop: 1.2, loud: 0.17, echo: 0 },
    {
      layers: [0, 0.6].map((at) => prop("schoolBell", { at, length: 0.5, rise: 0.01, fall: 0.08, semis: -4 })),
      loop: 1.2,
      loud: 0.17,
      echo: 0,
    },
  ],
};
