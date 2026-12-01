// Risk bands follow ScamShield's scoring: 0-29 low, 30-59 medium, 60-79 high, 80-100 critical.

export type Tone = "low" | "mid" | "high" | "crit";

export function toneFor(score: number | null | undefined, threat = false): Tone {
  if (threat) return "crit";
  if (typeof score !== "number") return "mid";
  if (score >= 80) return "crit";
  if (score >= 60) return "high";
  if (score >= 30) return "mid";
  return "low";
}
