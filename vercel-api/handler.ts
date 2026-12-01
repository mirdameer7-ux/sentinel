// The ScamShield API as a single serverless function.
//
// It answers exactly like api-server/ does, so Sentinel talks to either one
// without a change. The difference is only how the tools are reached: the local
// bridge spawns the MCP server and speaks to it over stdio, while here the same
// tools.ts runs in-process, because a serverless function cannot hold a
// long-lived child process between requests.

import { tools, toolByName, runTool } from "../mcp-server/src/tools.js";

interface Req { method?: string; url?: string; body?: unknown; }
interface Res {
  statusCode: number;
  setHeader(k: string, v: string): void;
  end(body?: string): void;
}

function send(res: Res, status: number, data: unknown) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(data));
}

/** The MCP content envelope api-server passes through, rebuilt here. */
function envelope(data: unknown) {
  return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
}

export default async function handler(req: Req, res: Res) {
  const url = new URL(req.url ?? "/", "http://localhost");

  // Vercel rewrites every /api/* request onto this one function and carries the
  // route in the query, so read that first and fall back to the path, which is
  // what the local harness and `vercel dev` send.
  const q = url.searchParams;
  const path = q.get("route")
    ? `/api/${q.get("route")}${q.get("name") ? `/${q.get("name")}` : ""}`
    : url.pathname.replace(/\/+$/, "");

  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  if (req.method === "OPTIONS") { res.statusCode = 204; res.end(); return; }

  if (path === "/api/health") {
    return send(res, 200, {
      status: "online",
      product: "ScamShield",
      // The tools are reachable, which is what this field tells the interface.
      // transport says how, so the difference from the local bridge is visible.
      mcpConnected: true,
      transport: "in-process",
      totalTools: tools.length,
    });
  }

  if (path === "/api/tools") {
    return send(res, 200, tools.map((t) => ({
      name: t.name, title: t.title, description: t.description,
    })));
  }

  const match = /^\/api\/tools\/([\w-]+)$/.exec(path);
  if (match) {
    if (req.method !== "POST") return send(res, 405, { error: "Use POST" });

    const name = match[1];
    if (!toolByName.has(name)) return send(res, 404, { error: "Unknown MCP tool" });

    const args = req.body;
    if (!args || typeof args !== "object" || Array.isArray(args)) {
      return send(res, 400, { error: "Invalid arguments" });
    }

    try {
      const output = await runTool(name, args);
      return send(res, 200, { success: true, tool: name, result: envelope(output) });
    } catch (error) {
      // A schema rejection is the caller's fault; anything else is ours.
      const invalid = error instanceof Error && error.name === "ZodError";
      return send(res, invalid ? 400 : 500, {
        success: false,
        tool: name,
        error: invalid ? "Invalid arguments for this tool" : "Tool execution failed",
      });
    }
  }

  return send(res, 404, { error: "Not found" });
}
