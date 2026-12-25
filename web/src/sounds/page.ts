import { button, element } from "../dom.ts";
import { groups, recipe } from "./catalog.ts";
import { cues, SoundBox, type Cue, type Stop, type Take } from "./index.ts";

const box = new SoundBox();
const progress = element("output", "");
const main = document.querySelector("main");
const footer = document.querySelector("footer");
const storageKey = "manor-sounds-1";
type Choice = Take | "no";
type Ballot = Partial<Record<Cue, Choice>>;
let playing: HTMLButtonElement | undefined;
let stop: Stop | undefined;
function load(): Ballot {
  try {
    return JSON.parse(localStorage.getItem(storageKey) ?? "{}") ?? {};
  } catch {
    return {};
  }
}
const choices = load();
const copyButton = button("Copy", "", true, () => void copy());
const fallback = element("textarea", "");
fallback.readOnly = true;
fallback.hidden = true;
fallback.setAttribute("aria-label", "Sound choices to copy");
footer?.append(fallback, element("div", "", progress, copyButton));
function count() {
  progress.value = cues.filter((cue) => choices[cue]).length + " / " + cues.length;
}
function save(cue: Cue, choice: Choice) {
  if (choices[cue] === choice) delete choices[cue];
  else choices[cue] = choice;
  count();
  copyButton.textContent = "Copy";
  fallback.hidden = true;
  try {
    localStorage.setItem(storageKey, JSON.stringify(choices));
  } catch {
    progress.value += " · Unsaved";
  }
}
async function copy() {
  const list = cues.map((cue) => cue + ": " + (choices[cue] ?? "undecided")).join("\n");
  try {
    await navigator.clipboard.writeText(list);
    copyButton.textContent = "Copied!";
    fallback.hidden = true;
  } catch {
    fallback.value = list;
    fallback.hidden = false;
    fallback.focus();
    fallback.select();
  }
}
function silence() {
  stop?.();
  playing?.classList.remove("playing");
  playing = undefined;
  stop = undefined;
}
function listen(cue: Cue, take: Take, control: HTMLButtonElement) {
  const loop = Boolean(recipe(cue)[2]);
  const toggle = loop && playing === control;
  silence();
  if (toggle) return;
  playing = control;
  control.classList.add("playing");
  const onEnded = () => {
    if (stop !== finish) return;
    control.classList.remove("playing");
    playing = undefined;
    stop = undefined;
  };
  const options = { take, onEnded };
  const finish = loop ? box.startLoop(cue, options) : box.play(cue, options);
  stop = finish;
}
function row(cue: Cue) {
  const label = cue.charAt(0).toUpperCase() + cue.slice(1).replaceAll("-", " ");
  const loop = recipe(cue)[2] ? " ↻" : "";
  let heard: Take | undefined;
  const accept = button("✓", "", false, () => heard && choose(heard));
  const reject = button("No", "", true, () => choose("no"));
  reject.setAttribute("aria-label", "Reject both for " + label);
  function choose(choice: Choice) {
    save(cue, choice);
    update();
  }
  function update() {
    const selected = choices[cue];
    const approved = selected === "A" || selected === "B";
    accept.disabled = !heard;
    accept.textContent = "✓ " + (heard ?? "");
    accept.setAttribute("aria-label", "Approve " + label + " " + (heard ?? "after playback"));
    accept.setAttribute("aria-pressed", String(approved && selected === heard));
    reject.setAttribute("aria-pressed", String(selected === "no"));
    first.classList.toggle("chosen", selected === "A");
    second.classList.toggle("chosen", selected === "B");
    first.setAttribute("aria-pressed", String(selected === "A"));
    second.setAttribute("aria-pressed", String(selected === "B"));
  }
  function preview(take: Take) {
    const play = button("▶ " + take, "", true, () => {
      heard = take;
      listen(cue, take, play);
      update();
    });
    play.setAttribute("aria-label", (loop ? "Toggle loop " : "Play ") + label + " " + take);
    return play;
  }
  const first = preview("A");
  const second = preview("B");
  update();
  return element("div", "row", element("span", "", label + loop), first, second, accept, reject);
}
for (const [title, group] of Object.entries(groups)) {
  main?.append(element("h2", "", title), ...Object.keys(group).map((cue) => row(cue as Cue)));
}
count();
document.addEventListener("visibilitychange", () => {
  if (document.hidden) silence();
});
