import { defineConfig } from "nitro";

export default defineConfig({
  serverDir: "./server",
  // Build the Vercel Build Output (.vercel/output) so `vite build` produces
  // serverless functions for /api/* plus the static SPA. Without this the
  // default node-server preset emits a long-running Node server that Vercel
  // cannot run. Local dev (`vite dev`) is unaffected by the preset.
  preset: "vercel",
});
