import { uploadAtlas, type AtlasGrid } from "./atlas.ts";
import type { Backdrop, Frame } from "./manor.ts";
import { strokeFragmentSource, strokeVertexSource } from "./stroke-shaders.ts";
import { ShadowLayer } from "./shadow-layer.ts";
import { FLOATS_PER_STROKE, StrokeLayer } from "./stroke-layer.ts";
import { linkProgram, locateUniforms, requireContext, type Uniforms } from "./webgl.ts";

const SHARPEST_PIXEL_RATIO = 2;
const QUIET_VIVIDNESS = 0.42;
const EVERYWHERE = 1e6;
const PICTURE_PIXELS = 160;
const PICTURES_ACROSS = 8;
const PICTURES_DOWN = 4;

export interface Show {
  floats: Float32Array;
  eyeX: number;
  eyeY: number;
  halfHeight: number;
}

export class Renderer {
  show: ((aspect: number) => Show | null) | null = null;
  private readonly canvas: HTMLCanvasElement;
  private readonly gl: WebGL2RenderingContext;
  private readonly strokeProgram: WebGLProgram;
  private readonly uniforms: Uniforms<"eye" | "halfView" | "atlasGrid" | "lampReach" | "vividness">;
  private readonly atlasGrid: AtlasGrid;
  private readonly backdropLayer: StrokeLayer;
  private readonly frameLayer: StrokeLayer;
  private readonly shadowLayer: ShadowLayer;
  private readonly fetchBackdrop: () => Backdrop;
  private backdrop: Backdrop = { floorStrokes: 0, wallStrokes: 0, floats: new Float32Array() };
  private houseSize = 0;

  constructor(canvas: HTMLCanvasElement, labels: string[], fetchBackdrop: () => Backdrop) {
    this.canvas = canvas;
    this.gl = requireContext(canvas);
    this.strokeProgram = linkProgram(this.gl, strokeVertexSource, strokeFragmentSource);
    this.uniforms = locateUniforms(this.gl, this.strokeProgram, [
      "eye",
      "halfView",
      "atlasGrid",
      "lampReach",
      "vividness",
    ]);
    this.atlasGrid = uploadAtlas(this.gl, labels);
    this.backdropLayer = new StrokeLayer(this.gl);
    this.frameLayer = new StrokeLayer(this.gl);
    this.shadowLayer = new ShadowLayer(this.gl);
    this.fetchBackdrop = fetchBackdrop;
    this.gl.enable(this.gl.BLEND);
    this.gl.blendFunc(this.gl.ONE, this.gl.ONE_MINUS_SRC_ALPHA);
  }

  get aspect(): number {
    return this.canvas.clientWidth / Math.max(this.canvas.clientHeight, 1);
  }

  draw(frame: Frame): void {
    if (frame.houseSize !== this.houseSize) {
      this.moveHouse(frame.houseSize);
      return;
    }
    this.fitCanvas();
    const show = this.show?.(this.aspect);
    if (show) {
      this.paintStrokes(show, this.aspect);
      return;
    }
    const { gl, backdrop } = this;
    const strokeFloats = (frame.householdStrokes + frame.worldStrokes + frame.overlayStrokes) * FLOATS_PER_STROKE;
    gl.clearColor(0.06, 0.16, 0.17, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
    this.frameLayer.upload(frame.floats.subarray(0, strokeFloats), gl.DYNAMIC_DRAW);
    this.useStrokes(frame.eyeX, frame.eyeY, frame.halfHeight);
    gl.uniform1f(this.uniforms.vividness, QUIET_VIVIDNESS);
    this.backdropLayer.draw(0, backdrop.floorStrokes);
    this.shadowLayer.draw(frame, frame.floats.subarray(strokeFloats), this.aspect);
    this.useStrokes(frame.eyeX, frame.eyeY, frame.halfHeight);
    gl.uniform1f(this.uniforms.lampReach, frame.sightReach);
    gl.uniform1f(this.uniforms.vividness, QUIET_VIVIDNESS);
    this.backdropLayer.draw(backdrop.floorStrokes, backdrop.wallStrokes);
    gl.uniform1f(this.uniforms.vividness, 1);
    this.frameLayer.draw(0, frame.householdStrokes);
    gl.uniform1f(this.uniforms.lampReach, EVERYWHERE);
    this.frameLayer.draw(frame.householdStrokes, frame.worldStrokes + frame.overlayStrokes);
  }

  drawPictures(floats: Float32Array): string {
    const { gl, canvas } = this;
    canvas.width = PICTURE_PIXELS * PICTURES_ACROSS;
    canvas.height = PICTURE_PIXELS * PICTURES_DOWN;
    gl.viewport(0, 0, canvas.width, canvas.height);
    const view = { eyeX: PICTURES_ACROSS, eyeY: PICTURES_DOWN, halfHeight: PICTURES_DOWN };
    this.paintStrokes({ floats, ...view }, PICTURES_ACROSS / PICTURES_DOWN);
    return canvas.toDataURL();
  }

  private paintStrokes({ floats, eyeX, eyeY, halfHeight }: Show, aspect: number): void {
    const { gl } = this;
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    this.frameLayer.upload(floats, gl.DYNAMIC_DRAW);
    this.useStrokes(eyeX, eyeY, halfHeight, aspect);
    this.frameLayer.draw(0, floats.length / FLOATS_PER_STROKE);
  }

  private moveHouse(houseSize: number): void {
    this.houseSize = houseSize;
    this.backdrop = this.fetchBackdrop();
    this.backdropLayer.upload(this.backdrop.floats, this.gl.STATIC_DRAW);
  }

  private useStrokes(eyeX: number, eyeY: number, halfHeight: number, aspect = this.aspect): void {
    const { gl, uniforms, atlasGrid } = this;
    gl.useProgram(this.strokeProgram);
    gl.uniform2f(uniforms.eye, eyeX, eyeY);
    gl.uniform2f(uniforms.halfView, halfHeight * aspect, halfHeight);
    gl.uniform2f(uniforms.atlasGrid, atlasGrid.columns, atlasGrid.rows);
    gl.uniform1f(uniforms.lampReach, EVERYWHERE);
    gl.uniform1f(uniforms.vividness, 1);
  }

  private fitCanvas(): void {
    const ratio = Math.min(devicePixelRatio, SHARPEST_PIXEL_RATIO);
    const width = Math.round(this.canvas.clientWidth * ratio);
    const height = Math.round(this.canvas.clientHeight * ratio);
    if (this.canvas.width === width && this.canvas.height === height) return;
    this.canvas.width = width;
    this.canvas.height = height;
    this.gl.viewport(0, 0, width, height);
  }
}
