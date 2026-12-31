import { chores } from "./scores/chores.mjs";
import { drama } from "./scores/drama.mjs";
import { fanfares } from "./scores/fanfares.mjs";
import { gags } from "./scores/gags.mjs";
import { house } from "./scores/house.mjs";
import { kitchen } from "./scores/kitchen.mjs";
import { night } from "./scores/night.mjs";
import { parlour } from "./scores/parlour.mjs";
import { tidying } from "./scores/tidying.mjs";

export const scores = {
  ...chores,
  ...drama,
  ...fanfares,
  ...gags,
  ...house,
  ...kitchen,
  ...night,
  ...parlour,
  ...tidying,
};
