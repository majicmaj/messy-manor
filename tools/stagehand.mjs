import { spawn } from "node:child_process";
import { once } from "node:events";
import { existsSync, rmSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright-core";
import { projectRoot } from "./toolchain.mjs";

const STARTUP_ATTEMPTS = 200;
const ATTEMPT_PAUSE_MILLISECONDS = 50;

function startServer(port, stdio, memory) {
  const program = join(projectRoot, "node_modules/.bin/wrangler");
  const options = ["dev", "--port", String(port), "--persist-to", memory, "--show-interactive-dev-session=false"];
  const env = { ...process.env, WRANGLER_SEND_METRICS: "false" };
  return spawn(program, options, { cwd: projectRoot, env, stdio });
}

export async function openServer(port, { stdio = "ignore", keepsRooms = false } = {}) {
  if (!existsSync(join(projectRoot, "dist/host/worker.js"))) throw new Error("Run pnpm build first");
  const memory = join(projectRoot, `build/rooms-${port}`);
  if (!keepsRooms) rmSync(memory, { recursive: true, force: true });
  const server = startServer(port, stdio, memory);
  const address = `http://localhost:${port}`;
  for (let attempt = 0; attempt < STARTUP_ATTEMPTS; attempt += 1) {
    if (await answers(address)) return { address, close: () => closeServer(server) };
    await new Promise((resolve) => setTimeout(resolve, ATTEMPT_PAUSE_MILLISECONDS));
  }
  server.kill();
  throw new Error("The server never answered");
}

async function closeServer(server) {
  const closing = once(server, "exit");
  server.kill();
  await closing;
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

function rememberSockets() {
  window.roomSockets = [];
  window.WebSocket = class extends window.WebSocket {
    constructor(...details) {
      super(...details);
      window.roomSockets.push(this);
    }
  };
}

export async function openPage(browser, address, viewport, options = {}) {
  const context = await browser.newContext({ viewport, ...options });
  await context.addInitScript(rememberSockets);
  const page = await context.newPage();
  const problems = [];
  page.on("pageerror", (problem) => problems.push(problem.message));
  page.on("console", (message) => message.type() === "error" && problems.push(message.text()));
  await page.goto(address);
  return { page, problems };
}
