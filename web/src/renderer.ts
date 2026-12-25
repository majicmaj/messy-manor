import { uploadAtlas, type AtlasGrid } from "./atlas.ts";
import type { Backdrop, Frame } from "./manor.ts";
import { strokeFragmentSource, strokeVertexSource } from "./stroke-shaders.ts";
import { ShadowLayer } from "./shadow-layer.ts";
import { FLOATS_PER_STROKE, StrokeLayer } from "./stroke-layer.ts";
import { linkProgram, locateUniforms, requireContext, type Uniforms } from "./webgl.ts";

const SHARPEST_PIXEL_RATIO = 2;
const EVERYWHERE = 1e6;

export class Renderer {
  private readonly canvas: HTMLCanvasElement;
  private readonly gl: WebGL2RenderingContext;
  private readonly strokeProgram: WebGLProgram;
  private readonly uniforms: Uniforms<"eye" | "halfView" | "atlasGrid" | "lampReach">;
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
    this.uniforms = locateUniforms(this.gl, this.strokeProgram, ["eye", "halfView", "atlasGrid", "lampReach"]);
    this.atlasGrid = uploadAtlas(this.gl, labels);
    this.backdropLayer = new StrokeLayer(this.gl);
    this.frameLayer = new StrokeLayer(this.gl);
    this.shadowLayer = new ShadowLayer(this.gl);
    this.fetchBackdrop = fetchBackdrop;
    this.gl.enable(this.gl.BLEND);
    this.gl.blendFunc(this.gl.ONE, this.gl.ONE_MINUS_SRC_ALPHA);
    this.gl.clearColor(0.06, 0.16, 0.17, 1);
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
    const { gl, backdrop } = this;
    const strokeFloats = (frame.worldStrokes + frame.overlayStrokes) * FLOATS_PER_STROKE;
    gl.clear(gl.COLOR_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
    this.frameLayer.upload(frame.floats.subarray(0, strokeFloats), gl.DYNAMIC_DRAW);
    this.useStrokes(frame);
    this.backdropLayer.draw(0, backdrop.floorStrokes);
    this.shadowLayer.draw(frame, frame.floats.subarray(strokeFloats), this.aspect);
    this.useStrokes(frame);
    gl.uniform1f(this.uniforms.lampReach, frame.sightReach);
    this.backdropLayer.draw(backdrop.floorStrokes, backdrop.wallStrokes);
    gl.uniform1f(this.uniforms.lampReach, EVERYWHERE);
    this.frameLayer.draw(0, frame.worldStrokes + frame.overlayStrokes);
  }

  private moveHouse(houseSize: number): void {
    this.houseSize = houseSize;
    this.backdrop = this.fetchBackdrop();
    this.backdropLayer.upload(this.backdrop.floats, this.gl.STATIC_DRAW);
  }

  private useStrokes(frame: Frame): void {
    const { gl, uniforms, atlasGrid } = this;
    gl.useProgram(this.strokeProgram);
    gl.uniform2f(uniforms.eye, frame.eyeX, frame.eyeY);
    gl.uniform2f(uniforms.halfView, frame.halfHeight * this.aspect, frame.halfHeight);
    gl.uniform2f(uniforms.atlasGrid, atlasGrid.columns, atlasGrid.rows);
    gl.uniform1f(uniforms.lampReach, EVERYWHERE);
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
