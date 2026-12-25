export const strokeVertexSource = `#version 300 es
layout(location = 0) in vec2 corner;
layout(location = 1) in vec2 center;
layout(location = 2) in vec2 size;
layout(location = 3) in vec4 paint;
layout(location = 4) in vec3 shape;
uniform vec2 eye;
uniform vec2 halfView;
uniform vec2 atlasGrid;
out vec2 fromCenter;
out vec2 atlasPoint;
flat out vec2 halfSize;
flat out vec4 strokePaint;
flat out vec2 strokeShape;
void main() {
  fromCenter = corner * size;
  halfSize = size * 0.5;
  strokePaint = paint;
  strokeShape = shape.xy;
  vec2 cell = vec2(mod(shape.y, atlasGrid.x), floor(shape.y / atlasGrid.x));
  atlasPoint = (cell + corner + 0.5) / atlasGrid;
  mat2 turned = mat2(cos(shape.z), sin(shape.z), -sin(shape.z), cos(shape.z));
  vec2 view = (center + turned * fromCenter - eye) / halfView;
  gl_Position = vec4(view.x, -view.y, 0.0, 1.0);
}`;

export const strokeFragmentSource = `#version 300 es
precision mediump float;
in vec2 fromCenter;
in vec2 atlasPoint;
flat in vec2 halfSize;
flat in vec4 strokePaint;
flat in vec2 strokeShape;
uniform sampler2D atlas;
out vec4 color;
float roundedCoverage() {
  if (strokeShape.x <= 0.0) return 1.0;
  vec2 outside = abs(fromCenter) - halfSize + strokeShape.x;
  float distance = length(max(outside, 0.0)) - strokeShape.x;
  float edge = fwidth(distance);
  return 1.0 - smoothstep(-edge, edge, distance);
}
void main() {
  float glyph = texture(atlas, atlasPoint).r;
  float coverage = strokeShape.y >= 0.0 ? glyph : roundedCoverage();
  float alpha = strokePaint.a * coverage;
  color = vec4(strokePaint.rgb * alpha, alpha);
}`;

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
precision mediump float;
in vec2 fromEye;
uniform float sightReach;
uniform float leastGloom;
out vec4 color;
const float DEEPEST_GLOOM = 0.78;
void main() {
  float gloom = max(leastGloom, smoothstep(sightReach * 0.72, sightReach, length(fromEye)));
  color = vec4(vec3(0.05, 0.035, 0.06) * DEEPEST_GLOOM * gloom, DEEPEST_GLOOM * gloom);
}`;
