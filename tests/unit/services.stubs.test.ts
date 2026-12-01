import test from 'node:test';
import assert from 'node:assert/strict';
import { DomainValidationError } from '../../src/domain/index.js';
import type { ProductRepository } from '../../src/server/repositories/productRepository.js';
import type { VehicleRepository } from '../../src/server/repositories/vehicleRepository.js';
import { CalculationService } from '../../src/server/services/calculationService.js';
import { NotFoundAppError, ValidationAppError } from '../../src/server/services/errors.js';
import { ProductService } from '../../src/server/services/productService.js';
import { VehicleService } from '../../src/server/services/vehicleService.js';
import type { Product, Vehicle, VehicleInput } from '../../src/types/index.js';

/**
 * Stub + Mock de VehicleRepository em memória (isola serviços do SQLite).
 */
function createVehicleRepositoryStub(initial: Vehicle[] = []) {
  const store = new Map<number, Vehicle>(initial.map((v) => [v.id, { ...v }]));
  let nextId = initial.reduce((max, v) => Math.max(max, v.id), 0) + 1;
  const calls: Array<{ method: string; args: unknown[] }> = [];

  const stub = {
    findAll(): Vehicle[] {
      calls.push({ method: 'findAll', args: [] });
      return Array.from(store.values());
    },
    findById(id: number): Vehicle | null {
      calls.push({ method: 'findById', args: [id] });
      return store.get(id) ?? null;
    },
    create(input: VehicleInput): Vehicle {
      calls.push({ method: 'create', args: [input] });
      const created: Vehicle = {
        id: nextId++,
        ...input,
        createdAt: '2026-11-30 00:00:00',
        updatedAt: '2026-11-30 00:00:00',
      };
      store.set(created.id, created);
      return created;
    },
    update(id: number, input: VehicleInput): Vehicle | null {
      calls.push({ method: 'update', args: [id, input] });
      const existing = store.get(id);
      if (!existing) return null;
      const updated: Vehicle = { ...existing, ...input, updatedAt: '2026-11-30 01:00:00' };
      store.set(id, updated);
      return updated;
    },
    delete(id: number): boolean {
      calls.push({ method: 'delete', args: [id] });
      return store.delete(id);
    },
  };

  return { stub: stub as unknown as VehicleRepository, calls };
}

/**
 * Stub + Mock de ProductRepository em memória (isola serviços do SQLite).
 */
function createProductRepositoryStub(initial: Product[] = []) {
  const store = new Map<number, Product>(initial.map((p) => [p.id, { ...p }]));
  const calls: Array<{ method: string; args: unknown[] }> = [];

  const stub = {
    findAll(): Product[] {
      calls.push({ method: 'findAll', args: [] });
      return Array.from(store.values());
    },
    findById(id: number): Product | null {
      calls.push({ method: 'findById', args: [id] });
      return store.get(id) ?? null;
    },
    updatePrice(id: number, pricePerM3: number): Product | null {
      calls.push({ method: 'updatePrice', args: [id, pricePerM3] });
      const existing = store.get(id);
      if (!existing) return null;
      const updated: Product = { ...existing, pricePerM3, updatedAt: '2026-11-30 01:00:00' };
      store.set(id, updated);
      return updated;
    },
  };

  return { stub: stub as unknown as ProductRepository, calls };
}

test('Stub/Mock — VehicleService valida antes de acionar repositório e trata 404 corretamente', () => {
  const { stub, calls } = createVehicleRepositoryStub();
  const service = new VehicleService(stub);

  // Entrada inválida não deve sequer chamar repository.create
  assert.throws(
    () => service.createVehicle({ name: '', length: -1, width: 2, height: 2 }),
    DomainValidationError,
  );
  assert.equal(calls.length, 0);

  // Cadastro válido envia nome com trim ao repositório
  const created = service.createVehicle({ name: '  Caminhão 1  ', length: 6, width: 2.2, height: 2 });
  assert.equal(created.name, 'Caminhão 1');
  assert.equal(calls[0]?.method, 'create');

  assert.equal(service.listVehicles().length, 1);
  assert.equal(service.getVehicleById(created.id).id, created.id);
  assert.throws(() => service.getVehicleById(999), NotFoundAppError);

  const updated = service.updateVehicle(created.id, { name: 'Toco', length: 5, width: 2, height: 2 });
  assert.equal(updated.name, 'Toco');
  assert.throws(
    () => service.updateVehicle(999, { name: 'X', length: 1, width: 1, height: 1 }),
    NotFoundAppError,
  );

  service.deleteVehicle(created.id);
  assert.throws(() => service.deleteVehicle(created.id), NotFoundAppError);
});

test('Stub/Mock — ProductService atualiza preço via stub e impede payload inválido', () => {
  const { stub, calls } = createProductRepositoryStub([
    { id: 1, code: 'areia', name: 'Areia', pricePerM3: 130, updatedAt: '2026-11-30 00:00:00' },
  ]);
  const service = new ProductService(stub);

  assert.throws(() => service.updateProductPrice(1, null), DomainValidationError);
  assert.throws(() => service.updateProductPrice(1, { pricePerM3: 0 }), DomainValidationError);
  assert.equal(calls.length, 0);

  const updated = service.updateProductPrice(1, { pricePerM3: 53.39 });
  assert.equal(updated.pricePerM3, 53.39);
  assert.equal(calls[0]?.method, 'updatePrice');

  assert.equal(service.listProducts().length, 1);
  assert.equal(service.getProductById(1).name, 'Areia');
  assert.throws(() => service.getProductById(99), NotFoundAppError);
  assert.throws(() => service.updateProductPrice(99, { pricePerM3: 100 }), NotFoundAppError);
});

test('Stub/Mock — CalculationService orquestra stubs de veículo e produto para volume, carga e simulação', () => {
  const vehicleStub = createVehicleRepositoryStub([
    {
      id: 10,
      name: 'Caminhão 1',
      length: 6,
      width: 2.2,
      height: 2,
      createdAt: '2026-11-30 00:00:00',
      updatedAt: '2026-11-30 00:00:00',
    },
  ]);
  const productStub = createProductRepositoryStub([
    { id: 1, code: 'areia', name: 'Areia', pricePerM3: 53.39, updatedAt: '2026-11-30 00:00:00' },
  ]);

  const service = new CalculationService(vehicleStub.stub, productStub.stub);

  const volByVehicle = service.calculateVolume({ vehicleId: 10 });
  assert.equal(volByVehicle.volumeFormatted, '26,40 m³');

  const volDirect = service.calculateVolume({ length: 4, width: 2, height: 1.5 });
  assert.equal(volDirect.volumeFormatted, '12,00 m³');

  const quote = service.calculateFullLoad({ vehicleId: 10, productId: 1 });
  assert.equal(quote.totalPriceFormatted, 'R$ 1.409,50');

  const sim = service.simulateByAmount({ vehicleId: 10, productId: 1, desiredAmount: 533.9 });
  assert.equal(sim.correspondingVolumeFormatted, '10,00 m³');
  assert.equal(sim.occupancyPercentageFormatted, '37,88%');

  // Erros de validação e não encontrado
  assert.throws(() => service.calculateVolume(null), ValidationAppError);
  assert.throws(() => service.calculateFullLoad(null), ValidationAppError);
  assert.throws(() => service.simulateByAmount(null), ValidationAppError);
  assert.throws(() => service.calculateVolume({}), DomainValidationError);
  assert.throws(() => service.calculateVolume({ vehicleId: -1 }), ValidationAppError);
  assert.throws(() => service.calculateVolume({ vehicleId: 999 }), NotFoundAppError);
  assert.throws(() => service.calculateFullLoad({ vehicleId: 10, productId: 999 }), NotFoundAppError);
});
