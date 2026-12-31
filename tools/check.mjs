import { buildEverything } from "./build.mjs";
import { lintBlood, run, runAside } from "./toolchain.mjs";

const BUDGET_SECONDS = 30;

const steps = {
  style: () => {
    run("node", "tools/quality/main.mjs");
    run("node_modules/.bin/oxfmt", "--check", ".");
    run("node_modules/.bin/oxlint", ".");
    run("node_modules/.bin/tsc", "-p", ".");
    run("node_modules/.bin/tsc", "-p", "host");
    run("node_modules/.bin/tsc", "-p", "offline");
    run(
      "node",
      "--test",
      ...["quality", "sounds", "hearing", "theatre", "greeting"].map((name) => `tests/${name}.test.mjs`),
    );
  },
  rules: () => {
    run("blood", "check", ".");
    lintBlood();
    run("blood", "test");
  },
  balance: () => runAside("node", "tools/stage.mjs", "balance", "40"),
  build: buildEverything,
  play: () => {
    run("node", "--test", "tests/contract.test.mjs");
    run("node", "tests/play.mjs");
  },
};

const rounds = [["balance", "style", "rules", "build"], ["play"]];
const asked = process.argv.length > 2 ? process.argv.slice(2) : Object.keys(steps);
const chosen = asked.includes("play") ? ["build", ...asked] : asked;
const secondsSince = (moment) => ((performance.now() - moment) / 1000).toFixed(1);

async function take(name) {
  const startedAt = performance.now();
  await steps[name]();
  console.log(`${name} passed in ${secondsSince(startedAt)} seconds`);
}

const openedAt = performance.now();
for (const round of rounds) await Promise.all(round.filter((name) => chosen.includes(name)).map(take));
const total = secondsSince(openedAt);
console.log(`Everything passed in ${total} seconds`);
if (total > BUDGET_SECONDS) console.warn(`Slower than the ${BUDGET_SECONDS} second budget: trim a check`);
