import { buildClient, buildServer } from "./build.mjs";
import { run } from "./toolchain.mjs";

await buildClient();
buildServer();
run("dist/server");
