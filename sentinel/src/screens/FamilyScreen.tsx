import { useState } from "react";
import { Users } from "lucide-react";
import ResultPanel from "../components/ResultPanel";
import ErrorNote from "../components/ErrorNote";
import { Field, ScreenHeader, ShareRow, SubmitButton } from "../components/ui";
import { useTool } from "../lib/useTool";
import type { FamilyResult } from "../lib/tools";
import type { Activity } from "../lib/history";

interface Props {
  onRecord: (a: Omit<Activity, "id" | "at">) => void;
  onSettings: () => void;
}

/** Review a message a family member received and get an alert to send them (family_guard_review). */
export default function FamilyScreen({ onRecord, onSettings }: Props) {
  const [message, setMessage] = useState("");
  const [sender, setSender] = useState("");
  const [contact, setContact] = useState("");
  const [copied, setCopied] = useState(false);
  const { data, loading, error, run } = useTool<FamilyResult>();

  async function review() {
    setCopied(false);
    const out = await run("family_guard_review", {
      forwardedMessage: message,
      ...(sender.trim() ? { senderLabel: sender.trim() } : {}),
      ...(contact.trim() ? { trustedContactName: contact.trim() } : {}),
    });
    if (out) onRecord({ kind: "family", title: contact.trim() ? `For ${contact.trim()}` : "Family message", score: out.riskScore, verdict: out.verdict });
  }

  return (
    <>
      <ScreenHeader eyebrow="Family Guard" title="Look out for family" sub="A parent got a message they're unsure about? Check it and send them a clear alert." />
      <Field id="f-msg" label="The message they received">
        <textarea id="f-msg" value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Paste it here…" className="field min-h-28 resize-none leading-relaxed" />
      </Field>
      <div className="grid grid-cols-2 gap-2.5 mt-4 *:mt-0">
        <Field id="f-sender" label="Sent by" optional><input id="f-sender" value={sender} onChange={(e) => setSender(e.target.value)} placeholder="Unknown number" className="field" /></Field>
        <Field id="f-contact" label="Alert for" optional><input id="f-contact" value={contact} onChange={(e) => setContact(e.target.value)} placeholder="Mum" className="field" /></Field>
      </div>
      <SubmitButton loading={loading} label="Review message" busy="Reviewing…" icon={<Users size={18} />} onClick={() => void review()} disabled={!message.trim()} />
      {error && <ErrorNote text={error} onSettings={onSettings} />}
      {data && (
        <>
          <ResultPanel
            label="Family Guard"
            score={data.riskScore}
            verdict={data.verdict}
            threat={data.security?.promptInjectionDetected === true}
            findings={data.detectedIndicators ?? []}
            disclaimer={data.disclaimer}
          />
          {data.notificationDraft && (
            <section className="mt-5">
              <div className="flex items-center justify-between mb-2">
                <p className="eyebrow">Alert · {data.notificationStatus ?? "Draft"}</p>
                {copied && <span className="pill bg-surface text-ink">Copied</span>}
              </div>
              <pre className="card p-4 text-[13px] leading-relaxed whitespace-pre-wrap font-mono">{data.notificationDraft}</pre>
              <ShareRow text={data.notificationDraft} title="ScamShield Family Guard alert" onCopied={() => setCopied(true)} />
            </section>
          )}
        </>
      )}
    </>
  );
}
