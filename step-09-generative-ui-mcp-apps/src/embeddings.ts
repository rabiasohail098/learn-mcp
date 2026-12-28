export const EMBEDDING_MODEL = "@cf/baai/bge-m3" as const;
export const EMBEDDING_DIMENSIONS = 1024;

export type EmbeddingService = {
  run: (model: string, input: { text: string[] }) => Promise<unknown>;
};

function testMode() {
  return typeof process !== "undefined" && process.env.STOCKROOM_TEST_EMBEDDER === "1";
}

function deterministic(text: string): number[] {
  const values = Array.from({ length: EMBEDDING_DIMENSIONS }, () => 0);
  const words = text.toLowerCase().match(/[a-z0-9]+/g) ?? [];
  for (const [index, word] of words.entries()) {
    let hash = 2166136261 ^ index;
    for (const char of word) {
      hash ^= char.charCodeAt(0);
      hash = Math.imul(hash, 16777619);
    }
    const slot = (hash >>> 0) % EMBEDDING_DIMENSIONS;
    values[slot] += (hash & 1) === 0 ? 1 : -1;
  }
  const norm = Math.sqrt(values.reduce((sum, value) => sum + value * value, 0)) || 1;
  return values.map(value => value / norm);
}

export async function embedTexts(service: EmbeddingService | undefined, texts: string[]): Promise<number[][]> {
  if (!texts.length) return [];
  if (!service || testMode()) return texts.map(deterministic);
  const result = await service.run(EMBEDDING_MODEL, { text: texts }) as { data?: unknown };
  const data = result?.data;
  if (!Array.isArray(data) || data.length !== texts.length || !data.every(row => Array.isArray(row) && row.length === EMBEDDING_DIMENSIONS)) {
    throw new Error("Workers AI returned an invalid bge-m3 embedding response.");
  }
  return data.map(row => (row as unknown[]).map(value => Number(value)));
}

export function vectorLiteral(vector: number[]) {
  if (vector.length !== EMBEDDING_DIMENSIONS || vector.some(value => !Number.isFinite(value))) {
    throw new Error("Invalid embedding vector.");
  }
  return `[${vector.join(",")}]`;
}

export function splitPolicy(content: string) {
  return content.split(/\r?\n/).map(line => line.trim()).filter(Boolean).map((text, index) => ({ line: index + 1, content: text }));
}
