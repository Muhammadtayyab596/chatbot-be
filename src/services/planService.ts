import { stripe } from '../config/stripe';
import { Plan, IPlan, BillingInterval } from '../models/Plan';

const INTERVAL_TO_STRIPE: Record<BillingInterval, 'week' | 'month' | 'year'> = {
  week: 'week',
  month: 'month',
  year: 'year',
};

export class PlanError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

export interface CreatePlanInput {
  name: string;
  description?: string;
  interval: BillingInterval;
  amount: number;
  currency?: string;
  createdBy: string;
}

export async function createPlan(input: CreatePlanInput): Promise<IPlan> {
  const { name, description, interval, amount, createdBy } = input;
  const currency = (input.currency || 'usd').toLowerCase();

  if (!['week', 'month', 'year'].includes(interval)) {
    throw new PlanError('interval must be one of: week, month, year');
  }
  if (!Number.isInteger(amount) || amount <= 0) {
    throw new PlanError('amount must be a positive integer (smallest currency unit, e.g. cents)');
  }

  const product = await stripe.products.create({
    name,
    description,
    metadata: { interval },
  });

  const price = await stripe.prices.create({
    product: product.id,
    unit_amount: amount,
    currency,
    recurring: { interval: INTERVAL_TO_STRIPE[interval] },
  });

  return Plan.create({
    name,
    description,
    interval,
    amount,
    currency,
    stripeProductId: product.id,
    stripePriceId: price.id,
    active: true,
    createdBy,
  });
}

export async function listPlans(opts: { activeOnly?: boolean } = {}): Promise<IPlan[]> {
  const filter = opts.activeOnly ? { active: true } : {};
  return Plan.find(filter).sort({ amount: 1 });
}

export async function setPlanActive(planId: string, active: boolean): Promise<IPlan> {
  const plan = await Plan.findById(planId);
  if (!plan) throw new PlanError('Plan not found', 404);

  await stripe.prices.update(plan.stripePriceId, { active });
  if (active === false) {
    // Stripe products themselves stay active so historical prices keep working;
    // we toggle the price, which is what blocks new checkout sessions.
  }
  plan.active = active;
  await plan.save();
  return plan;
}

export interface UpdatePlanInput {
  name?: string;
  description?: string;
}

// Only name and description are mutable. Price/interval/currency changes
// require creating a new Stripe Price (and effectively a new plan) since
// Stripe Price objects are immutable on those fields.
export async function updatePlan(planId: string, input: UpdatePlanInput): Promise<IPlan> {
  const plan = await Plan.findById(planId);
  if (!plan) throw new PlanError('Plan not found', 404);

  if (input.name !== undefined) {
    if (typeof input.name !== 'string' || input.name.trim().length === 0) {
      throw new PlanError('name must be a non-empty string');
    }
    plan.name = input.name.trim();
  }
  if (input.description !== undefined) {
    plan.description = input.description;
  }

  await stripe.products.update(plan.stripeProductId, {
    name: plan.name,
    description: plan.description || undefined,
  });

  await plan.save();
  return plan;
}
