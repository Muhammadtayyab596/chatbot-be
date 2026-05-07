import { Request, Response, NextFunction } from 'express';
import { User } from '../models/User';
import { getActiveSubscription } from '../services/billingService';

export async function getDashboard(req: Request, res: Response, next: NextFunction) {
  try {
    const [user, subscription] = await Promise.all([
      User.findById(req.user!.id),
      getActiveSubscription(req.user!.id),
    ]);

    res.json({
      user: user && { id: user.id, email: user.email, name: user.name, role: user.role },
      subscription,
    });
  } catch (err) {
    next(err);
  }
}
