import { useState } from "react";
import { ShieldCheck } from "lucide-react";
import ResultPanel from "../components/ResultPanel";
import ErrorNote from "../components/ErrorNote";
import { Field, ScreenHeader, SubmitButton } from "../components/ui";
import { VerdictPill } from "../components/risk";
import { toneFor } from "../lib/risk-tone";
import { useTool } from "../lib/useTool";
import type { PayResult } from "../lib/tools";
import type { Activity } from "../lib/history";

const PART_LABEL: Record<string, string> = { message: "Message", url: "Link", upi: "UPI ID", phone: "Phone" };

interface Props {
  onRecord: (a: Omit<Activity, "id" | "at">) => void;
  onSettings: () => void;
}

/** Combined check before paying someone: before_you_pay. Sentinel never moves money. */
export default function PayScreen({ onRecord, onSettings }: Props) {
  const [upiId, setUpiId] = useState("");
  const [url, setUrl] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const { data, loading, error, run } = useTool<PayResult>();
  const filled = [upiId, url, phone, message].some((v) => v.trim());

  async function check() {
    const args: Record<string, string> = {};
    if (upiId.trim()) args.upiId = upiId.trim();
    if (url.trim()) args.url = url.trim();
    if (phone.trim()) args.phone = phone.trim();
    if (message.trim()) args.message = message;
    const out = await run("before_you_pay", args);
    if (out) onRecord({ kind: "pay-check", title: args.upiId ?? args.phone ?? args.url ?? "Payment request", score: out.overallRiskScore, verdict: out.overallVerdict });
  }

  const parts = Object.entries(data?.individualChecks ?? {});

  return (
    <>
      <ScreenHeader eyebrow="Before you pay" title="Check the payee first" sub="Add whatever you have. ScamShield checks each part and gives one verdict." />

      <Field id="pay-upi" label="UPI ID" optional>
        <input id="pay-upi" value={upiId} onChange={(e) => setUpiId(e.target.value)} placeholder="name@bank" inputMode="email" autoCapitalize="off" autoComplete="off" spellCheck={false} className="field font-mono" />
      </Field>
      <Field id="pay-phone" label="Their phone number" optional>
        <input id="pay-phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98765 43210" inputMode="tel" className="field font-mono" />
      </Field>
      <Field id="pay-url" label="Payment link" optional>
        <input id="pay-url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://…" inputMode="url" autoCapitalize="off" autoComplete="off" spellCheck={false} className="field font-mono" />
      </Field>
      <Field id="pay-msg" label="The message asking you to pay" optional>
        <textarea id="pay-msg" value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Paste it here…" className="field min-h-24 resize-none leading-relaxed" />
      </Field>

      <SubmitButton loading={loading} label="Check before paying" busy="Checking…" icon={<ShieldCheck size={18} />} onClick={() => void check()} disabled={!filled} />
      <p className="text-[12px] text-faint mt-3 text-center">Sentinel only checks. It never asks for a PIN or OTP and never sends money.</p>

      {error && <ErrorNote text={error} onSettings={onSettings} />}

      {data && (
        <ResultPanel label="Overall verdict" score={data.overallRiskScore} verdict={data.overallVerdict} recommendation={data.recommendation} disclaimer={data.disclaimer}>
          {parts.length > 0 && (
            <>
              <p className="eyebrow mt-5 mb-2">Each part</p>
              <ul className="grid gap-2">
                {parts.map(([key, part]) => (
                  <li key={key} className="tile flex items-center justify-between p-3">
                    <span className="text-[14px] font-medium">{PART_LABEL[key] ?? key}</span>
                    <span className="flex items-center gap-2">
                      <span className="num text-[15px] font-medium">{part.riskScore ?? "—"}</span>
                      {part.verdict && <VerdictPill tone={toneFor(part.riskScore)} label={part.verdict.replace(" Risk", "")} />}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </ResultPanel>
      )}
    </>
  );
}
