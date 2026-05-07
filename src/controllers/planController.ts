import { Request, Response, NextFunction } from 'express';
import {
  createPlan,
  listPlans,
  setPlanActive,
  updatePlan,
  PlanError,
} from '../services/planService';
import { BillingInterval } from '../models/Plan';

export async function getPlans(_req: Request, res: Response, next: NextFunction) {
  try {
    const plans = await listPlans({ activeOnly: true });
    res.json({ plans });
  } catch (err) {
    next(err);
  }
}

export async function getAllPlans(_req: Request, res: Response, next: NextFunction) {
  try {
    const plans = await listPlans();
    res.json({ plans });
  } catch (err) {
    next(err);
  }
}

export async function postPlan(req: Request, res: Response, next: NextFunction) {
  try {
    const { name, description, interval, amount, currency } = req.body as {
      name?: string;
      description?: string;
      interval?: BillingInterval;
      amount?: number;
      currency?: string;
    };

    if (!name || !interval || amount === undefined) {
      return res.status(400).json({ error: 'name, interval, and amount are required' });
    }

    const plan = await createPlan({
      name,
      description,
      interval,
      amount,
      currency,
      createdBy: req.user!.id,
    });

    res.status(201).json({ plan });
  } catch (err) {
    if (err instanceof PlanError) return res.status(err.status).json({ error: err.message });
    next(err);
  }
}

export async function patchPlanActive(req: Request, res: Response, next: NextFunction) {
  try {
    const { active } = req.body as { active?: boolean };
    if (typeof active !== 'boolean') {
      return res.status(400).json({ error: 'active (boolean) is required' });
    }
    const plan = await setPlanActive(req.params.id, active);
    res.json({ plan });
  } catch (err) {
    if (err instanceof PlanError) return res.status(err.status).json({ error: err.message });
    next(err);
  }
}

export async function patchPlan(req: Request, res: Response, next: NextFunction) {
  try {
    const { name, description } = req.body as { name?: string; description?: string };
    if (name === undefined && description === undefined) {
      return res.status(400).json({ error: 'name or description is required' });
    }
    const plan = await updatePlan(req.params.id, { name, description });
    res.json({ plan });
  } catch (err) {
    if (err instanceof PlanError) return res.status(err.status).json({ error: err.message });
    next(err);
  }
}
