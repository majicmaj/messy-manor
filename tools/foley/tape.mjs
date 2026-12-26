import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { lowPass } from "./filters.mjs";

export const rate = 44100;
const decoded = new Map();

function decode(path) {
  readFileSync(path);
  const options = ["-v", "error", "-i", path, "-ac", "1", "-ar", String(rate), "-f", "f32le", "-"];
  const result = spawnSync("ffmpeg", options, { maxBuffer: 1 << 28 });
  if (result.status !== 0) throw new Error(path + ": " + result.stderr);
  return new Float32Array(new Uint8Array(result.stdout).buffer);
}

export function recording(path) {
  const known = decoded.get(path) ?? decode(path);
  decoded.set(path, known);
  return known;
}

export function curve(points, at) {
  const next = points.findIndex(([time]) => time > at);
  if (next === 0) return points[0][1];
  if (next === -1) return points.at(-1)[1];
  const [startTime, startValue] = points[next - 1];
  const [endTime, endValue] = points[next];
  return startValue + ((endValue - startValue) * (at - startTime)) / (endTime - startTime);
}

function smooth(samples, position) {
  const index = Math.floor(position);
  const part = position - index;
  const [before, here, after, beyond] = [-1, 0, 1, 2].map((step) => samples[index + step] ?? 0);
  const slope = (after - before) / 2;
  const lift = before - 2.5 * here + 2 * after - beyond / 2;
  const twist = (beyond - before) / 2 + 1.5 * (here - after);
  return ((twist * part + lift) * part + slope) * part + here;
}

function reader({ semis = 0, bend = [[0, 0]], wobble = [0, 0] }) {
  const [speed, depth] = wobble;
  return (time) => {
    const shift = semis + curve(bend, time) + depth * Math.sin(2 * Math.PI * speed * time);
    return 2 ** (shift / 12);
  };
}

export function respool(source, length, shape) {
  const speedAt = reader(shape);
  const fastest = Math.max(1, ...Array.from({ length: 50 }, (_, step) => speedAt((step * length) / 50)));
  const safe = fastest > 1.05 ? lowPass(source, (0.45 * rate) / fastest) : source;
  const output = new Float32Array(Math.round(length * rate));
  let position = 0;
  for (let index = 0; index < output.length && position < safe.length; index++) {
    output[index] = smooth(safe, position);
    position += speedAt(index / rate);
  }
  return output;
}
