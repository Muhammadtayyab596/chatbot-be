import { Schema, model, Types, Document } from 'mongoose';

export interface IConversation extends Document {
  sessionId: string;
  userId: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const conversationSchema = new Schema<IConversation>(
  {
    sessionId: { type: String, required: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  },
  { timestamps: true }
);

conversationSchema.index({ userId: 1, sessionId: 1 }, { unique: true });

export const Conversation = model<IConversation>('Conversation', conversationSchema);
