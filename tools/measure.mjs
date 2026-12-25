import { execFileSync } from "node:child_process";
import { once } from "node:events";
import { setTimeout } from "node:timers/promises";
import { openBrowser, openPage, openServer } from "./stagehand.mjs";

const ROOMS = 100;
const SAMPLE_MILLISECONDS = 5000;
const PORT = 8093;
const BEGIN_ORDER = new Uint8Array([1, 0, 0, 1]);

async function measureLoad(page) {
  return page.evaluate(() => {
    const [navigation] = performance.getEntriesByType("navigation");
    const module = performance.getEntriesByType("resource").find(({ name }) => name.endsWith(".wasm"));
    return { interactive: Math.round(navigation.domInteractive), game: Math.round(module.responseEnd) };
  });
}

function countFrames(duration) {
  return new Promise((resolve) => {
    const end = performance.now() + duration;
    let count = 0;
    const step = (time) => {
      if (time >= end) return resolve(count);
      count += 1;
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}

async function measureFrame(page) {
  const session = await page.context().newCDPSession(page);
  await session.send("Performance.enable");
  const read = async () => {
    const { metrics } = await session.send("Performance.getMetrics");
    return Object.fromEntries(metrics.map(({ name, value }) => [name, value]));
  };
  const before = await read();
  const frames = await page.evaluate(countFrames, SAMPLE_MILLISECONDS);
  const after = await read();
  const scriptMilliseconds = ((after.ScriptDuration - before.ScriptDuration) * 1000) / frames;
  const framesPerSecond = Math.round((frames * 1000) / SAMPLE_MILLISECONDS);
  return {
    framesPerSecond,
    scriptMilliseconds: scriptMilliseconds.toFixed(3),
    heapMegabytes: (after.JSHeapUsedSize / 1e6).toFixed(1),
  };
}

async function occupyRoom(index, hear) {
  const letters = String.fromCharCode(65 + (index % 26), 65 + Math.floor(index / 26));
  const socket = new WebSocket(`ws://localhost:${PORT}/table/${letters}`);
  socket.binaryType = "arraybuffer";
  socket.addEventListener("message", ({ data }) => hear(data.byteLength));
  await once(socket, "open");
  socket.send(BEGIN_ORDER);
  return socket;
}

async function measureServer(server) {
  let bytes = 0;
  const rooms = Array.from({ length: ROOMS }, (_, index) => occupyRoom(index, (size) => (bytes += size)));
  const sockets = await Promise.all(rooms);
  const before = { bytes, processor: processorSeconds(server) };
  await setTimeout(SAMPLE_MILLISECONDS);
  const seconds = SAMPLE_MILLISECONDS / 1000;
  const measurement = {
    rooms: ROOMS,
    processorPercent: (((processorSeconds(server) - before.processor) / seconds) * 100).toFixed(1),
    kilobytesPerPlayerPerSecond: ((bytes - before.bytes) / ROOMS / seconds / 1000).toFixed(2),
    residentMegabytes: (Number(inspect(server, "rss")) / 1024).toFixed(1),
  };
  for (const socket of sockets) socket.close();
  return measurement;
}

function inspect(server, field) {
  return execFileSync("ps", ["-o", `${field}=`, "-p", String(server.process.pid)], { encoding: "utf8" }).trim();
}

function processorSeconds(server) {
  return inspect(server, "time")
    .split(":")
    .reduce((total, part) => total * 60 + Number(part), 0);
}

const server = await openServer(PORT);
const browser = await openBrowser();
const { page } = await openPage(browser, `${server.address}/?scene=roaming`, { width: 1440, height: 900 });
await page.waitForTimeout(1000);
console.log("load milliseconds", await measureLoad(page));
console.log("client", await measureFrame(page));
await browser.close();
console.log("server", await measureServer(server));
server.close();
