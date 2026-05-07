import { Schema, model, Document } from 'mongoose';

// Records processed Stripe webhook events to provide idempotency:
// Stripe may deliver the same event more than once.
export interface IWebhookEvent extends Document {
  stripeEventId: string;
  type: string;
  processedAt: Date;
}

const webhookEventSchema = new Schema<IWebhookEvent>(
  {
    stripeEventId: { type: String, required: true, unique: true, index: true },
    type: { type: String, required: true },
    processedAt: { type: Date, default: () => new Date() },
  },
  { timestamps: true }
);

export const WebhookEvent = model<IWebhookEvent>('WebhookEvent', webhookEventSchema);
