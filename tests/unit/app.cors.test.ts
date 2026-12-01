import test from 'node:test';
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { createApp } from '../../src/server/app.js';
import { createDatabase } from '../../src/server/db/database.js';

test('Segurança CORS — permite origem local configurada e não libera origem externa arbitrária', async () => {
  const db = createDatabase(':memory:');
  const app = createApp(db);

  const server = await new Promise<ReturnType<typeof app.listen>>((resolve) => {
    const instance = app.listen(0, '127.0.0.1', () => resolve(instance));
  });

  try {
    const { port } = server.address() as AddressInfo;
    const baseUrl = `http://127.0.0.1:${port}`;

    const localRes = await fetch(`${baseUrl}/api/health`, {
      headers: { Origin: 'http://localhost:5173' },
    });
    assert.equal(localRes.status, 200);
    assert.equal(localRes.headers.get('access-control-allow-origin'), 'http://localhost:5173');

    const externalRes = await fetch(`${baseUrl}/api/health`, {
      headers: { Origin: 'https://origem-externa-nao-autorizada.example' },
    });
    assert.equal(externalRes.status, 200);
    assert.equal(externalRes.headers.get('access-control-allow-origin'), null);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
    db.close();
  }
});
