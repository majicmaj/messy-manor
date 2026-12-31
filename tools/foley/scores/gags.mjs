import { note, prop } from "../shelf.mjs";

const slide = (from, to, seconds) => [
  [0, from],
  [seconds, to],
];

export const gags = {
  bonk: [
    {
      layers: [
        prop("lowLog", { semis: 3, length: 0.35 }),
        prop("squeezeToy", { at: 0.03, semis: 5, gain: 0.9, bend: slide(4, -5, 0.35) }),
        prop("twang", { at: 0.1, semis: 7, gain: 0.45, length: 0.5, wobble: [11, 2] }),
      ],
    },
    { layers: [prop("skillet", { semis: 5, length: 0.6, decay: 4 }), prop("squeak", { at: 0.08, semis: -4 })] },
  ],
  chomp: [
    {
      layers: [
        prop("swoop", { semis: -4, gain: 0.5 }),
        prop("bite", { at: 0.1, semis: -4 }),
        prop("woodHit", { at: 0.1, semis: -5, gain: 0.7 }),
        prop("gulp", { at: 0.42, semis: -6, length: 0.55, gain: 0.9 }),
      ],
    },
    { layers: [prop("chomp", { semis: -5 }), prop("gulp", { at: 0.35, semis: -3 })] },
  ],
  burp: [
    { layers: [prop("burp", { semis: -5, length: 1.5, bend: slide(2, -4, 1.3), fall: 0.2 })], echo: 0.2 },
    { layers: [prop("belch", { semis: -4, length: 1 })], echo: 0.2 },
  ],
  poop: [
    {
      layers: [
        prop("fart", { semis: 3, length: 0.95, bend: slide(-3, 6, 0.6) }),
        prop("pop", { at: 0.14, gain: 0.6 }),
        prop("plop", { at: 0.62, semis: -4, gain: 0.9 }),
        ...["C5", "G4", "E5", "C6"].map((name, step) => {
          return note("xylo", name, { at: 0.72 + step * 0.08, length: 0.25, gain: 0.55 });
        }),
      ],
    },
    { layers: [prop("parp", { semis: -2 }), prop("plop", { at: 1.1 }), prop("cork", { at: 1.2, gain: 0.5 })] },
  ],
  karate: [
    {
      layers: [
        prop("battleCry", { semis: 9, length: 0.8, bend: slide(-5, 4, 0.5), fall: 0.15 }),
        prop("punch", { at: 0.42, semis: 2, gain: 0.8 }),
        prop("swoop", { at: 0.5, semis: 5, gain: 0.8 }),
        prop("slapstick", { at: 0.58 }),
        prop("gong", { at: 0.62, semis: 5, gain: 0.4, length: 1.1, fall: 0.6 }),
      ],
    },
    { layers: [prop("grunt", { semis: 8 }), prop("swish", { at: 0.4 }), prop("softSlapstick", { at: 0.5 })] },
  ],
  splat: [
    {
      layers: [
        prop("cork", { semis: 3, gain: 0.7 }),
        prop("splat", { at: 0.12, semis: -3 }),
        prop("squeezeToy", { at: 0.3, semis: -3, gain: 0.5, bend: slide(2, -9, 0.45) }),
      ],
    },
    { layers: [prop("splat", { semis: 2 }), prop("squeal", { at: 0.16, gain: 0.4 })] },
  ],
  flush: [
    {
      layers: [
        prop("flush", { length: 2.1, fall: 0.5 }),
        note("flute", "C6", { at: 0.15, length: 1.7, bend: slide(0, -26, 1.7), wobble: [9, 1.4], gain: 0.4 }),
        prop("bubbles", { at: 1.55, semis: -5, gain: 0.7 }),
      ],
    },
    { layers: [prop("cistern", { length: 2.2, fall: 0.5 }), prop("bubbles", { at: 1.6, semis: -3, gain: 0.7 })] },
  ],
};
