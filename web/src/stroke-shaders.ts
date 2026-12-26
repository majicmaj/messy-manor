export const strokeVertexSource = `#version 300 es
layout(location = 0) in vec2 corner;
layout(location = 1) in vec2 center;
layout(location = 2) in vec2 size;
layout(location = 3) in vec4 paint;
layout(location = 4) in vec4 shape;
uniform vec2 eye;
uniform vec2 halfView;
uniform vec2 atlasGrid;
out vec2 fromCenter;
out vec2 atlasPoint;
out vec2 place;
flat out vec2 halfSize;
flat out vec2 light;
flat out vec4 strokePaint;
flat out vec3 strokeShape;
void main() {
  fromCenter = corner * (size + shape.w * 2.5);
  halfSize = size * 0.5;
  strokePaint = paint;
  strokeShape = shape.xyw;
  vec2 cell = vec2(mod(shape.y, atlasGrid.x), floor(shape.y / atlasGrid.x));
  atlasPoint = (cell + corner + 0.5) / atlasGrid;
  mat2 turned = mat2(cos(shape.z), sin(shape.z), -sin(shape.z), cos(shape.z));
  light = vec2(0.6, 1.0) * turned;
  place = center + turned * fromCenter;
  vec2 view = (place - eye) / halfView;
  gl_Position = vec4(view.x, -view.y, 0.0, 1.0);
}`;

const patternSource = `
float line(float across, float thickness) {
  float blur = fwidth(across);
  return 1.0 - smoothstep(thickness, thickness + blur, abs(fract(across + 0.5) - 0.5));
}
float grain(vec2 cell) { return fract(sin(dot(cell, vec2(12.99, 78.23))) * 437.5); }
float checks(vec2 at) {
  float odd = mod(floor(at.x) + floor(at.y), 2.0);
  return mix(1.08, 0.82, odd) * (1.0 - 0.3 * max(line(at.x, 0.025), line(at.y, 0.025)));
}
float planks(vec2 at) {
  vec2 plank = vec2(at.x * 0.28 + floor(at.y) * 0.37, at.y);
  float seam = max(line(plank.y, 0.05), line(plank.x, 0.014));
  return (0.88 + 0.24 * grain(floor(plank))) * (1.0 - 0.45 * seam);
}
float weave(vec2 at) {
  vec2 motif = abs(fract(at * 1.1) - 0.5);
  float ring = motif.x + motif.y;
  return 1.0 + 0.2 * (1.0 - smoothstep(0.12, 0.15, ring)) - 0.17 * line(ring + 0.58, 0.05);
}
float flags(vec2 at) {
  vec2 stone = vec2(at.x * 0.6 + floor(at.y) * 0.43, at.y);
  float gap = max(line(stone.y, 0.045), line(stone.x, 0.028));
  return (0.86 + 0.28 * grain(floor(stone))) * (1.0 - 0.45 * gap);
}
float turf(vec2 at) {
  vec2 cell = floor(at * 0.9);
  vec2 blade = fract(at * 0.9) - 0.3 - 0.4 * grain(cell);
  float tuft = step(abs(abs(blade.x) - 0.08 + blade.y * 0.4), 0.035) * step(abs(blade.y), 0.12);
  return mix(0.96, 1.08, mod(floor(at.x * 0.5), 2.0)) - 0.24 * tuft;
}
vec3 papered(vec3 tone, float height) {
  if (height > 0.3) return vec3(0.46, 0.22, 0.12) * (1.0 - 0.45 * line(place.x * 1.5, 0.06));
  if (height > 0.12) return vec3(0.74, 0.42, 0.2);
  return tone * mix(0.86, 1.1, step(0.5, fract(place.x * 1.5)));
}
vec3 patterned(vec3 tone, int pattern) {
  if (pattern == 1) return tone * planks(place);
  if (pattern == 2) return tone * checks(place);
  if (pattern == 3) return tone * checks(vec2(place.x + place.y, place.x - place.y) * 0.5);
  if (pattern == 4) return tone * weave(place);
  if (pattern == 5) return tone * flags(place);
  if (pattern == 6) return tone * turf(place);
  if (pattern == 7) return papered(tone, fromCenter.y / halfSize.y);
  return tone;
}`;

export const strokeFragmentSource = `#version 300 es
precision highp float;
in vec2 fromCenter;
in vec2 atlasPoint;
in vec2 place;
flat in vec2 halfSize;
flat in vec2 light;
flat in vec4 strokePaint;
flat in vec3 strokeShape;
uniform vec2 eye;
uniform float lampReach;
uniform float vividness;
uniform sampler2D atlas;
out vec4 color;
const vec3 INK = vec3(0.06, 0.03, 0.09);
const vec3 QUIET = vec3(0.62, 0.58, 0.7);
const vec3 SHADE = vec3(0.7, 0.62, 0.82);
${patternSource}
float distanceAt(vec2 point) {
  vec2 outside = abs(point) - halfSize + strokeShape.x;
  return length(max(outside, 0.0)) + min(max(outside.x, outside.y), 0.0) - strokeShape.x;
}
vec4 lettering() {
  vec2 glyph = texture(atlas, atlasPoint).rg;
  return vec4(mix(INK, strokePaint.rgb, glyph.r), max(glyph.r, glyph.g));
}
vec4 softLight() {
  float share = max(1.0 - length(fromCenter) / halfSize.x, 0.0);
  return vec4(strokePaint.rgb, share * share);
}
float noise(vec2 at) {
  vec2 cell = floor(at);
  vec2 share = smoothstep(0.0, 1.0, fract(at));
  vec2 above = mix(vec2(grain(cell), grain(cell + vec2(0, 1))),
    vec2(grain(cell + vec2(1, 0)), grain(cell + 1.0)), share.x);
  return mix(above.x, above.y, share.y);
}
vec4 flames() {
  vec2 at = fromCenter / halfSize;
  float height = 0.5 - 0.5 * at.y;
  float time = strokePaint.r;
  float lick = noise(vec2(at.x * 2.4 + time * 0.4, at.y * 1.8 + time * 3.2)) * 0.65
    + noise(vec2(at.x * 5.0, at.y * 3.6 + time * 5.0)) * 0.35;
  float across = abs(at.x + (lick - 0.5) * height * 1.1) * (0.95 + height * 1.8);
  float heat = 1.12 - across - height * 1.05 + (lick - 0.45) * height * 1.7
    - 16.0 * max(0.12 - height, 0.0) * (0.45 + 2.0 * at.x * at.x);
  float blur = fwidth(heat);
  vec4 band = smoothstep(vec4(0.16, 0.34, 0.52, 0.74) - blur, vec4(0.16, 0.34, 0.52, 0.74) + blur, vec4(heat));
  vec3 tone = mix(INK, vec3(0.93, 0.16, 0.1), band.x);
  tone = mix(tone, vec3(1.0, 0.46, 0.08), band.y);
  tone = mix(mix(tone, vec3(1.0, 0.82, 0.16), band.z), vec3(1.0, 0.98, 0.8), band.w);
  return vec4(tone, smoothstep(-blur, blur, heat));
}
vec4 inkedShape() {
  float ink = strokeShape.z;
  float distance = distanceAt(fromCenter);
  float blur = fwidth(distance) * 0.7;
  vec3 tone = patterned(strokePaint.rgb, int(-strokeShape.y) - 1);
  if (ink + strokeShape.x <= 0.0) return vec4(tone, 1.0);
  float coverage = 1.0 - smoothstep(ink - blur, ink + blur, distance);
  if (ink <= 0.0) return vec4(tone, coverage);
  float depth = min(min(halfSize.x, halfSize.y) * 0.3, 0.16);
  tone *= mix(vec3(1.0), SHADE, smoothstep(-blur, blur, distanceAt(fromCenter + light * depth)));
  return vec4(mix(INK, tone, 1.0 - smoothstep(-blur, blur, distance)), coverage);
}
void main() {
  float label = strokeShape.y;
  vec2 dots = fract(vec2(place.x + place.y, place.x - place.y) * 4.0) - 0.5;
  if (label < 0.0 && length(dots) < fract(-label) * 0.72) discard;
  vec4 drawn = label >= 0.0 ? lettering() : label < -9.5 ? flames() : label < -8.5 ? softLight() : inkedShape();
  float lamp = mix(1.0, 0.42, smoothstep(lampReach * 0.4, lampReach * 1.2, length(place - eye)));
  float alpha = strokePaint.a * drawn.a;
  vec3 tone = mix(QUIET * (0.36 + 0.56 * dot(drawn.rgb, vec3(0.3, 0.6, 0.1))), drawn.rgb, vividness);
  color = vec4(tone * lamp * alpha, alpha);
}`;
