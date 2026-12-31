const constant = 0.03;
const working = 0.045;
const frequent = 0.07;
const occasional = 0.1;
const rare = 0.16;

const tiers = [
  [constant, "step-wood step-carpet step-grass clock-tick fire-crackle"],
  [working, "vacuum mower scrub dust water-pour kettle-pour fire-alarm tap"],
  [
    frequent,
    `pick-up put-down door switch-flip wrong cloth-fold laundry-drop egg-catch splash tea-stir match-strike flame-pat
    photo-straighten cutlery-clink dish-place book-slide log-drop toy-block piano-note`,
  ],
  [occasional, "chore-done panel-crawl heirloom-chime clock-strike vote lights-out lights-on"],
  [
    rare,
    `strike bonk chomp burp poop karate splat flush body-found
    meeting-bell ejected ghost wail win-household win-murderer round-start`,
  ],
];

export const loudness = Object.fromEntries(
  tiers.flatMap(([level, names]) => names.split(/\s+/).map((cue) => [cue, level])),
);
