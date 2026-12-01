import { useState, type ReactNode } from "react";
import { LoaderCircle } from "lucide-react";
import { copyText } from "../lib/clipboard";

export function ScreenHeader({ eyebrow, title, sub, right }: { eyebrow?: string; title: string; sub?: string; right?: ReactNode }) {
  return (
    <header className="flex items-start justify-between gap-4 mb-6">
      <div>
        {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
        <h1 className="text-[28px] leading-[1.1] font-semibold tracking-[-0.03em]">{title}</h1>
        {sub && <p className="text-[15px] text-muted mt-2 leading-snug">{sub}</p>}
      </div>
      {right}
    </header>
  );
}

export function SubmitButton({ loading, label, busy, icon, onClick, disabled }: { loading: boolean; label: string; busy: string; icon: ReactNode; onClick: () => void; disabled?: boolean }) {
  return (
    <button onClick={onClick} disabled={loading || disabled} className="btn btn-primary mt-4">
      {loading ? <><LoaderCircle className="animate-spin" size={18} /> {busy}</> : <>{icon} {label}</>}
    </button>
  );
}

export function Field({ id, label, optional, children }: { id: string; label: string; optional?: boolean; children: ReactNode }) {
  return (
    <div className="mt-4">
      <label className="label" htmlFor={id}>
        {label} {optional && <span className="font-normal text-faint">(optional)</span>}
      </label>
      {children}
    </div>
  );
}

export function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div className="seg" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Copy, and share where the phone supports it. Says so when the browser refuses. */
export function ShareRow({ text, title, onCopied }: { text: string; title: string; onCopied?: () => void }) {
  const [failed, setFailed] = useState(false);
  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  return (
    <>
      <div className={`grid gap-2.5 mt-3 ${canShare ? "grid-cols-2" : "grid-cols-1"}`}>
        <button
          className="btn btn-secondary"
          onClick={async () => {
            const ok = await copyText(text);
            setFailed(!ok);
            if (ok) onCopied?.();
          }}
        >
          Copy text
        </button>
        {canShare && (
          <button className="btn btn-secondary" onClick={() => { navigator.share({ title, text }).catch(() => {}); }}>
            Share
          </button>
        )}
      </div>
      {failed && (
        <p role="alert" className="text-[13px] text-risk-mid mt-2">
          This browser would not let Sentinel copy. Select the text above and copy it by hand.
        </p>
      )}
    </>
  );
}
