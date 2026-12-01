import { useEffect, useRef, useState } from "react";
import { ScanSearch, ScanLine } from "lucide-react";
import ResultPanel from "../components/ResultPanel";
import ErrorNote from "../components/ErrorNote";
import { Field, ScreenHeader, Segmented, SubmitButton } from "../components/ui";
import { useTool } from "../lib/useTool";
import type { CheckResult } from "../lib/tools";
import type { Activity } from "../lib/history";

export type CheckType = "message" | "link" | "upi" | "phone";

const TOOL: Record<CheckType, { tool: string; arg: string; label: string; placeholder: string; hint: string }> = {
  message: { tool: "analyze_message", arg: "message", label: "Message", placeholder: "Paste the SMS, WhatsApp or email text…", hint: "Rules and AI read it for scam patterns." },
  link: { tool: "check_url", arg: "url", label: "Link", placeholder: "https://…", hint: "Checks the link's structure before you open it." },
  upi: { tool: "check_upi", arg: "upiId", label: "UPI ID", placeholder: "name@bank", hint: "Checks the ID's format and naming." },
  phone: { tool: "check_phone", arg: "phone", label: "Phone", placeholder: "+91 98765 43210", hint: "Checks Indian mobile number patterns." },
};

interface Props {
  type: CheckType;
  onType: (t: CheckType) => void;
  preset?: string;
  onRecord: (a: Omit<Activity, "id" | "at">) => void;
  onScan: () => void;
  onSettings: () => void;
}

export default function CheckScreen({ type, onType, preset, onRecord, onScan, onSettings }: Props) {
  const [values, setValues] = useState<Record<CheckType, string>>({ message: "", link: "", upi: preset ?? "", phone: "" });
  const { data, loading, error, run, reset } = useTool<CheckResult>();
  const cfg = TOOL[type];
  const value = values[type];

  // A UPI ID read from a QR code arrives as a preset (the screen is remounted for it) and is checked once.
  const presetChecked = useRef(false);
  useEffect(() => {
    if (preset && !presetChecked.current) {
      presetChecked.current = true;
      void runCheck("upi", preset);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function runCheck(kind: CheckType, input: string) {
    const text = input.trim();
    if (!text) return;
    const c = TOOL[kind];
    const out = await run(c.tool, { [c.arg]: text });
    if (out) onRecord({ kind: preset && kind === "upi" && text === preset ? "qr" : kind, title: text.length > 48 ? `${text.slice(0, 48)}…` : text, score: out.riskScore, verdict: out.verdict });
  }
  const check = () => runCheck(type, value);

  const hybrid = data?.hybridAssessment;
  const notes: string[] = [];
  if (type === "message" && data && hybrid && hybrid.aiAvailable !== true) notes.push("AI analysis unavailable: rule-based result only.");
  if ((type === "upi" || type === "phone") && data?.formatValid === false) notes.push(`Not a valid ${type === "upi" ? "UPI ID" : "Indian mobile number"} format.`);

  return (
    <>
      <ScreenHeader eyebrow="Check" title="Is this a scam?" sub={cfg.hint} />
      <Segmented
        label="What to check"
        value={type}
        onChange={(t) => { onType(t); reset(); }}
        options={(Object.keys(TOOL) as CheckType[]).map((k) => ({ value: k, label: TOOL[k].label }))}
      />

      <div className="mt-5">
        <Field id={`check-${type}`} label={cfg.label}>
          {type === "message" ? (
            <textarea
              id={`check-${type}`}
              value={value}
              onChange={(e) => { setValues((v) => ({ ...v, message: e.target.value })); }}
              placeholder={cfg.placeholder}
              className="field min-h-32 resize-none leading-relaxed"
            />
          ) : (
            <div className="flex gap-2">
              <input
                id={`check-${type}`}
                value={value}
                onChange={(e) => { setValues((v) => ({ ...v, [type]: e.target.value })); }}
                onKeyDown={(e) => { if (e.key === "Enter") void check(); }}
                placeholder={cfg.placeholder}
                inputMode={type === "phone" ? "tel" : type === "link" ? "url" : "email"}
                autoCapitalize="off"
                autoComplete="off"
                spellCheck={false}
                className="field font-mono"
              />
              {type === "upi" && (
                <button onClick={onScan} aria-label="Scan a UPI QR code" className="lift flex-none w-[52px] grid place-items-center rounded-md border border-line">
                  <ScanLine size={19} />
                </button>
              )}
            </div>
          )}
        </Field>
      </div>

      <SubmitButton loading={loading} label={`Check ${cfg.label.toLowerCase()}`} busy="Checking…" icon={<ScanSearch size={18} />} onClick={() => void check()} disabled={!value.trim()} />

      {error && <ErrorNote text={error} onSettings={onSettings} />}

      {data && (
        <ResultPanel
          label={`${cfg.label} check`}
          score={data.riskScore}
          verdict={data.verdict}
          threat={data.security?.promptInjectionDetected === true}
          findings={data.detectedIndicators ?? []}
          recommendation={data.recommendation}
          notes={notes}
          disclaimer={data.disclaimer}
        >
          {type === "message" && hybrid && (
            <div className="grid grid-cols-2 gap-2.5 mt-4">
              <div className="tile p-3"><p className="text-[12px] text-muted">Rule score</p><p className="num text-[20px] font-medium mt-1">{hybrid.ruleScore ?? "—"}</p></div>
              <div className="tile p-3"><p className="text-[12px] text-muted">AI score</p><p className="num text-[20px] font-medium mt-1">{hybrid.aiScore ?? "N/A"}</p></div>
            </div>
          )}
          {type === "phone" && data.normalizedPhone && (
            <p className="text-[13px] text-muted mt-4">Read as <span className="font-mono text-ink">{data.normalizedPhone}</span></p>
          )}
        </ResultPanel>
      )}
    </>
  );
}
