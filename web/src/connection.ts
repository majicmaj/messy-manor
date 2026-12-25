const ROOM_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ";
const ROOM_LENGTH = 4;

export interface Connection {
  send(order: Uint8Array<ArrayBuffer>): void;
}

export function inventRoomCode(): string {
  const picks = crypto.getRandomValues(new Uint8Array(ROOM_LENGTH));
  return Array.from(picks, (pick) => ROOM_ALPHABET[pick % ROOM_ALPHABET.length]).join("");
}

export function connect(room: string, hear: (report: Uint8Array) => void, leave: () => void): Promise<Connection> {
  const scheme = location.protocol === "https:" ? "wss" : "ws";
  const socket = new WebSocket(`${scheme}://${location.host}/table/${room}`);
  socket.binaryType = "arraybuffer";
  socket.addEventListener("message", (event: MessageEvent<ArrayBuffer>) => hear(new Uint8Array(event.data)));
  return new Promise((resolve, reject) => {
    socket.addEventListener("open", () => {
      socket.addEventListener("close", leave);
      resolve({ send: (order) => sendWhenOpen(socket, order) });
    });
    socket.addEventListener("error", () => reject(new Error("The manor could not be reached")));
  });
}

function sendWhenOpen(socket: WebSocket, order: Uint8Array<ArrayBuffer>): void {
  if (socket.readyState === WebSocket.OPEN) socket.send(order);
}
