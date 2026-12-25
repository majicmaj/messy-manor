import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { projectRoot, run } from "./toolchain.mjs";

const LIVE_BRANCH = "refs/heads/main";
const DELETED = /^0+$/;

function git(...parameters) {
  return execFileSync("git", parameters, { cwd: projectRoot, encoding: "utf8" }).trim();
}

function pushedRevision() {
  const updates = readFileSync(0, "utf8").trim().split("\n");
  const live = updates.map((update) => update.split(" ")).find(([, , remoteName]) => remoteName === LIVE_BRANCH);
  return live && !DELETED.test(live[1]) ? live[1] : null;
}

function refuseUnless(isAcceptable, reason) {
  if (isAcceptable) return;
  console.error(`Not deployed: ${reason}`);
  process.exit(1);
}

const revision = process.argv.includes("--pushing") ? pushedRevision() : git("rev-parse", "HEAD");
if (revision) {
  refuseUnless(git("rev-parse", "HEAD") === revision, "check out the commit that you are pushing");
  refuseUnless(git("status", "--porcelain") === "", "commit or stash your changes, so the site matches the commit");
  run("node", "tools/check.mjs");
  run("node_modules/.bin/wrangler", "deploy", "--message", revision);
}
