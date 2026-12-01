import { McpServer } from "@modelcontextprotocol/server";
import { StdioServerTransport } from "@modelcontextprotocol/server/stdio";
import process from "node:process";
import { tools } from "./tools.js";
import { registerUpiPaymentDemo } from "./apps/upi-payment-demo.js";

const server = new McpServer({
  name: "scamshield",
  version: "1.0.0",
});

function result(data: unknown) {
  return {
    content: [
      {
        type: "text" as const,
        text: JSON.stringify(data, null, 2),
      },
    ],
  };
}

// The ten tools live in tools.ts, so the MCP server and the HTTP deployment
// share one implementation. Only the transport differs.
for (const tool of tools) {
  server.registerTool(
    tool.name,
    {
      title: tool.title,
      description: tool.description,
      inputSchema: tool.inputSchema,
    },
    async (args: unknown) => result(await tool.run(args)),
  );
}

// MCP Apps: simulated UPI payment screen that calls check_upi via the host
registerUpiPaymentDemo(server);

// Start MCP server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((error: unknown) => {
  console.error("ScamShield MCP server failed:", error);
  process.exit(1);
});


//npm.cmd exec tsc -- --noEmit









