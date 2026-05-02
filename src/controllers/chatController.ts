import { Request, Response, NextFunction } from 'express';
import { retrieveRelevantChunks, buildContextBlock } from '../services/ragService';
import { chatCompletion, ChatMessage } from '../services/llmService';
import {
  getOrCreateConversation,
  getRecentMessages,
  saveMessage,
} from '../services/memoryService';

const SYSTEM_PROMPT = `You are a helpful assistant. Answer the user's question using the provided context when relevant. If the context doesn't contain the answer, say you don't know rather than guessing. Be concise.`;

export async function handleChat(req: Request, res: Response, next: NextFunction) {
  try {
    const { sessionId, userId, message } = req.body as {
      sessionId: string;
      userId?: string;
      message: string;
    };

    if (!sessionId || !message) {
      return res.status(400).json({ error: 'sessionId and message are required' });
    }

    // 1. Conversation memory
    const convo = await getOrCreateConversation(sessionId, userId);
    const history = await getRecentMessages(convo.id, 10);

    // 2. RAG retrieval
    const topChunks = await retrieveRelevantChunks(message);
    const contextBlock = buildContextBlock(topChunks);

    // 3. Build prompt: system + retrieved context + history + new turn
    const messages: ChatMessage[] = [{ role: 'system', content: SYSTEM_PROMPT }];
    if (contextBlock) {
      messages.push({
        role: 'system',
        content: `Relevant context retrieved from the knowledge base:\n\n${contextBlock}`,
      });
    }
    messages.push(...history);
    messages.push({ role: 'user', content: message });

    // 4. Call LLM
    const answer = await chatCompletion(messages);

    // 5. Persist both turns
    await saveMessage(convo.id, 'user', message);
    await saveMessage(convo.id, 'assistant', answer);

    res.json({
      answer,
      sources: topChunks.map(c => ({ source: c.source, score: c.score })),
    });
  } catch (err) {
    next(err);
  }
}

export async function getHistory(req: Request, res: Response, next: NextFunction) {
  try {
    const { sessionId } = req.params;
    const convo = await getOrCreateConversation(sessionId);
    const history = await getRecentMessages(convo.id, 100);
    res.json({ messages: history });
  } catch (err) {
    next(err);
  }
}
