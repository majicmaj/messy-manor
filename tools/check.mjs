import { lintBlood, run } from "./toolchain.mjs";

const steps = {
  style: () => {
    run("node", "tools/quality/main.mjs");
    run("node_modules/.bin/oxfmt", "--check", ".");
    run("node_modules/.bin/oxlint", ".");
    run("node_modules/.bin/tsc", "-p", ".");
    run("node", "--test", "tests/quality.test.mjs");
  },
  rules: () => {
    run("blood", "check", ".");
    lintBlood();
    run("blood", "test");
  },
  balance: () => run("node", "tools/stage.mjs", "balance", "100"),
  play: async () => {
    const { buildClient, buildServer } = await import("./build.mjs");
    await buildClient();
    buildServer();
    run("node", "--test", "tests/contract.test.mjs");
    run("node", "tests/play.mjs");
  },
};

const chosen = process.argv.length > 2 ? process.argv.slice(2) : Object.keys(steps);
for (const name of chosen) {
  const startedAt = performance.now();
  await steps[name]();
  console.log(`${name} passed in ${((performance.now() - startedAt) / 1000).toFixed(1)} seconds`);
}
