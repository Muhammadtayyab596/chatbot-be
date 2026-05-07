import { Router } from 'express';
import { requireAuth, requireAdmin } from '../middleware/auth';
import {
  postCheckout,
  postBillingPortal,
  getMySubscription,
  deleteMySubscription,
  getAllSubscriptions,
} from '../controllers/billingController';

const router = Router();

/**
 * @openapi
 * /api/billing/checkout:
 *   post:
 *     summary: Create a Stripe Checkout session for the given plan
 *     tags: [Billing]
 *     security: [{ bearerAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [planId]
 *             properties:
 *               planId: { type: string, description: 'Plan _id' }
 *     responses:
 *       201:
 *         description: Checkout session created
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id: { type: string }
 *                 url: { type: string, description: 'Stripe-hosted checkout URL' }
 */
router.post('/checkout', requireAuth, postCheckout);

/**
 * @openapi
 * /api/billing/portal:
 *   post:
 *     summary: Create a Stripe Billing Portal session for the current user
 *     tags: [Billing]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Portal session URL }
 */
router.post('/portal', requireAuth, postBillingPortal);

/**
 * @openapi
 * /api/billing/subscription:
 *   get:
 *     summary: Get the current user's active subscription (if any)
 *     tags: [Billing]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Active subscription or null }
 *   delete:
 *     summary: Cancel the current subscription at period end
 *     tags: [Billing]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200: { description: Subscription scheduled for cancellation }
 *       404: { description: No active subscription }
 */
router.get('/subscription', requireAuth, getMySubscription);
router.delete('/subscription', requireAuth, deleteMySubscription);

/**
 * @openapi
 * /api/billing/subscriptions:
 *   get:
 *     summary: List all subscriptions (admin)
 *     tags: [Billing]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200:
 *         description: All subscriptions with embedded user + plan
 *       401: { description: Unauthenticated }
 *       403: { description: Admin only }
 */
router.get('/subscriptions', requireAuth, requireAdmin, getAllSubscriptions);

export default router;
