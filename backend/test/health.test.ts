import { describe, expect, it } from 'vitest';
import { app } from '../src/app.js';

describe('GET /health', () => {
  it('menjawab status ok', async () => {
    const res = await app.request('/health');
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: 'ok' });
  });

  it('menjawab 404 untuk rute yang tidak ada', async () => {
    const res = await app.request('/tidak-ada');
    expect(res.status).toBe(404);
  });
});
