export type Child = Node | string | null;

export function element<Tag extends keyof HTMLElementTagNameMap>(
  tag: Tag,
  className: string,
  ...children: Child[]
): HTMLElementTagNameMap[Tag] {
  const node = document.createElement(tag);
  node.className = className;
  node.append(...children.filter((child) => child !== null));
  return node;
}

export function button(label: string, className: string, isEnabled: boolean, press: () => void): HTMLButtonElement {
  const node = element("button", className, label);
  node.type = "button";
  node.disabled = !isEnabled;
  node.addEventListener("click", press);
  return node;
}

export class Section {
  private readonly root: HTMLElement;
  private readonly className: string;
  private shownKey = "";

  constructor(parent: HTMLElement, className: string) {
    this.className = className;
    this.root = element("section", className);
    this.root.hidden = true;
    parent.append(this.root);
  }

  show<Content>(content: Content, build: (content: Content) => Child[]): void {
    const key = JSON.stringify(content);
    if (key === this.shownKey) return;
    this.shownKey = key;
    this.root.replaceChildren(...build(content).filter((child) => child !== null));
    this.root.hidden = this.root.childElementCount === 0;
  }

  mark(state: string): void {
    this.root.className = `${this.className} ${state}`;
  }

  setVariable(name: `--${string}`, value: string): void {
    this.root.style.setProperty(name, value);
  }
}
