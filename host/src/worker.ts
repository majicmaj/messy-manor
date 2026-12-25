import type { Room } from "./room.ts";

export { Room } from "./room.ts";

interface Environment {
  ROOMS: DurableObjectNamespace<Room>;
}

const ROOM_PATH = /^\/table\/([A-Z]{1,8})$/;
const GUEST_KEY = /^\d{1,20}$/;

export default {
  fetch(request, environment) {
    const { pathname, searchParams } = new URL(request.url);
    const code = ROOM_PATH.exec(pathname)?.[1];
    if (!code || !GUEST_KEY.test(searchParams.get("guest") ?? "")) return new Response(null, { status: 404 });
    return environment.ROOMS.get(environment.ROOMS.idFromName(code)).fetch(request);
  },
} satisfies ExportedHandler<Environment>;
