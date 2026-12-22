# Step 03 | Stockroom

## Local setup

- [x] Fork mein latest upstream aur Step 02 ka final commit verify hua.
- [x] Source, tests aur config ki alag copy bani. Step 02 ka data aur screenshots copy nahi hue.
- [x] Local copy ke TypeScript checks aur pichhle tests pass hue.
- [x] Har note ko `note://{id}` se list aur read karein.
- [x] Optional tag ke saath aur baghair `summarize_notes` verify karein.
- [x] Create aur confirmed delete ke baad list change events check karein.
- [x] Local MCP Inspector, tests aur deployment preview pass karein.
- [x] NOTES.md mein tools, resources, prompt, skills aur notification ki wajah likhein.
- [x] TypeScript, 16 Vitest tests, alag HTTP stream test aur dono curl commands pass hue.

## Live testing aur submission

- [x] Step 03 ka apna `learn-mcp-step-03-notes` KV verify hua.
- [x] Worker deploy hua. Live `/mcp` par Inspector se tools, prompt aur note verify hue.
- [x] NOTES.md ki pehli line par verified live URL hai.
- [x] Claude mein Stockroom Step 03 connector add hua (aapki tasdeeq).
- [x] Claude Test 1 mein `list_notes` aur `get_note` se Harbour Demo verify hua. [Cropped proof](claude.png)
- [x] Claude ke [`+` menu](claude-plus-menu.png) mein Plugins ka option dekha.
- [x] Claude mein `+` > Plugins > Files mein [Harbour Demo](claude-files-menu.png) mil gaya.
- [x] Claude Test 3 mein [Harbour Demo attach karke](claude-resource.png) Amina, #pricing sheet aur Friday verify kiye. Screenshot mein koi tool call nazar nahi aayi.
- [x] Claude mein [Stockroom Step 03](claude-connector.png) on hai. `+` > Plugins mein [Summarize sales notes](claude-prompt-menu.png) mil gaya.
- [x] Claude Test 2 mein `pricing` tag ke saath [weekly brief](claude-pricing-brief.png) verify hua. Amina, Friday aur Harbour Demo ka source sahi thay.
- [x] [MCP Inspector](inspector-step-03.json) se `summarize_notes` ko `pricing` ke saath aur Harbour Demo resource ko live verify kiya.
- [x] ChatGPT mein Stockroom Step 03 plugin add hua (aapki tasdeeq).
- [x] ChatGPT Test 1 mein [Harbour Demo ka message](chatgpt.png) sahi mila. ID aur text live server se alag verify hue.
- [x] ChatGPT Test 2 mein [likhe hue prompt ka jawab](chatgpt-pricing-brief.png) verify hua. `#pricing` ka aik match tha. Harbour Demo, Amina aur Friday sahi thay.
- [x] ChatGPT ke visible menu mein `Summarize sales notes` nazar nahi aaya. Inspector mein `pricing` ka prompt verify hua.
- [x] ChatGPT Test 3 mein usi hissay mein Harbour Demo ka attachment option nahi dikha. Inspector se `resources/read` verify hua.
- [x] [ChatGPT ka menu](chatgpt-menu.png) aur jo options nazar aaye unka record NOTES.md mein save hua.
- [x] Claude aur ChatGPT ke tool tests ke screenshots private URL ke baghair `claude.png` aur `chatgpt.png` mein save hue.
- [x] Inspector web mein [resource](inspector-resource.png) aur [pricing prompt](inspector-prompt.png) ke results save hue.
- [x] Local typecheck, 16 Vitest tests, notification test aur build dobara pass hue.
- [x] Step 03 ki files mein aam secret patterns aur tootay huay local links check hue.
- [ ] GitHub Desktop mein sirf Step 03 ka diff review karein.
- [x] Step 03 ke tests aur mushkilaat ki bunyaad par [English reflection ka draft](NOTES.md#reflection) tayyar hua.
- [ ] [Reflection](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect) parh kar apne alfaaz mein final karein aur agla learning goal confirm karein.
- [ ] Apne fork mein commit karein, `step-03-done` tag lagayein aur Push origin karein.
- [ ] Hackathon ke aakhir mein ek baar [form](https://forms.gle/u1m8F7UjDJxk3J9M6) submit karein.
