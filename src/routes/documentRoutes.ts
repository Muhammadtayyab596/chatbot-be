import { Router } from 'express';
import { uploadDocument, listDocuments } from '../controllers/documentController';
import { requireAuth } from '../middleware/auth';

const router = Router();

router.use(requireAuth);

/**
 * @openapi
 * /api/documents:
 *   post:
 *     summary: Ingest a document into the knowledge base
 *     tags: [Documents]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [source, text]
 *             properties:
 *               source: { type: string, example: handbook.md }
 *               text: { type: string }
 *     responses:
 *       200: { description: Ingestion result }
 *       401: { description: Unauthenticated }
 *   get:
 *     summary: List ingested documents
 *     tags: [Documents]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200: { description: List of documents }
 *       401: { description: Unauthenticated }
 */
router.post('/', uploadDocument);
router.get('/', listDocuments);

export default router;
