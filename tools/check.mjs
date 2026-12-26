import { buildEverything } from "./build.mjs";
import { lintBlood, run } from "./toolchain.mjs";

const BUDGET_SECONDS = 30;

const steps = {
  style: () => {
    run("node", "tools/quality/main.mjs");
    run("node_modules/.bin/oxfmt", "--check", ".");
    run("node_modules/.bin/oxlint", ".");
    run("node_modules/.bin/tsc", "-p", ".");
    run("node_modules/.bin/tsc", "-p", "host");
    run("node", "--test", "tests/quality.test.mjs", "tests/sounds.test.mjs", "tests/hearing.test.mjs");
  },
  rules: () => {
    run("blood", "check", ".");
    lintBlood();
    run("blood", "test");
  },
  balance: () => run("node", "tools/stage.mjs", "balance", "40"),
  play: async () => {
    await buildEverything();
    run("node", "--test", "tests/contract.test.mjs");
    run("node", "tests/play.mjs");
  },
};

const chosen = process.argv.length > 2 ? process.argv.slice(2) : Object.keys(steps);
const secondsSince = (moment) => ((performance.now() - moment) / 1000).toFixed(1);
const openedAt = performance.now();
for (const name of chosen) {
  const startedAt = performance.now();
  await steps[name]();
  console.log(`${name} passed in ${secondsSince(startedAt)} seconds`);
}
const total = secondsSince(openedAt);
console.log(`Everything passed in ${total} seconds`);
if (total > BUDGET_SECONDS) console.warn(`Slower than the ${BUDGET_SECONDS} second budget: trim a check`);
