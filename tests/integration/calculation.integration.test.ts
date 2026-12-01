import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startTestServer, requestJson, jsonBody, type TestServer } from '../fixtures/test-server.js';
import { referenceDesiredAmount, referencePricePerM3, vehiclePayload } from '../fixtures/test-data.js';

let api: TestServer;
let vehicleId: number;
let areiaId: number;

before(async () => {
  api = await startTestServer();
  const vehicle = await requestJson<Record<string, unknown>>(api.baseUrl, '/api/vehicles', {
    method: 'POST', body: jsonBody(vehiclePayload()),
  });
  vehicleId = Number(vehicle.body?.id);

  const products = await requestJson<Array<Record<string, unknown>>>(api.baseUrl, '/api/products');
  areiaId = Number(products.body?.find((item) => item.code === 'areia')?.id);
  const price = await requestJson(api.baseUrl, `/api/products/${areiaId}/price`, {
    method: 'PATCH', body: jsonBody({ pricePerM3: referencePricePerM3 }),
  });
  assert.equal(price.response.status, 200);
});
after(async () => { await api.close(); });

test('INT07 — seleciona veículo cadastrado e recupera suas dimensões para cálculo', async () => {
  const result = await requestJson<Record<string, unknown>>(
    api.baseUrl, '/api/calculations/volume',
    { method: 'POST', body: jsonBody({ vehicleId }) },
  );

  assert.equal(result.response.status, 200);
  assert.deepEqual(result.body?.dimensions, { length: 6, width: 2.2, height: 2 });
});

test('INT08 — calcula volume de dimensões manuais', async () => {
  const result = await requestJson<Record<string, unknown>>(
    api.baseUrl, '/api/calculations/volume',
    { method: 'POST', body: jsonBody({ length: 6, width: 2.2, height: 2 }) },
  );

  assert.equal(result.response.status, 200);
  assert.equal(result.body?.volumeExact, '26.4');
  assert.equal(result.body?.volumeFormatted, '26,40 m³');
});

test('INT09 — calcula orçamento de carga completa com preço persistido', async () => {
  const result = await requestJson<Record<string, unknown>>(
    api.baseUrl, '/api/calculations/full-load',
    { method: 'POST', body: jsonBody({ vehicleId, productId: areiaId }) },
  );

  assert.equal(result.response.status, 200);
  assert.equal(result.body?.volumeExact, '26.4');
  assert.equal(result.body?.pricePerM3, 53.39);
  assert.equal(result.body?.totalPriceFormatted, 'R$ 1.409,50');
  // Divergência registrada: a elicitação cita R$ 1.409,49, mas HALF_UP dá R$ 1.409,50.
});

test('INT10 — calcula volume comprado e percentual de ocupação', async () => {
  const result = await requestJson<Record<string, unknown>>(
    api.baseUrl, '/api/calculations/simulate',
    { method: 'POST', body: jsonBody({ vehicleId, productId: areiaId, desiredAmount: referenceDesiredAmount }) },
  );

  assert.equal(result.response.status, 200);
  assert.equal(result.body?.correspondingVolumeExact, '10');
  assert.equal(result.body?.correspondingVolumeFormatted, '10,00 m³');
  assert.equal(result.body?.occupancyPercentage, 37.88);
  assert.equal(result.body?.exceedsCapacity, false);
});

test('INT12 — identifica carga que ultrapassa a capacidade e emite alerta bloqueante', async () => {
  const result = await requestJson<Record<string, unknown>>(
    api.baseUrl, '/api/calculations/simulate',
    { method: 'POST', body: jsonBody({ vehicleId, productId: areiaId, desiredAmount: 2000 }) },
  );

  assert.equal(result.response.status, 200);
  assert.equal(result.body?.exceedsCapacity, true);
  assert.ok(typeof result.body?.blockingAlertMessage === 'string');
  assert.ok(Number(result.body?.excessVolume) > 0);
});

test('cálculos rejeitam dimensão inválida e IDs de veículo/produto inexistentes', async () => {
  const invalidDimensions = await requestJson(api.baseUrl, '/api/calculations/volume', {
    method: 'POST', body: jsonBody({ dimensions: { length: 0, width: 2, height: 2 } }),
  });
  const missingVehicle = await requestJson(api.baseUrl, '/api/calculations/full-load', {
    method: 'POST', body: jsonBody({ vehicleId: 999999, productId: areiaId }),
  });
  const missingProduct = await requestJson(api.baseUrl, '/api/calculations/full-load', {
    method: 'POST', body: jsonBody({ vehicleId, productId: 999999 }),
  });

  assert.equal(invalidDimensions.response.status, 400);
  assert.equal(missingVehicle.response.status, 404);
  assert.equal(missingProduct.response.status, 404);
});
