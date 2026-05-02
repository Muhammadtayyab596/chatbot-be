import { Schema, model, Document } from 'mongoose';

export interface IConversation extends Document {
  sessionId: string;
  userId?: string;
  createdAt: Date;
  updatedAt: Date;
}

const conversationSchema = new Schema<IConversation>(
  {
    sessionId: { type: String, required: true, index: true, unique: true },
    userId: { type: String },
  },
  { timestamps: true }
);

export const Conversation = model<IConversation>('Conversation', conversationSchema);
