import { refreshOnce } from "./refreshing.ts";

declare const GAME_FILE: string;

const RETRY_MILLISECONDS = 1000;

export async function fetchGame(): Promise<Response> {
  const response = await fetch(GAME_FILE);
  const isGame = response.ok && response.headers.get("Content-Type") === "application/wasm";
  if (isGame) return response;
  await new Promise((resolve) => setTimeout(resolve, RETRY_MILLISECONDS));
  return refreshOnce() ? new Promise(() => {}) : fetchGame();
}
