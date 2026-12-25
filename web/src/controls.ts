import { Deed, type DeedCode, type Intent } from "./manor.ts";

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

const DEED_KEYS: Record<string, readonly [DeedCode, number]> = {
  KeyE: [Deed.Use, 0],
  Space: [Deed.Use, 0],
  KeyQ: [Deed.Strike, 0],
  KeyR: [Deed.Report, 0],
  KeyF: [Deed.CutLights, 0],
  Digit1: [Deed.Choose, 0],
  Digit2: [Deed.Choose, 1],
  Digit3: [Deed.Choose, 2],
};

const BUTTON_KEYS = new Set(["Space", "Enter"]);

interface QueuedDeed {
  deed: DeedCode;
  choice: number;
}

export class Controls {
  private readonly heldKeys = new Set<string>();
  private readonly deeds: QueuedDeed[] = [];
  private stick: { pointerId: number; startX: number; startY: number } | null = null;
  private stickPush: readonly [number, number] = [0, 0];

  constructor(surface: HTMLElement) {
    addEventListener("keydown", (event) => this.pressKey(event));
    addEventListener("keyup", (event) => this.heldKeys.delete(event.code));
    addEventListener("blur", () => this.heldKeys.clear());
    surface.addEventListener("pointerdown", (event) => this.grabStick(surface, event));
    surface.addEventListener("pointermove", (event) => this.moveStick(event));
    surface.addEventListener("pointerup", (event) => this.releaseStick(event));
    surface.addEventListener("pointercancel", (event) => this.releaseStick(event));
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
    if (binding && !event.repeat) this.perform(...binding);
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

  private grabStick(surface: HTMLElement, event: PointerEvent): void {
    if (event.pointerType === "mouse" || this.stick) return;
    surface.setPointerCapture(event.pointerId);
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

  private releaseStick(event: PointerEvent): void {
    if (this.stick?.pointerId === event.pointerId) this.stick = null;
  }
}
