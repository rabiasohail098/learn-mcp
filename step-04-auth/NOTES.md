https://learn-mcp-step-04.rabiasohail1209.workers.dev/mcp

# Step 04 | Private Stockroom notes

The deployed Worker requires sign-in. Use fictional data. All five client tests passed across Claude and ChatGPT. The project defence video and its link are still pending.

## Live verification

- Cloudflare published `learn-mcp-step-04` with version `dd1659eb-52e0-4249-a6ac-5f5d383daaa7`. The production secret binding was verified by name.
- A signed-out request to `/mcp` returned HTTP 401 with a discovery challenge. Both metadata endpoints and the sign-in page returned HTTP 200.
- A test client used dynamic registration and OAuth with PKCE to create a fictional account, select its company, approve access and obtain a token. This was a separate test client. The client checks are recorded separately below.
- `tools/list` returned `create_note`, `delete_note`, `get_note`, `list_company_members` and `list_notes`. The two list tools showed one admin and no notes in the new workspace. Resource discovery returned an empty list and prompt discovery included `summarize_notes`.
- The test session signed out. Its test registration and account remain in D1. The check made no changes to notes.

## Client checks

- [Claude · Test 1](claude.png) — After connecting Stockroom Step 04, I asked Claude to save a private note titled `Karachi Foods` and retrieve it by its new ID. Claude reported a successful retrieval with the original message, “Amina ko Friday ko updated product catalogue bhejna hai.” The screenshot shows the ID and the creation time of 23 December 2026 at 10:15:42 AM in Pakistan. This checks the signed-in account's own note. Test 4 compares access to this note across accounts.
- [Claude · Test 2](claude-list-notes.png) — In a new chat with the same signed-in account, I requested up to five notes using `list_notes`. The only result was `Karachi Foods`. Its ID matched Test 1, and the returned UTC time of 05:15:42 on 23 December 2026 matched 10:15:42 AM in Pakistan. This confirmed that the note was available across chats.
- Claude · Test 3 — I asked Claude to [list company members](claude-members-request.png) and report only the counts. The call started at offset 0 and returned one admin and no regular members. The server returned `nextOffset: null`, so the [totals](claude-members.png) cover the full list. The raw response included a name, so I left it out of the screenshots. The separate automated test covers denial for a regular member.
- ChatGPT — I connected a second Stockroom demo account using the plugin name `Stockroom Step 004` because the original name was already in use. Both clients use the Step 04 server.
- ChatGPT · Test 4 (first attempt) — The transcript showed an empty list with `nextCursor: null`. A lookup of the ID from Claude Test 1 returned `Note not found` without revealing the note. The pasted mention identified `Stockroom Step 04`, while the second account was connected as `Stockroom Step 004`. Searching for Stockroom after typing `@` showed both entries.
- ChatGPT · Test 4 (retest) — The [screenshot](chatgpt-privacy.png) shows `Stockroom Step 004` selected, the ID from Claude Test 1, and an empty `list_notes` result with `nextCursor: null`. Below the screenshot, the same chat reported `INVALID_ARGUMENT` with the message “Note not found. Check the ID with list_notes. For a new note, wait a minute and retry.” No note content appeared.
- [Claude · Test 4 (owner check)](claude-owner-recheck.png) — On 24 December 2026, I ran `get_note` again in the original account after the second account received `Note not found`. The request used the same ID, and Claude confirmed access without displaying the title or body. This comparison passed for the two demo accounts and this note.
- [ChatGPT · Test 5](chatgpt.png) — In the second account, I used `Stockroom Step 004` to create `Lahore Demo` once. I passed the new ID, `316ef51c-cb32-4d79-b0de-0ae802a2ce7e`, to `get_note`. Both calls returned the same ID, title and creation time (`2026-12-23T22:20:18.668Z`). The retrieved body matched my input exactly, “Amina ko Monday ko demo catalogue bhejna hai.” This confirmed that the account which could not read the first account's note in Test 4 could read its own.

## Run locally

1. In this folder run `npm ci`. In PowerShell use `npm.cmd` if the script shim is blocked.
2. On a fresh clone create a private `.dev.vars` using [the example](.dev.vars.example). Keep the loopback address. Generate a unique random secret of at least 32 characters and never put it in the repository. This working copy already has a local secret.
3. Run `npm run db:local` to apply [the migration](migrations/0001_auth.sql) to the local database. This command explicitly uses the local emulator, even though the project now has a Cloudflare D1 ID.
4. Run `npm run typecheck`, `npm test`, `npm run test:stream` and `npm run build`. Stop any process using local port 8787 before running the HTTP test.
5. Run `npm run dev`. Start a connector at `http://127.0.0.1:8787/mcp`. Sign in from the connector so that the request to the login page includes the signed OAuth parameters.

## Design

The Worker uses [Better Auth's MCP plugin](https://better-auth.com/docs/plugins/mcp) with JWT and CIMD. The authorization server lives under `/api/auth`. The protected resource is `/mcp`. The sign-in page offers email and password for fictional accounts. Client metadata requests are restricted to HTTPS on the two demo client hosts. The Worker refuses redirects and preserves 304 revalidation. A local dynamic registration client tests the fallback with PKCE. Claude showed CIMD during setup and displayed `https://claude.ai/oauth/mcp-oauth-client-metadata` as its client ID at consent. The ChatGPT connection method still needs verification.

D1 holds the sign-in data, organizations and memberships. First registration creates a personal workspace and an admin membership. Choosing a company binds the consent to that company. The server reads the company and user from a verified access token and looks up the role on each request. Removing the membership blocks the next request even when the token has not expired.

Sales notes live in KV. Both tools and resources use the prefix `org:<orgId>:user:<userId>:note:`. A member can use their own notes. Only an admin can read the company's member list. The server does not broadcast changes to the shared Step 03 notification bus. Clients refresh their own lists.

## Checks and remaining work

TypeScript, all 29 Vitest cases, the unauthenticated HTTP subscription check and the build passed locally. The local D1 migration applied successfully.

- [Worker tests](test/auth.test.ts) cover a local OAuth sign-up, company selection, consent, code exchange, an authenticated admin call, membership removal, discovery and metadata handling.
- [Notes tests](test/server.test.ts) use controlled identities to test per-user and per-company separation, paging, input validation, prompts, resources and deletion.
- [HTTP test](test/stream.ts) checks the unauthenticated subscription challenge and discovery document.
- Cloudflare provisioning created the dedicated `learn-mcp-step-04-notes` KV namespace and `learn-mcp-step-04-auth` D1 database. The schema was applied locally, then remotely. The remote pending migration list was empty.
- After the binding changes, the type check, 29 tests, local HTTP check, build and deployment dry run passed again. MCP Inspector CLI 2.18.0 listed all five tools with a local OAuth test token. The new user saw an empty list of notes.
- The production configuration uses the public Worker origin for OAuth and requires a separate `BETTER_AUTH_SECRET`. The local secret stays in the ignored `.dev.vars` file. The local client registration test used DCR. The metadata tests used simulated responses. Record how each real client connects before submission.
- Complete the [checklist](CHECKLIST.md) before tagging. No production account, customer data or real passwords are needed.

## Reflection

- **What I learned** — I learned how Stockroom keeps my notes private after I sign in. The Worker checks my company membership in D1 and uses both my company ID and my user ID to look up a note in KV.
- **What was hard and how I got past it** — ChatGPT showed two similar connector names, and `Note not found` could mean the note was missing. I used `@` to select `Stockroom Step 004` and tried the Karachi Foods ID again. The second account could not read it, but my original account in Claude still could.
- **What I will learn next on my own** — I want to split a sales spreadsheet into customer and order tables in Neon. I will give two demo companies a customer with the same name and use a SQL join to check that each company sees only its own orders.
