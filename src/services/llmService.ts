import OpenAI from 'openai';

const apiKey = process.env.AI_API_KEY;
const baseURL = process.env.AI_BASE_URL; // optional — set for OpenRouter, etc.
const model = process.env.LLM_MODEL || 'gpt-4o-mini';
const client = new OpenAI({ apiKey, baseURL });

export type ChatMessage = { role: 'system' | 'user' | 'assistant'; content: string };

export async function chatCompletion(messages: ChatMessage[]): Promise<string> {
  if (!apiKey) throw new Error('AI_API_KEY is not set');
  const res = await client.chat.completions.create({
    model,
    messages,
    temperature: 0.3,
  });
  return res.choices[0]?.message?.content?.trim() || '';
}
