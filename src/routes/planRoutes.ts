import { Router } from 'express';
import { requireAuth, requireAdmin } from '../middleware/auth';
import {
  getPlans,
  getAllPlans,
  postPlan,
  patchPlan,
  patchPlanActive,
} from '../controllers/planController';

const router = Router();

/**
 * @openapi
 * /api/plans:
 *   get:
 *     summary: List active subscription plans (public)
 *     tags: [Plans]
 *     responses:
 *       200:
 *         description: Active plans
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 plans:
 *                   type: array
 *                   items: { $ref: '#/components/schemas/Plan' }
 */
router.get('/', getPlans);

/**
 * @openapi
 * /api/plans/all:
 *   get:
 *     summary: List all plans including inactive (admin)
 *     tags: [Plans]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200:
 *         description: All plans
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 plans:
 *                   type: array
 *                   items: { $ref: '#/components/schemas/Plan' }
 *       401: { description: Unauthenticated }
 *       403: { description: Admin only }
 */
router.get('/all', requireAuth, requireAdmin, getAllPlans);

/**
 * @openapi
 * /api/plans:
 *   post:
 *     summary: Create a new subscription plan (admin)
 *     tags: [Plans]
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, interval, amount]
 *             properties:
 *               name: { type: string, example: Pro Monthly }
 *               description: { type: string }
 *               interval: { type: string, enum: [week, month, year] }
 *               amount: { type: integer, description: 'Amount in smallest currency unit (e.g. cents)', example: 1999 }
 *               currency: { type: string, default: usd }
 *     responses:
 *       201: { description: Plan created }
 *       400: { description: Validation error }
 *       401: { description: Unauthenticated }
 *       403: { description: Admin only }
 */
router.post('/', requireAuth, requireAdmin, postPlan);

/**
 * @openapi
 * /api/plans/{id}:
 *   patch:
 *     summary: Update plan name or description (admin)
 *     tags: [Plans]
 *     security: [{ bearerAuth: [] }]
 *     description: 'Only name and description are mutable. Price, interval, and currency cannot be changed — deactivate and create a new plan instead.'
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name: { type: string }
 *               description: { type: string }
 *     responses:
 *       200: { description: Plan updated }
 *       400: { description: Validation error }
 *       404: { description: Plan not found }
 */
router.patch('/:id', requireAuth, requireAdmin, patchPlan);

/**
 * @openapi
 * /api/plans/{id}/active:
 *   patch:
 *     summary: Activate or deactivate a plan (admin)
 *     tags: [Plans]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [active]
 *             properties:
 *               active: { type: boolean }
 *     responses:
 *       200: { description: Plan updated }
 *       401: { description: Unauthenticated }
 *       403: { description: Admin only }
 *       404: { description: Plan not found }
 */
router.patch('/:id/active', requireAuth, requireAdmin, patchPlanActive);

export default router;
