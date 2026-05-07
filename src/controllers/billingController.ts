import { Request, Response, NextFunction } from 'express';
import {
  createCheckoutSession,
  createBillingPortalSession,
  getActiveSubscription,
  cancelAtPeriodEnd,
  listAllSubscriptions,
  BillingError,
} from '../services/billingService';

export async function postCheckout(req: Request, res: Response, next: NextFunction) {
  try {
    const { planId } = req.body as { planId?: string };
    if (!planId) return res.status(400).json({ error: 'planId is required' });

    const session = await createCheckoutSession(req.user!.id, planId);
    res.status(201).json(session);
  } catch (err) {
    if (err instanceof BillingError) return res.status(err.status).json({ error: err.message });
    next(err);
  }
}

export async function postBillingPortal(req: Request, res: Response, next: NextFunction) {
  try {
    const session = await createBillingPortalSession(req.user!.id);
    res.json(session);
  } catch (err) {
    if (err instanceof BillingError) return res.status(err.status).json({ error: err.message });
    next(err);
  }
}

export async function getMySubscription(req: Request, res: Response, next: NextFunction) {
  try {
    const subscription = await getActiveSubscription(req.user!.id);
    res.json({ subscription });
  } catch (err) {
    next(err);
  }
}

export async function deleteMySubscription(req: Request, res: Response, next: NextFunction) {
  try {
    const subscription = await cancelAtPeriodEnd(req.user!.id);
    res.json({ subscription });
  } catch (err) {
    if (err instanceof BillingError) return res.status(err.status).json({ error: err.message });
    next(err);
  }
}

export async function getAllSubscriptions(_req: Request, res: Response, next: NextFunction) {
  try {
    const subscriptions = await listAllSubscriptions();
    res.json({ subscriptions });
  } catch (err) {
    next(err);
  }
}
