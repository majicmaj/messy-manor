const REFRESHED_ENTRY = "manor-refreshed";
const REST_MILLISECONDS = 15_000;
const RETRY_MILLISECONDS = 1000;

let isLeaving = false;
window.addEventListener("pagehide", () => (isLeaving = true));
window.addEventListener("pageshow", () => (isLeaving = false));

export function refreshOnce(): boolean {
  const now = Date.now();
  const refreshedAt = Number(sessionStorage.getItem(REFRESHED_ENTRY) ?? 0);
  if (isLeaving || now - refreshedAt < REST_MILLISECONDS) return false;
  sessionStorage.setItem(REFRESHED_ENTRY, String(now));
  location.reload();
  return true;
}

export function refreshWhenRested(): void {
  if (!refreshOnce()) setTimeout(refreshWhenRested, RETRY_MILLISECONDS);
}
