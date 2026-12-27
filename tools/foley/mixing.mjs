import { spawnSync } from "node:child_process";
import { highPass, lowPass, room, soften } from "./filters.mjs";
import { rate, recording, respool } from "./tape.mjs";

const lead = 0.1;
const PIERCING_PITCH = 1500;
const frames = (seconds) => Math.round(seconds * rate);

function envelope(samples, { rise = 0.002, fall = 0.04, decay = 0 }) {
  const length = samples.length / rate;
  return samples.map((sample, index) => {
    const time = index / rate;
    const opening = Math.min(1, time / rise);
    const closing = Math.min(1, (length - time) / fall);
    return sample * Math.sin((opening * Math.PI) / 2) * Math.sin((closing * Math.PI) / 2) * Math.exp(-time * decay);
  });
}

const loudest = (samples) => samples.reduce((peak, sample) => Math.max(peak, Math.abs(sample)), 1e-6);

export function layer({ path, cut = [0], length, gain = 1, high, low, ...shape }) {
  const [start, span] = cut;
  const source = recording(path).slice(frames(start), span ? frames(start + span) : undefined);
  const natural = source.length / rate / 2 ** ((shape.semis ?? 0) / 12);
  let samples = respool(source, length ?? natural, shape);
  if (high) samples = highPass(samples, high);
  if (low) samples = lowPass(samples, low);
  const scale = gain / loudest(samples);
  return envelope(samples, shape).map((sample) => sample * scale);
}

function gather(layers, tail) {
  const pieces = layers.map((entry) => [frames(entry.at ?? 0), layer(entry)]);
  const length = Math.max(...pieces.map(([start, samples]) => start + samples.length));
  const tape = new Float32Array(length + frames(tail));
  for (const [start, samples] of pieces) {
    samples.forEach((sample, index) => (tape[start + index] += sample));
  }
  return tape;
}

function wrap(samples, period) {
  const circle = new Float32Array(frames(period));
  samples.forEach((sample, index) => (circle[index % circle.length] += sample));
  const whole = frames(period + 2 * lead);
  return Float32Array.from({ length: whole }, (_, index) => {
    return circle[(index - frames(lead) + circle.length) % circle.length];
  });
}

function loudness(quiet) {
  const piercing = highPass(quiet, PIERCING_PITCH);
  const samples = quiet.map((sample, index) => sample + piercing[index]);
  const window = frames(0.06);
  let strongest = 1e-9;
  for (let start = 0; start < samples.length; start += window) {
    const slice = samples.subarray(start, start + window);
    strongest = Math.max(strongest, slice.reduce((sum, sample) => sum + sample * sample, 0) / window);
  }
  return Math.sqrt(strongest);
}

function level(samples, target) {
  const scale = Math.min(target / loudness(samples), 1.6 / loudest(samples));
  return soften(
    samples.map((sample) => sample * scale),
    0.8,
  );
}

function trimmed(samples) {
  let end = samples.length;
  while (end > 1 && Math.abs(samples[end - 1]) < 0.0012) end--;
  const kept = samples.slice(0, end);
  const fade = Math.min(end, frames(0.02));
  for (let index = 0; index < fade; index++) kept[end - 1 - index] *= index / fade;
  return kept;
}

export function mix({ layers, loop = 0, echo = 0.12, loud }) {
  const dry = gather(layers, loop ? 0 : echo * 4);
  const wet = highPass(room(dry, echo), 45);
  return loop ? level(wrap(wet, loop), loud) : trimmed(level(wet, loud));
}

export function encode(samples, path) {
  const input = ["-v", "error", "-y", "-f", "f32le", "-ar", String(rate), "-ac", "1", "-i", "-"];
  const output = ["-map_metadata", "-1", "-c:a", "libmp3lame", "-q:a", "4", path];
  const result = spawnSync("ffmpeg", [...input, ...output], { input: Buffer.from(samples.buffer) });
  if (result.status !== 0) throw new Error(path + ": " + result.stderr);
}
