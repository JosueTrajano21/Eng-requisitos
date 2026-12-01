import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer, requestJson, jsonBody, type TestServer } from '../fixtures/test-server.js';

let api: TestServer;
before(async () => { api = await startTestServer(); });
after(async () => { await api.close(); });

test('SEC01 — payload SQL injection é tratado como dado e não altera a consulta', async () => {
  const maliciousName = "Caminhão'); DROP TABLE vehicles; --";
  const created = await requestJson<Record<string, unknown>>(api.baseUrl, '/api/vehicles', {
    method: 'POST',
    body: jsonBody({ name: maliciousName, length: 6, width: 2.2, height: 2 }),
  });
  const listed = await requestJson<Array<Record<string, unknown>>>(api.baseUrl, '/api/vehicles');

  assert.equal(created.response.status, 201);
  assert.equal(created.body?.name, maliciousName);
  assert.equal(listed.response.status, 200);
  assert.ok(Array.isArray(listed.body));
});

test('SEC02 — entradas nulas, vazias, negativas e tipos incorretos são rejeitados', async () => {
  const invalidBodies = [
    null,
    {},
    { name: '', length: 1, width: 1, height: 1 },
    { name: 'Negativo', length: -1, width: 1, height: 1 },
    { name: 'Texto', length: '6', width: 2, height: 2 },
    { name: 'Nulo', length: null, width: 2, height: 2 },
  ];

  for (const body of invalidBodies) {
    const result = await requestJson(api.baseUrl, '/api/vehicles', {
      method: 'POST', body: jsonBody(body),
    });
    assert.equal(result.response.status, 400);
  }
});

test('SEC03 — JSON malformado retorna 400 padronizado', async () => {
  const result = await requestJson<Record<string, unknown>>(api.baseUrl, '/api/vehicles', {
    method: 'POST', body: '{"name":',
  });

  assert.equal(result.response.status, 400);
  assert.equal(result.body?.error, 'Corpo da requisição JSON inválido.');
});

test('SEC04 — tentativas de injeção em parâmetros de ID não acessam registros', async () => {
  const result = await requestJson<Record<string, unknown>>(api.baseUrl, '/api/vehicles/1%20OR%201=1');

  assert.equal(result.response.status, 400);
  assert.equal(result.body?.error, 'Identificador de veículo inválido.');
});

test('SEC05 — XSS armazenado é mantido como texto, sem execução pelo backend', async () => {
  const payload = '<script>alert("xss")</script>';
  const created = await requestJson<Record<string, unknown>>(api.baseUrl, '/api/vehicles', {
    method: 'POST',
    body: jsonBody({ name: payload, length: 1, width: 1, height: 1 }),
  });

  assert.equal(created.response.status, 201);
  assert.equal(created.body?.name, payload);
  // A renderização segura deve ser verificada também no navegador; esta asserção cobre apenas a API.
});

test('SEC06 — rotas desconhecidas retornam 404 sem stack trace', async () => {
  const result = await requestJson<Record<string, unknown>>(api.baseUrl, '/api/rota-inexistente');

  assert.equal(result.response.status, 404);
  assert.equal(result.body?.error, 'Rota da API não encontrada.');
  assert.equal(JSON.stringify(result.body).includes('at '), false);
});
