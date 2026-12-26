# Step 05 - Stockroom sales

## Local kaam

- [x] Step 04 ka commit `d0f99ba` apne GitHub fork par verify kiya.
- [x] Step 05 ka README, submission requirements aur AGENTS.md parhe.
- [x] Step 05 ke liye alag Worker config, login code, D1 migration aur local secret tayyar kiye.
- [x] Dependencies install karein aur local D1 migration chalayein.
- [x] Ek saal ka demo spreadsheet aur teen qisam ki ghaltiyan queries se dikhayein.
- [x] Numbered migrations, 1NF, 2NF, 3NF aur company seed script test karein.
- [x] Schema, das sales sawal aur dono designs ke muqable wale read-only tools test karein.
- [x] Asli local PostgreSQL par fresh run, dobara run, constraints aur company separation check karein.
- [x] Typecheck, Worker tests, stream check aur build pass hon.
- [x] [NOTES.md](NOTES.md) mein normalization ki misaal, ER diagram aur test results likhein.

- [x] MCP Inspector se temporary local login, tools ki list aur teenon sales tools verify kiye.

## Live setup aur proof

- [x] Step 05 ka alag Cloudflare D1 banayein aur auth migrations verify karein.
- [x] Neon project mein `step-05` aur us se `dev` branch banayein.
- [x] Dev par chaar migrations aur teen anomalies verify karein. Phir khaali `step-05` par migrations chalayein.
- [x] Dono Neon branches mein `stockroom_reader` se read-only access verify kiya.
- [x] Cloudflare par aarzi Worker banaya jo setup ke dauran sirf HTTP 503 deta hai.
- [x] Worker par `BETTER_AUTH_SECRET` aur `DATABASE_URL` set karein.
- [x] Asal Worker deploy karke `/mcp` aur OAuth discovery verify karein.
- [x] Apni Step 05 company mein sample sales seed karke totals verify kiye. 25 orders, 29 lines, 5 customers aur PKR 73,600 mile.
- [x] Claude mein schema, teen sawal aur cities ka farq check kiya. Proof `claude.png` mein paanchon checks PASS hain.
- [x] ChatGPT mein yehi paanch read-only checks pass kiye. Proof ke liye cropped `chatgpt.png` save karein.
- [x] Verified live URL NOTES.md ki pehli line par lagayein.

## Submission

- [ ] Fork sync aur GitHub Desktop mein diff check karein. Koi secret ya private URL shamil na ho.
- [ ] Step 05 ka code, notes aur cropped proof apne fork par commit aur push karein.
- [ ] Reflection ki teen lines apne alfaaz mein likhein aur final changes push karein.
- [ ] GitHub Desktop se `step-05-done` tag bana kar push karein.
