import { apiBaseUrl } from "./config";

// Typed client for the existing API bridge (api-server):
//   GET  /api/health        -> { status, product, mcpConnected, totalTools }
//   POST /api/tools/:name   -> { success, result: { content: [{ text: "<tool JSON>" }] } }
// Every result shown in Sentinel comes from here; there are no sample or fallback results.

export type ApiErrorKind = "unreachable" | "bridge" | "tool" | "timeout";

export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  constructor(kind: ApiErrorKind, message: string) {
    super(message);
    this.kind = kind;
  }
}

const TIMEOUT_MS = 30_000;

async function request(path: string, init?: RequestInit, base = apiBaseUrl()): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    return await fetch(`${base}${path}`, { ...init, signal: controller.signal });
  } catch (err) {
    if ((err as Error).name === "AbortError") throw new ApiError("timeout", "ScamShield took too long to answer.");
    throw new ApiError("unreachable", "Sentinel cannot reach the ScamShield API.");
  } finally {
    clearTimeout(timer);
  }
}

export interface Health {
  status: string;
  product: string;
  mcpConnected: boolean;
  totalTools: number;
}

export async function getHealth(base?: string): Promise<Health> {
  const res = await request("/api/health", undefined, base);
  if (!res.ok) throw new ApiError("bridge", `The API answered with status ${res.status}.`);
  const data = (await res.json()) as Partial<Health>;
  if (typeof data.mcpConnected !== "boolean") throw new ApiError("bridge", "That address is not a ScamShield API.");
  return { status: data.status ?? "unknown", product: data.product ?? "ScamShield", mcpConnected: data.mcpConnected, totalTools: data.totalTools ?? 0 };
}

/** Call one MCP tool through the bridge and return the tool's own JSON. */
export async function callTool<T = Record<string, unknown>>(name: string, args: Record<string, unknown>): Promise<T> {
  const res = await request(`/api/tools/${encodeURIComponent(name)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(args),
  });

  let body: { success?: boolean; result?: { content?: Array<{ text?: string }>; isError?: boolean }; error?: string };
  try {
    body = await res.json();
  } catch {
    throw new ApiError("bridge", "The API answered with something that is not JSON.");
  }
  if (!res.ok || !body.success) throw new ApiError("bridge", body.error ?? `The tool call failed (status ${res.status}).`);

  const text = body.result?.content?.[0]?.text;
  if (!text) throw new ApiError("tool", `${name} answered without a result.`);
  if (body.result?.isError) throw new ApiError("tool", text);

  let output: T & { error?: string };
  try {
    output = JSON.parse(text);
  } catch {
    throw new ApiError("tool", `${name} answered with text Sentinel cannot read.`);
  }
  if (typeof output.error === "string" && output.error) throw new ApiError("tool", output.error);
  return output;
}

export function errorText(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.kind === "unreachable") return "Sentinel cannot reach the ScamShield API. Check that api-server is running, or set its address in Settings.";
    return err.message;
  }
  return "Something went wrong. Try again.";
}
