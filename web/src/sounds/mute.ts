import { button } from "../dom.ts";

const storageKey = "manor-quiet";
const horn = "M3 9v6h4l6 5V4L7 9z";
const waves = "M16 8q3 4 0 8M19 5q5 7 0 14";
const cross = "M16 9l6 6M22 9l-6 6";
const line = 'stroke="#0f0817" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"';
const drawing = (mark: string): string =>
  `<svg viewBox="0 0 24 24" width="28" ${line}><path fill="#ffde2e" d="${horn}"/><path d="${mark}"/></svg>`;

function remembered(): boolean {
  try {
    return localStorage.getItem(storageKey) === "yes";
  } catch {
    return false;
  }
}

function remember(isQuiet: boolean): void {
  try {
    localStorage.setItem(storageKey, isQuiet ? "yes" : "no");
  } catch {
    return;
  }
}

export class MuteButton {
  isQuiet = remembered();
  private readonly control: HTMLButtonElement;

  constructor(overlay: HTMLElement) {
    this.control = button("", "", true, () => this.turn());
    const place = "position:absolute;z-index:2;display:grid;place-items:center;";
    this.control.style.cssText = place + "width:44px;height:44px;min-height:0;padding:0";
    this.makeRoom(false);
    this.draw();
    overlay.append(this.control);
  }

  makeRoom(isMeeting: boolean): void {
    this.control.style.inset = isMeeting ? "var(--edge) auto auto var(--edge)" : "auto auto var(--edge) var(--edge)";
  }

  private turn(): void {
    this.isQuiet = !this.isQuiet;
    remember(this.isQuiet);
    this.draw();
    this.control.blur();
  }

  private draw(): void {
    this.control.innerHTML = drawing(this.isQuiet ? cross : waves);
    this.control.setAttribute("aria-label", this.isQuiet ? "Sound on" : "Sound off");
  }
}
