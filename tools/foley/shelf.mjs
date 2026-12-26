import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { heldOut, instruments, props, stage } from "./props.mjs";

const cache = join(homedir(), ".cache/messy-manor-foley");
const clipHost = "https://huggingface.co/datasets/Fhrozen/FSD50k/resolve/main/clips/";
const orchestraHost = "https://raw.githubusercontent.com/sgossner/VSCO-2-CE/master/";
function midi(name, base) {
  const [, letter, sharp, octave] = /^([A-G])(#?)(\d)$/.exec(name);
  const step = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[letter];
  return step + sharp.length + 12 * (Number(octave) + base);
}

function urlOf(file) {
  if (!file.startsWith("clips/")) return orchestraHost + encodeURIComponent(file.slice(9)).replaceAll("%2F", "/");
  const name = file.slice(6);
  return clipHost + (heldOut.has(name.slice(0, -4)) ? "eval/" : "dev/") + name;
}

export async function collect(file) {
  const path = join(cache, file);
  if (existsSync(path)) return path;
  const response = await fetch(urlOf(file));
  if (!response.ok) throw new Error(response.status + " " + file);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, Buffer.from(await response.arrayBuffer()));
  return path;
}

export function prop(name, shape = {}) {
  if (stage[name]) return { file: "vsco/wav/" + stage[name], ...shape };
  const [clip, start, length] = props[name];
  const [skip = 0, span = length - skip] = shape.cut ?? [];
  return { file: "clips/" + clip + ".wav", ...shape, cut: [start + skip, span] };
}

export function note(instrument, name, shape = {}) {
  const [template, names, base] = instruments[instrument];
  const wanted = midi(name, 1);
  const distance = (candidate) => Math.abs(midi(candidate, base) - wanted);
  const nearest = names.split(" ").reduce((best, next) => (distance(next) < distance(best) ? next : best));
  const semis = wanted - midi(nearest, base) + (shape.semis ?? 0);
  return { file: "vsco/wav/" + template.replace("*", nearest), fall: 0.08, ...shape, semis };
}

export function tune(instrument, names, every, shape = {}) {
  const { at = 0, ...rest } = shape;
  return names.split(" ").flatMap((name, index) => {
    return name === "-" ? [] : [note(instrument, name, { length: every * 2.2, ...rest, at: at + index * every })];
  });
}
