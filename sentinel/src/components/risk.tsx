// Shared risk presentation. The band's name is always printed next to its colour.
import type { Tone } from "../lib/risk-tone";

/** Four-segment meter; segments up to the score's band are filled. */
export function RiskMeter({ score, tone }: { score: number | null | undefined; tone: Tone }) {
  const s = typeof score === "number" ? score : -1;
  const on = [s >= 0, s >= 30, s >= 60, s >= 80];
  return (
    <div className={`meter tone-${tone}`} aria-hidden="true">
      {on.map((v, i) => <span key={i} className={v ? "on" : ""} style={{ ["--i" as string]: i }} />)}
    </div>
  );
}

export function VerdictPill({ label, tone }: { label: string; tone: Tone }) {
  return (
    <span className={`pill tone-pill tone-${tone}`}>
      <span className="dot" />
      {label}
    </span>
  );
}
