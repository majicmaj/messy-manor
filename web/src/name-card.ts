import { button, element } from "./dom.ts";
import { nameInput } from "./name-input.ts";
import type { Party } from "./visiting.ts";

export class NameCard {
  private readonly dialog: HTMLElement;
  private readonly input = nameInput();

  constructor(root: HTMLElement, party: Party | null) {
    const form = element(
      "form",
      "menu card",
      this.input,
      button("OK", "primary", true, () => form.requestSubmit()),
    );
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      party?.introduce();
      this.close();
    });
    this.dialog = element("div", "hush", form);
    this.dialog.hidden = true;
    root.append(this.dialog);
  }

  open(): void {
    this.dialog.hidden = false;
    this.dialog.parentElement?.append(this.dialog);
    this.input.focus();
  }

  close(): void {
    this.dialog.hidden = true;
  }
}
