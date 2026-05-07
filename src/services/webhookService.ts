import { Stripe } from "stripe/cjs/stripe.core";
import { stripe } from "../config/stripe";
import { env } from "../config/env";
import { Plan } from "../models/Plan";
import { Subscription, SubscriptionStatus } from "../models/Subscription";
import { Payment } from "../models/Payment";
import { User } from "../models/User";
import { WebhookEvent } from "../models/WebhookEvent";

export class WebhookError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

export function constructEvent(
  rawBody: Buffer,
  signature: string | string[] | undefined,
): Stripe.Event {
  if (!env.STRIPE_WEBHOOK_SECRET) {
    throw new WebhookError("STRIPE_WEBHOOK_SECRET is not configured", 500);
  }
  if (!signature)
    throw new WebhookError("Missing stripe-signature header", 400);
  try {
    return stripe.webhooks.constructEvent(
      rawBody,
      signature,
      env.STRIPE_WEBHOOK_SECRET,
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Invalid signature";
    throw new WebhookError(
      `Webhook signature verification failed: ${msg}`,
      400,
    );
  }
}

async function alreadyProcessed(
  eventId: string,
  type: string,
): Promise<boolean> {
  try {
    await WebhookEvent.create({ stripeEventId: eventId, type });
    return false;
  } catch (err) {
    if ((err as { code?: number })?.code === 11000) return true; // duplicate event
    throw err;
  }
}

function toDateFromUnix(seconds?: number | null): Date | undefined {
  return typeof seconds === "number" ? new Date(seconds * 1000) : undefined;
}

async function upsertSubscriptionFromStripe(stripeSub: Stripe.Subscription) {
  const customerId =
    typeof stripeSub.customer === "string"
      ? stripeSub.customer
      : stripeSub.customer.id;

  const userId = stripeSub.metadata?.userId;
  const user = userId
    ? await User.findById(userId)
    : await User.findOne({ stripeCustomerId: customerId });
  if (!user) {
    console.warn(
      `[stripe] subscription ${stripeSub.id}: no matching user (customer=${customerId})`,
    );
    return;
  }
  if (!user.stripeCustomerId) {
    user.stripeCustomerId = customerId;
    await user.save();
  }

  // In recent Stripe API versions, billing period boundaries live on the
  // SubscriptionItem rather than the Subscription itself. Use the first item.
  const firstItem = stripeSub.items.data[0];
  const priceId = firstItem?.price.id;
  if (!priceId) {
    console.warn(`[stripe] subscription ${stripeSub.id} has no price item`);
    return;
  }
  const plan = await Plan.findOne({ stripePriceId: priceId });
  if (!plan) {
    console.warn(
      `[stripe] subscription ${stripeSub.id}: unknown plan for price ${priceId}`,
    );
    return;
  }

  await Subscription.findOneAndUpdate(
    { stripeSubscriptionId: stripeSub.id },
    {
      user: user._id,
      plan: plan._id,
      stripeCustomerId: customerId,
      stripeSubscriptionId: stripeSub.id,
      stripePriceId: priceId,
      status: stripeSub.status as SubscriptionStatus,
      currentPeriodStart: toDateFromUnix(firstItem?.current_period_start),
      currentPeriodEnd: toDateFromUnix(firstItem?.current_period_end),
      cancelAtPeriodEnd: stripeSub.cancel_at_period_end,
      canceledAt: toDateFromUnix(stripeSub.canceled_at),
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );
}

function idOf(
  field: string | { id: string } | null | undefined,
): string | undefined {
  if (!field) return undefined;
  return typeof field === "string" ? field : field.id;
}

async function recordInvoicePayment(
  invoice: Stripe.Invoice,
  status: "succeeded" | "failed",
) {
  const customerId = idOf(invoice.customer);
  if (!customerId) return;

  const user = await User.findOne({ stripeCustomerId: customerId });
  if (!user) {
    console.warn(
      `[stripe] invoice ${invoice.id}: no matching user for customer ${customerId}`,
    );
    return;
  }

  // Newer Stripe API: the subscription that generated the invoice lives in
  // invoice.parent.subscription_details.subscription.
  const subscriptionId = idOf(
    invoice.parent?.subscription_details?.subscription,
  );
  const subscription = subscriptionId
    ? await Subscription.findOne({ stripeSubscriptionId: subscriptionId })
    : null;

  // Newer Stripe API: payment_intent / charge live on invoice.payments[].
  const firstPayment = invoice.payments?.data?.[0]?.payment;
  const paymentIntentId = idOf(firstPayment?.payment_intent);
  const chargeId = idOf(firstPayment?.charge);

  await Payment.findOneAndUpdate(
    { stripeInvoiceId: invoice.id },
    {
      user: user._id,
      subscription: subscription?._id,
      stripeInvoiceId: invoice.id,
      stripePaymentIntentId: paymentIntentId,
      stripeChargeId: chargeId,
      amount: invoice.amount_paid ?? invoice.amount_due ?? 0,
      currency: invoice.currency,
      status,
      paidAt:
        status === "succeeded"
          ? toDateFromUnix(invoice.status_transitions.paid_at)
          : undefined,
    },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );
}

export async function handleStripeEvent(event: Stripe.Event) {
  if (await alreadyProcessed(event.id, event.type)) {
    return { received: true, duplicate: true };
  }

  switch (event.type) {
    case "checkout.session.completed": {
      const session = event.data.object as Stripe.Checkout.Session;
      if (session.mode === "subscription" && session.subscription) {
        const subId =
          typeof session.subscription === "string"
            ? session.subscription
            : session.subscription.id;
        const stripeSub = await stripe.subscriptions.retrieve(subId);
        await upsertSubscriptionFromStripe(stripeSub);
      }
      break;
    }

    case "customer.subscription.created":
    case "customer.subscription.updated":
    case "customer.subscription.deleted":
    case "customer.subscription.paused":
    case "customer.subscription.resumed": {
      await upsertSubscriptionFromStripe(
        event.data.object as Stripe.Subscription,
      );
      break;
    }

    case "invoice.paid":
    case "invoice.payment_succeeded": {
      await recordInvoicePayment(
        event.data.object as Stripe.Invoice,
        "succeeded",
      );
      break;
    }

    case "invoice.payment_failed": {
      await recordInvoicePayment(event.data.object as Stripe.Invoice, "failed");
      break;
    }

    default:
      // Acknowledged but not handled — Stripe still considers it received.
      console.log(`[stripe] unhandled event type: ${event.type}`);
  }

  return { received: true };
}
