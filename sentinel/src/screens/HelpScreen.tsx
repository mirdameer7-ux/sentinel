import { useEffect, useState } from "react";
import { Phone, ExternalLink, TriangleAlert, FileText, ClipboardList, LoaderCircle } from "lucide-react";
import ErrorNote from "../components/ErrorNote";
import { Field, ScreenHeader, Segmented, ShareRow, SubmitButton } from "../components/ui";
import { useTool } from "../lib/useTool";
import type { ComplaintResult, GoldenHourResult, TrackerResult } from "../lib/tools";
import type { Activity } from "../lib/history";

type Section = "golden" | "complaint" | "tracker";
const STATUSES = ["Submitted", "Under Review", "Investigation", "Resolved", "Rejected"] as const;

interface Props {
  onRecord: (a: Omit<Activity, "id" | "at">) => void;
  onSettings: () => void;
}

export default function HelpScreen({ onRecord, onSettings }: Props) {
  const [section, setSection] = useState<Section>("golden");
  return (
    <>
      <ScreenHeader eyebrow="Help" title="Lost money to a scam?" sub="Act fast. These steps and drafts come from ScamShield's response tools." />
      <Segmented
        label="Help section"
        value={section}
        onChange={setSection}
        options={[{ value: "golden", label: "First hour" }, { value: "complaint", label: "Complaint" }, { value: "tracker", label: "Tracker" }]}
      />
      <div className="mt-5">
        {section === "golden" && <GoldenHour onSettings={onSettings} />}
        {section === "complaint" && <Complaint onRecord={onRecord} onSettings={onSettings} />}
        {section === "tracker" && <Tracker onRecord={onRecord} onSettings={onSettings} />}
      </div>
    </>
  );
}

function GoldenHour({ onSettings }: { onSettings: () => void }) {
  const { data, loading, error, run } = useTool<GoldenHourResult>();
  useEffect(() => { void run("golden_hour_help", {}); }, [run]);
  const steps: string[] = data?.emergencySteps ?? [];
  const warnings: string[] = data?.safetyWarnings ?? [];

  return (
    <>
      <div className="rounded-xl bg-ink text-ground p-5">
        <p className="eyebrow !text-inv-muted">The first hour matters</p>
        <p className="text-[18px] font-semibold leading-snug mt-2">The sooner your bank and 1930 know, the better the chance to stop the money.</p>
        <div className="grid grid-cols-2 gap-2.5 mt-4">
          <a href="tel:1930" className="btn bg-ground text-ink"><Phone size={17} /> Call 1930</a>
          <a href="https://cybercrime.gov.in" target="_blank" rel="noreferrer" className="btn border border-ground/25 text-ground"><ExternalLink size={16} /> Report online</a>
        </div>
      </div>
      {loading && <p className="flex items-center gap-2 text-muted text-[14px] mt-5"><LoaderCircle size={16} className="animate-spin" /> Loading steps…</p>}
      {error && <ErrorNote text={error} onSettings={onSettings} />}
      {steps.length > 0 && (
        <>
          <p className="eyebrow mt-6 mb-3">Do this now</p>
          <ol className="grid gap-2.5">
            {steps.map((s, i) => (
              <li key={s} className="card flex gap-3 p-3.5">
                <span className="num grid place-items-center w-7 h-7 rounded-md bg-ink text-ground text-[13px] font-medium flex-none">{i + 1}</span>
                <span className="text-[14px] leading-snug pt-1">{s.replace("https://cybercrime.gov.in", "cybercrime.gov.in")}</span>
              </li>
            ))}
          </ol>
        </>
      )}
      {warnings.length > 0 && (
        <div className="tone-panel tone-crit p-4 mt-5">
          <p className="flex items-center gap-2 eyebrow !text-risk-crit"><TriangleAlert size={14} /> Never</p>
          <ul className="grid gap-1.5 mt-3">{warnings.map((w) => <li key={w} className="text-[14px]">{w}</li>)}</ul>
        </div>
      )}
      {data?.disclaimer && <p className="text-[12px] text-faint mt-4">{data.disclaimer}</p>}
    </>
  );
}

function Complaint({ onRecord, onSettings }: { onRecord: Props["onRecord"]; onSettings: () => void }) {
  const [f, setF] = useState({ bankName: "", amountLost: "", transactionId: "", incidentDate: "", incidentDescription: "" });
  const [copied, setCopied] = useState(false);
  const { data, loading, error, run } = useTool<ComplaintResult>();
  const ready = Object.values(f).every((v) => v.trim());
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((x) => ({ ...x, [k]: e.target.value }));

  async function draft() {
    setCopied(false);
    const out = await run("generate_bank_complaint", f);
    if (out) onRecord({ kind: "complaint", title: f.bankName, detail: out.status });
  }

  return (
    <>
      <p className="text-[14px] text-muted mb-4">Fill in what happened and get a complaint letter for your bank. Do not include your OTP, PIN, CVV or full card number.</p>
      <Field id="c-bank" label="Bank"><input id="c-bank" value={f.bankName} onChange={set("bankName")} placeholder="Your bank's name" className="field" /></Field>
      <div className="grid grid-cols-2 gap-2.5 mt-4 *:mt-0">
        <Field id="c-amount" label="Amount lost (₹)"><input id="c-amount" value={f.amountLost} onChange={set("amountLost")} inputMode="decimal" placeholder="2500" className="field num" /></Field>
        <Field id="c-date" label="Date"><input id="c-date" type="date" value={f.incidentDate} onChange={set("incidentDate")} className="field" /></Field>
      </div>
      <Field id="c-txn" label="Transaction ID / UTR"><input id="c-txn" value={f.transactionId} onChange={set("transactionId")} autoCapitalize="characters" className="field font-mono" /></Field>
      <Field id="c-desc" label="What happened"><textarea id="c-desc" value={f.incidentDescription} onChange={set("incidentDescription")} placeholder="Who contacted you, what they said, how you paid…" className="field min-h-24 resize-none leading-relaxed" /></Field>
      <SubmitButton loading={loading} label="Write complaint draft" busy="Writing…" icon={<FileText size={18} />} onClick={() => void draft()} disabled={!ready} />
      {error && <ErrorNote text={error} onSettings={onSettings} />}
      {data?.complaintDraft && (
        <section className="mt-5" aria-live="polite">
          <div className="flex items-center justify-between mb-2">
            <p className="eyebrow">{data.status ?? "Draft generated"}</p>
            {copied && <span className="pill bg-surface text-ink">Copied</span>}
          </div>
          <pre className="card p-4 text-[13px] leading-relaxed whitespace-pre-wrap font-mono">{data.complaintDraft}</pre>
          <ShareRow text={data.complaintDraft} title={data.subject ?? "Bank complaint"} onCopied={() => setCopied(true)} />
          {data.safetyNote && <p className="text-[12px] text-faint mt-3">{data.safetyNote}</p>}
        </section>
      )}
    </>
  );
}

function Tracker({ onRecord, onSettings }: { onRecord: Props["onRecord"]; onSettings: () => void }) {
  const [f, setF] = useState({ acknowledgmentNumber: "", complaintDate: "", amountLost: "", currentStatus: "Submitted" as (typeof STATUSES)[number], notes: "" });
  const { data, loading, error, run } = useTool<TrackerResult>();
  const ready = f.acknowledgmentNumber.trim() && f.complaintDate && f.amountLost.trim();
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF((x) => ({ ...x, [k]: e.target.value }));

  async function track() {
    const { notes, ...rest } = f;
    const out = await run("track_complaint", notes.trim() ? { ...rest, notes } : rest);
    if (out) onRecord({ kind: "tracker", title: f.acknowledgmentNumber, detail: f.currentStatus });
  }

  return (
    <>
      <p className="text-[14px] text-muted mb-4">Keep your complaint details in one place and see the next step for its status.</p>
      <Field id="t-ack" label="Acknowledgment number"><input id="t-ack" value={f.acknowledgmentNumber} onChange={set("acknowledgmentNumber")} autoCapitalize="characters" className="field font-mono" /></Field>
      <div className="grid grid-cols-2 gap-2.5 mt-4 *:mt-0">
        <Field id="t-date" label="Filed on"><input id="t-date" type="date" value={f.complaintDate} onChange={set("complaintDate")} className="field" /></Field>
        <Field id="t-amount" label="Amount (₹)"><input id="t-amount" value={f.amountLost} onChange={set("amountLost")} inputMode="decimal" className="field num" /></Field>
      </div>
      <Field id="t-status" label="Current status">
        <select id="t-status" value={f.currentStatus} onChange={set("currentStatus")} className="field appearance-none">
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
      </Field>
      <Field id="t-notes" label="Notes" optional><input id="t-notes" value={f.notes} onChange={set("notes")} className="field" /></Field>
      <SubmitButton loading={loading} label="Get next step" busy="Checking…" icon={<ClipboardList size={18} />} onClick={() => void track()} disabled={!ready} />
      {error && <ErrorNote text={error} onSettings={onSettings} />}
      {data && (
        <section className="card p-5 mt-5" aria-live="polite">
          <p className="eyebrow">Next step · {data.currentStatus}</p>
          <p className="text-[17px] font-semibold leading-snug mt-2">{data.nextAction}</p>
          <p className="text-[14px] text-muted mt-3">{data.reminder}</p>
          <p className="text-[12px] text-faint mt-3">{data.limitation}</p>
        </section>
      )}
    </>
  );
}
