import { button, element } from "../dom.ts";
import type { Line, LineListeners } from "../room-line.ts";
import { Picture, picture, pictureButton } from "../pictures.ts";
import type { Party } from "../visiting.ts";
import { Doorman, layTable, sitAtOwnTable } from "./hosting.ts";
import { findHost, GuestLine, JOINING } from "./joining.ts";
import styles from "./nearby.css";

export type Settle = (dial: (listeners: LineListeners) => Line) => Promise<Line>;
export type Nearby = Pick<Party, "invitation"> & { line: Line };

function askForRole(overlay: HTMLElement): Promise<"host" | "guest"> {
  return new Promise((resolve) => {
    const choose = (role: "host" | "guest"): void => {
      menu.remove();
      resolve(role);
    };
    const menu = element(
      "main",
      "menu card",
      element("h1", "", "Nearby"),
      button("Host", "primary", true, () => choose("host")),
      button("Join", "", true, () => choose("guest")),
    );
    overlay.append(menu);
  });
}

async function stayAwake(): Promise<void> {
  if (!document.hidden && "wakeLock" in navigator) await navigator.wakeLock.request("screen").catch(() => null);
}

export async function openNearby(overlay: HTMLElement, settle: Settle): Promise<Nearby> {
  document.head.append(Object.assign(document.createElement("style"), { textContent: styles }));
  void stayAwake();
  document.addEventListener("visibilitychange", () => void stayAwake());
  const isJoining = location.hash.length > 1 || (await askForRole(overlay)) === "guest";
  if (isJoining) {
    const pairing = await findHost(overlay, location.hash === JOINING ? "" : location.hash);
    return { line: await settle((listeners) => new GuestLine(pairing, listeners)), invitation: () => null };
  }
  const table = await layTable();
  const line = await settle((listeners) => sitAtOwnTable(table, listeners));
  const doorman = new Doorman(overlay, table);
  const press = (): void => void doorman.openDoor();
  const choice = { name: "Invite nearby", className: "wide invitation", press };
  return { line, invitation: () => pictureButton(picture(Picture.Envelope), choice) };
}
