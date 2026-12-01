// Produces a complete Vercel Build Output (.vercel/output): the static Sentinel
// build plus the API as one serverless function.
//
// Functions are discovered from what is uploaded, not from whatever a build
// leaves behind in /api, so a build that generates its function has to write
// the Build Output directory itself. Vercel picks it up from here.
import { build } from "esbuild";
import { cp, mkdir, writeFile, rm } from "node:fs/promises";

const OUT = ".vercel/output";
const FUNC = `${OUT}/functions/api/index.func`;

await rm(OUT, { recursive: true, force: true });
await mkdir(FUNC, { recursive: true });

// 1. the app
await cp("sentinel/dist", `${OUT}/static`, { recursive: true });

// 2. the API, bundled self-contained so the function needs no node_modules.
//    dotenv and other CommonJS dependencies call require(), which an ESM
//    bundle lacks, so the banner gives them a real one.
await build({
  entryPoints: ["vercel-api/handler.ts"],
  bundle: true,
  platform: "node",
  target: "node22",
  format: "esm",
  outfile: `${FUNC}/index.js`,
  logLevel: "info",
  banner: { js: "import{createRequire as __cr}from'node:module';const require=__cr(import.meta.url);" },
});

await writeFile(`${FUNC}/.vc-config.json`, JSON.stringify({
  runtime: "nodejs22.x",
  handler: "index.js",
  launcherType: "Nodejs",
  shouldAddHelpers: true,
}, null, 2));

// the bundle is ESM, so the function needs to be told that
await writeFile(`${FUNC}/package.json`, JSON.stringify({ type: "module" }, null, 2));

// 3. routing: every /api/* path onto the one function, everything else to the app
await writeFile(`${OUT}/config.json`, JSON.stringify({
  version: 3,
  routes: [
    { src: "/api/tools/([^/]+)", dest: "/api/index?route=tools&name=$1" },
    { src: "/api/tools", dest: "/api/index?route=tools" },
    { src: "/api/health", dest: "/api/index?route=health" },
    { handle: "filesystem" },
    { src: "/.*", dest: "/index.html" },
  ],
}, null, 2));

console.log("build output ready in", OUT);
