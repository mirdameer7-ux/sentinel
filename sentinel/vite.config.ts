import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// Sentinel talks to the existing ScamShield API bridge (api-server) and never to MCP directly.
// In development, requests to /api are proxied to the bridge, so a phone on the same network
// can open the dev server and still reach the tools without any change to the bridge.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const target = env.SCAMSHIELD_API_TARGET || "http://127.0.0.1:3001";
  return {
    plugins: [react(), tailwindcss()],
    server: {
      port: 5174,
      strictPort: true,
      proxy: { "/api": { target, changeOrigin: true } },
    },
    preview: {
      port: 4174,
      proxy: { "/api": { target, changeOrigin: true } },
    },
  };
});
