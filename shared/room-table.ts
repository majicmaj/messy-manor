interface RoomExports {
  memory: WebAssembly.Memory;
  __wasm_call_ctors?: () => void;
  blood_alloc(size: number, alignment: number): number;
  room_open(seed: bigint): bigint;
  room_resume(bytes: number, length: number): bigint;
  room_keep(handle: bigint, out: number, capacity: number): number;
  room_expects(handle: bigint, guest: bigint): number;
  room_seat(handle: bigint, guest: bigint): number;
  room_release(handle: bigint, guest: bigint): void;
  room_introduce(handle: bigint, guest: bigint, bytes: number, length: number): void;
  room_order(handle: bigint, guest: bigint, bytes: number, length: number): void;
  room_advance(handle: bigint): number;
  room_report(handle: bigint, guest: bigint, out: number, capacity: number): number;
}

const BYTE_CAPACITY = 16384;
const ALIGNMENT = 16;
const LONGEST_NAME = 12;

export const Seating = { TurnedAway: 0, Seated: 1, AskedToWait: 2 } as const;

export class RoomTable {
  private readonly exports: RoomExports;
  private readonly byteAddress: number;
  private readonly handle: bigint;

  constructor(compiled: WebAssembly.Module, seed: bigint, keepsake: Uint8Array | undefined) {
    this.exports = new WebAssembly.Instance(compiled, {}).exports as unknown as RoomExports;
    this.exports.__wasm_call_ctors?.();
    this.byteAddress = this.exports.blood_alloc(BYTE_CAPACITY, ALIGNMENT) >>> 0;
    this.handle = this.resume(keepsake) || this.exports.room_open(seed);
  }

  get memoryBytes(): number {
    return this.exports.memory.buffer.byteLength;
  }

  keep(): Uint8Array {
    return this.read(this.exports.room_keep(this.handle, this.byteAddress, BYTE_CAPACITY));
  }

  holdsSeatFor(guest: bigint): boolean {
    return this.exports.room_expects(this.handle, guest) === 1;
  }

  seat(guest: bigint): number {
    return this.exports.room_seat(this.handle, guest);
  }

  release(guest: bigint): void {
    this.exports.room_release(this.handle, guest);
  }

  introduce(guest: bigint, name: string): void {
    const bytes = new TextEncoder().encode(name.trim().slice(0, LONGEST_NAME));
    this.exports.room_introduce(this.handle, guest, this.write(bytes), bytes.length);
  }

  takeOrder(guest: bigint, order: ArrayBuffer): void {
    if (order.byteLength > BYTE_CAPACITY) return;
    this.exports.room_order(this.handle, guest, this.write(new Uint8Array(order)), order.byteLength);
  }

  advance(): boolean {
    return this.exports.room_advance(this.handle) === 1;
  }

  reportFor(guest: bigint): Uint8Array {
    return this.read(this.exports.room_report(this.handle, guest, this.byteAddress, BYTE_CAPACITY));
  }

  private resume(keepsake: Uint8Array | undefined): bigint {
    if (!keepsake || keepsake.length > BYTE_CAPACITY) return 0n;
    return this.exports.room_resume(this.write(keepsake), keepsake.length);
  }

  private write(bytes: Uint8Array): number {
    new Uint8Array(this.exports.memory.buffer, this.byteAddress, bytes.length).set(bytes);
    return this.byteAddress;
  }

  private read(length: number): Uint8Array {
    return new Uint8Array(this.exports.memory.buffer, this.byteAddress, length).slice();
  }
}
