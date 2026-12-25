import { join } from "node:path";
import { projectRoot, run } from "./toolchain.mjs";

const stagePath = join(projectRoot, "build/stage");

run("blood", "build", "stage.main", "-o", stagePath);
run(stagePath, ...process.argv.slice(2));
