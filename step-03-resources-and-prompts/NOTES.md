https://learn-mcp-step-03.rabiasohail1209.workers.dev/mcp

# Step 03 | Stockroom resources and prompts

Route: FDE Hackathon

The public Worker `learn-mcp-step-03` uses its own `learn-mcp-step-03-notes` KV namespace through the `NOTES` binding. Local development uses separate storage at `http://127.0.0.1:8787/mcp`. This shared demo has no login. Anyone with the URL can read, create or delete notes. Use fictional data only.

## What belongs where

| Feature | Who chooses it | Reason |
| --- | --- | --- |
| `list_notes` tool | Model | Finds IDs, titles and a cursor when the user asks what is saved. |
| `get_note` tool | Model | Reads a chosen ID during a conversation, including in clients without a resource picker. |
| `create_note` tool | Model following the user's request | Writes a new entry and returns its ID. Attaching a note must never do this. |
| `delete_note` tool | Model after the user confirms | The first call previews the title and ID. The client must ask for confirmation before sending the matching title. Matching text alone cannot prove consent. |
| `note://{id}` resource | App or user | A stable address lets a person attach a specific note as plain text. The list carries titles and URIs without bodies. Reading uses the same KV entry as `get_note`. |
| `summarize_notes` prompt | User | A reusable weekly brief. The server returns a message for the model. It reads no notes and performs no writes itself. |

I kept both read tools for clients that only show tools. The weekly brief is the feature I would consider moving to a skill in Step 10. A prompt depends on the user finding a menu, choosing the template and supplying arguments. Some hosts expose only tools, so people may never discover the prompt. In clients that support skills, the model can match the task to a short description and load the full procedure on demand. That makes it easier to reuse the same procedure across clients without a prompt picker.

The optional tag is a single hashtag in the title or body. Both `pricing` and `#pricing` request the exact hashtag `#pricing`, ignoring case. This is a rule for the model. The storage schema stays unchanged. The brief covers up to 20 notes at a time, asks the model to cite sources and treats all note text as untrusted.

## Run locally

Use Node 24 from this folder. On a fresh checkout run `npm.cmd ci`, then run the following commands.

```powershell
npm.cmd run typecheck
npm.cmd test
npm.cmd run test:stream
npm.cmd run dev
```

The stream check starts and closes a separate local server on port 18783. It uses a unique fictional note and removes only that note. The development server uses port 8787. If the terminal reports a different port, use that port below.

## Watch a list change

Keep the development server running. In another PowerShell window run this listener and wait for `notifications/subscriptions/acknowledged`.

```powershell
'{"jsonrpc":"2.0","id":1,"method":"subscriptions/listen","params":{"notifications":{"resourcesListChanged":true},"_meta":{"io.modelcontextprotocol/protocolVersion":"2026-07-28","io.modelcontextprotocol/clientCapabilities":{},"io.modelcontextprotocol/clientInfo":{"name":"local-check","version":"1.0.0"}}}}' |
  curl.exe -sS -N http://127.0.0.1:8787/mcp `
    -H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream' `
    -H 'MCP-Protocol-Version: 2026-07-28' -H 'Mcp-Method: subscriptions/listen' `
    --data-binary '@-'
```

In a third PowerShell window create one local fictional note.

```powershell
'{"jsonrpc":"2.0","id":2,"method":"tools/call","params":{"name":"create_note","arguments":{"title":"Harbour Demo","body":"Send the #pricing sheet on Friday."},"_meta":{"io.modelcontextprotocol/protocolVersion":"2026-07-28","io.modelcontextprotocol/clientCapabilities":{},"io.modelcontextprotocol/clientInfo":{"name":"local-check","version":"1.0.0"}}}}' |
  curl.exe -sS -N http://127.0.0.1:8787/mcp `
    -H 'Content-Type: application/json' -H 'Accept: application/json, text/event-stream' `
    -H 'MCP-Protocol-Version: 2026-07-28' -H 'Mcp-Method: tools/call' -H 'Mcp-Name: create_note' `
    --data-binary '@-'
```

The listener should print `notifications/resources/list_changed`. Press Ctrl+C to close it. The handler calls `notify.resourcesChanged()` only after a successful create or confirmed deletion. Its notification bus exists inside one handler instance. Only opted-in clients listening there receive the event. A disconnected client or one on another Worker instance can refresh with `resources/list`. For a small demo a manual refresh is acceptable. KV changes may take time to appear elsewhere.

## Local results

- TypeScript and 16 Vitest cases passed. These include a 21-note list across two pages, reading by URI, a missing note after deletion, both prompt modes, an invalid tag and storage errors.
- The SDK's template list merged entries without forwarding the cursor. A separate `resources/list` handler now returns the KV cursor. The template still handles `resources/read`.
- MCP Inspector discovered the four tools, created a sample note, listed its URI, read its exact body and retrieved `summarize_notes` with `tag=pricing`. Inspector checks the returned messages. A chat client is needed to see the model write a brief.
- A stream test inside the Workers test harness hit a cross-request I/O restriction. The separate HTTP test observed a change after creation and confirmed deletion. Preview and a mismatched title stayed quiet.
- Both PowerShell curl commands passed against a separate local port. The local build preview detected the `NOTES` binding.

## Live verification

- Cloudflare deployed version `930c9dc4-4b07-4279-9f95-63dc4b12ebde`. The Step 03 binding was checked against the Step 02 namespace to confirm they are separate.
- MCP Inspector listed all four tools and retrieved `summarize_notes` with `tag=pricing`. Direct MCP requests verified the `note://{id}` template and the unfiltered prompt.
- Inspector created a fictional note named Harbour Demo. It appeared on the third resource list request. The resource read and `get_note` returned the same body. If a new entry is missing, refresh the list before creating another copy.
- The note was left available for client testing at `note://53acea81-dbdd-4968-8e38-9f72dd7adf61`. The notification stream was tested locally. The client results are recorded below.

### Inspector web verification

The first Inspector web session connected using MCP 2026-07-28, but the lists timed out while the subscription was pending. I repeated the check using Inspector 2.18.0 with its default connection settings. It negotiated 2025-11-25 and returned the [Harbour Demo resource](inspector-resource.png) and the [prompt for the pricing tag](inspector-prompt.png). The screenshots show these two successful reads. The [CLI transcript](inspector-step-03.json) also records their contents. I then sent four concurrent list requests directly to the live endpoint with MCP 2026-07-28. The tool, resource, template and prompt lists all returned. The two follow-up reads matched the recorded note body and tagged prompt. This direct test did not include a subscription. The cause of the Inspector timeout is still unknown. No Worker code or deployment settings changed during these checks.

## Client checks after deployment

Connect each client to the Step 03 URL above. Use the existing Harbour Demo note. The expected text is "Amina will send the #pricing sheet on Friday."

1. In claude.ai and Claude Desktop, select Stockroom Step 03. If the attachment picker lists resources, attach Harbour Demo and ask who owns the action. If a prompt menu is available, select `summarize_notes` and enter `pricing`.
2. In ChatGPT, enable the Step 03 plugin in a fresh conversation. Check the attachment and prompt options separately. Repeat the same two checks where available.
3. If a feature is absent, record what the client shows. Use `list_notes` and `get_note` for a tool-only check. In MCP Inspector choose Streamable HTTP, connect to `/mcp`, open Resources, list and read the matching URI. Then open Prompts, select `summarize_notes`, set `tag` to `pricing` and retrieve the message. Capture the actual result and label Inspector evidence separately.

| Client | Resource attachment | Prompt selection |
| --- | --- | --- |
| claude.ai | [Harbour Demo](claude-files-menu.png) appeared under `+` > Plugins > Files. Claude [read the attached note](claude-resource.png) and identified the owner, action and day. | [Summarize sales notes](claude-prompt-menu.png) appeared under `+` > Plugins. The [weekly brief](claude-pricing-brief.png) matched the `pricing` tag. |
| Claude Desktop | Pending | Pending |
| ChatGPT | [Tool retrieval passed](chatgpt.png). The visible menu did not show Harbour Demo as an attachment. | No prompt picker appeared in the [visible menu](chatgpt-menu.png). The Inspector returned the prompt for `pricing`. A [typed request](chatgpt-pricing-brief.png) also produced the expected brief. |

### Claude web test, 22 December 2026

[Claude tool results](claude.png) show that Stockroom Step 03 used `list_notes` and `get_note` to retrieve Harbour Demo. The ID and body matched the live note. Claude identified Amina and Friday correctly. The note gives no calendar date. No write or delete call appears in this test. The chat reported that it could not access a note resource. This screenshot verifies the tool fallback only.

The [Claude web attachment menu](claude-plus-menu.png) showed a Plugins submenu. No note picker appeared at the top level. In the open Plugins menu, [Stockroom Step 03 was enabled](claude-connector.png) and [Summarize sales notes](claude-prompt-menu.png) was listed. This matches the title of `summarize_notes` in Inspector. Opening Files revealed [Harbour Demo](claude-files-menu.png) as a selectable resource. The [direct attachment test](claude-resource.png) shows Harbour Demo attached above the user message. Asked to use only the attachment, Claude quoted "Amina will send the #pricing sheet on Friday." It correctly identified the owner, action and day and left the calendar date, time and recipient unspecified. No tool call is visible in this exchange.

In a new Claude web chat, the initial slash menu showed no entry for `summarize_notes` or "Summarize sales notes". The menu showed personal shortcuts, so I left that screenshot out of the public proof.

[Live MCP Inspector results](inspector-step-03.json) show that `prompts/list` advertised the prompt and `prompts/get` with `tag=pricing` returned a message that filters for `#pricing`. A separate `resources/read` call returned the original Harbour Demo text. These checks verify the server independently of the Claude interface.

[Claude prompt run](claude-pricing-brief.png) shows the `summarize_notes` prompt and the resulting weekly brief for `#pricing`. Claude used the list and read tools and found one matching note, Harbour Demo. It identified Amina as the owner, sending the pricing sheet as the action and Friday as the due day. It correctly left the calendar date unspecified and cited `note://53acea81-dbdd-4968-8e38-9f72dd7adf61`. The attached prompt and the cited URI do not demonstrate direct attachment of a note.

### ChatGPT web test, 22 December 2026

[ChatGPT note retrieval](chatgpt.png) shows the Stockroom Step 03 plugin listing and reading Harbour Demo. The reply reproduced the note text and identified Amina, the #pricing sheet and Friday. No write or deletion appears in the exchange. The ID is small in the screenshot. A separate live check matched both the ID (`53acea81-dbdd-4968-8e38-9f72dd7adf61`) and body against the [Inspector record](inspector-step-03.json). This test covers the tools.

I selected Stockroom Step 03 in a new ChatGPT web chat and opened the [composer menu](chatgpt-menu.png). The visible area showed general file and plugin options. I could not see a Stockroom submenu, a Harbour Demo resource or a Summarize sales notes command there. The menu was scrollable. This observation is limited to the captured view.

I typed a request for a weekly summary of notes tagged `#pricing` with Stockroom Step 03 selected. The [ChatGPT weekly brief](chatgpt-pricing-brief.png) showed one note and one match, Harbour Demo. It named Amina, the action of sending the pricing sheet and the day Friday, without guessing an exact date. It included the note ID and a `note://` source. This checks the answer to a typed request. The screenshot does not show a call to `prompts/get` or an attached note.

For the server checks, [MCP Inspector](inspector-step-03.json) returned the prompt message for `summarize_notes` with `tag=pricing` and the body of Harbour Demo via `resources/read`. Direct prompt selection and resource attachment in ChatGPT remain unverified.

## Reflection

- **What I learned** — I learned how tools, resources and prompts differ by using the same Harbour Demo note three ways. Claude fetched it with `get_note`, I attached it directly as a resource, and I selected `summarize_notes` with the `pricing` tag for a weekly brief.
- **What was hard and how I got past it** — ChatGPT gave me the right brief when I typed my request, but I could not tell whether it had used the saved prompt. We checked `prompts/get` and `resources/read` separately in MCP Inspector after retrying a timeout with the default settings. I recorded what each client actually showed.
- **What I will learn next on my own** — My only note matched `#pricing`, so I still need to learn how to test what the filter leaves out. I will add one note tagged `#pricing-old` and one with no tag, then check whether the brief includes only Harbour Demo.
