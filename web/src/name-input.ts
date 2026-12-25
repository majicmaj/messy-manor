import { element } from "./dom.ts";
import { guestName, rememberName } from "./guest-book.ts";

const LONGEST_NAME = 12;

export function nameInput(): HTMLInputElement {
  const input = element("input", "");
  input.placeholder = "Name";
  input.ariaLabel = "Name";
  input.autocomplete = "given-name";
  input.maxLength = LONGEST_NAME;
  input.value = guestName();
  input.addEventListener("input", () => rememberName(input.value));
  return input;
}
