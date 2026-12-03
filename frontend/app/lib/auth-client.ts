import { createAuthClient } from "better-auth/react";
import { adminClient } from "better-auth/client/plugins";

const BASE_URL =
  import.meta.env.VITE_API_URL ??
  (import.meta.env.DEV
    ? "http://localhost:5000"
    : typeof window !== "undefined"
      ? window.location.origin
      : "");

export const authClient = createAuthClient({
  baseURL: BASE_URL,
  plugins: [adminClient()],
});
