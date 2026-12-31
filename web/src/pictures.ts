import { button, element, type Child } from "./dom.ts";

const COLUMNS = 8;

export const Picture = {
  Hand: 12,
  Bell: 13,
  Panel: 14,
  Body: 15,
  Mallet: 16,
  Flame: 17,
  Bulb: 18,
  Door: 19,
  Broom: 20,
  Envelope: 21,
  Duck: 22,
  Robot: 23,
  Lamp: 24,
  Spectre: 25,
} as const;

export function picture(index: number, className = ""): HTMLElement {
  const node = element("i", `picture ${className}`);
  node.style.setProperty("--column", String(index % COLUMNS));
  node.style.setProperty("--row", String(Math.floor(index / COLUMNS)));
  return node;
}

export interface Choice {
  name: string;
  className?: string;
  isEnabled?: boolean;
  key?: string;
  press: () => void;
}

export function pictureButton(content: Child, choice: Choice): HTMLButtonElement {
  const { name, className = "", isEnabled = true, key = "", press } = choice;
  const node = button("", `round ${className}`, isEnabled, press);
  node.ariaLabel = name;
  node.dataset["key"] = key;
  if (content !== null) node.append(content);
  return node;
}
