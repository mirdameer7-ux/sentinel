import express from "express";
import cors from "cors";
import {
  listTools,
  callTool,
  disconnectMCP,
} from "./mcp-client.js";

const app = express();
const PORT = 3001;

app.use(cors({
  origin: [
    // ScamShield Pay (frontend/)
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    // Sentinel (sentinel/): dev server, then preview of the production build.
    // Both proxy /api themselves, so these only matter when a device is pointed
    // straight at this bridge through Sentinel's Settings screen.
    "http://localhost:5174",
    "http://127.0.0.1:5174",
    "http://localhost:4174",
    "http://127.0.0.1:4174",
  ],
}));

app.use(express.json({ limit: "100kb" }));

app.get("/api/health", async (_req, res) => {
  try {
    const tools = await listTools();

    res.json({
      status: "online",
      product: "ScamShield",
      mcpConnected: true,
      totalTools: tools.length,
    });
  } catch {
    res.status(503).json({
      status: "offline",
      mcpConnected: false,
    });
  }
});

app.get("/api/tools", async (_req, res) => {
  try {
    res.json(await listTools());
  } catch {
    res.status(503).json({
      error: "Unable to discover MCP tools",
    });
  }
});

app.post("/api/tools/:name", async (req, res) => {
  try {
    const name = req.params.name;
    const tools = await listTools();

    if (!tools.some(tool => tool.name === name)) {
      return res.status(404).json({
        error: "Unknown MCP tool",
      });
    }

    const args = req.body;

    if (!args || typeof args !== "object" ||
        Array.isArray(args)) {
      return res.status(400).json({
        error: "Invalid arguments",
      });
    }

    const result = await callTool(name, args);

    res.status(result.isError ? 400 : 200).json({
      success: !result.isError,
      tool: name,
      result,
    });
  } catch {
    res.status(500).json({
      success: false,
      error: "Tool execution failed",
    });
  }
});

app.listen(PORT, "127.0.0.1", () => {
  console.log("SCAMSHIELD API ONLINE");
  console.log(`http://localhost:${PORT}`);
});

process.on("SIGINT", async () => {
  await disconnectMCP();
  process.exit(0);
});