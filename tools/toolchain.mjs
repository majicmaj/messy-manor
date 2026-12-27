import { spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const projectRoot = join(dirname(fileURLToPath(import.meta.url)), "..");

const homebrewTools = {
  BLOOD_CC: "/opt/homebrew/opt/llvm/bin/clang",
  BLOOD_WASM_LD: "/opt/homebrew/opt/lld/bin/wasm-ld",
};

function toolchainEnvironment() {
  const found = Object.entries(homebrewTools).filter(([, path]) => existsSync(path));
  const path = `${join(homedir(), ".blood", "bin")}:${process.env.PATH}`;
  return { ...Object.fromEntries(found), ...process.env, PATH: path };
}

function start(command, parameters, stdio) {
  const finished = spawnSync(command, parameters, { cwd: projectRoot, env: toolchainEnvironment(), stdio });
  if (finished.error) throw finished.error;
  return finished;
}

export function run(command, ...parameters) {
  const { status } = start(command, parameters, "inherit");
  if (status !== 0) process.exit(status ?? 1);
}

export async function succeeds(command, ...parameters) {
  const child = spawn(command, parameters, { cwd: projectRoot, env: toolchainEnvironment(), stdio: "inherit" });
  const [status] = await once(child, "exit");
  return status === 0;
}

export async function runAside(command, ...parameters) {
  if (!(await succeeds(command, ...parameters))) process.exit(1);
}

export function lintBlood() {
  const { status, stdout, stderr } = start("blood", ["lint", "--dead"], "pipe");
  const findings = `${stdout}${stderr}`;
  console.log(findings.trim());
  if (status !== 0 || findings.includes(" lint[")) process.exit(1);
}
