# Stockroom | Step 02 ki checklist

21 December 2026 ko verify kiya. [Step 02 ki hidayaat](README.md) aur [submission guide](../SUBMITTING.md) dekhein. Tick ka matlab hai ke us kaam ka saboot mila. Khali box pending ya abhi verify hona baqi hai.

## Pehle apna kaam GitHub par save karein

- [x] Step 00 ka sahi tag `step-00-done` fork par commit `42842c6` ko point karta hai.
- [ ] Step 00 ke [notes](../step-00-readiness-check/NOTES.md) mein Codex permissions ka personal check poora karke apne alfaaz mein update karein.
- [x] Step 01 ka TypeScript check aur 20 requests wala test pass hua.
- [x] Step 01 ke live `greet` aur `get_time` ne seedhi MCP calls par HTTP 200 diya.
- [x] Step 01 ke [notes](../step-01-hello-world/NOTES.md) mein live URL aur reflection hain. Claude aur ChatGPT ke screenshots local folder mein hain. Aaj ChatGPT plugin dobara connect nahi hua.
- [x] Step 00 ke GitHub verification notes ka local commit `c6ab5cd` ban gaya.
- [x] Step 01 ki 11 files local commit `e762e24` mein hain. Step 02 aur `.agents/` ki files is commit se bahar hain.
- [x] Local tag `step-01-done` commit `e762e24` par hai.
- [x] GitHub par apne fork ki main branch mein dono commits verify karein.
- [x] GitHub par `step-01-done` tag ka commit `e762e24` verify karein.
- [x] Step 02 ki 11 files commit `440c116` mein GitHub par apne fork ki `main` branch par verify ho gayi hain. Completion tag abhi baqi hai.
- [x] [GitHub fork](https://github.com/rabiasohail098/learn-mcp) par Sync fork aur Update branch verify hue. Merge `ce12347` mein Step 01 aur Step 02 ka code, tests aur notes mehfooz hain.
- [x] Pull origin verify ho gaya. Local `main` mein fork ka merge `ce12347` shamil hai.

## Step 02 mein kya banana hai

Sales rep ki baat ko sahi tool se jorna hai. Misal ke taur par "Friday ko Karachi Foods ko sample price list bhejni hai, yaad rakhna" se note save ho. "Us note mein kya likha tha?" se wohi note khule.

- [x] [src/index.ts](src/index.ts) mein `create_note` title aur body save karta hai aur nayi ID deta hai.
- [x] `list_notes` titles aur IDs pages mein dikhata hai. `get_note` ID se poora note lata hai.
- [x] `delete_note` pehle preview de sakta hai. Delete ke liye ID ke saath title match hona chahiye. Yeh login ka badal nahi hai.
- [x] Local Workers KV, input validation, structured results, read-only aur destructive hints aur ghalti par agla qadam batane wale messages maujood hain.
- [x] [Kamzor tool ki misaal](examples/bad-tool.ts), [comparison aur paanch prompts](NOTES.md) tayyar hain.
- [x] TypeScript check aur [10 tests](test/server.test.ts) pass hue. Local MCP Inspector mein create, list, read, preview aur delete verify hue.
- [x] Step 01 aur 02 ki nayi text files mein aam secret patterns ka koi match nahi mila.

## Step 02 ko live karna aur submit karna

- [x] Cloudflare CLI migration ka dry run, Vite setup, typecheck, 10 tests aur local Inspector checks pass hue. Purani settings local backup mein hain.
- [x] Step 02 ka alag KV `learn-mcp-step-02-notes` bind hua. Public Worker par chaaron tools MCP Inspector se verify hue. Sirf farzi data use karein.
- [x] [Live MCP URL](https://learn-mcp-step-02.rabiasohail1209.workers.dev/mcp) [NOTES.md](NOTES.md) ki pehli line par hai.
- [x] Claude Test 1 — Stockroom Step 02 ne `create_note` se Karachi Foods ka demo note save kiya aur ID di. Screenshot mein request aur response verify hue.
- [x] Step 02 ka response fix deploy hua (`50f8754c`). 11 tests pass hue. Live `list_notes` ne text mein Karachi Foods ka title aur ID diye. `get_note` ne poora note dikhaya.
- [x] Claude Test 2 — Aapne confirm kiya ke redeploy ke baad nayi chat mein `list_notes` se title aur ID dono mile.
- [x] Claude Test 3 — Aapke share kiye hue result mein `get_note` se Karachi Foods ka sahi title, poora message aur creation time (22 December 2026, 3:20 AM PKT) mile.
- [x] Test 4 ki tayyari — Lahore Traders, Islamabad Mart aur Multan Store ke teen demo notes save hue. Live server par do pages mein do do notes aur chaar alag IDs verify huin.
- [x] Claude Test 4 — Dono calls mein limit 2 thi. Doosri call mein cursor use hua. Page 1 par Islamabad Mart aur Lahore Traders, page 2 par Multan Store aur Karachi Foods mile. Chaaron IDs alag thin.
- [x] Claude Test 5a — Karachi Foods ke preview mein title aur ID match hue. Tool ne `deleted: false` diya aur Claude ne confirmation maangi.
- [x] Claude Test 5b — Tasdeeq ke baad Karachi Foods ki wahi ID aur `deleted: true` mile. Screenshot mein Islamabad Mart, Lahore Traders aur Multan Store baqi hain. Live server par bhi teen notes mile aur purani ID par note nahin mila.
- [x] Claude ke 8 screenshots private URLs aur desktop details crop kar ke save kiye. [claude.png](claude.png) main proof hai. [NOTES.md](NOTES.md#claude-screenshots) mein sab ke links hain.
- [x] ChatGPT Test 1 — Faisalabad Traders ka note save hua. Screenshot mein title, ID aur confirmation maujood hain. Live server par bhi title aur message verify hue.
- [x] Private URL crop karke [chatgpt.png](chatgpt.png) save kiya.
- [x] ChatGPT Test 2 — [List ka screenshot](chatgpt-02-list.png) mein limit 5 ke saath chaaron demo notes ke titles aur alag IDs dikh rahi hain.
- [x] ChatGPT Test 3 — [Faisalabad Traders ka note](chatgpt-03-get-note.png) ID se mila. Title, poora message aur waqt (22 December 2026, 3:51:43 AM PKT) match hue.
- [x] ChatGPT Test 4 — [Pagination](chatgpt-04-pagination.png) mein dono pages par 2, 2 notes mile. Chaaron IDs alag thin. Live server se bhi pehle page ka cursor use karke doosra page verify kiya.
- [x] ChatGPT Test 5a — [Confirmation screen](chatgpt-05-confirmation.png) par Faisalabad Traders ka sahi title aur ID nazar aaye. ChatGPT ne ijazat maangi. Live read se tasdeeq hui ke note abhi maujood tha.
- [x] ChatGPT Test 5b — [Deletion ka screenshot](chatgpt-06-delete-confirmed.png) mein Faisalabad Traders ki deletion aur baqi teen notes dikh rahe hain. Live check mein purani ID nahi mili aur baqi teenon IDs match huin.
- [ ] Screenshots mein private details aur commit mein secrets check karein. Code, notes aur dono screenshots apne fork par push karein.
- [x] Step 02 ke kaam, Claude ke response fix aur Step 03 ke learning goal par English [reflection](NOTES.md#reflection) likhi gayi.
- [ ] Reflection parh kar apne tajurbe aur agle learning goal ki tasdeeq karein. Final commit mein shamil karein.
- [ ] Final Step 02 commit par `step-02-done` tag bana kar Push origin karein.
- [ ] [Submission form](https://forms.gle/u1m8F7UjDJxk3J9M6) mein fork URL, aakhri mukammal step aur uska live URL dein ya pehle wala response update karein.
