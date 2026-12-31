export interface ManorExports {
  memory: WebAssembly.Memory;
  __wasm_call_ctors?: () => void;
  blood_alloc(size: number, alignment: number): number;
  manor_host(seed: number): bigint;
  manor_visit(): bigint;
  manor_rejoin(handle: bigint): void;
  manor_stage(name: number, length: number): bigint;
  manor_order(
    handle: bigint,
    x: number,
    y: number,
    deed: number,
    choice: number,
    out: number,
    capacity: number,
  ): number;
  manor_touch(handle: bigint, x: number, y: number, isDown: number): number;
  manor_toggle_map(handle: bigint): void;
  manor_hear(handle: bigint, bytes: number, length: number): number;
  manor_paint(
    handle: bigint,
    seconds: number,
    strideShare: number,
    aspect: number,
    header: number,
    headerCapacity: number,
    floats: number,
    floatCapacity: number,
  ): number;
  manor_backdrop(handle: bigint, header: number, headerCapacity: number, floats: number, floatCapacity: number): number;
  manor_pictures(floats: number, floatCapacity: number): number;
  manor_act(kind: number, seat: number, mood: number, floats: number, floatCapacity: number): number;
  manor_hud(handle: bigint, out: number, capacity: number): number;
  manor_labels(out: number, capacity: number): number;
}
