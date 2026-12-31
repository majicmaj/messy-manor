import { element } from "../dom.ts";
import { guestName } from "../guest-book.ts";
import type { Screen } from "../hud-model.ts";
import { Picture, picture } from "../pictures.ts";

const DUCKS = 9;
const HONOURED_NAME = /^majd?$/i;

export class Parade {
  private readonly route = element("section", "parade");

  constructor(overlay: HTMLElement) {
    overlay.append(this.route);
  }

  follow(screen: Screen): void {
    const isEvening = screen !== "lobby" && screen !== "over";
    const isMarching = isEvening && HONOURED_NAME.test(guestName());
    if (isMarching === this.route.hasChildNodes()) return;
    this.route.replaceChildren(...(isMarching ? Array.from({ length: DUCKS }, (_, place) => duckAt(place)) : []));
  }
}

function duckAt(place: number): HTMLElement {
  const duck = element("div", "duck", picture(Picture.Duck));
  duck.style.setProperty("--place", String(place));
  return duck;
}
