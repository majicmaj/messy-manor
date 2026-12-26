import { note, prop, tune } from "../shelf.mjs";

const chord = (instrument, names, shape) => names.split(" ").map((name) => note(instrument, name, shape));

export const fanfares = {
  "win-household": [
    {
      layers: [
        ...tune("trumpet", "G4 G4 G4 C5 - G4 C5", 0.13, { gain: 0.6 }),
        ...tune("trombone", "E3 E3 E3 G3 - E3", 0.13, { gain: 0.4, length: 0.16 }),
        ...tune("xylo", "C5 E5 G5 C6 E6 G6 C7", 0.05, { at: 0.62, gain: 0.35 }),
        ...chord("trumpet", "E5 G5", { at: 0.98, gain: 0.45 }),
        prop("cymbalClash", { at: 0.98, gain: 0.4, length: 1.3, fall: 0.6 }),
        prop("timpani", { at: 0.98, gain: 0.5, length: 0.8 }),
      ],
      loud: 0.23,
    },
    {
      layers: [
        ...tune("pizz", "C4 E4 G4 C5 - G4 C5", 0.12, { gain: 0.7 }),
        ...tune("glock", "C5 E5 G5 C6 - G5 C6", 0.12, { gain: 0.35, length: 0.5 }),
        prop("cheer", { at: 0.55, length: 1.8, gain: 0.55, semis: 3, rise: 0.15, fall: 0.8 }),
        prop("tambourine", { at: 0.72, length: 0.9, gain: 0.3 }),
      ],
      loud: 0.23,
    },
  ],
  "win-murderer": [
    {
      layers: [
        ...tune("bassoon", "C4 B3 A#3 A3 G#3", 0.17, { gain: 0.6, length: 0.2 }),
        ...tune("cello", "C3 B2 A#2 A2 G#2", 0.17, { gain: 0.6 }),
        ...chord("piano", "G2 C3 D#3", { at: 0.86, length: 1.4, gain: 0.45, fall: 0.6 }),
        prop("villain", { at: 1, semis: 3, gain: 0.9 }),
      ],
      loud: 0.23,
      echo: 0.25,
    },
    {
      layers: [
        ...tune("mutedTrumpet", "D#4 D4 C#4", 0.24, { gain: 0.5, length: 0.23, wobble: [6, 0.4] }),
        note("mutedTrumpet", "C4", {
          at: 0.72,
          length: 0.8,
          gain: 0.55,
          wobble: [6, 0.6],
          bend: [
            [0, 0],
            [0.8, -2],
          ],
        }),
        prop("cackle", { at: 0.85, semis: 2, gain: 0.9 }),
        prop("gong", { at: 0.72, length: 1.8, gain: 0.35, fall: 0.8 }),
      ],
      loud: 0.23,
      echo: 0.25,
    },
  ],
  "round-start": [
    {
      layers: [
        ...tune("pizz", "C4 D#4 C4 F#4 C4 G4", 0.16, { gain: 0.65 }),
        ...tune("bass", "C2 - F#2 - C2", 0.16, { gain: 0.6, length: 0.3 }),
        ...chord("trumpet", "C4 D#4 F#4 C5", { at: 1.02, gain: 0.3, length: 0.35 }),
        prop("cymbalClash", { at: 1.02, length: 0.8, gain: 0.35, decay: 3 }),
        prop("timpani", { at: 1.02, length: 0.8, gain: 0.6 }),
      ],
      loud: 0.22,
    },
    {
      layers: [
        prop("clock", { semis: -3, length: 0.95, gain: 0.7 }),
        ...tune("xylo", "C5 B4 A#4 A4", 0.11, { at: 0.5, gain: 0.5 }),
        ...chord("piano", "C3 F#3 C4", { at: 1, length: 1.2, gain: 0.5, fall: 0.5 }),
        prop("vibraslap", { at: 1, length: 1.1, gain: 0.45 }),
      ],
      loud: 0.22,
    },
  ],
};
