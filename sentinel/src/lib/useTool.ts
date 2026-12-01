import { useCallback, useRef, useState } from "react";
import { callTool, errorText } from "./api";

/** Run one MCP tool and track loading, result and error. A newer call replaces an older one. */
export function useTool<T = Record<string, unknown>>() {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const seq = useRef(0);

  const run = useCallback(async (name: string, args: Record<string, unknown>): Promise<T | null> => {
    const id = ++seq.current;
    setLoading(true);
    setError("");
    setData(null);
    try {
      const out = await callTool<T>(name, args);
      if (id !== seq.current) return null;
      setData(out);
      return out;
    } catch (err) {
      if (id === seq.current) setError(errorText(err));
      return null;
    } finally {
      if (id === seq.current) setLoading(false);
    }
  }, []);

  const reset = useCallback(() => {
    seq.current++;
    setData(null);
    setError("");
    setLoading(false);
  }, []);

  return { data, loading, error, run, reset };
}
