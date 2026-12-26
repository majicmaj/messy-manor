import { Deed, type DeedCode, type Intent } from "./deeds.ts";

const FULL_PUSH = 100;
const STICK_RADIUS = 56;

const WALKING_KEYS: Record<string, readonly [number, number]> = {
  KeyW: [0, -1],
  ArrowUp: [0, -1],
  KeyS: [0, 1],
  ArrowDown: [0, 1],
  KeyA: [-1, 0],
  ArrowLeft: [-1, 0],
  KeyD: [1, 0],
  ArrowRight: [1, 0],
};

const DEED_KEYS: Record<string, DeedCode> = {
  KeyE: Deed.Use,
  Space: Deed.Use,
  KeyQ: Deed.Strike,
  KeyR: Deed.Report,
  KeyF: Deed.CutLights,
  KeyG: Deed.StartFire,
  KeyC: Deed.Crawl,
  KeyH: Deed.Wail,
  Escape: Deed.Leave,
};

const BUTTON_KEYS = new Set(["Space", "Enter"]);

export interface Tabletop {
  touch(x: number, y: number, isDown: boolean): boolean;
  toggleMap(): void;
}

interface QueuedDeed {
  deed: DeedCode;
  choice: number;
}

export class Controls {
  private readonly heldKeys = new Set<string>();
  private readonly deeds: QueuedDeed[] = [];
  private readonly surface: HTMLElement;
  private readonly table: Tabletop;
  private playingPointer: number | null = null;
  private stick: { pointerId: number; startX: number; startY: number } | null = null;
  private stickPush: readonly [number, number] = [0, 0];

  constructor(surface: HTMLElement, table: Tabletop) {
    this.surface = surface;
    this.table = table;
    addEventListener("keydown", (event) => this.pressKey(event));
    addEventListener("keyup", (event) => this.heldKeys.delete(event.code));
    addEventListener("blur", () => this.heldKeys.clear());
    surface.addEventListener("pointerdown", (event) => this.pressPointer(event));
    surface.addEventListener("pointermove", (event) => this.movePointer(event));
    surface.addEventListener("pointerup", (event) => this.liftPointer(event));
    surface.addEventListener("pointercancel", (event) => this.liftPointer(event));
  }

  perform(deed: DeedCode, choice = 0): void {
    this.deeds.push({ deed, choice });
  }

  nextIntent(): Intent {
    const { deed, choice } = this.deeds.shift() ?? { deed: Deed.Idle, choice: 0 };
    const [pushX, pushY] = this.stick ? this.stickPush : this.keyboardPush();
    return { pushX, pushY, deed, choice };
  }

  private pressKey(event: KeyboardEvent): void {
    if (event.target instanceof HTMLInputElement) return;
    if (event.target instanceof HTMLButtonElement && BUTTON_KEYS.has(event.code)) return;
    this.heldKeys.add(event.code);
    const binding = DEED_KEYS[event.code];
    if (binding && !event.repeat) this.perform(binding);
    if (event.code === "KeyM" && !event.repeat) this.table.toggleMap();
    if (binding || event.code in WALKING_KEYS) event.preventDefault();
  }

  private keyboardPush(): readonly [number, number] {
    let x = 0;
    let y = 0;
    for (const code of this.heldKeys) {
      const [stepX, stepY] = WALKING_KEYS[code] ?? [0, 0];
      x += stepX;
      y += stepY;
    }
    return [Math.sign(x) * FULL_PUSH, Math.sign(y) * FULL_PUSH];
  }

  private pressPointer(event: PointerEvent): void {
    this.surface.setPointerCapture(event.pointerId);
    if (this.touchTable(event, true)) {
      this.playingPointer = event.pointerId;
      return;
    }
    this.touchTable(event, false);
    this.grabStick(event);
  }

  private movePointer(event: PointerEvent): void {
    if (this.stick?.pointerId === event.pointerId) this.moveStick(event);
    else this.touchTable(event, this.playingPointer === event.pointerId);
  }

  private liftPointer(event: PointerEvent): void {
    if (this.stick?.pointerId === event.pointerId) this.stick = null;
    if (this.playingPointer !== event.pointerId) return;
    this.playingPointer = null;
    this.touchTable(event, false);
  }

  private touchTable(event: PointerEvent, isDown: boolean): boolean {
    const { clientWidth, clientHeight } = this.surface;
    const x = (event.clientX * 2 - clientWidth) / clientHeight;
    const y = (event.clientY * 2) / clientHeight - 1;
    return this.table.touch(x, y, isDown);
  }

  private grabStick(event: PointerEvent): void {
    if (event.pointerType === "mouse" || this.stick) return;
    this.stick = { pointerId: event.pointerId, startX: event.clientX, startY: event.clientY };
    this.stickPush = [0, 0];
  }

  private moveStick(event: PointerEvent): void {
    if (this.stick?.pointerId !== event.pointerId) return;
    const x = (event.clientX - this.stick.startX) / STICK_RADIUS;
    const y = (event.clientY - this.stick.startY) / STICK_RADIUS;
    const strength = Math.max(Math.hypot(x, y), 1);
    this.stickPush = [Math.round((x / strength) * FULL_PUSH), Math.round((y / strength) * FULL_PUSH)];
  }
}
