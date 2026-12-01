import { MessageSquareText, Link2, AtSign, Phone, ScanLine, ShieldCheck, Users, FileText, ClipboardList } from "lucide-react";
import type { Activity, ActivityKind } from "../lib/history";
import { timeAgo } from "../lib/history";
import { toneFor } from "../lib/risk-tone";
import { VerdictPill } from "./risk";

const ICON: Record<ActivityKind, typeof Phone> = {
  message: MessageSquareText, link: Link2, upi: AtSign, phone: Phone, qr: ScanLine,
  "pay-check": ShieldCheck, family: Users, complaint: FileText, tracker: ClipboardList,
};
const LABEL: Record<ActivityKind, string> = {
  message: "Message", link: "Link", upi: "UPI ID", phone: "Phone number", qr: "QR code",
  "pay-check": "Before you pay", family: "Family Guard", complaint: "Bank complaint draft", tracker: "Complaint tracker",
};

export default function ActivityList({ items }: { items: Activity[] }) {
  return (
    <ul className="card divide-y divide-line overflow-hidden">
      {items.map((a) => {
        const Icon = ICON[a.kind] ?? ShieldCheck;
        const tone = toneFor(a.score);
        return (
          <li key={a.id} className="flex items-center gap-3.5 p-3.5">
            <div className="icon-tile bg-surface"><Icon size={17} className="text-ink" /></div>
            <div className="flex-1 min-w-0">
              <p className="text-[14px] font-semibold truncate">{a.title}</p>
              <p className="text-[12px] text-muted truncate">{LABEL[a.kind] ?? a.kind} · {timeAgo(a.at)}</p>
            </div>
            {typeof a.score === "number" ? (
              <div className="flex flex-col items-end gap-1">
                <span className="num text-[15px] font-medium">{a.score}</span>
                {a.verdict && <VerdictPill tone={tone} label={a.verdict.replace(" Risk", "")} />}
              </div>
            ) : a.detail ? (
              <span className="text-[12px] text-muted">{a.detail}</span>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}
