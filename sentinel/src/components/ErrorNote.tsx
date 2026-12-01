import { CircleAlert } from "lucide-react";

export default function ErrorNote({ text, onSettings }: { text: string; onSettings?: () => void }) {
  return (
    <div role="alert" className="tone-panel tone-crit p-4 mt-4 flex gap-3">
      <CircleAlert size={18} className="text-risk-crit flex-none mt-0.5" />
      <div className="text-[14px] leading-snug">
        <p>{text}</p>
        {onSettings && /reach/i.test(text) && (
          <button onClick={onSettings} className="mt-2 font-medium underline underline-offset-4">Open Settings</button>
        )}
      </div>
    </div>
  );
}
