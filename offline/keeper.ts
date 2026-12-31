declare const self: ServiceWorkerGlobalScope;
declare const LARDER: string;
declare const GAME_FILE: string;
declare const PROVISIONS: string[];

const HOME = "/";

async function fetchFresh(address: string): Promise<Response> {
  const response = await fetch(address, { cache: address === HOME ? "no-store" : "default" });
  const isPage = response.headers.get("Content-Type")?.startsWith("text/html") ?? false;
  const isRight = address === HOME ? (await response.clone().text()).includes(GAME_FILE) : !isPage;
  if (!response.ok || !isRight) throw new Error(`${address} belongs to another edition`);
  return response;
}

async function stockUp(): Promise<void> {
  const larder = await caches.open(LARDER);
  for (const address of [HOME, ...PROVISIONS]) await larder.put(address, await fetchFresh(address));
}

async function clearOut(): Promise<void> {
  const old = (await caches.keys()).filter((name) => name !== LARDER);
  await Promise.all(old.map((name) => caches.delete(name)));
}

async function fromLarder(address: string): Promise<Response | undefined> {
  return (await caches.open(LARDER)).match(address);
}

async function openTheDoor(request: Request): Promise<Response> {
  return fetch(request).catch(async () => (await fromLarder(HOME)) ?? Response.error());
}

self.addEventListener("install", (event) => event.waitUntil(stockUp()));
self.addEventListener("activate", (event) => event.waitUntil(clearOut()));
self.addEventListener("fetch", (event) => {
  const { request } = event;
  const { pathname } = new URL(request.url);
  if (request.mode === "navigate") event.respondWith(openTheDoor(request));
  else if (PROVISIONS.includes(pathname))
    event.respondWith(fromLarder(pathname).then((kept) => kept ?? fetch(request)));
});
