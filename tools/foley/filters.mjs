const rate = 44100;

function biquad(samples, [ahead, middle, behind], [scale, first, second]) {
  const output = new Float32Array(samples.length);
  let [older, old, late, last] = [0, 0, 0, 0];
  for (let index = 0; index < samples.length; index++) {
    const now = samples[index];
    const sum = ahead * now + middle * old + behind * older - first * last - second * late;
    [older, old, late, last] = [old, now, last, sum / scale];
    output[index] = last;
  }
  return output;
}

function pass(samples, frequency, isHigh) {
  const angle = (2 * Math.PI * Math.min(frequency, rate * 0.49)) / rate;
  const cosine = Math.cos(angle);
  const width = Math.sin(angle) / Math.SQRT2;
  const edge = isHigh ? (1 + cosine) / 2 : (1 - cosine) / 2;
  const middle = isHigh ? -2 * edge : 2 * edge;
  return biquad(samples, [edge, middle, edge], [1 + width, -2 * cosine, 1 - width]);
}

export const lowPass = (samples, frequency) => pass(samples, frequency, false);
export const highPass = (samples, frequency) => pass(samples, frequency, true);

function comb(samples, delay, feedback) {
  const output = Float32Array.from(samples);
  for (let index = delay; index < output.length; index++) output[index] += output[index - delay] * feedback;
  return output;
}

function diffuse(samples, delay) {
  const output = new Float32Array(samples.length);
  for (let index = 0; index < samples.length; index++) {
    const echo = index < delay ? 0 : samples[index - delay] + output[index - delay] * 0.6;
    output[index] = echo - samples[index] * 0.6;
  }
  return output;
}

export function room(samples, amount) {
  if (!amount) return samples;
  const delays = [1116, 1277, 1422, 1617];
  const echoes = delays.map((delay) => comb(lowPass(samples, 5200), delay, 0.74));
  const sum = samples.map((_, index) => echoes.reduce((total, echo) => total + echo[index], 0) / 4);
  const wet = highPass(diffuse(diffuse(sum, 556), 225), 180);
  return samples.map((sample, index) => sample + wet[index] * amount);
}

export function soften(samples, peak) {
  return samples.map((sample) => peak * Math.tanh(sample / peak));
}
