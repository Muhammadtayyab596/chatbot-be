import { Conversation } from '../models/Conversation';
import { Message } from '../models/Message';
import type { ChatMessage } from './llmService';

export async function getOrCreateConversation(sessionId: string, userId?: string) {
  let convo = await Conversation.findOne({ sessionId });
  if (!convo) convo = await Conversation.create({ sessionId, userId });
  return convo;
}

// Limit prevents the prompt from blowing past the context window.
export async function getRecentMessages(conversationId: string, limit = 10): Promise<ChatMessage[]> {
  const msgs = await Message.find({ conversationId })
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean();
  return msgs.reverse().map(m => ({ role: m.role as ChatMessage['role'], content: m.content }));
}

export async function saveMessage(conversationId: string, role: ChatMessage['role'], content: string) {
  return Message.create({ conversationId, role, content });
}
