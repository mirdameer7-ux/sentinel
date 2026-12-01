import { motion } from "motion/react";
import { MessageSquareText, Link2, AtSign, Phone, ScanLine, ShieldCheck, Siren, ChevronRight, Settings, RefreshCw, Shield } from "lucide-react";
import Guilloche from "../components/Guilloche";
import ActivityList from "../components/ActivityList";
import type { Activity } from "../lib/history";
import type { HealthState } from "../lib/useHealth";
import type { CheckType } from "./CheckScreen";

interface Props {
  health: HealthState;
  recheck: () => void;
  activity: Activity[];
  onCheck: (type: CheckType) => void;
  onScan: () => void;
  onPay: () => void;
  onHelp: () => void;
  onHistory: () => void;
  onSettings: () => void;
}

const QUICK: { type: CheckType; label: string; icon: typeof Phone }[] = [
  { type: "message", label: "Message", icon: MessageSquareText },
  { type: "link", label: "Link", icon: Link2 },
  { type: "upi", label: "UPI ID", icon: AtSign },
  { type: "phone", label: "Phone", icon: Phone },
];

export default function HomeScreen({ health, recheck, activity, onCheck, onScan, onPay, onHelp, onHistory, onSettings }: Props) {
  const online = health.kind === "online" && health.health.mcpConnected;
  const statusTitle = health.kind === "checking" ? "Connecting…" : online ? "Sentinel is on guard" : health.kind === "online" ? "Tools not connected" : "Sentinel is offline";
  const statusDetail =
    health.kind === "online"
      ? `${health.health.totalTools} ScamShield tools · MCP ${health.health.mcpConnected ? "connected" : "disconnected"}`
      : health.kind === "offline"
        ? "The ScamShield API cannot be reached. Checks will not run."
        : "Reaching the ScamShield API";

  return (
    <>
      <header className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="icon-tile bg-ink"><Shield size={20} className="text-ground" strokeWidth={2} /></div>
          <div>
            <p className="text-[18px] font-semibold tracking-[-0.02em] leading-tight">Sentinel</p>
            <p className="text-[13px] text-muted leading-tight mt-0.5">by ScamShield</p>
          </div>
        </div>
        <button onClick={onSettings} aria-label="Settings" className="lift w-11 h-11 grid place-items-center rounded-lg border border-line">
          <Settings size={19} />
        </button>
      </header>

      {/* Live status from GET /api/health */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="vault rounded-xl p-6"
      >
        <Guilloche className="guilloche" />
        <div className="relative z-10 flex items-center justify-between">
          <p className="eyebrow !text-inv-muted">Sentinel status</p>
          <span className={`flex items-center gap-2 text-[12px] font-medium ${online ? "text-[#8fdcae]" : health.kind === "checking" ? "text-inv-muted" : "text-[#f39a95]"}`}>
            <span className="live-dot" /> {online ? "Live" : health.kind === "checking" ? "…" : "Offline"}
          </span>
        </div>
        <p className="relative z-10 text-[30px] leading-[1.1] font-semibold tracking-[-0.03em] mt-5 max-w-[15ch]">{statusTitle}</p>
        <div className="relative z-10 flex items-center justify-between gap-3 mt-6 pt-4 border-t border-ground/10">
          <span className="text-[13px] text-inv-muted leading-snug">{statusDetail}</span>
          {health.kind !== "checking" && !online && (
            <button onClick={recheck} className="pill bg-ground text-ink flex-none tap"><RefreshCw size={13} /> Retry</button>
          )}
        </div>
      </motion.section>

      {/* Main action */}
      <button onClick={() => onCheck("message")} className="lift w-full text-left card p-5 mt-4 flex items-center gap-4">
        <div className="icon-tile bg-ink w-12 h-12"><ShieldCheck size={22} className="text-ground" /></div>
        <div className="flex-1">
          <p className="text-[17px] font-semibold tracking-[-0.01em]">Check something suspicious</p>
          <p className="text-[13px] text-muted mt-0.5">A message, link, UPI ID or phone number</p>
        </div>
        <ChevronRight size={20} className="text-faint" />
      </button>

      <section className="grid grid-cols-5 gap-2 mt-3" aria-label="Quick checks">
        {QUICK.map(({ type, label, icon: Icon }, i) => (
          <motion.button
            key={type}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.12 + i * 0.05, ease: [0.22, 1, 0.36, 1] }}
            onClick={() => onCheck(type)}
            className="lift tile flex flex-col items-center justify-center gap-1.5 h-[78px] hover:bg-surface-2"
          >
            <Icon size={19} strokeWidth={1.8} />
            <span className="text-[11px] font-medium">{label}</span>
          </motion.button>
        ))}
        <motion.button
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.32, ease: [0.22, 1, 0.36, 1] }}
          onClick={onScan}
          className="lift tile flex flex-col items-center justify-center gap-1.5 h-[78px] hover:bg-surface-2"
        >
          <ScanLine size={19} strokeWidth={1.8} />
          <span className="text-[11px] font-medium">Scan QR</span>
        </motion.button>
      </section>

      <div className="grid grid-cols-2 gap-3 mt-3">
        <button onClick={onPay} className="lift card p-4 text-left">
          <ShieldCheck size={19} />
          <p className="text-[15px] font-semibold mt-3">Before you pay</p>
          <p className="text-[12px] text-muted mt-0.5">Check a payee in one go</p>
        </button>
        <button onClick={onHelp} className="lift card p-4 text-left">
          <Siren size={19} className="text-risk-crit" />
          <p className="text-[15px] font-semibold mt-3">Lost money?</p>
          <p className="text-[12px] text-muted mt-0.5">Golden Hour steps</p>
        </button>
      </div>

      {activity.length > 0 && (
        <section className="mt-8">
          <div className="flex items-center justify-between mb-3">
            <h2 className="eyebrow">Recent activity</h2>
            <button onClick={onHistory} className="tap px-1 text-[13px] font-medium underline underline-offset-4 decoration-line hover:decoration-ink">View all</button>
          </div>
          <ActivityList items={activity.slice(0, 3)} />
        </section>
      )}
    </>
  );
}
