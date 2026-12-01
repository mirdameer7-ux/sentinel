import { useState } from "react";
import { Settings, Plug, ShieldCheck, Download, LoaderCircle, Check } from "lucide-react";
import Sheet from "../components/Sheet";
import ErrorNote from "../components/ErrorNote";
import { Field } from "../components/ui";
import { buildTimeApiUrl, describeApiBase, isValidApiUrl, saveApiUrl, savedApiUrl } from "../lib/config";
import { getHealth, errorText } from "../lib/api";
import { useTool } from "../lib/useTool";
import type { AuditResult } from "../lib/tools";

interface InstallEvent extends Event { prompt: () => Promise<void>; }

interface Props {
  onClose: () => void;
  onApiChanged: () => void;
  installPrompt: InstallEvent | null;
}

export default function SettingsSheet({ onClose, onApiChanged, installPrompt }: Props) {
  const [url, setUrl] = useState(savedApiUrl());
  const [test, setTest] = useState<{ state: "idle" | "testing" | "ok" | "fail"; text?: string }>({ state: "idle" });
  const audit = useTool<AuditResult>();
  const [standalone] = useState(() => window.matchMedia?.("(display-mode: standalone)").matches);
  const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent);

  const valid = isValidApiUrl(url);
  const target = url.trim().replace(/\/+$/, "");

  async function testAndSave() {
    if (!valid) return;
    setTest({ state: "testing" });
    try {
      const h = await getHealth(target || buildTimeApiUrl());
      saveApiUrl(target);
      onApiChanged();
      setTest({ state: "ok", text: `Connected · ${h.totalTools} tools · MCP ${h.mcpConnected ? "connected" : "disconnected"}` });
    } catch (err) {
      setTest({ state: "fail", text: errorText(err) });
    }
  }

  return (
    <Sheet title="Settings" icon={<Settings size={18} className="text-ink" />} onClose={onClose} footer="Settings stay on this device">
      <section>
        <p className="eyebrow mb-3 flex items-center gap-2"><Plug size={13} /> ScamShield API</p>
        <Field id="api-url" label="API address">
          <input
            id="api-url"
            value={url}
            onChange={(e) => { setUrl(e.target.value); setTest({ state: "idle" }); }}
            placeholder={buildTimeApiUrl() || "Same address as this app (/api)"}
            inputMode="url"
            autoCapitalize="off"
            autoComplete="off"
            spellCheck={false}
            className="field font-mono"
          />
        </Field>
        <p className="text-[12px] text-muted mt-2 leading-relaxed">
          Using <span className="font-mono text-ink break-all">{describeApiBase()}</span>. Leave empty for the default. On a phone, use your computer's address, e.g. http://192.168.1.20:5174 when you run <span className="font-mono">npm run dev:phone</span>.
        </p>
        {!valid && <p className="text-[13px] text-risk-crit mt-2">Enter a full http:// or https:// address.</p>}
        <button onClick={() => void testAndSave()} disabled={!valid || test.state === "testing"} className="btn btn-primary mt-4">
          {test.state === "testing" ? <><LoaderCircle size={18} className="animate-spin" /> Testing…</> : <>Test and save</>}
        </button>
        {test.state === "ok" && <p className="flex items-center gap-2 text-[14px] text-risk-low mt-3"><Check size={16} /> {test.text}</p>}
        {test.state === "fail" && <ErrorNote text={test.text ?? "Connection failed."} />}
        {savedApiUrl() && (
          <button onClick={() => { saveApiUrl(""); setUrl(""); onApiChanged(); }} className="btn btn-secondary mt-2.5">Reset to default</button>
        )}
      </section>

      <section className="mt-8">
        <p className="eyebrow mb-3 flex items-center gap-2"><ShieldCheck size={13} /> Security audit</p>
        <p className="text-[14px] text-muted">Ask ScamShield which tools and safety checks are running.</p>
        <button onClick={() => void audit.run("scamshield_security_audit", {})} disabled={audit.loading} className="btn btn-secondary mt-3">
          {audit.loading ? <><LoaderCircle size={18} className="animate-spin" /> Running…</> : "Run security audit"}
        </button>
        {audit.error && <ErrorNote text={audit.error} />}
        {audit.data && (
          <div className="card p-4 mt-3">
            <p className="text-[14px] font-semibold">{audit.data.auditStatus}</p>
            <p className="text-[12px] text-muted mt-0.5">{audit.data.totalTools} tools · version {audit.data.version}</p>
            <ul className="grid gap-1.5 mt-3">
              {(audit.data.safetyChecks as string[] | undefined)?.map((s) => (
                <li key={s} className="flex gap-2 text-[13px] leading-snug"><Check size={14} className="text-risk-low flex-none mt-0.5" />{s}</li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {!standalone && (
        <section className="mt-8">
          <p className="eyebrow mb-3 flex items-center gap-2"><Download size={13} /> Install</p>
          {installPrompt ? (
            <button onClick={() => void installPrompt.prompt()} className="btn btn-secondary">Add Sentinel to home screen</button>
          ) : (
            <p className="text-[14px] text-muted">
              {isIOS ? "In Safari, tap Share, then Add to Home Screen." : "Open your browser menu and choose Install app or Add to Home screen."}
            </p>
          )}
        </section>
      )}
    </Sheet>
  );
}
