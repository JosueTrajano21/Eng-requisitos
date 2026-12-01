import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createDatabase } from '../../src/server/db/database.js';
import { VehicleRepository } from '../../src/server/repositories/vehicleRepository.js';
import { ProductRepository } from '../../src/server/repositories/productRepository.js';

test('INT-PERSIST-01 — veículos e preços permanecem após fechar e reabrir SQLite', async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'armazem-tests-'));
  const dbPath = path.join(directory, 'integration.sqlite');

  try {
    const firstDb = createDatabase(dbPath);
    const vehicleRepository = new VehicleRepository(firstDb);
    const productRepository = new ProductRepository(firstDb);

    const createdVehicle = vehicleRepository.create({
      name: 'Persistência SQLite',
      length: 6,
      width: 2.2,
      height: 2,
    });
    const areia = productRepository.findByCode('areia');
    assert.ok(areia);
    const updatedProduct = productRepository.updatePrice(areia.id, 53.39);
    assert.equal(updatedProduct?.pricePerM3, 53.39);
    firstDb.close();

    const reopenedDb = createDatabase(dbPath);
    const reopenedVehicles = new VehicleRepository(reopenedDb);
    const reopenedProducts = new ProductRepository(reopenedDb);

    assert.equal(reopenedVehicles.findById(createdVehicle.id)?.name, 'Persistência SQLite');
    assert.equal(reopenedProducts.findByCode('areia')?.pricePerM3, 53.39);
    reopenedDb.close();
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test('INT-PERSIST-02 — seed inicial é idempotente e não sobrescreve preço alterado', async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'armazem-seed-'));
  const dbPath = path.join(directory, 'seed.sqlite');

  try {
    const first = createDatabase(dbPath);
    const products = new ProductRepository(first);
    const areia = products.findByCode('areia');
    assert.ok(areia);
    products.updatePrice(areia.id, 88.75);
    first.close();

    const second = createDatabase(dbPath);
    const persisted = new ProductRepository(second).findByCode('areia');
    assert.equal(persisted?.pricePerM3, 88.75);
    assert.equal(new ProductRepository(second).findAll().length, 2);
    second.close();
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});
