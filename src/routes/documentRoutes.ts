import { Router } from 'express';
import { uploadDocument, listDocuments } from '../controllers/documentController';

const router = Router();
router.post('/', uploadDocument);
router.get('/', listDocuments);

export default router;
