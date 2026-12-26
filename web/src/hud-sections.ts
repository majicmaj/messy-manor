import { element, type Child } from "./dom.ts";
import type { Hud } from "./hud-model.ts";
import { Deed, type DeedCode } from "./deeds.ts";
import { Picture, picture, pictureButton } from "./pictures.ts";
import type { Party } from "./visiting.ts";

export type Perform = (deed: DeedCode, choice?: number) => void;
export type Part = Pick<Hud, "seat" | "murderer" | "alive">;

type Status = Pick<Hud, "chores_done" | "chores_total" | "peril" | "busy">;
type Abilities = Pick<
  Hud,
  "murderer" | "alive" | "opportunity" | "can_report" | "can_strike" | "can_sabotage" | "hiding" | "can_wail"
>;

const opportunityPictures = {
  "": Picture.Hand,
  work: Picture.Hand,
  bell: Picture.Bell,
  panel: Picture.Panel,
  door: Picture.Door,
  lamp: Picture.Lamp,
};

const opportunityNames = { "": "Use", work: "Use", bell: "Bell", panel: "Panel", door: "Door", lamp: "Lamp" };

export function buildSplash(part: Part | null): Child[] {
  if (!part) return [];
  const role = part.murderer ? "Murderer" : "Guest";
  return [
    element("h1", part.murderer ? "danger" : "", part.alive ? role : "Ghost"),
    picture(part.seat, part.alive ? "portrait" : "portrait ghost"),
    element("div", "lesson", picture(Picture.Hand)),
  ];
}

export function buildStatus(status: Status | null, party: Party | null): Child[] {
  if (!status) return [];
  const { chores_done, chores_total, peril, busy } = status;
  const alarm = peril && element("div", "peril", picture(peril === "fire" ? Picture.Flame : Picture.Bulb));
  if (busy) return [alarm || null];
  const pips = Array.from({ length: chores_total }, (_, index) => element("i", index < chores_done ? "done" : ""));
  return [
    leaveButton(party),
    element("div", "tidiness", picture(Picture.Broom), element("div", "progress"), element("div", "pips", ...pips)),
    alarm || null,
  ];
}

export function buildActions(abilities: Abilities | null, perform: Perform): Child[] {
  if (!abilities) return [];
  const { murderer, alive, opportunity, can_report } = abilities;
  return [
    pictureButton(picture(opportunityPictures[opportunity]), {
      name: opportunityNames[opportunity],
      key: "E",
      className: "primary",
      isEnabled: opportunity !== "",
      press: () => perform(Deed.Use),
    }),
    pictureButton(picture(Picture.Body), {
      name: "Report",
      key: "R",
      isEnabled: can_report,
      press: () => perform(Deed.Report),
    }),
    ...(murderer && alive ? schemeButtons(abilities, perform) : []),
    ...(alive ? [] : [wailButton(abilities, perform)]),
  ];
}

function wailButton({ can_wail }: Abilities, perform: Perform): Child {
  return pictureButton(picture(Picture.Spectre), {
    name: "Wail",
    key: "H",
    className: "strike",
    isEnabled: can_wail,
    press: () => perform(Deed.Wail),
  });
}

function schemeButtons({ can_strike, can_sabotage, hiding }: Abilities, perform: Perform): Child[] {
  const scheme = (icon: number, name: string, key: string, isEnabled: boolean, deed: DeedCode): Child =>
    pictureButton(picture(icon), { name, key, isEnabled, className: "danger", press: () => perform(deed) });
  if (hiding) return [scheme(Picture.Panel, "Crawl on", "C", true, Deed.Crawl)];
  const strike = pictureButton(picture(Picture.Knife), {
    name: "Strike",
    key: "Q",
    className: "danger strike",
    isEnabled: can_strike,
    press: () => perform(Deed.Strike),
  });
  return [
    strike,
    scheme(Picture.Bulb, "Cut the lights", "F", can_sabotage, Deed.CutLights),
    scheme(Picture.Flame, "Start a fire", "G", can_sabotage, Deed.StartFire),
  ];
}

export function leaveButton(party: Party | null): Child {
  return (
    party && pictureButton(picture(Picture.Door), { name: "Leave the manor", className: "leave", press: party.leave })
  );
}
