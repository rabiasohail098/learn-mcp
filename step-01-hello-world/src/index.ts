import { McpServer } from "@modelcontextprotocol/server";
import { createMcpHandler } from "agents/mcp/server";
import { z } from "zod";

function createServer() {
  const server = new McpServer({ name: "learn-mcp-step-01", version: "0.1.0" });

  server.registerTool(
    "greet",
    {
      description: "Greet one person by their given name.",
      inputSchema: z.object({ name: z.string().trim().min(1).max(100) }),
      outputSchema: z.object({ greeting: z.string() }),
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    ({ name }) => {
      const greeting = `Hello, ${name}!`;
      return {
        content: [{ type: "text", text: greeting }],
        structuredContent: { greeting },
      };
    },
  );

  server.registerTool(
    "get_time",
    {
      description: "Get the current date and time in a named time zone. Defaults to UTC.",
      inputSchema: z.object({
        timezone: z.string().trim().min(1).max(100)
          .regex(/^[A-Za-z]/, "Use a named time zone such as Asia/Karachi.")
          .describe("An IANA time zone such as Asia/Karachi or Europe/London.")
          .optional(),
      }),
      outputSchema: z.object({ timezone: z.string(), localTime: z.string() }),
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    ({ timezone = "UTC" }) => {
      try {
        const clock = new Intl.DateTimeFormat("en-GB", {
          timeZone: timezone,
          dateStyle: "medium",
          timeStyle: "medium",
        });
        const localTime = clock.format(new Date());
        return {
          content: [{ type: "text", text: `${localTime} (${timezone})` }],
          structuredContent: { timezone, localTime },
        };
      } catch (error) {
        if (!(error instanceof RangeError)) throw error;
        return {
          isError: true,
          content: [{ type: "text", text: "Unknown time zone. Try Asia/Karachi or UTC." }],
        };
      }
    },
  );

  return server;
}

// Reuse the handler. Its factory creates a separate MCP server for each request.
const handleMcp = createMcpHandler(createServer, { route: "/mcp" });

export default {
  fetch(request, env, ctx) {
    return handleMcp(request, env, ctx);
  },
} satisfies ExportedHandler;
