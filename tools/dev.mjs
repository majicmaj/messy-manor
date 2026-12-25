import { buildEverything } from "./build.mjs";
import { openServer } from "./stagehand.mjs";

const DEFAULT_PORT = 8080;

await buildEverything();
const { address } = await openServer(Number(process.env.PORT ?? DEFAULT_PORT), { stdio: "inherit" });
console.log(`Messy Manor is open on ${address}`);
