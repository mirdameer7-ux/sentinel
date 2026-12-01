// The one boundary between this view and ScamShield.
//
// McpHostAdapter is the real path: the MCP Apps host proxies tools/call to the
// ScamShield server that served this view, so the browser never touches stdio
// or an HTTP endpoint. SAMPLE_OUTCOME is a captured response, used only when a
// person asks to see one while no host is connected, and always labelled.

import type { App } from "@modelcontextprotocol/ext-apps";
import { parseCheckUpi, type CheckOutcome } from "./check-upi";

export const CHECK_TOOL = "check_upi";

export interface UpiCheckAdapter {
  readonly live: boolean;
  check(upiId: string): Promise<CheckOutcome>;
}

export class McpHostAdapter implements UpiCheckAdapter {
  readonly live = true;
  constructor(private readonly app: App) {}

  async check(upiId: string): Promise<CheckOutcome> {
    const caps = this.app.getHostCapabilities();
    if (!caps?.serverTools) {
      return {
        kind: "unavailable",
        message: "This host shows the view but does not let it call server tools, so check_upi cannot run here.",
      };
    }
    const started = performance.now();
    try {
      const result = await this.app.callServerTool(
        { name: CHECK_TOOL, arguments: { upiId } },
        { timeout: 20000 }
      );
      return parseCheckUpi(result, Math.round(performance.now() - started));
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      // A thrown error is a transport or host failure, not a tool result.
      if (/not found|unknown tool|no such tool/i.test(message)) {
        return { kind: "unavailable", message: `The connected server has no ${CHECK_TOOL} tool.` };
      }
      return {
        kind: "tool-error",
        message: `The host could not complete the call: ${message}`,
        raw: null,
        ms: Math.round(performance.now() - started),
      };
    }
  }
}

export class NoHostAdapter implements UpiCheckAdapter {
  readonly live = false;
  constructor(private readonly reason: string) {}
  async check(): Promise<CheckOutcome> {
    return { kind: "unavailable", message: this.reason };
  }
}

/**
 * Captured verbatim from `check_upi` on 1 Dec 2026 for the fictional ID
 * refund.claim@unknown. Shown only on request when no host is connected, and
 * always as a sample about that ID, never about the ID the person typed.
 */
const SAMPLE_RESPONSE = {
  content: [
    {
      type: "text",
      text: JSON.stringify(
        {
          tool: "check_upi",
          upiId: "refund.claim@unknown",
          formatValid: true,
          riskScore: 42,
          verdict: "Medium Risk",
          signalsDetected: 3,
          reasons: [
            "Suspicious keyword: refund: Suspicious keyword: refund",
            "Suspicious keyword: claim: Suspicious keyword: claim",
            "Unverified-looking identifier: Unverified-looking identifier",
          ],
          explanation: "3 distinct indicators contributed to this preliminary assessment.",
          detectedIndicators: [
            "Suspicious keyword: refund",
            "Suspicious keyword: claim",
            "Unverified-looking identifier",
          ],
          disclaimer: "UPI format analysis does not verify the account holder or establish fraud.",
        },
        null,
        2
      ),
    },
  ],
};

export function sampleOutcome(): CheckOutcome {
  const parsed = parseCheckUpi(SAMPLE_RESPONSE, 0);
  return parsed.kind === "result" ? { ...parsed, source: "sample" } : parsed;
}
