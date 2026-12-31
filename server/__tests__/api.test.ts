import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { AddressInfo } from 'node:net';
import type http from 'node:http';
import { initDatabase } from '../db.ts';
import { createApp } from '../app.ts';
import { analyzeRequest } from '../../src/engine/analyze.ts';

describe('BriefReady Local SQLite API (Privacy-Safe Persistence)', () => {
  let server: http.Server;
  let baseUrl: string;

  beforeAll(async () => {
    const db = initDatabase(':memory:');
    const app = createApp(db);
    await new Promise<void>((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const addr = server.address() as AddressInfo;
        baseUrl = `http://127.0.0.1:${addr.port}`;
        resolve();
      });
    });
  });

  afterAll(async () => {
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()));
    });
  });

  it('does NOT expose a server-side analyze endpoint (privacy rule)', async () => {
    const res = await fetch(`${baseUrl}/api/briefs/analyze`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ requestText: 'Build a website' }),
    });
    expect(res.status).toBe(404);
  });

  it('performs full CRUD lifecycle with SQLite after browser-side analysis', async () => {
    const healthRes = await fetch(`${baseUrl}/api/health`);
    expect(healthRes.status).toBe(200);
    const health = (await healthRes.json()) as { status: string; database: string };
    expect(health.status).toBe('ok');
    expect(health.database).toBe('sqlite');

    // Analysis runs in the browser/client engine
    const analysis = analyzeRequest(
      "We need a menu page and contact form. I'll send photos. Launch before 10 March."
    );
    expect(analysis.evidenceLock.passed).toBe(true);

    // Save to SQLite
    const createRes = await fetch(`${baseUrl}/api/briefs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Bakery Project', analysis }),
    });
    expect(createRes.status).toBe(201);
    const created = (await createRes.json()) as { id: string; title: string };
    expect(created.title).toBe('Bakery Project');

    // List briefs
    const listRes = await fetch(`${baseUrl}/api/briefs`);
    const listData = (await listRes.json()) as { briefs: Array<{ id: string; title: string }> };
    expect(listData.briefs.some((b) => b.id === created.id)).toBe(true);

    // Update brief
    const updateRes = await fetch(`${baseUrl}/api/briefs/${created.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'Bakery Project v2', analysis }),
    });
    expect(updateRes.status).toBe(200);
    const updated = (await updateRes.json()) as { title: string };
    expect(updated.title).toBe('Bakery Project v2');

    // Delete brief
    const delRes = await fetch(`${baseUrl}/api/briefs/${created.id}`, { method: 'DELETE' });
    expect(delRes.status).toBe(200);

    const getMissing = await fetch(`${baseUrl}/api/briefs/${created.id}`);
    expect(getMissing.status).toBe(404);
  });
});
