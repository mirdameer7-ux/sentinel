import { History } from "lucide-react";
import Sheet from "../components/Sheet";
import ActivityList from "../components/ActivityList";
import type { Activity } from "../lib/history";

export default function HistorySheet({ items, onClose, onClear }: { items: Activity[]; onClose: () => void; onClear: () => void }) {
  return (
    <Sheet title="History" icon={<History size={18} className="text-ink" />} onClose={onClose} footer="Stored on this device only">
      {items.length ? (
        <>
          <ActivityList items={items} />
          <button onClick={onClear} className="btn btn-secondary mt-4">Clear history</button>
        </>
      ) : (
        <div className="tile p-6 text-center">
          <p className="font-semibold">No activity yet</p>
          <p className="text-[14px] text-muted mt-1">Every check you run shows here.</p>
        </div>
      )}
    </Sheet>
  );
}
