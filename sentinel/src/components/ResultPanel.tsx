import { useEffect, useRef, type ReactNode } from "react";
import { motion } from "motion/react";
import { RiskMeter, VerdictPill } from "./risk";
import { toneFor } from "../lib/risk-tone";
import { useCountUp } from "../lib/useCountUp";

interface Props {
  label: string;
  score: number | null | undefined;
  verdict: string | undefined;
  threat?: boolean;
  findings?: string[];
  recommendation?: string;
  notes?: string[];
  disclaimer?: string;
  children?: ReactNode;
}

/** One way to show any ScamShield result: score, band, meter, findings, advice, limits. */
export default function ResultPanel({ label, score, verdict, threat, findings, recommendation, notes, disclaimer, children }: Props) {
  const tone = toneFor(score, threat);
  const shown = Math.round(useCountUp(typeof score === "number" ? score : 0, 800));
  const panel = useRef<HTMLElement>(null);

  // On a phone the result renders below the button that asked for it, off screen.
  useEffect(() => {
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    panel.current?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
  }, [score, verdict]);

  return (
    <motion.section
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
      ref={panel}
      className={`tone-panel tone-${tone} p-5 mt-5 scroll-mt-4`}
      aria-live="polite"
    >
      <div className="flex items-center justify-between gap-3">
        <span className="eyebrow">{label}</span>
        <VerdictPill tone={tone} label={threat ? "Security threat" : verdict ?? "No verdict"} />
      </div>
      <p className="num text-[44px] font-medium leading-none mt-4">
        {typeof score === "number" ? shown : "N/A"}
        <span className="text-faint text-[17px] ml-1">/100</span>
      </p>
      <div className="mt-3"><RiskMeter score={score} tone={tone} /></div>

      {threat && <p className="text-[14px] text-risk-crit mt-4">Prompt injection detected. AI analysis was not used for this input.</p>}

      {findings && (
        <>
          <p className="eyebrow mt-5 mb-2">What ScamShield found</p>
          {findings.length ? (
            <ul className="grid gap-1.5">
              {findings.map((f) => (
                <li key={f} className="flex gap-2 text-[14px] leading-snug"><span className="tone-text">◆</span><span>{f}</span></li>
              ))}
            </ul>
          ) : (
            <p className="text-[14px] text-muted">No warning signs matched. That does not make it safe.</p>
          )}
        </>
      )}

      {recommendation && (
        <div className="bg-ink text-ground rounded-lg p-4 mt-5">
          <p className="eyebrow !text-inv-muted">What to do</p>
          <p className="text-[15px] font-medium mt-2 leading-snug">{recommendation}</p>
        </div>
      )}

      {children}

      {notes?.map((n) => <p key={n} className="text-[13px] text-risk-mid mt-3">{n}</p>)}
      {disclaimer && <p className="text-[12px] text-faint mt-4 leading-relaxed">{disclaimer}</p>}
    </motion.section>
  );
}
