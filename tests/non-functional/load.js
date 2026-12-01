import http from 'k6/http';
import { check, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://127.0.0.1:3001';
const OPTIONS = {
  headers: { 'Content-Type': 'application/json' },
};

export const options = {
  scenarios: {
    api_load: {
      executor: 'constant-vus',
      vus: 10,
      duration: '30s',
    },
  },
  thresholds: {
    http_req_duration: ['p(95)<3000'],
    http_req_failed: ['rate<0.05'],
  },
};

export function setup() {
  const productsResponse = http.get(`${BASE_URL}/api/products`);
  check(productsResponse, { 'GET products responde 200': (r) => r.status === 200 });

  let products = [];
  try { products = productsResponse.json(); } catch (_) {}
  const areia = products.find((product) => product.code === 'areia');
  if (!areia) throw new Error('Produto Areia não encontrado na API.');

  return { productId: areia.id };
}

export default function (data) {
  const vehicles = http.get(`${BASE_URL}/api/vehicles`);
  check(vehicles, { 'GET vehicles responde 200': (r) => r.status === 200 });

  const products = http.get(`${BASE_URL}/api/products`);
  check(products, { 'GET products responde 200': (r) => r.status === 200 });

  const vehiclePayload = JSON.stringify({
    name: `k6-vu-${__VU}-iter-${__ITER}`,
    length: 6,
    width: 2.2,
    height: 2,
  });
  const created = http.post(`${BASE_URL}/api/vehicles`, vehiclePayload, OPTIONS);
  check(created, {
    'POST vehicle responde 201': (r) => r.status === 201,
  });

  const price = http.patch(
    `${BASE_URL}/api/products/${data.productId}/price`,
    JSON.stringify({ pricePerM3: 53.39 }),
    OPTIONS,
  );
  check(price, { 'PATCH product price responde 200': (r) => r.status === 200 });

  const fullLoad = http.post(
    `${BASE_URL}/api/calculations/full-load`,
    JSON.stringify({
      dimensions: { length: 6, width: 2.2, height: 2 },
      productId: data.productId,
    }),
    OPTIONS,
  );
  check(fullLoad, {
    'POST full-load responde 200': (r) => r.status === 200,
    'cálculo retorna valor monetário': (r) => r.json('totalPrice') !== undefined,
  });

  const simulation = http.post(
    `${BASE_URL}/api/calculations/simulate`,
    JSON.stringify({
      dimensions: { length: 6, width: 2.2, height: 2 },
      productId: data.productId,
      desiredAmount: 533.9,
    }),
    OPTIONS,
  );
  check(simulation, {
    'POST simulate responde 200': (r) => r.status === 200,
    'simulação retorna ocupação': (r) => r.json('occupancyPercentage') !== undefined,
  });

  sleep(0.2);
}
