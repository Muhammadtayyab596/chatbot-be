import { Schema, model, Types, Document } from 'mongoose';

export type Role = 'user' | 'assistant' | 'system';

export interface IMessage extends Document {
  conversationId: Types.ObjectId;
  role: Role;
  content: string;
  createdAt: Date;
}

const messageSchema = new Schema<IMessage>(
  {
    conversationId: { type: Schema.Types.ObjectId, ref: 'Conversation', required: true, index: true },
    role: { type: String, enum: ['user', 'assistant', 'system'], required: true },
    content: { type: String, required: true },
  },
  { timestamps: true }
);

export const Message = model<IMessage>('Message', messageSchema);
