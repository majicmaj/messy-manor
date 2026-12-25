import { globSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { projectRoot } from "../toolchain.mjs";
import { inspect } from "./rules.mjs";

const inspected = [
  "{game,apps}/**/*.blood",
  "{web,tools,tests}/**/*.{ts,mjs,css,html}",
  ".github/workflows/*.yml",
  "workspace.blood",
];

function inspectPurity(filename, source) {
  const isPure = source.includes("caps: []") && !/caps: \[[^\]]/.test(source);
  return isPure ? [] : [`${filename}:1 game packages may not hold capabilities`];
}

const filenames = globSync(inspected, { cwd: projectRoot });
const problems = filenames.flatMap((filename) => inspect(filename, readFileSync(join(projectRoot, filename), "utf8")));
for (const filename of globSync("game/*/package.blood", { cwd: projectRoot })) {
  problems.push(...inspectPurity(filename, readFileSync(join(projectRoot, filename), "utf8")));
}

for (const problem of problems) console.error(problem);
console.log(`${filenames.length} files inspected, ${problems.length} problems`);
process.exitCode = problems.length > 0 ? 1 : 0;
