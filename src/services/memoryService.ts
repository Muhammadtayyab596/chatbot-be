import { Conversation } from '../models/Conversation';
import { Message } from '../models/Message';
import type { ChatMessage } from './llmService';

export async function getOrCreateConversation(userId: string, sessionId: string) {
  let convo = await Conversation.findOne({ userId, sessionId });
  if (!convo) convo = await Conversation.create({ userId, sessionId });
  return convo;
}

export async function findConversation(userId: string, sessionId: string) {
  return Conversation.findOne({ userId, sessionId });
}

export async function listConversationsForUser(userId: string) {
  const convos = await Conversation.find({ userId }).sort({ updatedAt: -1 }).lean();
  if (convos.length === 0) return [];

  const ids = convos.map(c => c._id);
  const lastMsgs = await Message.aggregate([
    { $match: { conversationId: { $in: ids } } },
    { $sort: { createdAt: -1 } },
    { $group: { _id: '$conversationId', content: { $first: '$content' }, role: { $first: '$role' } } },
  ]);

  const lastByConvo = new Map(lastMsgs.map(m => [String(m._id), { content: m.content, role: m.role }]));

  return convos.map(c => {
    const last = lastByConvo.get(String(c._id));
    return {
      id: String(c._id),
      sessionId: c.sessionId,
      updatedAt: c.updatedAt,
      lastMessage: last ? last.content.slice(0, 120) : null,
    };
  });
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
