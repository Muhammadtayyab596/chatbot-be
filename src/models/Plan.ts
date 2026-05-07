import { Schema, model, Document, Types } from "mongoose";

export type BillingInterval = "week" | "month" | "year";

export interface IPlan extends Document {
  name: string;
  description?: string;
  interval: BillingInterval;
  amount: number; // smallest currency unit, e.g. cents
  currency: string;
  stripeProductId: string;
  stripePriceId: string;
  active: boolean;
  createdBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const planSchema = new Schema<IPlan>(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    interval: {
      type: String,
      enum: ["week", "month", "year"],
      required: true,
      index: true,
    },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, required: true, lowercase: true, default: "usd" },
    stripeProductId: { type: String, required: true, index: true },
    stripePriceId: { type: String, required: true, unique: true, index: true },
    active: { type: Boolean, default: true, index: true },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (_doc, ret) => {
        Reflect.deleteProperty(ret, "__v");
        Reflect.deleteProperty(ret, "_id");
        return ret;
      },
    },
  },
);

export const Plan = model<IPlan>("Plan", planSchema);
