import { DocChunk } from '../models/Document';
import { embedText, embedBatch } from './embeddingService';
import { chunkText } from '../utils/chunker';
import { cosineSimilarity } from '../utils/cosineSimilarity';

const CHUNK_SIZE = parseInt(process.env.CHUNK_SIZE || '500', 10);
const CHUNK_OVERLAP = parseInt(process.env.CHUNK_OVERLAP || '50', 10);
const TOP_K = parseInt(process.env.TOP_K || '4', 10);

// Ingest: chunk text → embed each chunk → store all in MongoDB.
export async function ingestDocument(source: string, text: string): Promise<number> {
  const chunks = chunkText(text, CHUNK_SIZE, CHUNK_OVERLAP);
  const embeddings = await embedBatch(chunks);
  const docs = chunks.map((t, i) => ({
    source,
    chunkIndex: i,
    text: t,
    embedding: embeddings[i],
  }));
  await DocChunk.insertMany(docs);
  return chunks.length;
}

// Retrieval: embed query → cosine-similarity rank all chunks → top-K.
// Fine for local/small corpora. For production scale, switch to MongoDB
// Atlas Vector Search or a dedicated vector DB (Qdrant, pgvector, etc.).
export async function retrieveRelevantChunks(query: string, topK = TOP_K) {
  const queryEmbedding = await embedText(query);
  const chunks = await DocChunk.find({}).lean();

  const scored = chunks.map(c => ({
    text: c.text,
    source: c.source,
    score: cosineSimilarity(queryEmbedding, c.embedding),
  }));
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, topK);
}

// Format retrieved chunks into a context block for the LLM prompt.
export function buildContextBlock(chunks: { text: string; source: string }[]): string {
  if (chunks.length === 0) return '';
  return chunks
    .map((c, i) => `[Source ${i + 1}: ${c.source}]\n${c.text}`)
    .join('\n\n---\n\n');
}
