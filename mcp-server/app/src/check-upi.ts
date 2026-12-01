// Reads the response of ScamShield's existing `check_upi` tool.
//
// The contract is what src/index.ts returns today: one text content block
// holding JSON with these fields (no structuredContent):
//   tool, upiId, formatValid, riskScore, verdict, signalsDetected,
//   reasons, explanation, detectedIndicators, disclaimer
// check_upi returns no recommended actions and no uncertainty field, so this
// parser exposes neither. Scores and bands come from the server unchanged.

export interface CheckUpiResult {
  upiId: string;
  formatValid: boolean | null;
  riskScore: number;
  verdict: string;
  signalsDetected: number | null;
  /** detectedIndicators, falling back to reasons when absent. */
  evidence: string[];
  explanation: string | null;
  disclaimer: string | null;
}

export type CheckOutcome =
  | { kind: "result"; data: CheckUpiResult; raw: unknown; ms: number; source: "live" | "sample" }
  | { kind: "no-result"; message: string; raw: unknown; ms: number }
  | { kind: "tool-error"; message: string; raw: unknown; ms: number }
  | { kind: "unavailable"; message: string };

/** The band the server named, for styling only. Never derived from the score. */
export type Band = "low" | "medium" | "high" | "critical" | "unknown";

export function bandOf(verdict: string): Band {
  const v = verdict.toLowerCase();
  if (v.startsWith("critical")) return "critical";
  if (v.startsWith("high")) return "high";
  if (v.startsWith("medium")) return "medium";
  if (v.startsWith("low")) return "low";
  return "unknown";
}

/** The band thresholds in src/engines/fraud/risk-engine.ts, for the meter legend. */
export const BANDS: { band: Exclude<Band, "unknown">; label: string; from: number; to: number }[] = [
  { band: "low", label: "Low", from: 0, to: 29 },
  { band: "medium", label: "Medium", from: 30, to: 59 },
  { band: "high", label: "High", from: 60, to: 79 },
  { band: "critical", label: "Critical", from: 80, to: 100 },
];

interface ToolResultLike {
  isError?: boolean;
  content?: { type: string; text?: string }[];
  structuredContent?: unknown;
}

const str = (v: unknown) => (typeof v === "string" && v.trim() ? v : null);
const strs = (v: unknown) =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && x.trim() !== "") : [];

function firstText(result: ToolResultLike): string | null {
  return result.content?.find((c) => c.type === "text" && typeof c.text === "string")?.text ?? null;
}

// "Very short UPI username: Very short UPI username" -> "Very short UPI username"
function dedupeLabel(reason: string): string {
  const half = reason.split(": ");
  const mid = Math.floor(half.length / 2);
  if (half.length % 2 === 0 && half.slice(0, mid).join(": ") === half.slice(mid).join(": ")) {
    return half.slice(0, mid).join(": ");
  }
  return reason;
}

export function parseCheckUpi(result: unknown, ms: number): CheckOutcome {
  const r = (result ?? {}) as ToolResultLike;
  const text = firstText(r);

  if (r.isError) {
    return { kind: "tool-error", message: text ?? "check_upi reported an error without a message.", raw: result, ms };
  }
  if (!text) {
    return { kind: "no-result", message: "check_upi answered without any content.", raw: result, ms };
  }

  let data: Record<string, unknown>;
  try {
    data = JSON.parse(text) as Record<string, unknown>;
  } catch {
    return { kind: "no-result", message: "check_upi answered, but not with the JSON this view expects.", raw: result, ms };
  }

  if (str(data.error)) {
    return { kind: "tool-error", message: str(data.error)!, raw: result, ms };
  }

  const riskScore = typeof data.riskScore === "number" && Number.isFinite(data.riskScore) ? data.riskScore : null;
  const verdict = str(data.verdict);
  if (riskScore === null || !verdict) {
    return { kind: "no-result", message: "check_upi answered without a score or a risk band.", raw: result, ms };
  }

  const indicators = strs(data.detectedIndicators);
  return {
    kind: "result",
    source: "live",
    raw: result,
    ms,
    data: {
      upiId: str(data.upiId) ?? "",
      formatValid: typeof data.formatValid === "boolean" ? data.formatValid : null,
      riskScore,
      verdict,
      signalsDetected: typeof data.signalsDetected === "number" ? data.signalsDetected : null,
      evidence: indicators.length ? indicators : strs(data.reasons).map(dedupeLabel),
      explanation: str(data.explanation),
      disclaimer: str(data.disclaimer),
    },
  };
}
