import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import { requireSubscription } from '../middleware/requireSubscription';
import { getDashboard } from '../controllers/dashboardController';

const router = Router();

/**
 * @openapi
 * /api/dashboard:
 *   get:
 *     summary: Get dashboard data (requires active subscription)
 *     tags: [Dashboard]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Dashboard payload }
 *       401: { description: Unauthenticated }
 *       402: { description: Active subscription required }
 */
router.get('/', requireAuth, requireSubscription, getDashboard);

export default router;
