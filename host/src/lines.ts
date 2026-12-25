export function speak(socket: WebSocket, message: Uint8Array): void {
  if (socket.readyState === WebSocket.OPEN) attempt(() => socket.send(message));
}

export function closeLine(socket: WebSocket, code: number): void {
  attempt(() => socket.close(code));
}

function attempt(act: () => void): void {
  try {
    act();
  } catch (problem) {
    console.warn("A line was already dead", problem);
  }
}
