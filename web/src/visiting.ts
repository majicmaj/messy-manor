import { Farewell } from "../../shared/farewells.ts";
import { type Child, element, type Section } from "./dom.ts";
import { forgetRoom, guestName, rememberRoom } from "./guest-book.ts";
import { invitation } from "./inviting.ts";
import type { Manor } from "./manor.ts";
import { showNotice } from "./menu.ts";
import { type Line, type LineListeners, RoomLine } from "./room-line.ts";

export interface Party {
  invitation: () => Child;
  leave: () => void;
  introduce: () => void;
}

export interface Company {
  line: Line;
  party: Party;
}

export function partyFor(line: Line, invite: Party["invitation"]): Party {
  return {
    invitation: invite,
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

export type Dial = (listeners: LineListeners) => Line;

export function settleIn(manor: Manor, overlay: HTMLElement, banner: Section, dial: Dial): Promise<Line> {
  manor.visit();
  const sayConnecting = (isConnecting: boolean): void =>
    banner.show(isConnecting, () => (isConnecting ? [element("i", "spinner")] : []));
  let notice: HTMLElement | null = null;
  return new Promise((resolve) => {
    const line = dial({
      arrive: () => {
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

export async function enterRoom(room: string, settle: (dial: Dial) => Promise<Line>): Promise<Company> {
  history.replaceState(null, "", `/${room}`);
  const line = await settle((listeners) => new RoomLine(room, listeners));
  rememberRoom(room);
  return { line, party: partyFor(line, () => invitation(`${location.origin}/${room}`)) };
}
