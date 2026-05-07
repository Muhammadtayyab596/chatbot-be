import { Router } from 'express';
import { requireAuth, requireAdmin } from '../middleware/auth';
import { getAllUsers, patchUser, deleteUser } from '../controllers/userController';

const router = Router();

/**
 * @openapi
 * /api/users:
 *   get:
 *     summary: List all (non-deleted) users (admin)
 *     tags: [Users]
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       200:
 *         description: All users
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 users:
 *                   type: array
 *                   items: { $ref: '#/components/schemas/User' }
 *       401: { description: Unauthenticated }
 *       403: { description: Admin only }
 */
router.get('/', requireAuth, requireAdmin, getAllUsers);

/**
 * @openapi
 * /api/users/{id}:
 *   patch:
 *     summary: Update a user's name or role (admin)
 *     tags: [Users]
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
 *             properties:
 *               name: { type: string }
 *               role: { type: string, enum: [user, admin] }
 *     responses:
 *       200: { description: User updated }
 *       400: { description: Validation error }
 *       404: { description: User not found }
 *   delete:
 *     summary: Soft-delete a user and cancel active subscriptions (admin)
 *     tags: [Users]
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: User soft-deleted }
 *       400: { description: Cannot delete self }
 *       404: { description: User not found }
 */
router.patch('/:id', requireAuth, requireAdmin, patchUser);
router.delete('/:id', requireAuth, requireAdmin, deleteUser);

export default router;
