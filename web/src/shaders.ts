export const shadowVertexSource = `#version 300 es
layout(location = 0) in vec2 point;
uniform vec2 eye;
uniform vec2 halfView;
void main() {
  vec2 view = (point - eye) / halfView;
  gl_Position = vec4(view.x, -view.y, 0.0, 1.0);
}`;

export const shadowFragmentSource = `#version 300 es
precision mediump float;
out vec4 color;
void main() { color = vec4(0.0); }`;

export const gloomVertexSource = `#version 300 es
uniform vec2 halfView;
out vec2 fromEye;
void main() {
  vec2 corner = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2)) * 2.0 - 1.0;
  fromEye = corner * halfView;
  gl_Position = vec4(corner, 0.0, 1.0);
}`;

export const gloomFragmentSource = `#version 300 es
precision highp float;
in vec2 fromEye;
uniform float sightReach;
uniform float leastGloom;
out vec4 color;
const float GLOOM = 0.6;
const float DOTS_PER_TILE = 3.2;
void main() {
  float depth = max(leastGloom, smoothstep(sightReach * 0.7, sightReach * 1.05, length(fromEye)));
  vec2 slanted = mat2(0.707, 0.707, -0.707, 0.707) * fromEye * DOTS_PER_TILE;
  float dot = length(fract(slanted) - 0.5);
  float edge = fwidth(slanted.x);
  float gloom = GLOOM * (1.0 - smoothstep(-edge, edge, dot + edge - depth * (0.71 + edge * 2.0)));
  color = vec4(vec3(0.09, 0.03, 0.22) * gloom, gloom);
}`;
