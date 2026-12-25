import { Farewell } from "../../shared/farewells.ts";
import { element, type Section } from "./dom.ts";
import { forgetRoom, rememberRoom } from "./guest-book.ts";
import type { Manor } from "./manor.ts";
import { showNotice } from "./menu.ts";
import { RoomLine } from "./room-line.ts";

export interface Party {
  link: string;
  leave: () => void;
}

export function partyFor(room: string): Party {
  return {
    link: `${location.origin}/${room}`,
    leave: () => {
      forgetRoom();
      location.assign("/");
    },
  };
}

function explainFarewell(overlay: HTMLElement, farewell: number): void {
  overlay.replaceChildren();
  if (farewell === Farewell.HouseFull) {
    forgetRoom();
    showNotice(overlay, "The house is full", "Every seat in this room is taken.", "Back to the gate", "/");
    return;
  }
  const detail = "This evening moved to another tab or window.";
  showNotice(overlay, "You are playing elsewhere", detail, "Play here instead", location.href);
}

export function enterRoom(room: string, manor: Manor, overlay: HTMLElement, banner: Section): Promise<RoomLine> {
  history.replaceState(null, "", `/${room}`);
  manor.visit();
  const sayConnecting = (isConnecting: boolean): void =>
    banner.show(isConnecting, () => (isConnecting ? [element("span", "", "Reconnecting…")] : []));
  return new Promise((resolve) => {
    const line = new RoomLine(room, {
      arrive: () => {
        rememberRoom(room);
        manor.rejoin();
        sayConnecting(false);
        queueMicrotask(() => resolve(line));
      },
      hear: (report) => manor.hear(report),
      drop: () => sayConnecting(true),
      end: (farewell) => explainFarewell(overlay, farewell),
    });
  });
}
