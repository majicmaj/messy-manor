import { picture, Picture, pictureButton } from "./pictures.ts";

const THANKS_MILLISECONDS = 1500;
const isHandheld = matchMedia("(pointer: coarse)").matches;

export function invitation(link: string): HTMLButtonElement {
  const canShare = isHandheld && "share" in navigator;
  const invite = pictureButton(picture(Picture.Envelope), {
    name: canShare ? "Share link" : "Copy link",
    className: "wide invitation",
    press: () => {
      const isDone = canShare ? shareLink(link) : navigator.clipboard.writeText(link);
      isDone.then(
        () => confirm("sent"),
        () => confirm("failed"),
      );
    },
  });
  const confirm = (outcome: string): void => {
    invite.dataset["outcome"] = outcome;
    setTimeout(() => delete invite.dataset["outcome"], THANKS_MILLISECONDS);
  };
  invite.append(link.slice(-4));
  return invite;
}

async function shareLink(link: string): Promise<void> {
  try {
    await navigator.share({ title: "Messy Manor", url: link });
  } catch (problem) {
    const isCancelled = problem instanceof DOMException && problem.name === "AbortError";
    if (!isCancelled) throw problem;
  }
}
