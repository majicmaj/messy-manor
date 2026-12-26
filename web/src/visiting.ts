import { Farewell } from "../../shared/farewells.ts";
import { element, type Section } from "./dom.ts";
import { forgetRoom, guestName, rememberRoom } from "./guest-book.ts";
import type { Manor } from "./manor.ts";
import { showNotice } from "./menu.ts";
import { RoomLine } from "./room-line.ts";

export interface Party {
  link: string;
  leave: () => void;
  introduce: () => void;
}

export function partyFor(room: string, line: RoomLine): Party {
  return {
    link: `${location.origin}/${room}`,
    introduce: () => line.send(guestName()),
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
    showNotice(overlay, "House full", "Back", "/");
    return;
  }
  showNotice(overlay, "Open elsewhere", "Play here", location.href);
}

export function enterRoom(room: string, manor: Manor, overlay: HTMLElement, banner: Section): Promise<RoomLine> {
  history.replaceState(null, "", `/${room}`);
  manor.visit();
  const sayConnecting = (isConnecting: boolean): void =>
    banner.show(isConnecting, () => (isConnecting ? [element("i", "spinner")] : []));
  let notice: HTMLElement | null = null;
  return new Promise((resolve) => {
    const line = new RoomLine(room, {
      arrive: () => {
        rememberRoom(room);
        notice?.remove();
        notice = null;
        manor.rejoin();
        sayConnecting(false);
        queueMicrotask(() => {
          line.send(guestName());
          resolve(line);
        });
      },
      hear: (report) => manor.hear(report),
      wait: () => {
        sayConnecting(true);
        notice ??= showNotice(overlay, "Next game!", "Back", "/");
      },
      drop: () => sayConnecting(true),
      end: (farewell) => explainFarewell(overlay, farewell),
    });
  });
}
