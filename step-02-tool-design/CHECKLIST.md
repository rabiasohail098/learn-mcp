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
- [ ] GitHub Desktop mein Pull origin karein aur local main verify karein. Agar conflict dikhe to apne changes discard na karein.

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

- [ ] Sync ke baad updated instructions dekhein. Maujooda project Wrangler use karta hai. [Upstream guide](https://github.com/panaversity/learn-mcp/blob/9175eaf/AGENTS.md#copying-a-step) mein Cloudflare CLI ka tareeqa diya hai. Existing config badalne se pehle ijazat lein aur migration ka dry run review karein.
- [ ] Approval ke baad Step 02 ke liye alag KV namespace aur NOTES binding verify karein. Cloudflare par deploy karke live /mcp URL test karein. Login nahi hai, sirf farzi data use karein.
- [ ] Live URL [NOTES.md](NOTES.md) ki pehli line par likhein.
- [ ] Claude mein paanch prompts azmayein aur tool call ka screenshot `claude.png` ke naam se save karein.
- [ ] ChatGPT mein wohi prompts alag demo title se azmayein aur `chatgpt.png` save karein.
- [ ] Screenshots mein private details aur commit mein secrets check karein. Code, notes aur dono screenshots apne fork par push karein.
- [ ] Reflection mein apne alfaaz mein likhein ke kya seekha, mushkil kaise hal ki aur ab khud kya seekhengi. Is update ko bhi final commit mein shamil karein.
- [ ] Final Step 02 commit par `step-02-done` tag bana kar Push origin karein.
- [ ] [Submission form](https://forms.gle/u1m8F7UjDJxk3J9M6) mein fork URL, aakhri mukammal step aur uska live URL dein ya pehle wala response update karein.
