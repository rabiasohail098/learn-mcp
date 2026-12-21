# Step 00 — Readiness Check

I am completing the Stockroom MCP bootcamp in my GitHub fork, `rabiasohail098/learn-mcp`. My instructor approved Codex CLI as my coding assistant.

## Development environment

| Tool | Verified version |
| --- | --- |
| Node.js | `v24.23.0` |
| npm | `11.17.0` |
| Git | `2.55.0.windows.2` |
| Wrangler | `4.171.0` |
| Codex CLI | `0.173.0` |

PowerShell initially selected Node.js `v26.5.0`. I moved the Node.js 24 folder to the front of the current session's `PATH` and confirmed that `node --version` returned `v24.23.0`.

PowerShell blocked the unsigned `npx.ps1` script. I ran `npx.cmd wrangler --version` and confirmed the Wrangler version.

## Readiness checks

| Check | Passed? | What I read | Evidence and remaining work |
| --- | --- | --- | --- |
| Git and GitHub | Yes | Output of `git remote -v` and the GitHub Desktop changes view | I confirmed that `origin` points to my fork and reviewed my notes in the correct local copy. GitHub verification on 21 December 2026 confirmed that the notes commit `42842c6` and the tag `step-00-done` both point to the same revision on my fork. |
| Terminal | Yes | PowerShell commands and their output | I used `cd` to enter the Step 00 folder and checked all four required tool versions. I set `STOCKROOM_ENV` to `dev` in one PowerShell session and confirmed that a newly opened session had no value for it. |
| Reading TypeScript | Yes, with guidance | The `checkStock` function | I traced three cases. Input validation rejects a quantity of `2.5` because it requires a whole number. The function waits for the response at `await fetch(...)`. An HTTP 404 produces the message `Stock service answered 404`. |
| HTTP and JSON | Yes | GitHub's response for the bootcamp repository | I identified the status `200 OK`, the content type `application/json; charset=utf-8`, and the default branch `main`. I predicted a 404 response for a repository that does not exist. |
| SQL basics | Yes | The customers and orders example | The query returned one row for Karachi Foods, with sales of 500 from orders of 300 and 200. The condition `total > 100` excluded Lahore Traders' only order, worth 50, before the query grouped the rows by customer. |
| Keeping secrets safe | Yes, with guidance | The three `.dev.vars` rules in `.gitignore` | I found the rules that ignore local secret files and allow the placeholder file `.dev.vars.example`. I learned that a local Worker reads `NEON_URL` from `.dev.vars` and a deployed Worker uses a secret set with Wrangler. If a password is exposed, my first action is to change it. |
| Working with Codex CLI | In progress | The bootcamp's `build-mcp-server` skill and the session permissions summary | I asked Codex to read the skill and explain how Claude and ChatGPT will reach the remote server. I checked its reported project folder and write permissions. Next, I will review a proposed plan and check any permission request against my settings before approving it. |

## Reflection

- **What I learned:** I learned how to check my development tools in PowerShell and confirm that my local project points to my own GitHub fork.
- **What was difficult and how I solved it:** GitHub Desktop showed no changes even though my notes file existed. I checked which folder it had opened, found that it was showing a different copy, and added the correct folder so I could review my work.
- **What I will learn next:** I want to learn how to test my first MCP tool on my computer and explain how it produces the answer I see in chat.
