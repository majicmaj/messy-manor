import { readFileSync } from "node:fs";
import { join } from "node:path";
import { RoomTable } from "../host/src/room-table.ts";
import { openBrowser, openPage, openServer } from "./stagehand.mjs";
import { projectRoot } from "./toolchain.mjs";

const ROOM_TICKS = 3000;
const TICKS_PER_SECOND = 30;
const SAMPLE_MILLISECONDS = 5000;
const PORT = 8093;
const BEGIN_ORDER = new Uint8Array([1, 0, 0, 1]);
const IDLE_ORDER = new Uint8Array([1, 0, 0, 0]);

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

function measureRoom() {
  const compiled = new WebAssembly.Module(readFileSync(join(projectRoot, "dist/host/room.wasm")));
  const room = new RoomTable(compiled, 7n, undefined);
  const guest = 1n;
  room.seat(guest);
  let bytes = 0;
  const startedAt = performance.now();
  for (let tick = 0; tick < ROOM_TICKS; tick += 1) {
    room.takeOrder(guest, tick === 0 ? BEGIN_ORDER.buffer : IDLE_ORDER.buffer);
    room.advance();
    bytes += room.reportFor(guest).length;
  }
  const milliseconds = performance.now() - startedAt;
  return {
    processorPercentPerRoom: ((milliseconds / ((ROOM_TICKS / TICKS_PER_SECOND) * 1000)) * 100).toFixed(2),
    kilobytesPerPlayerPerSecond: ((bytes / ROOM_TICKS) * (TICKS_PER_SECOND / 1000)).toFixed(2),
    memoryMegabytes: (room.memoryBytes / 1e6).toFixed(1),
  };
}

const server = await openServer(PORT);
const browser = await openBrowser();
const { page } = await openPage(browser, `${server.address}/?scene=roaming`, { width: 1440, height: 900 });
await page.waitForTimeout(1000);
console.log("load milliseconds", await measureLoad(page));
console.log("client", await measureFrame(page));
await browser.close();
await server.close();
console.log("room", measureRoom());
