export const FLOATS_PER_STROKE = 12;

const FLOAT_BYTES = 4;
const STROKE_BYTES = FLOATS_PER_STROKE * FLOAT_BYTES;
const CORNERS = new Float32Array([-0.5, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, 0.5]);
const INSTANCE_FIELDS = [
  { location: 1, size: 2, offset: 0 },
  { location: 2, size: 2, offset: 2 },
  { location: 3, size: 4, offset: 4 },
  { location: 4, size: 4, offset: 8 },
];

export class StrokeLayer {
  private readonly gl: WebGL2RenderingContext;
  private readonly vertexArray: WebGLVertexArrayObject;
  private readonly buffer: WebGLBuffer;

  constructor(gl: WebGL2RenderingContext) {
    this.gl = gl;
    this.vertexArray = gl.createVertexArray();
    this.buffer = gl.createBuffer();
    gl.bindVertexArray(this.vertexArray);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, CORNERS, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    for (const { location } of INSTANCE_FIELDS) {
      gl.enableVertexAttribArray(location);
      gl.vertexAttribDivisor(location, 1);
    }
  }

  upload(floats: Float32Array, usage: number): void {
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.buffer);
    this.gl.bufferData(this.gl.ARRAY_BUFFER, floats, usage);
  }

  draw(firstStroke: number, strokeCount: number): void {
    if (strokeCount === 0) return;
    const { gl } = this;
    gl.bindVertexArray(this.vertexArray);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    for (const { location, size, offset } of INSTANCE_FIELDS) {
      const start = firstStroke * STROKE_BYTES + offset * FLOAT_BYTES;
      gl.vertexAttribPointer(location, size, gl.FLOAT, false, STROKE_BYTES, start);
    }
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, strokeCount);
  }
}
