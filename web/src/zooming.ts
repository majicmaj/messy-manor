const PINCHES = ["gesturestart", "gesturechange", "dblclick"];

const refuse = (event: Event): void => event.preventDefault();

function refusePinch(event: TouchEvent): void {
  if (event.touches.length > 1 && event.cancelable) event.preventDefault();
}

export function forbidZooming(): void {
  for (const pinch of PINCHES) document.addEventListener(pinch, refuse, { passive: false });
  document.addEventListener("touchmove", refusePinch, { passive: false });
}
