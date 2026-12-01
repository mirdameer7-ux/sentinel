import { useCallback, useEffect, useState } from "react";
import { getHealth, type Health } from "./api";

export type HealthState =
  | { kind: "checking" }
  | { kind: "online"; health: Health; at: number }
  | { kind: "offline"; at: number };

/** Live bridge status from GET /api/health. Re-checks when the app becomes visible again. */
export function useHealth(version: number) {
  const [state, setState] = useState<HealthState>({ kind: "checking" });

  const check = useCallback(async () => {
    try {
      const health = await getHealth();
      setState({ kind: "online", health, at: Date.now() });
    } catch {
      setState({ kind: "offline", at: Date.now() });
    }
  }, []);

  useEffect(() => {
    let live = true;
    getHealth()
      .then((health) => { if (live) setState({ kind: "online", health, at: Date.now() }); })
      .catch(() => { if (live) setState({ kind: "offline", at: Date.now() }); });
    const onVisible = () => { if (document.visibilityState === "visible") void check(); };
    document.addEventListener("visibilitychange", onVisible);
    // Coming back onto a network is the other moment the answer changes.
    window.addEventListener("online", check);
    return () => {
      live = false;
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("online", check);
    };
  }, [check, version]);

  return { state, recheck: check };
}
