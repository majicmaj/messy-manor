import { element, type Child } from "./dom.ts";
import type { Hud } from "./hud-model.ts";
import type { Perform } from "./hud-sections.ts";
import { Deed } from "./deeds.ts";
import { Picture, picture, pictureButton } from "./pictures.ts";

export const MOST_PEOPLE = 12;

export function partyRow({ people, seat, host }: Pick<Hud, "people" | "seat" | "host">, perform: Perform): Child {
  const bots = people.filter(({ company }) => company === "bot").length;
  const emptySeats = people.filter(({ company }) => company === "nobody").length;
  const hasSpace = people.length - emptySeats < MOST_PEOPLE;
  const change = (sign: string, name: string, step: number, isEnabled: boolean): Child =>
    pictureButton(sign, { name, isEnabled, press: () => perform(Deed.InviteBots, bots + step) });
  const count = element("output", "bots", picture(Picture.Robot), String(bots));
  count.ariaLabel = "Bots";
  return element(
    "div",
    "party",
    change("−", "Fewer bots", -1, bots > 0),
    count,
    change("+", "More bots", 1, hasSpace),
    host === null || host === seat
      ? pictureButton("Play", {
          name: "Begin the evening",
          className: "primary wide",
          isEnabled: emptySeats === 0,
          press: () => perform(Deed.Begin),
        })
      : element("div", "awaited", picture(host), element("i", "spinner")),
  );
}
