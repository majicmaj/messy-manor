import type { ManorExports } from "./manor-exports.ts";
import type { Hud } from "./hud-model.ts";

export const Deed = {
  Idle: 0,
  Begin: 1,
  Use: 2,
  Leave: 4,
  Strike: 5,
  Report: 6,
  CutLights: 7,
  StartFire: 8,
  Crawl: 9,
  Abstain: 10,
  Accuse: 11,
  InviteBots: 12,
} as const;

export type DeedCode = (typeof Deed)[keyof typeof Deed];

export interface Intent {
  pushX: number;
  pushY: number;
  deed: DeedCode;
  choice: number;
}

export interface Frame {
  eyeX: number;
  eyeY: number;
  halfHeight: number;
  sightReach: number;
  worldStrokes: number;
  overlayStrokes: number;
  houseSize: number;
  householdStrokes: number;
  floats: Float32Array;
}

export interface Fingerwork {
  eyeX: number;
  eyeY: number;
  done: number;
  isHolding: boolean;
  gauge: number;
  heat: number;
}

export interface Backdrop {
  floorStrokes: number;
  wallStrokes: number;
  floats: Float32Array;
}

const HEADER_CAPACITY = 12;
const FINGERWORK_START = 8;
const FLOAT_CAPACITY = 65536;
const BYTE_CAPACITY = 16384;
const ALIGNMENT = 16;
const FLOAT_BYTES = 4;

const textDecoder = new TextDecoder();
const textEncoder = new TextEncoder();

export class Manor {
  private readonly exports: ManorExports;
  private readonly headerAddress: number;
  private readonly floatAddress: number;
  private readonly byteAddress: number;
  private handle = 0n;
  hud: Hud | null = null;

  private constructor(exports: ManorExports) {
    this.exports = exports;
    this.headerAddress = exports.blood_alloc(HEADER_CAPACITY * FLOAT_BYTES, ALIGNMENT) >>> 0;
    this.floatAddress = exports.blood_alloc(FLOAT_CAPACITY * FLOAT_BYTES, ALIGNMENT) >>> 0;
    this.byteAddress = exports.blood_alloc(BYTE_CAPACITY, ALIGNMENT) >>> 0;
  }

  static async load(source: Response | PromiseLike<Response>): Promise<Manor> {
    const { instance } = await WebAssembly.instantiateStreaming(source, {});
    const exports = instance.exports as unknown as ManorExports;
    exports.__wasm_call_ctors?.();
    return new Manor(exports);
  }

  get memoryBytes(): number {
    return this.exports.memory.buffer.byteLength;
  }

  host(seed: number): void {
    this.handle = this.exports.manor_host(seed);
  }

  visit(): void {
    this.handle = this.exports.manor_visit();
  }

  rejoin(): void {
    this.exports.manor_rejoin(this.handle);
  }

  stage(sceneName: string): boolean {
    const { written } = textEncoder.encodeInto(sceneName, this.bytes(BYTE_CAPACITY));
    this.handle = this.exports.manor_stage(this.byteAddress, written);
    return this.handle !== 0n;
  }

  order(intent: Intent): Uint8Array<ArrayBuffer> {
    const length = this.exports.manor_order(
      this.handle,
      intent.pushX,
      intent.pushY,
      intent.deed,
      intent.choice,
      this.byteAddress,
      BYTE_CAPACITY,
    );
    return this.bytes(length).slice();
  }

  touch(x: number, y: number, isDown: boolean): boolean {
    return this.exports.manor_touch(this.handle, x, y, isDown ? 1 : 0) === 1;
  }

  toggleMap(): void {
    this.exports.manor_toggle_map(this.handle);
  }

  hear(report: Uint8Array): void {
    this.bytes(report.length).set(report);
    this.exports.manor_hear(this.handle, this.byteAddress, report.length);
  }

  paint(seconds: number, strideShare: number, aspect: number): Frame {
    const length = this.exports.manor_paint(
      this.handle,
      seconds,
      strideShare,
      aspect,
      this.headerAddress,
      HEADER_CAPACITY,
      this.floatAddress,
      FLOAT_CAPACITY,
    );
    const [eyeX = 0, eyeY = 0, halfHeight = 1, sightReach = 1, ...counts] = this.header();
    const [worldStrokes = 0, overlayStrokes = 0, houseSize = 0, householdStrokes = 0] = counts;
    const strokes = { householdStrokes, worldStrokes, overlayStrokes };
    return { eyeX, eyeY, halfHeight, sightReach, houseSize, ...strokes, floats: this.floats(length) };
  }

  backdrop(): Backdrop {
    const length = this.exports.manor_backdrop(
      this.handle,
      this.headerAddress,
      HEADER_CAPACITY,
      this.floatAddress,
      FLOAT_CAPACITY,
    );
    const [floorStrokes = 0, wallStrokes = 0] = this.header();
    return { floorStrokes, wallStrokes, floats: this.floats(length) };
  }

  pictures(): Float32Array {
    return this.floats(this.exports.manor_pictures(this.floatAddress, FLOAT_CAPACITY));
  }

  freshHud(): Hud | null {
    const length = this.exports.manor_hud(this.handle, this.byteAddress, BYTE_CAPACITY);
    if (length === 0) return null;
    this.hud = this.json(length) as Hud;
    return this.hud;
  }

  fingerwork(): Fingerwork {
    const [eyeX = 0, eyeY = 0] = this.header();
    const [done = 0, held = 0, gauge = 0, heat = 0] = this.header().subarray(FINGERWORK_START);
    return { eyeX, eyeY, done, isHolding: held === 1, gauge, heat };
  }

  labels(): string[] {
    return this.json(this.exports.manor_labels(this.byteAddress, BYTE_CAPACITY)) as string[];
  }

  private json(length: number): unknown {
    return JSON.parse(textDecoder.decode(this.bytes(length)));
  }

  private header(): Float32Array {
    return new Float32Array(this.exports.memory.buffer, this.headerAddress, HEADER_CAPACITY);
  }

  private floats(length: number): Float32Array {
    return new Float32Array(this.exports.memory.buffer, this.floatAddress, length);
  }

  private bytes(length: number): Uint8Array<ArrayBuffer> {
    return new Uint8Array(this.exports.memory.buffer as ArrayBuffer, this.byteAddress, length);
  }
}
