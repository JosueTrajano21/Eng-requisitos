import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer, requestJson, jsonBody, type TestServer } from '../fixtures/test-server.js';

let api: TestServer;
let areiaId: number;
let britaId: number;

before(async () => {
  api = await startTestServer();
  const { response, body } = await requestJson<Array<Record<string, unknown>>>(api.baseUrl, '/api/products');
  assert.equal(response.status, 200);
  assert.ok(body);
  areiaId = Number(body.find((product) => product.code === 'areia')?.id);
  britaId = Number(body.find((product) => product.code === 'brita')?.id);
});
after(async () => { await api.close(); });

test('INT05 — atualiza preço da areia e recupera o novo valor', async () => {
  const updated = await requestJson<Record<string, unknown>>(
    api.baseUrl, `/api/products/${areiaId}/price`,
    { method: 'PATCH', body: jsonBody({ pricePerM3: 53.39 }) },
  );
  const list = await requestJson<Array<Record<string, unknown>>>(api.baseUrl, '/api/products');

  assert.equal(updated.response.status, 200);
  assert.equal(updated.body?.pricePerM3, 53.39);
  assert.equal(list.body?.find((item) => item.id === areiaId)?.pricePerM3, 53.39);
});

test('INT06 — atualiza preço da brita sem alterar o preço da areia', async () => {
  const areiaBefore = await requestJson<Record<string, unknown>>(api.baseUrl, `/api/products/${areiaId}`);
  const updated = await requestJson<Record<string, unknown>>(
    api.baseUrl, `/api/products/${britaId}/price`,
    { method: 'PATCH', body: jsonBody({ pricePerM3: 79.95 }) },
  );
  const areiaAfter = await requestJson<Record<string, unknown>>(api.baseUrl, `/api/products/${areiaId}`);

  assert.equal(updated.response.status, 200);
  assert.equal(updated.body?.pricePerM3, 79.95);
  assert.equal(areiaAfter.body?.pricePerM3, areiaBefore.body?.pricePerM3);
});

test('preços zero, negativos, nulos e textuais são rejeitados', async () => {
  for (const pricePerM3 of [0, -1, null, '53.39']) {
    const result = await requestJson<Record<string, unknown>>(
      api.baseUrl, `/api/products/${areiaId}/price`,
      { method: 'PATCH', body: jsonBody({ pricePerM3 }) },
    );
    assert.equal(result.response.status, 400, `Preço inválido aceito: ${String(pricePerM3)}`);
  }
});
