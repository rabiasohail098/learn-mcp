# Step 04 | Stockroom sign-in

## Local setup

- [x] Step 03 ki 24 files aur tag `step-03-done` GitHub par verify hue.
- [x] Bootcamp ki do updates ke baad local aur GitHub main par `1bb3163` verify hua.
- [x] Step 03 se sirf source, tests aur config copy hue. Is Worker ka naam `learn-mcp-step-04` hai.
- [x] Alag local NOTES aur AUTH_DB bindings configure hui.
- [x] Pehli copy ke 16 tests pass hue. Purane notification test mein connection band karte waqt Vite ne terminated log kiya. Ab shared broadcast band hai aur login ke baghair stream khulne ka test hai.

## Sign-in and permissions

- [x] Better Auth, JWT, CIMD aur DCR fallback configure hue. Local OAuth client ne sign-up, company selection, consent, PKCE aur protected tool call complete ki.
- [x] CLI se [D1 schema](migrations/0001_auth.sql) generate hua. Pehle local migration apply hui. Naye account ki personal company aur admin role verify hue.
- [x] Login ke baghair `/mcp` aur stream par 401 aur discovery link mila.
- [x] Har request par company ki membership check hoti hai. Membership hatne par usi token ko 403 mila.
- [x] Do users aur do companies ke notes, list, resources aur delete ke tests pass hue.
- [x] Admin ko `list_company_members` se apni company ki list mili. Member ko 403 wala tool error mila.
- [x] Client metadata par 301, 302, 303, 307 aur 308 redirects reject hue. 304 pass hua.
- [x] Typecheck, 29 Vitest tests, local HTTP check aur build pass hue. [Run instructions](NOTES.md#run-locally) save hui.
- [x] MCP Inspector CLI 2.18.0 mein local OAuth login ke baad paanch tools mile aur `list_notes` ne naye test user ke liye khaali list di.
- [x] Token verification, membership, redirect checks, browser origin, secret handling aur client registration settings ka review hua. Production dry run pass hua.

## Deployment and evidence

- [x] Cloudflare par alag `learn-mcp-step-04-notes` KV aur `learn-mcp-step-04-auth` D1 banaye.
- [x] `0001_auth.sql` pehle local aur phir Step 04 ke remote D1 par apply hui. Koi migration baqi nahi thi.
- [x] `BETTER_AUTH_SECRET` ki Cloudflare binding naam se verify hui.
- [x] Step 04 ka [live MCP URL](https://learn-mcp-step-04.rabiasohail1209.workers.dev/mcp) deploy hua aur [NOTES.md](NOTES.md) ki pehli line mein save hua.
- [x] Baghair login HTTP 401 mila. OAuth discovery aur sign-in page par 200 mila.
- [x] Alag test client ka OAuth login, company selection aur consent pass hue. Paanch tools mile. Admin role aur khaali private notes list verify hui. Test session sign out hua.
- [x] Rabia ne Claude mein Stockroom Step 04 ka OAuth connection confirm kiya.
- [x] [Claude Test 1](claude.png) mein Karachi Foods ka note save hua aur usi ID se wapas mila. Title aur message match hue. Private URL aur sidebar crop hue.
- [x] [Claude Test 2](claude-list-notes.png) mein nayi chat se `list_notes` ko 5 ki limit di. Karachi Foods ka ek note mila. ID aur banne ka waqt Test 1 se match hue.
- [x] [Claude Test 3](claude-members-request.png) mein `list_company_members` ne admin ko [poori ginti](claude-members.png) dikhayi. Kul 1 member tha, jis ka role admin tha. Regular members 0 thay.
- [x] Rabia ne confirm kiya ke ChatGPT mein doosra demo account `Stockroom Step 004` plugin se connect ho gaya.
- [x] Test 4 ki pehli report mein `list_notes` khaali tha aur `get_note` ne `Note not found` diya. ChatGPT mein `@` se search karne par `Stockroom Step 04` aur `Stockroom Step 004` dono mile.
- [x] Test 4 mein doosre demo account se [Stockroom Step 004 ki list](chatgpt-privacy.png) khaali mili. Poori ChatGPT chat mein Test 1 ki ID par `get_note` ka jawab `Note not found` tha.
- [x] Test 4 pass hua. [Claude mein asal account](claude-owner-recheck.png) se `get_note` ne usi ID ka note dobara parh liya. Doosre demo account ko us ID se note nahi mila.
- [x] [ChatGPT Test 5](chatgpt.png) mein `Stockroom Step 004` se doosre demo account ne `Lahore Demo` ek baar save kiya aur nayi ID se dobara parha. ID, title, waqt aur poora message match hue. Screenshot se private URL aur sidebar crop kiye.
- [ ] Paanch minute tak ki project defence record karke uska link NOTES.md mein add karein.
- [x] [Reflection](NOTES.md#reflection) mein notes ki privacy, ChatGPT connector ki mushkil, dono accounts se kiya gaya test aur Neon mein agla maqsad likha.
- [ ] GitHub Desktop mein diff dekh kar commit, step-04-done tag aur push karein.
