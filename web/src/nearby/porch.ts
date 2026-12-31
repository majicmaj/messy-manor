import { element } from "../dom.ts";
import { pictureButton } from "../pictures.ts";
import type { Eye } from "./eye.ts";
import { plaque } from "./plaque.ts";

const CHEER_MILLISECONDS = 1200;

export class Porch {
  private readonly title = element("h1", "", "");
  private readonly frame = element("div", "frame");
  private readonly glass = element("div", "glass");
  private readonly root: HTMLElement;

  constructor(overlay: HTMLElement, leave: () => void) {
    const door = pictureButton("✕", { name: "Close", className: "leave", press: leave });
    this.root = element("main", "menu card porch", door, this.title, this.frame, this.glass);
    overlay.append(this.root);
  }

  look(eye: Eye | null): void {
    this.glass.replaceChildren(...(eye ? [eye.view] : []));
  }

  search(title: string): void {
    this.title.textContent = title;
    this.root.dataset["pose"] = "searching";
    this.frame.replaceChildren();
  }

  show(title: string, text: string): void {
    this.title.textContent = title;
    this.root.dataset["pose"] = "showing";
    this.frame.replaceChildren(plaque(text));
  }

  cheer(): void {
    this.root.classList.add("cheering");
    setTimeout(() => this.root.classList.remove("cheering"), CHEER_MILLISECONDS);
  }

  close(): void {
    this.root.remove();
  }
}
