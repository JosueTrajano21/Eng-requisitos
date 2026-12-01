import assert from 'node:assert/strict';
import type { DatabaseSync } from 'node:sqlite';
import { After, Given, Then, When } from '@cucumber/cucumber';
import { DomainValidationError } from '../../../src/domain/index.js';
import { createDatabase } from '../../../src/server/db/database.js';
import { ProductRepository } from '../../../src/server/repositories/productRepository.js';
import { VehicleRepository } from '../../../src/server/repositories/vehicleRepository.js';
import { CalculationService } from '../../../src/server/services/calculationService.js';
import { ProductService } from '../../../src/server/services/productService.js';
import { VehicleService } from '../../../src/server/services/vehicleService.js';
import type {
  BudgetSimulationResult,
  FullLoadQuoteResult,
  Vehicle,
  VolumeCalculationResult,
} from '../../../src/types/index.js';
import { formatCurrencyBRL, parseDecimalInput } from '../../../src/utils/index.js';

interface BddContext {
  db: DatabaseSync | null;
  vehicleService: VehicleService | null;
  productService: ProductService | null;
  calculationService: CalculationService | null;
  vehiclesByName: Map<string, Vehicle>;
  lastError: unknown;
  volumeResult: VolumeCalculationResult | null;
  fullLoadResult: FullLoadQuoteResult | null;
  simulationResult: BudgetSimulationResult | null;
}

const ctx: BddContext = {
  db: null,
  vehicleService: null,
  productService: null,
  calculationService: null,
  vehiclesByName: new Map(),
  lastError: null,
  volumeResult: null,
  fullLoadResult: null,
  simulationResult: null,
};

function requireServices() {
  assert.ok(ctx.vehicleService && ctx.productService && ctx.calculationService);
  return {
    vehicleService: ctx.vehicleService,
    productService: ctx.productService,
    calculationService: ctx.calculationService,
  };
}

function findProductByName(name: string) {
  const { productService } = requireServices();
  const product = productService
    .listProducts()
    .find((item) => item.name.toLowerCase() === name.toLowerCase());
  assert.ok(product, `Produto "${name}" não encontrado no banco local.`);
  return product;
}

After(() => {
  if (ctx.db) {
    ctx.db.close();
    ctx.db = null;
  }
  ctx.vehicleService = null;
  ctx.productService = null;
  ctx.calculationService = null;
  ctx.vehiclesByName.clear();
  ctx.lastError = null;
  ctx.volumeResult = null;
  ctx.fullLoadResult = null;
  ctx.simulationResult = null;
});

Given('que o banco de dados local do armazém está inicializado', () => {
  ctx.db = createDatabase(':memory:');
  const vehicleRepository = new VehicleRepository(ctx.db);
  const productRepository = new ProductRepository(ctx.db);
  ctx.vehicleService = new VehicleService(vehicleRepository);
  ctx.productService = new ProductService(productRepository);
  ctx.calculationService = new CalculationService(vehicleRepository, productRepository);
  ctx.vehiclesByName.clear();
  ctx.lastError = null;
  ctx.volumeResult = null;
  ctx.fullLoadResult = null;
  ctx.simulationResult = null;
});

Given(
  'existe o veículo {string} cadastrado com comprimento {string}, largura {string} e altura {string}',
  (name: string, length: string, width: string, height: string) => {
    const { vehicleService } = requireServices();
    const created = vehicleService.createVehicle({
      name,
      length: parseDecimalInput(length),
      width: parseDecimalInput(width),
      height: parseDecimalInput(height),
    });
    ctx.vehiclesByName.set(name, created);
  },
);

Given(
  'o produto {string} possui preço unitário de {string} por metro cúbico',
  (productName: string, priceText: string) => {
    const { productService } = requireServices();
    const product = findProductByName(productName);
    productService.updateProductPrice(product.id, { pricePerM3: parseDecimalInput(priceText) });
  },
);

When(
  'cadastro o veículo {string} com comprimento {string}, largura {string} e altura {string}',
  (name: string, length: string, width: string, height: string) => {
    const { vehicleService } = requireServices();
    const created = vehicleService.createVehicle({
      name,
      length: parseDecimalInput(length),
      width: parseDecimalInput(width),
      height: parseDecimalInput(height),
    });
    ctx.vehiclesByName.set(name, created);
  },
);

When(
  'tento cadastrar o veículo {string} com comprimento {string}, largura {string} e altura {string}',
  (name: string, length: string, width: string, height: string) => {
    const { vehicleService } = requireServices();
    try {
      vehicleService.createVehicle({
        name,
        length: parseDecimalInput(length),
        width: parseDecimalInput(width),
        height: parseDecimalInput(height),
      });
    } catch (error) {
      ctx.lastError = error;
    }
  },
);

When('altero o preço por m³ do produto {string} para {string}', (productName: string, price: string) => {
  const { productService } = requireServices();
  const product = findProductByName(productName);
  productService.updateProductPrice(product.id, { pricePerM3: parseDecimalInput(price) });
});

When(
  'tento alterar o preço por m³ do produto {string} para {string}',
  (productName: string, price: string) => {
    const { productService } = requireServices();
    const product = findProductByName(productName);
    try {
      productService.updateProductPrice(product.id, { pricePerM3: parseDecimalInput(price) });
    } catch (error) {
      ctx.lastError = error;
    }
  },
);

When('calculo o volume do baú selecionando o veículo {string}', (vehicleName: string) => {
  const { calculationService } = requireServices();
  const vehicle = ctx.vehiclesByName.get(vehicleName);
  assert.ok(vehicle, `Veículo "${vehicleName}" não cadastrado no cenário.`);
  ctx.volumeResult = calculationService.calculateVolume({ vehicleId: vehicle.id });
});

When(
  'calculo o volume do baú manualmente com comprimento {string}, largura {string} e altura {string}',
  (length: string, width: string, height: string) => {
    const { calculationService } = requireServices();
    ctx.volumeResult = calculationService.calculateVolume({
      dimensions: {
        length: parseDecimalInput(length),
        width: parseDecimalInput(width),
        height: parseDecimalInput(height),
      },
    });
  },
);

When(
  'calculo o orçamento de carga cheia do veículo {string} para o produto {string}',
  (vehicleName: string, productName: string) => {
    const { calculationService } = requireServices();
    const vehicle = ctx.vehiclesByName.get(vehicleName);
    assert.ok(vehicle);
    const product = findProductByName(productName);
    ctx.fullLoadResult = calculationService.calculateFullLoad({
      vehicleId: vehicle.id,
      productId: product.id,
    });
  },
);

When(
  'simulo uma compra no valor de {string} reais de {string} para o veículo {string}',
  (amountText: string, productName: string, vehicleName: string) => {
    const { calculationService } = requireServices();
    const vehicle = ctx.vehiclesByName.get(vehicleName);
    assert.ok(vehicle);
    const product = findProductByName(productName);
    ctx.simulationResult = calculationService.simulateByAmount({
      vehicleId: vehicle.id,
      productId: product.id,
      desiredAmount: parseDecimalInput(amountText),
    });
  },
);

Then('o veículo {string} deve estar armazenado na lista de frotas disponíveis', (name: string) => {
  const { vehicleService } = requireServices();
  const found = vehicleService.listVehicles().find((item) => item.name === name);
  assert.ok(found, `Veículo "${name}" não encontrado na listagem.`);
});

Then('a operação deve ser bloqueada por validação RN02', () => {
  assert.ok(
    ctx.lastError instanceof DomainValidationError,
    'Esperava-se bloqueio com DomainValidationError (RN02).',
  );
});

Then('o preço unitário de {string} deve ser atualizado para {string}', (productName: string, expected: string) => {
  const product = findProductByName(productName);
  assert.equal(formatCurrencyBRL(product.pricePerM3), expected);
});

Then('o volume total do baú calculado deve ser {string}', (expectedVolume: string) => {
  assert.ok(ctx.volumeResult);
  assert.equal(ctx.volumeResult.volumeFormatted, expectedVolume);
});

Then('o valor total da carga exibido deve ser {string}', (expectedTotal: string) => {
  assert.ok(ctx.fullLoadResult);
  assert.equal(ctx.fullLoadResult.totalPriceFormatted, expectedTotal);
});

Then('o volume correspondente deve ser {string}', (expectedVolume: string) => {
  assert.ok(ctx.simulationResult);
  assert.equal(ctx.simulationResult.correspondingVolumeFormatted, expectedVolume);
});

Then('o percentual de utilização do baú deve ser {string}', (expectedPercent: string) => {
  assert.ok(ctx.simulationResult);
  assert.equal(ctx.simulationResult.occupancyPercentageFormatted, expectedPercent);
});

Then('não deve haver alerta bloqueante de capacidade', () => {
  assert.ok(ctx.simulationResult);
  assert.equal(ctx.simulationResult.exceedsCapacity, false);
  assert.equal(ctx.simulationResult.blockingAlertMessage, null);
});

Then('deve ser exibido alerta bloqueante informando excesso de capacidade do baú', () => {
  assert.ok(ctx.simulationResult);
  assert.equal(ctx.simulationResult.exceedsCapacity, true);
  assert.ok(ctx.simulationResult.blockingAlertMessage?.includes('excede a capacidade física do baú'));
});
