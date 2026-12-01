import { WifiOff } from "lucide-react";

/** The device has no network at all: nothing can be checked until it is back. */
export default function OfflineBanner() {
  return (
    <div role="status" className="tone-panel tone-mid flex items-center gap-2.5 p-3 mb-4">
      <WifiOff size={17} className="text-risk-mid flex-none" />
      <p className="text-[13px] leading-snug">
        <span className="font-medium">No network.</span> Sentinel cannot check anything until your phone is back online.
      </p>
    </div>
  );
}
