import { Router } from 'express';
import { handleChat, getHistory, listConversations } from '../controllers/chatController';
import { requireAuth } from '../middleware/auth';

const router = Router();

router.use(requireAuth);

/**
 * @openapi
 * /api/chat:
 *   post:
 *     summary: Send a chat message and get an AI response (RAG-enhanced)
 *     tags: [Chat]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/ChatRequest' }
 *     responses:
 *       200:
 *         description: Assistant reply with source attributions
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/ChatResponse' }
 *       400: { description: Validation error }
 *       401: { description: Unauthenticated }
 */
router.post('/', handleChat);

/**
 * @openapi
 * /api/chat/conversations:
 *   get:
 *     summary: List the current user's conversations (most-recent first)
 *     tags: [Chat]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Conversation list
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 conversations:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id: { type: string }
 *                       sessionId: { type: string }
 *                       updatedAt: { type: string, format: date-time }
 *                       lastMessage: { type: string, nullable: true }
 *       401: { description: Unauthenticated }
 */
router.get('/conversations', listConversations);

/**
 * @openapi
 * /api/chat/history/{sessionId}:
 *   get:
 *     summary: Get message history for a session (only the caller's own conversations)
 *     tags: [Chat]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: sessionId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Message list
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 messages:
 *                   type: array
 *                   items: { $ref: '#/components/schemas/Message' }
 *       401: { description: Unauthenticated }
 *       404: { description: Conversation not found }
 */
router.get('/history/:sessionId', getHistory);

export default router;
