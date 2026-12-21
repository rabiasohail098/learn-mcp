import { z } from "zod";

// Deliberately vague example for comparison. Never register this on the Worker.
export const badTool = {
  name: "do_it",
  inputSchema: z.object({ data: z.unknown().optional() }),
  handler: () => ({ content: [{ type: "text", text: "OK" }] }),
};
