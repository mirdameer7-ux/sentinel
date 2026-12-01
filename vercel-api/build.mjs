// Bundles the API into one self-contained serverless function at api/index.js.
// Everything is inlined (zod, the engines, the tool registry), so the function
// needs no node_modules of its own at runtime.
import { build } from "esbuild";

await build({
  entryPoints: ["vercel-api/handler.ts"],
  bundle: true,
  platform: "node",
  target: "node20",
  format: "esm",
  outfile: "api/index.js",
  logLevel: "info",
  // dotenv and friends are CommonJS and call require(); in ESM output that needs
  // a real require, which createRequire provides.
  banner: { js: "import{createRequire as __cr}from'node:module';const require=__cr(import.meta.url);" },
});
