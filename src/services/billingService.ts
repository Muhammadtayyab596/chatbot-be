import { stripe } from '../config/stripe';
import { env } from '../config/env';
import { User, IUser } from '../models/User';
import { Plan } from '../models/Plan';
import { Subscription, ACCESS_GRANTING_STATUSES } from '../models/Subscription';

export class BillingError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

async function ensureStripeCustomer(user: IUser): Promise<string> {
  if (user.stripeCustomerId) return user.stripeCustomerId;

  const customer = await stripe.customers.create({
    email: user.email,
    name: user.name,
    metadata: { userId: user.id },
  });

  user.stripeCustomerId = customer.id;
  await user.save();
  return customer.id;
}

export async function createCheckoutSession(userId: string, planId: string) {
  const [user, plan] = await Promise.all([User.findById(userId), Plan.findById(planId)]);
  if (!user) throw new BillingError('User not found', 404);
  if (!plan) throw new BillingError('Plan not found', 404);
  if (!plan.active) throw new BillingError('Plan is not available', 400);

  const customerId = await ensureStripeCustomer(user);

  const session = await stripe.checkout.sessions.create({
    mode: 'subscription',
    customer: customerId,
    line_items: [{ price: plan.stripePriceId, quantity: 1 }],
    success_url: env.STRIPE_SUCCESS_URL,
    cancel_url: env.STRIPE_CANCEL_URL,
    metadata: { userId: user.id, planId: plan.id },
    subscription_data: {
      metadata: { userId: user.id, planId: plan.id },
    },
  });

  return { id: session.id, url: session.url };
}

export async function createBillingPortalSession(userId: string) {
  const user = await User.findById(userId);
  if (!user) throw new BillingError('User not found', 404);
  if (!user.stripeCustomerId) {
    throw new BillingError('No Stripe customer for this user — subscribe first', 400);
  }

  const portal = await stripe.billingPortal.sessions.create({
    customer: user.stripeCustomerId,
    return_url: env.STRIPE_SUCCESS_URL,
  });

  return { url: portal.url };
}

export async function getActiveSubscription(userId: string) {
  return Subscription.findOne({
    user: userId,
    status: { $in: ACCESS_GRANTING_STATUSES },
  }).populate('plan');
}

export async function listAllSubscriptions() {
  return Subscription.find({})
    .sort({ createdAt: -1 })
    .populate('plan')
    .populate('user', 'email name role');
}

export async function hasActiveSubscription(userId: string): Promise<boolean> {
  const sub = await Subscription.exists({
    user: userId,
    status: { $in: ACCESS_GRANTING_STATUSES },
  });
  return Boolean(sub);
}

export async function cancelAtPeriodEnd(userId: string) {
  const sub = await Subscription.findOne({
    user: userId,
    status: { $in: ACCESS_GRANTING_STATUSES },
  });
  if (!sub) throw new BillingError('No active subscription to cancel', 404);

  const updated = await stripe.subscriptions.update(sub.stripeSubscriptionId, {
    cancel_at_period_end: true,
  });

  sub.cancelAtPeriodEnd = updated.cancel_at_period_end;
  await sub.save();
  return sub;
}
