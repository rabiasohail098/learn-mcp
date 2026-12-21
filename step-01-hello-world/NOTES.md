https://learn-mcp-step-01.rabiasohail1209.workers.dev/mcp

# Step 01 — Remote MCP Server

## Server

- Worker: `learn-mcp-step-01`
- Tools: `greet` and `get_time`
- Authentication: None

## Run locally

From this folder run `npm ci`, `npm run typecheck`, `npm test` and `npm run dev`.
Connect MCP Inspector to `http://127.0.0.1:8787/mcp`. Test `greet` and `get_time`.
To publish a reviewed update to the same Worker, use `npm run deploy`.

## Local verification

- Type check: `npm run typecheck` — passed.
- Automated test: `npm test` — passed. Twenty concurrent calls to `greet` each returned the greeting for the matching name.
- MCP Inspector: `greet` returned `Hello, Rabia!`. `get_time` returned Karachi local time for `Asia/Karachi`.

## Client verification

- Claude: Connected the `Rabiasohail1209 MCP` connector and called `greet` with the name `Rabia`. It returned `Hello, Rabia!`. Evidence: `claude.png`.
- ChatGPT: Connected the `Stockroom Step 01` plugin and called `greet` with the name `Rabia`. It returned `Hello, Rabia!`. Evidence: `chatgpt.png`.

## Reflection

- **What I learned:** I learned how a remote MCP server exposes tools over HTTPS and how Claude and ChatGPT can call those tools.
- **What was difficult and how I solved it:** I had to configure my Cloudflare `workers.dev` subdomain before deployment. After selecting an available account subdomain, I deployed the Worker and verified both tools at the live endpoint.
- **What I will learn next:** I will learn how to design useful tools with clear inputs and outputs for Stockroom's customers.
