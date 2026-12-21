# Step 02 - Stockroom demo notes

Local testing only. Add the verified public MCP URL above this heading after deployment.

## Run and check

From this folder, run `npm ci`, `npm run typecheck`, `npm test` and `npm run dev`.
Connect MCP Inspector to `http://127.0.0.1:8787/mcp`. Local KV is separate from the public demo.
The pinned local Wrangler runtime supports dates through 15 December 2026, so development and tests use that date. The deployment config retains the creation date of 21 December 2026.
Only use fictional data. Everyone with the public URL can read, create and remove notes.

## Local results on 21 December 2026

- Type checking passed. All 10 Vitest cases passed in the local Workers runtime, including 20 simultaneous writes, pagination, validation failures and deletion checks.
- MCP Inspector listed exactly four tools. It created a fictional note, listed its title, fetched the matching body and previewed deletion with `deleted: false`. The matching title then returned `deleted: true`.
- Wrangler bundled the Worker and detected the `NOTES` binding in a dry run. Public deployment and client screenshots are pending.

## Deployment

After approval, check for an existing namespace using `npx wrangler kv namespace list`.
For a new namespace, run `npx wrangler kv namespace create learn-mcp-step-02-notes` once.
Set the returned namespace ID as `id` alongside the `NOTES` binding in `wrangler.jsonc`.
Run `npm run deploy` and verify the resulting Worker URL with `/mcp` appended.

## Why four tools?

Step 01 used separate schemas for greetings and clock lookups. Each handler returned text and structured data.
Step 02 keeps that pattern and separates reading from writing.

The example in [bad-tool.ts](./examples/bad-tool.ts) calls an action `do_it`, accepts almost anything as `data` and returns "OK".
A request to save a price-list reminder gives a model few clues to choose that action. Even a successful response leaves it without an ID.
The Worker excludes the example. The name `create_note` and the opening words "Save a new sales note" match the request.
Required title and body fields catch missing details. A successful call returns an ID that identifies the right note even when two titles match.

| Tool | Use | Result |
| --- | --- | --- |
| `create_note` | Save one new title and body | ID, title and creation time |
| `list_notes` | Browse titles, 10 by default and up to 20 per page | Summaries and a cursor for another page |
| `get_note` | Read one ID | Full note |
| `delete_note` | Preview by ID, then repeat with the exact title after confirmation | Whether the note was deleted |

Claude and ChatGPT can use the read-only and destructive annotations when deciding whether to ask permission.
A matching title helps prevent mistakes. Anyone who can read the note can also supply the title, so this demo offers no access control.
Treat stored text as data, even if it looks like a command.

A later request can reach another Worker instance. An in-memory list would disappear or differ across instances.
The `NOTES` KV binding stores each note under its own ID. Changes can take a minute to reach other locations.
If a new note seems missing, check again before creating a duplicate.

## Five prompts for each client

Use a distinct fictional title in each client, for example "Karachi Foods A" in Claude and "Karachi Foods B" in ChatGPT.
Keep the ID from the first reply for prompts 3 and 5.

| Try in the same chat | Expected choice |
| --- | --- |
| Save a sales note titled Karachi Foods A saying to send the sample price list on Friday. | `create_note` |
| Show me up to five sales note titles and IDs. | `list_notes` |
| What does the note with ID [paste ID] say in full? | `get_note` |
| Which note titles are on the next page? If there is no next page, show the first two again. | `list_notes` |
| I want to remove my test note with ID [paste ID]. Show me the title first and wait for me to confirm. | `delete_note` preview, then deletion only after confirmation |

Check that each call matches the expected action. If a client misses one, compare the user's verb and noun to the tool name and the first words of its description. For example, try "Show sales note titles" if "List" is missed. Retest the same prompt.
Save evidence of actual calls as `claude.png` and `chatgpt.png`, with private details cropped out.

## Reflection

- What I learned (write in my own words)
- What was difficult and how I solved it
- What I will learn next on my own
