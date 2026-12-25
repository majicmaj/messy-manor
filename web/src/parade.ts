import { element, type Child } from "./dom.ts";
import { guestName } from "./guest-book.ts";
import { Picture, picture } from "./pictures.ts";

const DUCKS = 9;
const HONOURED_NAME = /^majd?$/i;

export function deservesParade(): boolean {
  return HONOURED_NAME.test(guestName());
}

export function buildParade(isMarching: boolean): Child[] {
  if (!isMarching) return [];
  return Array.from({ length: DUCKS }, (_, index) => {
    const duck = element("div", "duck", picture(Picture.Duck));
    duck.style.setProperty("--place", String(index));
    return duck;
  });
}
