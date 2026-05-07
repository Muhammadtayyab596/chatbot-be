import { Schema, model, Document, Types } from 'mongoose';

export type PaymentStatus = 'succeeded' | 'failed' | 'pending' | 'refunded';

export interface IPayment extends Document {
  user: Types.ObjectId;
  subscription?: Types.ObjectId;
  stripeInvoiceId?: string;
  stripePaymentIntentId?: string;
  stripeChargeId?: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  paidAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const paymentSchema = new Schema<IPayment>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    subscription: { type: Schema.Types.ObjectId, ref: 'Subscription', index: true },
    stripeInvoiceId: { type: String, index: true, sparse: true },
    stripePaymentIntentId: { type: String, index: true, sparse: true },
    stripeChargeId: { type: String, index: true, sparse: true },
    amount: { type: Number, required: true },
    currency: { type: String, required: true, lowercase: true },
    status: {
      type: String,
      enum: ['succeeded', 'failed', 'pending', 'refunded'],
      required: true,
      index: true,
    },
    paidAt: { type: Date },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret) => {
        Reflect.deleteProperty(ret, '__v');
        return ret;
      },
    },
  }
);

paymentSchema.index({ stripeInvoiceId: 1 }, { unique: true, sparse: true });

export const Payment = model<IPayment>('Payment', paymentSchema);
