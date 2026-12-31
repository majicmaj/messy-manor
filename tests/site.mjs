import { once } from "node:events";
import { existsSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join } from "node:path";
import { projectRoot } from "../tools/toolchain.mjs";

const site = join(projectRoot, "dist/site");
const kinds = { ".js": "text/javascript", ".wasm": "application/wasm", ".mp3": "audio/mpeg" };

function answer({ url }, response) {
  const { pathname } = new URL(url, "http://localhost");
  const isFile = extname(pathname) !== "" && existsSync(join(site, pathname));
  response.setHeader("Content-Type", isFile ? kinds[extname(pathname)] : "text/html");
  response.end(readFileSync(join(site, isFile ? pathname : "index.html")));
}

export async function openSite() {
  const server = createServer(answer).listen(0, "localhost");
  await once(server, "listening");
  const vanish = async () => {
    server.close();
    server.closeAllConnections();
    await once(server, "close");
  };
  return { address: `http://localhost:${server.address().port}`, vanish };
}
