import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DomainValidationError,
  calculateFullLoadQuote,
  calculateTruckVolume,
  simulatePurchaseByAmount,
} from '../../src/domain/index.js';

test('RF06 — calculateTruckVolume calcula volume padrão da US03 (6,00 × 2,20 × 2,00 = 26,40 m³)', () => {
  const result = calculateTruckVolume({ length: 6, width: 2.2, height: 2 });

  assert.equal(result.volumeExact, '26.4');
  assert.equal(result.volume, 26.4);
  assert.equal(result.volumeFormatted, '26,40 m³');
});

test('BVA/RNF04 — calculateTruckVolume mantém precisão decimal exata para valores muito pequenos', () => {
  const result = calculateTruckVolume({ length: 0.1, width: 0.2, height: 0.3 });

  assert.equal(result.volumeExact, '0.006');
  assert.equal(result.volume, 0.01);
  assert.equal(result.volumeFormatted, '0,01 m³');
});

test('RF08/RNF04 — calculateFullLoadQuote calcula US04 com ROUND_HALF_UP (26,40 × 53,39 = R$ 1.409,50)', () => {
  const result = calculateFullLoadQuote('26.4', 53.39, 'Areia');

  assert.equal(result.volume, 26.4);
  assert.equal(result.volumeFormatted, '26,40 m³');
  assert.equal(result.pricePerM3Formatted, 'R$ 53,39');
  assert.equal(result.totalPrice, 1409.5);
  assert.equal(result.totalPriceFormatted, 'R$ 1.409,50');
});

test('RNF04 — calculateFullLoadQuote evita erro clássico de ponto flutuante e preserva precisão intermediária', () => {
  const fpTrap = calculateFullLoadQuote(1.15, 100, '  ');
  assert.equal(fpTrap.productName, 'Produto');
  assert.equal(fpTrap.totalPrice, 115);
  assert.equal(fpTrap.totalPriceFormatted, 'R$ 115,00');

  // Volume exato = 1.11^3 = 1.367631 (arredondado para exibição = 1,37 m³)
  // Valor total usa volume exato intermediário: 1.367631 × 100 = 136,7631 -> R$ 136,76
  const chained = calculateFullLoadQuote({ length: 1.11, width: 1.11, height: 1.11 }, 100, 'Brita');
  assert.equal(chained.volumeExact, '1.367631');
  assert.equal(chained.volumeFormatted, '1,37 m³');
  assert.equal(chained.totalPrice, 136.76);
  assert.equal(chained.totalPriceFormatted, 'R$ 136,76');
});

test('RF10 — simulatePurchaseByAmount calcula compra parcial da US05 (R$ 533,90 -> 10,00 m³ e 37,88%)', () => {
  const result = simulatePurchaseByAmount(533.9, 53.39, { length: 6, width: 2.2, height: 2 });

  assert.equal(result.desiredAmountFormatted, 'R$ 533,90');
  assert.equal(result.correspondingVolume, 10);
  assert.equal(result.correspondingVolumeFormatted, '10,00 m³');
  assert.equal(result.occupancyPercentage, 37.88);
  assert.equal(result.occupancyPercentageFormatted, '37,88%');
  assert.equal(result.exceedsCapacity, false);
  assert.equal(result.excessVolume, 0);
  assert.equal(result.blockingAlertMessage, null);
});

test('BVA/RN03 — simulatePurchaseByAmount avalia fronteira abaixo, exata (100%) e imediatamente acima', () => {
  // Abaixo da fronteira (99,99%)
  const below = simulatePurchaseByAmount(1299.87, 130, 10);
  assert.equal(below.exceedsCapacity, false);
  assert.equal(below.blockingAlertMessage, null);

  // Fronteira exata (100,00% cabe no baú)
  const exact = simulatePurchaseByAmount(1300, 130, 10);
  assert.equal(exact.correspondingVolumeFormatted, '10,00 m³');
  assert.equal(exact.occupancyPercentageFormatted, '100,00%');
  assert.equal(exact.exceedsCapacity, false);
  assert.equal(exact.excessVolume, 0);
  assert.equal(exact.blockingAlertMessage, null);

  // Imediatamente acima da fronteira (1 centavo acima já excede a capacidade física)
  const justAbove = simulatePurchaseByAmount(1300.01, 130, 10);
  assert.equal(justAbove.exceedsCapacity, true);
  assert.ok(justAbove.blockingAlertMessage?.includes('excede a capacidade física do baú'));

  // Excesso evidente
  const over = simulatePurchaseByAmount(2000, 53.39, '26.4');
  assert.equal(over.exceedsCapacity, true);
  assert.equal(over.correspondingVolumeFormatted, '37,46 m³');
  assert.equal(over.excessVolumeFormatted, '11,06 m³');
  assert.equal(over.occupancyPercentageFormatted, '141,89%');
});

test('RN02 — funções de cálculo bloqueiam dimensões, preços ou valores desejados <= 0', () => {
  assert.throws(() => calculateTruckVolume({ length: 0, width: 2, height: 2 }), DomainValidationError);
  assert.throws(() => calculateFullLoadQuote(0, 130, 'Areia'), DomainValidationError);
  assert.throws(() => calculateFullLoadQuote(10, -1, 'Areia'), DomainValidationError);
  assert.throws(() => simulatePurchaseByAmount(0, 130, 10), DomainValidationError);
  assert.throws(() => simulatePurchaseByAmount(500, 0, 10), DomainValidationError);
  assert.throws(() => simulatePurchaseByAmount(500, 130, -10), DomainValidationError);
});
