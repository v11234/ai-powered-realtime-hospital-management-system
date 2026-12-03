import { io } from "socket.io-client";

const SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL ??
  (import.meta.env.DEV ? "http://localhost:5000" : "");

// On Vercel serverless, persistent WebSockets are not supported unless VITE_SOCKET_URL points to an external socket server
const isSocketEnabled = Boolean(SOCKET_URL);

export const socket = io(SOCKET_URL || undefined, {
  withCredentials: true, // Important if you need to send cookies
  autoConnect: false, // We connect manually in the component
  reconnection: isSocketEnabled,
});
