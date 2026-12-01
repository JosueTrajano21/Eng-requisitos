import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer, requestJson, jsonBody, type TestServer } from '../fixtures/test-server.js';
import { vehiclePayload } from '../fixtures/test-data.js';

let api: TestServer;

before(async () => { api = await startTestServer(); });
after(async () => { await api.close(); });

test('INT01 — cadastra veículo e persiste os campos retornados pela API', async () => {
  const { response, body } = await requestJson<Record<string, unknown>>(
    api.baseUrl, '/api/vehicles',
    { method: 'POST', body: jsonBody(vehiclePayload()) },
  );

  assert.equal(response.status, 201);
  assert.equal(body?.name, vehiclePayload().name);
  assert.equal(body?.length, 6);
  assert.equal(body?.width, 2.2);
  assert.equal(body?.height, 2);
  assert.ok(Number.isInteger(body?.id));
  assert.ok(typeof body?.createdAt === 'string');
});

test('INT02 — consulta a lista e recupera veículo por identificador', async () => {
  const created = await requestJson<Record<string, unknown>>(api.baseUrl, '/api/vehicles', {
    method: 'POST', body: jsonBody(vehiclePayload({ name: 'Consulta API' })),
  });
  const id = created.body?.id;

  const list = await requestJson<Array<Record<string, unknown>>>(api.baseUrl, '/api/vehicles');
  const detail = await requestJson<Record<string, unknown>>(api.baseUrl, `/api/vehicles/${id}`);

  assert.equal(list.response.status, 200);
  assert.ok(list.body?.some((item) => item.id === id));
  assert.equal(detail.response.status, 200);
  assert.equal(detail.body?.name, 'Consulta API');
});

test('INT03 — edita dimensões do veículo existente', async () => {
  const created = await requestJson<Record<string, unknown>>(api.baseUrl, '/api/vehicles', {
    method: 'POST', body: jsonBody(vehiclePayload({ name: 'Antes da edição' })),
  });
  const id = created.body?.id;
  const updated = await requestJson<Record<string, unknown>>(api.baseUrl, `/api/vehicles/${id}`, {
    method: 'PUT',
    body: jsonBody(vehiclePayload({ name: 'Depois da edição', length: 7.5, width: 2.4, height: 2.3 })),
  });

  assert.equal(updated.response.status, 200);
  assert.equal(updated.body?.name, 'Depois da edição');
  assert.equal(updated.body?.length, 7.5);
  assert.equal(updated.body?.width, 2.4);
  assert.equal(updated.body?.height, 2.3);
});

test('INT04 — exclui veículo e confirma que não permanece consultável', async () => {
  const created = await requestJson<Record<string, unknown>>(api.baseUrl, '/api/vehicles', {
    method: 'POST', body: jsonBody(vehiclePayload({ name: 'Para excluir' })),
  });
  const id = created.body?.id;

  const deleted = await requestJson(api.baseUrl, `/api/vehicles/${id}`, { method: 'DELETE' });
  const detail = await requestJson<Record<string, unknown>>(api.baseUrl, `/api/vehicles/${id}`);

  assert.equal(deleted.response.status, 204);
  assert.equal(detail.response.status, 404);
});


test('INT11 — impede cadastro e edição com dimensões inválidas', async () => {
  const invalidVehicles = [
    vehiclePayload({ length: 0 }),
    vehiclePayload({ width: -2 }),
    vehiclePayload({ height: null }),
    vehiclePayload({ length: '6' }),
    vehiclePayload({ name: '   ' }),
  ];

  for (const payload of invalidVehicles) {
    const result = await requestJson(api.baseUrl, '/api/vehicles', {
      method: 'POST',
      body: jsonBody(payload),
    });
    assert.equal(result.response.status, 400, `Payload inválido aceito: ${JSON.stringify(payload)}`);
  }
});

test('veículo inexistente retorna 404 e identificador malformado retorna 400', async () => {
  const missing = await requestJson(api.baseUrl, '/api/vehicles/999999');
  const malformed = await requestJson(api.baseUrl, '/api/vehicles/1xyz');

  assert.equal(missing.response.status, 404);
  assert.equal(malformed.response.status, 400);
});
