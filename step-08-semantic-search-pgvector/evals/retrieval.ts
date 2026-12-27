import { readFile } from "node:fs/promises";

type Case = { id: string; orgId: string; question: string; expectedDocumentId: string; expectedLine: number; shouldAbstain: boolean };
type Result = { id: string; orgId: string; abstained: boolean; passages?: Array<{ documentId: string; line: number }> };
const cases = JSON.parse(await readFile(new URL("./retrieval.json", import.meta.url), "utf8")) as Case[];
if (cases.length !== 12 || new Set(cases.map(item => item.id)).size !== cases.length) throw new Error("Retrieval eval set must contain twelve unique cases.");
const file = process.env.RETRIEVAL_EVAL_RESULTS;
if (!file) {
  console.log(`PASS retrieval set: ${cases.length} cases loaded (set RETRIEVAL_EVAL_RESULTS to grade a result export).`);
  process.exit(0);
}
const results = JSON.parse(await readFile(file, "utf8")) as Result[];
for (const expected of cases) {
  const actual = results.find(result => result.id === expected.id && result.orgId === expected.orgId);
  if (!actual) throw new Error(`Missing result for ${expected.id}.`);
  if (actual.abstained !== expected.shouldAbstain) throw new Error(`Abstention mismatch for ${expected.id}.`);
  if (!expected.shouldAbstain && !actual.passages?.some(passage => passage.documentId === expected.expectedDocumentId && passage.line === expected.expectedLine)) {
    throw new Error(`Expected citation missing for ${expected.id}.`);
  }
}
console.log(`PASS retrieval eval: ${cases.length}/${cases.length} cases passed; tenant IDs were checked with each result.`);
