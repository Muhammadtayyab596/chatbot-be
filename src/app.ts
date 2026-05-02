import express from 'express';
import cors from 'cors';
import chatRoutes from './routes/chatRoutes';
import documentRoutes from './routes/documentRoutes';
import { errorHandler } from './middleware/errorHandler';

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));

app.get('/health', (_req, res) => res.json({ ok: true }));
app.use('/api/chat', chatRoutes);
app.use('/api/documents', documentRoutes);
app.use(errorHandler);

export default app;
