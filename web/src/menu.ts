import { button, element } from "./dom.ts";

export type Invitation = { kind: "alone" } | { kind: "together"; room: string } | { kind: "scene"; name: string };

export function invitationFromAddress(address: URL): Invitation | null {
  const scene = address.searchParams.get("scene");
  if (scene) return { kind: "scene", name: scene };
  const room = address.searchParams.get("room");
  return room ? { kind: "together", room: tidyRoomCode(room) } : null;
}

export function askForInvitation(root: HTMLElement): Promise<Invitation> {
  return new Promise((resolve) => {
    const roomInput = element("input", "");
    roomInput.placeholder = "Room code, or leave empty";
    roomInput.ariaLabel = "Room code";
    roomInput.maxLength = 4;
    const choose = (invitation: Invitation): void => {
      menu.remove();
      resolve(invitation);
    };
    const menu = element(
      "main",
      "menu card",
      element("h1", "", "Messy Manor"),
      element("p", "quiet", "Do your chores. Mind the murderer."),
      button("Play with bots", "primary", true, () => choose({ kind: "alone" })),
      roomInput,
      button("Play with friends", "", true, () => choose({ kind: "together", room: tidyRoomCode(roomInput.value) })),
      element("p", "quiet hint", "Walk with WASD or by dragging. E uses, M opens the map."),
    );
    root.append(menu);
  });
}

export function showNotice(root: HTMLElement, title: string, detail: string): void {
  root.append(
    element(
      "main",
      "menu card",
      element("h1", "", title),
      element("p", "quiet", detail),
      button("Back to the gate", "primary", true, () => location.assign("/")),
    ),
  );
}

function tidyRoomCode(text: string): string {
  return text
    .toUpperCase()
    .replaceAll(/[^A-Z]/g, "")
    .slice(0, 4);
}
