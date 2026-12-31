import express from 'express';
import cors from 'cors';
import type { DatabaseSync } from 'node:sqlite';
import type { AnalysisResult } from '../src/engine/types.ts';
import { createBrief, deleteBrief, getBriefById, listBriefs, updateBrief } from './db.ts';

export function createApp(db: DatabaseSync) {
  const app = express();
  app.use(cors({ origin: ['http://localhost:5173', 'http://127.0.0.1:5173'] }));
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', database: 'sqlite', timestamp: new Date().toISOString() });
  });

  app.get('/api/briefs', (_req, res) => {
    const briefs = listBriefs(db);
    res.json({ briefs });
  });

  app.get('/api/briefs/:id', (req, res) => {
    const brief = getBriefById(db, req.params.id);
    if (!brief) {
      res.status(404).json({ error: 'Brief not found' });
      return;
    }
    res.json(brief);
  });

  app.post('/api/briefs', (req, res) => {
    const title =
      typeof req.body?.title === 'string' && req.body.title.trim()
        ? req.body.title.trim()
        : 'Untitled Brief';
    const analysis = req.body?.analysis as AnalysisResult | undefined;

    if (!analysis || typeof analysis.requestText !== 'string') {
      res.status(400).json({ error: 'Valid analysis payload is required' });
      return;
    }

    const saved = createBrief(db, title, analysis);
    res.status(201).json(saved);
  });

  app.put('/api/briefs/:id', (req, res) => {
    const title =
      typeof req.body?.title === 'string' && req.body.title.trim()
        ? req.body.title.trim()
        : 'Untitled Brief';
    const analysis = req.body?.analysis as AnalysisResult | undefined;

    if (!analysis || typeof analysis.requestText !== 'string') {
      res.status(400).json({ error: 'Valid analysis payload is required' });
      return;
    }

    const updated = updateBrief(db, req.params.id, title, analysis);
    if (!updated) {
      res.status(404).json({ error: 'Brief not found' });
      return;
    }
    res.json(updated);
  });

  app.delete('/api/briefs/:id', (req, res) => {
    const deleted = deleteBrief(db, req.params.id);
    if (!deleted) {
      res.status(404).json({ error: 'Brief not found' });
      return;
    }
    res.json({ deleted: true });
  });

  return app;
}
