import { gloomFragmentSource, gloomVertexSource, shadowFragmentSource, shadowVertexSource } from "./shaders.ts";
import { linkProgram, locateUniforms, type Uniforms } from "./webgl.ts";
import type { Frame } from "./manor.ts";

const FLOATS_PER_POINT = 2;

export class ShadowLayer {
  private readonly gl: WebGL2RenderingContext;
  private readonly shadowProgram: WebGLProgram;
  private readonly gloomProgram: WebGLProgram;
  private readonly shadowUniforms: Uniforms<"eye" | "halfView">;
  private readonly gloomUniforms: Uniforms<"halfView" | "sightReach" | "leastGloom">;
  private readonly vertexArray: WebGLVertexArrayObject;
  private readonly buffer: WebGLBuffer;

  constructor(gl: WebGL2RenderingContext) {
    this.gl = gl;
    this.shadowProgram = linkProgram(gl, shadowVertexSource, shadowFragmentSource);
    this.gloomProgram = linkProgram(gl, gloomVertexSource, gloomFragmentSource);
    this.shadowUniforms = locateUniforms(gl, this.shadowProgram, ["eye", "halfView"]);
    this.gloomUniforms = locateUniforms(gl, this.gloomProgram, ["halfView", "sightReach", "leastGloom"]);
    this.vertexArray = gl.createVertexArray();
    this.buffer = gl.createBuffer();
    gl.bindVertexArray(this.vertexArray);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, FLOATS_PER_POINT, gl.FLOAT, false, 0, 0);
  }

  draw(frame: Frame, points: Float32Array, aspect: number): void {
    const { gl } = this;
    gl.enable(gl.STENCIL_TEST);
    gl.bindVertexArray(this.vertexArray);
    this.markShadows(frame, points, aspect);
    this.pourGloom(frame, aspect);
    gl.disable(gl.STENCIL_TEST);
  }

  private markShadows(frame: Frame, points: Float32Array, aspect: number): void {
    const { gl } = this;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, points, gl.DYNAMIC_DRAW);
    gl.useProgram(this.shadowProgram);
    gl.uniform2f(this.shadowUniforms.eye, frame.eyeX, frame.eyeY);
    gl.uniform2f(this.shadowUniforms.halfView, frame.halfHeight * aspect, frame.halfHeight);
    gl.stencilFunc(gl.ALWAYS, 1, 1);
    gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE);
    gl.drawArrays(gl.TRIANGLES, 0, points.length / FLOATS_PER_POINT);
    gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP);
  }

  private pourGloom(frame: Frame, aspect: number): void {
    const { gl } = this;
    gl.useProgram(this.gloomProgram);
    gl.uniform2f(this.gloomUniforms.halfView, frame.halfHeight * aspect, frame.halfHeight);
    gl.uniform1f(this.gloomUniforms.sightReach, frame.sightReach);
    for (const inShadow of [0, 1]) {
      gl.stencilFunc(gl.EQUAL, inShadow, 1);
      gl.uniform1f(this.gloomUniforms.leastGloom, inShadow);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
  }
}
