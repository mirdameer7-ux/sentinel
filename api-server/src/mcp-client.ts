import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import path from "node:path";
import { fileURLToPath } from "node:url";

const currentDir = path.dirname(
  fileURLToPath(import.meta.url)
);

const mcpDirectory = path.resolve(
  currentDir,
  "../../mcp-server"
);

const client = new Client({
  name: "scamshield-api-client",
  version: "1.0.0",
});

let connection: Promise<void> | undefined;

export async function connectMCP() {
  if (!connection) {
    const transport = new StdioClientTransport({
      command: process.execPath,
      args: [
        "--import",
        "tsx",
        "src/index.ts",
      ],
      cwd: mcpDirectory,
      stderr: "inherit",
    });

    connection = client.connect(transport).catch((error) => {
      connection = undefined;
      throw error;
    });
  }

  await connection;
  return client;
}

export async function listTools() {
  const mcp = await connectMCP();
  const response = await mcp.listTools();
  return response.tools;
}

export async function callTool(
  name: string,
  args: Record<string, unknown>
) {
  const mcp = await connectMCP();

  return await mcp.callTool({
    name,
    arguments: args,
  });
}

export async function disconnectMCP() {
  await client.close();
  connection = undefined;
}