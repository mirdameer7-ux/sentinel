// MCP Apps glue for the UPI payment demo.
//
// Adds one launcher tool and one ui:// resource. The view it serves runs in
// the host's sandboxed iframe and calls the existing `check_upi` tool back
// through the host (app.callServerTool). No existing tool, schema or scoring
// rule is changed, and nothing here moves money or talks to a bank.

import {
  registerAppResource,
  registerAppTool,
  RESOURCE_MIME_TYPE,
} from "@modelcontextprotocol/ext-apps/server";
import type { McpServer } from "@modelcontextprotocol/server";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as z from "zod/v4";

export const UPI_PAYMENT_DEMO_URI = "ui://scamshield/upi-payment-demo.html";

const here = path.dirname(fileURLToPath(import.meta.url));
// Built by `npm run build:app` (vite + vite-plugin-singlefile).
const BUILT_VIEW = path.resolve(here, "../../app/dist/upi-payment-demo.html");

const NOT_BUILT_VIEW = `<!doctype html><html lang="en"><meta charset="utf-8">
<body style="font:16px system-ui;padding:24px;background:#111;color:#f2f2f2">
<p>The ScamShield payment demo view has not been built yet.</p>
<p>Run <code>npm run build:app</code> in <code>mcp-server</code>, then reopen it.</p>
</body></html>`;

export function registerUpiPaymentDemo(server: McpServer) {
  registerAppTool(
    server,
    "open_upi_payment_demo",
    {
      title: "Open UPI Payment Demo",
      description:
        "Opens a simulated UPI payment screen where the user can check a recipient's UPI ID with ScamShield's check_upi tool before a simulated payment review. " +
        "No money moves, no bank or payment gateway is contacted, and no PIN or OTP is ever requested. " +
        "Optional upiId and amount only prefill the form; the check runs when the user presses the button.",
      inputSchema: z.object({
        upiId: z.string().max(300).optional(),
        amount: z.string().max(20).optional(),
      }),
      _meta: { ui: { resourceUri: UPI_PAYMENT_DEMO_URI } },
    },
    async ({ upiId, amount }) => {
      const prefill = {
        upiId: upiId?.trim() || null,
        amount: amount?.trim() || null,
      };
      return {
        content: [
          {
            type: "text" as const,
            text:
              "Opened the ScamShield UPI payment demo. It is a simulation: no money moves and no bank is contacted. " +
              "The recipient check runs only when the user presses \"Check with ScamShield\", using the check_upi tool." +
              (prefill.upiId ? ` Prefilled UPI ID: ${prefill.upiId}.` : ""),
          },
        ],
        structuredContent: { demo: true, prefill },
      };
    }
  );

  registerAppResource(
    server,
    "ScamShield UPI payment demo",
    UPI_PAYMENT_DEMO_URI,
    {
      mimeType: RESOURCE_MIME_TYPE,
      description: "Simulated UPI payment screen that checks a recipient with check_upi.",
    },
    async () => {
      let html: string;
      try {
        html = await fs.readFile(BUILT_VIEW, "utf-8");
      } catch {
        html = NOT_BUILT_VIEW;
      }
      return {
        contents: [
          {
            uri: UPI_PAYMENT_DEMO_URI,
            mimeType: RESOURCE_MIME_TYPE,
            text: html,
            _meta: {
              ui: {
                // Web fonts only; the view makes no network calls of its own.
                csp: {
                  resourceDomains: [
                    "https://fonts.googleapis.com",
                    "https://fonts.gstatic.com",
                  ],
                },
                prefersBorder: true,
              },
            },
          },
        ],
      };
    }
  );
}
