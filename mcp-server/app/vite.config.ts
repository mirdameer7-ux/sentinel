import path from "node:path";
import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

// MCP Apps views are served as one HTML resource, so everything is inlined.
export default defineConfig({
  root: __dirname,
  plugins: [viteSingleFile()],
  build: {
    outDir: "dist",
    emptyOutDir: true,
    rollupOptions: { input: path.resolve(__dirname, "upi-payment-demo.html") },
  },
});
