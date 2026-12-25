import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright-core";
import { projectRoot } from "./toolchain.mjs";

const STARTUP_ATTEMPTS = 50;
const ATTEMPT_PAUSE_MILLISECONDS = 40;

export async function openServer(port) {
  const program = join(projectRoot, "dist/server");
  if (!existsSync(program)) throw new Error("Run pnpm build first");
  const server = spawn(program, { cwd: projectRoot, env: { ...process.env, PORT: String(port) }, stdio: "ignore" });
  const address = `http://localhost:${port}`;
  for (let attempt = 0; attempt < STARTUP_ATTEMPTS; attempt += 1) {
    if (await answers(address)) return { address, process: server, close: () => server.kill() };
    await new Promise((resolve) => setTimeout(resolve, ATTEMPT_PAUSE_MILLISECONDS));
  }
  server.kill();
  throw new Error("The server never answered");
}

async function answers(address) {
  try {
    return (await fetch(address)).ok;
  } catch {
    return false;
  }
}

export function openBrowser() {
  return chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader"] });
}

export async function openPage(browser, address, viewport, options = {}) {
  const context = await browser.newContext({ viewport, ...options });
  const page = await context.newPage();
  const problems = [];
  page.on("pageerror", (problem) => problems.push(problem.message));
  page.on("console", (message) => message.type() === "error" && problems.push(message.text()));
  await page.goto(address);
  return { page, problems };
}
