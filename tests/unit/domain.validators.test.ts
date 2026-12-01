import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DomainValidationError,
  isStrictlyPositiveNumber,
  validateDesiredAmount,
  validateDimensions,
  validatePositiveNumber,
  validatePricePerM3,
  validateTruckVolume,
  validateVehicleInput,
} from '../../src/domain/index.js';

test('EP/BVA — isStrictlyPositiveNumber aceita positivos mínimos e grandes, rejeita <= 0 e inválidos', () => {
  // BVA: menor positivo e valores válidos
  assert.equal(isStrictlyPositiveNumber(0.0001), true);
  assert.equal(isStrictlyPositiveNumber(1), true);
  assert.equal(isStrictlyPositiveNumber(999999.99), true);

  // BVA: fronteira zero e negativo imediato
  assert.equal(isStrictlyPositiveNumber(0), false);
  assert.equal(isStrictlyPositiveNumber(-0), false);
  assert.equal(isStrictlyPositiveNumber(-0.0001), false);

  // EP: partições inválidas (não finitos e outros tipos)
  assert.equal(isStrictlyPositiveNumber(Number.NaN), false);
  assert.equal(isStrictlyPositiveNumber(Number.POSITIVE_INFINITY), false);
  assert.equal(isStrictlyPositiveNumber(Number.NEGATIVE_INFINITY), false);
  assert.equal(isStrictlyPositiveNumber('6'), false);
  assert.equal(isStrictlyPositiveNumber(null), false);
  assert.equal(isStrictlyPositiveNumber(undefined), false);
  assert.equal(isStrictlyPositiveNumber(true), false);
});

test('EP — validatePositiveNumber retorna null para válido e erro detalhado para inválido', () => {
  assert.equal(validatePositiveNumber(2.5, 'width', 'A largura'), null);

  const error = validatePositiveNumber(0, 'width', 'A largura');
  assert.deepEqual(error, {
    field: 'width',
    message: 'A largura deve ser um número estritamente maior que zero.',
  });
});

test('EP/BVA — validateDimensions aceita medidas válidas e bloqueia valores nulos, zero ou negativos (RN02)', () => {
  const valid = validateDimensions({ length: 0.01, width: 2.2, height: 2 });
  assert.deepEqual(valid, { length: 0.01, width: 2.2, height: 2 });

  assert.throws(
    () => validateDimensions(null),
    (err: unknown) =>
      err instanceof DomainValidationError && err.details[0]?.field === 'dimensions',
  );

  assert.throws(
    () => validateDimensions({ length: 0, width: -1, height: Number.NaN }),
    (err: unknown) =>
      err instanceof DomainValidationError &&
      err.details.map((d) => d.field).join(',') === 'length,width,height',
  );
});

test('EP/BVA — validateVehicleInput faz trim do nome e rejeita payload inválido ou dimensões <= 0', () => {
  const valid = validateVehicleInput({
    name: '  Caminhão Toco  ',
    length: 6,
    width: 2.2,
    height: 2,
  });
  assert.deepEqual(valid, { name: 'Caminhão Toco', length: 6, width: 2.2, height: 2 });

  assert.throws(() => validateVehicleInput(undefined), DomainValidationError);

  assert.throws(
    () => validateVehicleInput({ name: '   ', length: -0.01, width: 0, height: 0 }),
    (err: unknown) => err instanceof DomainValidationError && err.details.length === 4,
  );
});

test('EP/BVA — validatePricePerM3 e validateDesiredAmount aplicam RN02 estritamente (> 0)', () => {
  assert.equal(validatePricePerM3(0.01), 0.01);
  assert.equal(validatePricePerM3(130), 130);
  assert.throws(() => validatePricePerM3(0), DomainValidationError);
  assert.throws(() => validatePricePerM3(-53.39), DomainValidationError);
  assert.throws(() => validatePricePerM3('130'), DomainValidationError);

  assert.equal(validateDesiredAmount(0.01), 0.01);
  assert.equal(validateDesiredAmount(533.9), 533.9);
  assert.throws(() => validateDesiredAmount(0), DomainValidationError);
  assert.throws(() => validateDesiredAmount(-10), DomainValidationError);
  assert.throws(() => validateDesiredAmount(null), DomainValidationError);
});

test('EP/BVA — validateTruckVolume aceita número ou string decimal positiva e rejeita inválidos', () => {
  assert.equal(validateTruckVolume(26.4), '26.4');
  assert.equal(validateTruckVolume('  1.367631  '), '1.367631');

  assert.throws(() => validateTruckVolume(0), DomainValidationError);
  assert.throws(() => validateTruckVolume(-5), DomainValidationError);
  assert.throws(() => validateTruckVolume('0'), DomainValidationError);
  assert.throws(() => validateTruckVolume('-2.5'), DomainValidationError);
  assert.throws(() => validateTruckVolume('abc'), DomainValidationError);
  assert.throws(() => validateTruckVolume('   '), DomainValidationError);
  assert.throws(() => validateTruckVolume(null), DomainValidationError);
});
