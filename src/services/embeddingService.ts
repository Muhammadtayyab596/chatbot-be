import OpenAI from 'openai';

const apiKey = process.env.AI_API_KEY;
const baseURL = process.env.AI_BASE_URL; // optional — set for OpenRouter, etc.
const model = process.env.EMBEDDING_MODEL || 'text-embedding-3-small';
const client = new OpenAI({ apiKey, baseURL });

// Swap this file's body to use any other provider (Cohere, HuggingFace, local).
// Keep the function signatures identical — the rest of the app won't change.
export async function embedText(text: string): Promise<number[]> {
  if (!apiKey) throw new Error('AI_API_KEY is not set');
  const res = await client.embeddings.create({ model, input: text });
  return res.data[0].embedding;
}

export async function embedBatch(texts: string[]): Promise<number[][]> {
  if (!apiKey) throw new Error('AI_API_KEY is not set');
  const res = await client.embeddings.create({ model, input: texts });
  return res.data.map(d => d.embedding);
}
