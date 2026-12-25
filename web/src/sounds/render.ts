import { recipe, type Cue, type Take } from "./catalog.ts";
import type { Layer } from "./voices.ts";

const rate = 24000;
const frames = (milliseconds: number) => Math.round((milliseconds * rate) / 1000);

function rustle(context: OfflineAudioContext, length: number, initial: number) {
  let seed = initial;
  const buffer = context.createBuffer(1, frames(length), rate);
  const samples = buffer.getChannelData(0);
  for (let index = 0; index < samples.length; index++) {
    seed = (seed * 16807) % 2147483647;
    samples[index] = seed / 1073741824 - 1;
  }
  const source = context.createBufferSource();
  source.buffer = buffer;
  const filter = context.createBiquadFilter();
  filter.type = "bandpass";
  filter.Q.value = 0.84;
  source.connect(filter);
  return { source, output: filter };
}
function voice(context: OfflineAudioContext, layer: Layer, index: number) {
  const [kind, , length] = layer;
  if (kind === "noise") return rustle(context, length, index + 277);
  const source = context.createOscillator();
  source.type = kind === "reed" ? "triangle" : "sine";
  return { source, output: source };
}
function schedule(context: OfflineAudioContext, layer: Layer, index: number, period: number, bus: AudioNode) {
  const [, at, length, from, to, level, attack] = layer;
  const start = at / 1000;
  const end = start + length / 1000;
  const { source, output } = voice(context, layer, index);
  output.frequency.setValueAtTime(from, start);
  output.frequency.exponentialRampToValueAtTime(to, end);
  const volume = context.createGain();
  const envelope = volume.gain;
  envelope.setValueAtTime(0, start);
  envelope.linearRampToValueAtTime(level, start + attack / 1000);
  if (period && length > period) {
    envelope.setValueAtTime(level, start + period / 1000);
  } else {
    envelope.exponentialRampToValueAtTime(level * 0.012, end - 0.002);
  }
  envelope.linearRampToValueAtTime(0, end);
  output.connect(volume).connect(bus);
  source.start(start);
  source.stop(end);
}
function wrap(buffer: AudioBuffer, period: number) {
  if (!period) return buffer;
  const loop = new AudioBuffer({ length: frames(period), numberOfChannels: 1, sampleRate: rate });
  const output = loop.getChannelData(0);
  buffer.getChannelData(0).forEach((sample, index) => {
    const frame = index % output.length;
    output[frame] = (output[frame] ?? 0) + sample;
  });
  return loop;
}
function strongest(samples: Float32Array) {
  const window = frames(75);
  let energy = 0;
  let peak = 0;
  samples.forEach((sample, index) => {
    energy += sample ** 2 - (samples[index - window] ?? 0) ** 2;
    peak = Math.max(peak, energy);
  });
  return Math.sqrt(peak / window);
}
function normalize(buffer: AudioBuffer, target: number) {
  const samples = buffer.getChannelData(0);
  const gain = target / strongest(samples);
  samples.forEach((sample, index) => {
    samples[index] = 0.86 * Math.tanh((sample * gain) / 0.86);
  });
  return buffer;
}
function targetLevel(cue: Cue, period: number) {
  if (cue.startsWith("step-")) return 0.054;
  if (period) return 0.076;
  return 0.139;
}
export async function render(cue: Cue, take: Take) {
  const [first, second, period = 0] = recipe(cue);
  const layers = take === "A" ? first : second;
  const duration = Math.max(period, ...layers.map(([, at, length]) => at + length));
  const context = new OfflineAudioContext(1, frames(duration), rate);
  const warmth = context.createBiquadFilter();
  warmth.frequency.value = 4300;
  warmth.Q.value = -3;
  warmth.connect(context.destination);
  const seed = take === "A" ? 0 : 7919;
  layers.forEach((layer, index) => schedule(context, layer, seed + index, period, warmth));
  return normalize(wrap(await context.startRendering(), period), targetLevel(cue, period));
}
