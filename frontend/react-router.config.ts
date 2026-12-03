import type { Config } from "@react-router/dev/config";

export default {
  // SPA mode so Vercel serves the frontend statically from CDN
  // while routing /api/* to the Express serverless function in api/index.ts
  ssr: false,
} satisfies Config;
