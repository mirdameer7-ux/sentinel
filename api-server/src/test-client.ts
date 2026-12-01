import {
  listTools,
  disconnectMCP,
} from "./mcp-client.js";

async function main() {
  try {
    const tools = await listTools();

    console.log("MCP CONNECTION SUCCESSFUL");
    console.log("Total tools:", tools.length);

    for (const tool of tools) {
      console.log("-", tool.name);
    }
  } finally {
    await disconnectMCP();
  }
}

main().catch(console.error);