import { button, element } from "./dom.ts";

const isHandheld = matchMedia("(pointer: coarse)").matches;

export function invitation(link: string): HTMLDivElement {
  const address = element("input", "link");
  address.value = link.replace("https://", "");
  address.readOnly = true;
  address.ariaLabel = "Link to this room";
  address.addEventListener("focus", () => address.select());
  const canShare = isHandheld && "share" in navigator;
  const invite = button(canShare ? "Share link" : "Copy link", "primary", true, () => {
    const isDone = canShare ? shareLink(link) : copyLink(link);
    isDone.then(
      () => (invite.textContent = canShare ? "Share link" : "Copied"),
      () => address.focus(),
    );
  });
  return element(
    "div",
    "invitation",
    address,
    invite,
    element("p", "quiet hint", "Friends who open it join straight away."),
  );
}

async function shareLink(link: string): Promise<void> {
  try {
    await navigator.share({ title: "Messy Manor", text: "Come and tidy up. Mind the murderer.", url: link });
  } catch (problem) {
    const isCancelled = problem instanceof DOMException && problem.name === "AbortError";
    if (!isCancelled) throw problem;
  }
}

function copyLink(link: string): Promise<void> {
  return navigator.clipboard.writeText(link);
}
