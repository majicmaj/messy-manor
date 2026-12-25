declare const GAME_FILE: string;

const RETRY_MILLISECONDS = 1000;

export async function fetchGame(): Promise<Response> {
  const response = await fetch(GAME_FILE);
  const isGame = response.ok && response.headers.get("Content-Type") === "application/wasm";
  return isGame ? response : reloadPage();
}

async function reloadPage(): Promise<never> {
  await new Promise((resolve) => setTimeout(resolve, RETRY_MILLISECONDS));
  location.reload();
  return new Promise(() => {});
}
