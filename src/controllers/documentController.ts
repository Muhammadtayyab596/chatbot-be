import { Request, Response, NextFunction } from 'express';
import { ingestDocument } from '../services/ragService';
import { DocChunk } from '../models/Document';

export async function uploadDocument(req: Request, res: Response, next: NextFunction) {
  try {
    const { source, text } = req.body as { source: string; text: string };
    if (!source || !text) {
      return res.status(400).json({ error: 'source and text are required' });
    }
    const count = await ingestDocument(source, text);
    res.json({ ok: true, chunks: count });
  } catch (err) {
    next(err);
  }
}

export async function listDocuments(_req: Request, res: Response, next: NextFunction) {
  try {
    const sources = await DocChunk.distinct('source');
    res.json({ sources });
  } catch (err) {
    next(err);
  }
}
