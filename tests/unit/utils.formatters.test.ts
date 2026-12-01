import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatCurrencyBRL,
  formatDecimalPtBr,
  formatPercentage,
  formatVolumeM3,
  parseDecimalInput,
  roundToTwoDecimals,
  toFixedTwo,
} from '../../src/utils/index.js';

test('RF09/RNF04 — roundToTwoDecimals e toFixedTwo aplicam ROUND_HALF_UP com exatidão', () => {
  assert.equal(roundToTwoDecimals('1409.496'), 1409.5);
  assert.equal(roundToTwoDecimals('1409.494'), 1409.49);
  assert.equal(roundToTwoDecimals('1.005'), 1.01);
  assert.equal(toFixedTwo(26.4), '26.40');
  assert.equal(toFixedTwo('0.005'), '0.01');
});

test('RF09 — formatDecimalPtBr, formatVolumeM3, formatCurrencyBRL e formatPercentage formatam em pt-BR', () => {
  assert.equal(formatDecimalPtBr(0), '0,00');
  assert.equal(formatDecimalPtBr(1234567.89), '1.234.567,89');
  assert.equal(formatDecimalPtBr(-42.5), '-42,50');
  assert.equal(formatVolumeM3(26.4), '26,40 m³');
  assert.equal(formatCurrencyBRL('1409.496'), 'R$ 1.409,50');
  assert.equal(formatPercentage('37.8787878'), '37,88%');
});

test('EP/BVA — parseDecimalInput aceita formatos pt-BR/internacional e retorna NaN para inválidos', () => {
  // Partições válidas
  assert.equal(parseDecimalInput(6.2), 6.2);
  assert.equal(parseDecimalInput('6,20'), 6.2);
  assert.equal(parseDecimalInput('6.20'), 6.2);
  assert.equal(parseDecimalInput('1.409,50'), 1409.5);
  assert.equal(parseDecimalInput('  53,39  '), 53.39);
  assert.equal(parseDecimalInput('-2,5'), -2.5);

  // Partições inválidas
  assert.ok(Number.isNaN(parseDecimalInput('')));
  assert.ok(Number.isNaN(parseDecimalInput('   ')));
  assert.ok(Number.isNaN(parseDecimalInput('12abc')));
  assert.ok(Number.isNaN(parseDecimalInput('R$ 130,00')));
  assert.ok(Number.isNaN(parseDecimalInput(Number.NaN)));
  assert.ok(Number.isNaN(parseDecimalInput(Number.POSITIVE_INFINITY)));
});
