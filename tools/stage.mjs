import { join } from "node:path";
import { projectRoot, run, succeeds } from "./toolchain.mjs";

const stagePath = join(projectRoot, "build/stage");
const WORKERS = 4;
const partySizes = [12, 11, 10, 9, 8, 7, 6, 5, 4];

async function judgeParties(waiting, matches) {
  while (waiting.length > 0) {
    if (!(await succeeds(stagePath, "balance", matches, String(waiting.shift())))) process.exitCode = 1;
  }
}

const [scene, amount = "100", ...rest] = process.argv.slice(2);
run("blood", "build", "stage.main", "-o", stagePath);
if (scene === "balance" && rest.length === 0) {
  const waiting = [...partySizes];
  await Promise.all(Array.from({ length: WORKERS }, () => judgeParties(waiting, amount)));
} else {
  run(stagePath, ...process.argv.slice(2));
}
