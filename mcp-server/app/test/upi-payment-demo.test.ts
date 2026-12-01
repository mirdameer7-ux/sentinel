// Integration test: starts the real ScamShield MCP server over stdio and checks
// that (1) the MCP Apps glue is registered, (2) the original tools are intact,
// and (3) the view's parser reads live check_upi responses correctly.
//
// Run from mcp-server/: npm run build:app && npm run test:app

import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";
import { parseCheckUpi } from "../src/check-upi";

const serverDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const ORIGINAL_TOOLS = [
  "analyze_message", "check_url", "check_upi", "check_phone", "before_you_pay",
  "golden_hour_help", "generate_bank_complaint", "track_complaint",
  "family_guard_review", "scamshield_security_audit",
];

let passed = 0;
async function test(name: string, fn: () => Promise<void>) {
  await fn();
  passed += 1;
  console.log(`PASS ${name}`);
}

const client = new Client({ name: "upi-demo-test", version: "1.0.0" });
await client.connect(
  new StdioClientTransport({
    command: process.execPath,
    args: ["--import", "tsx", "src/index.ts"],
    cwd: serverDir,
    stderr: "inherit",
  })
);

try {
  const { tools } = await client.listTools();
  const byName = Object.fromEntries(tools.map((t) => [t.name, t]));

  await test("original ten tools are still registered", async () => {
    for (const name of ORIGINAL_TOOLS) assert.ok(byName[name], `missing ${name}`);
    assert.equal(tools.length, ORIGINAL_TOOLS.length + 1);
  });

  await test("check_upi schema is unchanged", async () => {
    const schema = byName.check_upi!.inputSchema as { properties: Record<string, unknown>; required: string[] };
    assert.deepEqual(Object.keys(schema.properties), ["upiId"]);
    assert.deepEqual(schema.required, ["upiId"]);
    assert.equal(byName.check_upi!._meta, undefined);
  });

  const resourceUri = (byName.open_upi_payment_demo?._meta as { ui?: { resourceUri?: string } } | undefined)?.ui
    ?.resourceUri;

  await test("open_upi_payment_demo links to a ui:// resource", async () => {
    assert.equal(resourceUri, "ui://scamshield/upi-payment-demo.html");
  });

  await test("the ui:// resource serves the built MCP App view", async () => {
    const res = await client.readResource({ uri: resourceUri! });
    const item = res.contents[0] as { mimeType?: string; text?: string };
    assert.equal(item.mimeType, "text/html;profile=mcp-app");
    assert.ok(item.text?.includes("ScamShield Pay"), "view not built: run npm run build:app");
  });

  await test("the launcher only prefills and never runs a check", async () => {
    const r = await client.callTool({
      name: "open_upi_payment_demo",
      arguments: { upiId: "asha.rao@okdemo", amount: "250" },
    });
    const sc = r.structuredContent as { demo: boolean; prefill: { upiId: string; amount: string } };
    assert.equal(sc.demo, true);
    assert.deepEqual(sc.prefill, { upiId: "asha.rao@okdemo", amount: "250" });
    const text = (r.content as { text: string }[])[0]!.text;
    assert.ok(!/riskScore|verdict/.test(text));
    assert.match(text, /no money moves/i);
  });

  const call = (upiId: string) => client.callTool({ name: "check_upi", arguments: { upiId } });

  await test("live check_upi: plain fictional ID parses as a result", async () => {
    const o = parseCheckUpi(await call("asha.rao@okdemo"), 0);
    assert.equal(o.kind, "result");
    if (o.kind !== "result") return;
    assert.equal(o.data.upiId, "asha.rao@okdemo");
    assert.equal(o.data.formatValid, true);
    assert.equal(typeof o.data.riskScore, "number");
    assert.ok(o.data.verdict.length > 0);
    assert.ok(o.data.disclaimer?.includes("does not verify the account holder"));
  });

  await test("live check_upi: lure words come back as evidence", async () => {
    const o = parseCheckUpi(await call("refund.claim@unknown"), 0);
    assert.equal(o.kind, "result");
    if (o.kind !== "result") return;
    assert.ok(o.data.evidence.some((e) => /refund/i.test(e)));
    assert.ok(o.data.evidence.every((e) => !/: .*: /.test(e)), "evidence should not repeat labels");
  });

  await test("live check_upi: badly formed ID reports formatValid false", async () => {
    const o = parseCheckUpi(await call("r@demo"), 0);
    assert.equal(o.kind, "result");
    if (o.kind !== "result") return;
    assert.equal(o.data.formatValid, false);
  });

  await test("live check_upi: empty ID is a tool error, not a score", async () => {
    const o = parseCheckUpi(await call(""), 0);
    assert.equal(o.kind, "tool-error");
  });

  await test("parser: missing score is a no-result", async () => {
    const o = parseCheckUpi({ content: [{ type: "text", text: JSON.stringify({ tool: "check_upi" }) }] }, 0);
    assert.equal(o.kind, "no-result");
    const empty = parseCheckUpi({ content: [] }, 0);
    assert.equal(empty.kind, "no-result");
  });

  console.log(`\nALL ${passed} UPI PAYMENT DEMO TESTS PASSED`);
} finally {
  await client.close();
}
