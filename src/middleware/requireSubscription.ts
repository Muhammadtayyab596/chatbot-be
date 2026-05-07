import { Request, Response, NextFunction } from 'express';
import { hasActiveSubscription } from '../services/billingService';

// Use after `requireAuth`. Admins bypass the check.
export async function requireSubscription(req: Request, res: Response, next: NextFunction) {
  if (!req.user) return res.status(401).json({ error: 'Unauthenticated' });
  if (req.user.role === 'admin') return next();

  const ok = await hasActiveSubscription(req.user.id);
  if (!ok) {
    return res.status(402).json({ error: 'Active subscription required', code: 'SUBSCRIPTION_REQUIRED' });
  }
  next();
}
