interface RoomExports {
  memory: WebAssembly.Memory;
  __wasm_call_ctors?: () => void;
  blood_alloc(size: number, alignment: number): number;
  room_open(seed: bigint): bigint;
  room_resume(bytes: number, length: number): bigint;
  room_keep(handle: bigint, out: number, capacity: number): number;
  room_seat_of(handle: bigint, guest: bigint): number;
  room_seat(handle: bigint, guest: bigint): number;
  room_release(handle: bigint, seat: number): void;
  room_order(handle: bigint, seat: number, bytes: number, length: number): void;
  room_advance(handle: bigint): number;
  room_report(handle: bigint, seat: number, out: number, capacity: number): number;
}

const BYTE_CAPACITY = 16384;
const ALIGNMENT = 16;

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
    return this.exports.room_seat_of(this.handle, guest) >= 0;
  }

  seat(guest: bigint): number | null {
    const seat = this.exports.room_seat(this.handle, guest);
    return seat < 0 ? null : seat;
  }

  release(seat: number): void {
    this.exports.room_release(this.handle, seat);
  }

  takeOrder(seat: number, order: ArrayBuffer): void {
    if (order.byteLength > BYTE_CAPACITY) return;
    this.exports.room_order(this.handle, seat, this.write(new Uint8Array(order)), order.byteLength);
  }

  advance(): boolean {
    return this.exports.room_advance(this.handle) === 1;
  }

  reportFor(seat: number): Uint8Array {
    return this.read(this.exports.room_report(this.handle, seat, this.byteAddress, BYTE_CAPACITY));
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
