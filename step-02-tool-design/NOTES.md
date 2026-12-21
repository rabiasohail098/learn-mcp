https://learn-mcp-step-02.rabiasohail1209.workers.dev/mcp

# Step 02 - Stockroom demo notes

Public demo without sign-in. Use fictional data only. Anyone with the URL can read, add or delete notes.

## Run and check

From this folder run `npm ci`, `npm run typecheck`, `npm test` and `npm run dev`.
Connect MCP Inspector to the local URL printed by the CLI with `/mcp` appended. Local KV is separate from the public demo.

## Verification on 22 December 2026 (PKT)

- Type checking, 10 Vitest cases and the Cloudflare Vite build passed. The cases cover 20 concurrent writes, pagination, invalid input, missing notes and title confirmation.
- MCP Inspector checked all four tools locally and on the public Worker. It created a fictional note, listed its ID, read its body and checked that preview returned `deleted: false`. After the matching title was supplied, the test note was removed.
- Eight Claude screenshots are linked below. [ChatGPT created the Faisalabad Traders demo note](chatgpt.png) and returned its ID and save time. [ChatGPT listed four distinct notes](chatgpt-02-list.png) with titles and IDs for a limit of five. [ChatGPT retrieved the note by ID](chatgpt-03-get-note.png) and displayed the full message and creation time in Pakistan (22 December 2026, 3:51:43 AM PKT). [ChatGPT displayed two pages of two notes each](chatgpt-04-pagination.png) with four distinct IDs. [ChatGPT asked for confirmation](chatgpt-05-confirmation.png) with the matching Faisalabad Traders title and ID. [ChatGPT deleted Faisalabad Traders after confirmation](chatgpt-06-delete-confirmed.png) and listed Islamabad Mart, Lahore Traders and Multan Store. A live check returned “Note not found” for the deleted ID and verified the three remaining IDs.

## Text response fix on 22 December 2026

Claude initially displayed only the number of notes. The Worker now includes note data in the text response alongside structured content. All 11 tests passed before deployment of version `50f8754c`. Direct live calls verified that `list_notes` returns the existing Karachi Foods title and ID without the body, and `get_note` returns the full text. A fresh Claude chat returned the title and ID. Claude also read the full note, paged through four notes in two calls and showed a deletion preview. After confirmation, the tool returned `deleted: true` for the same ID. The remaining three notes were Islamabad Mart, Lahore Traders and Multan Store.

## Claude screenshots

[Fresh chat after the fix](claude.png) shows Stockroom returning the Karachi Foods title and ID.

| Test | Screenshot evidence |
| --- | --- |
| Create a note | [Karachi Foods and its new ID](claude-01-create.png) |
| Diagnose the original list response | [Only the count appeared](claude-02-list-before-fix.png) · [The earlier chat supplied the missing ID](claude-03-list-from-chat-history.png) |
| Prepare and page through four notes | [Three additional notes](claude-05-create-three.png) · [Two pages with distinct IDs](claude-06-pagination.png) |
| Confirm deletion | [Preview before consent](claude-07-delete-preview.png) · [Confirmed deletion and three remaining notes](claude-08-delete-confirmed.png) |

## Deployment

The `learn-mcp-step-02` Worker uses the separate `learn-mcp-step-02-notes` KV namespace through `NOTES` in `cloudflare.config.ts`. The Cloudflare CLI and Vite build the Worker. Types are generated under `.cloudflare/types`.
For a reviewed update, use `npm run deploy -- --dry-run` to preview and `npm run deploy` to publish to the same Worker. Reuse the namespace.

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

- **What I learned** — I built four MCP tools that store sales notes in Cloudflare Workers KV. In Claude and ChatGPT, I checked that two pages returned four different note IDs and that each client waited for my confirmation before deleting a note.
- **What was difficult and how I solved it** — Claude could name Karachi Foods in the original chat, but a fresh chat showed only the note count. I compared the two replies and found that the earlier chat had supplied the missing ID. We added titles and IDs to the text returned by `list_notes`, kept the structured data, and added a regression test. After redeployment, I verified the fix in a fresh chat.
- **What I will learn next on my own** — I want to expose a note as an MCP resource, attach it to a chat, and compare that experience with asking `get_note` to fetch it by ID.
