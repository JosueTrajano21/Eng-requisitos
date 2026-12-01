import type { Dimensions, ValidationError, VehicleInput } from '../types/index.js';
import { PreciseDecimal } from '../utils/formatters.js';

/**
 * Erro puro de validação do domínio (sem dependência de framework HTTP ou UI).
 */
export class DomainValidationError extends Error {
  constructor(
    message: string,
    public readonly details: ValidationError[],
  ) {
    super(message);
    this.name = 'DomainValidationError';
  }
}

/**
 * Verifica se o valor é um número finito estritamente maior que zero (RN02).
 */
export function isStrictlyPositiveNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0;
}

/**
 * Valida um valor numérico que precisa ser estritamente maior que zero (RN02).
 */
export function validatePositiveNumber(
  value: unknown,
  field: string,
  label: string,
): ValidationError | null {
  if (!isStrictlyPositiveNumber(value)) {
    return {
      field,
      message: `${label} deve ser um número estritamente maior que zero.`,
    };
  }
  return null;
}

/**
 * Valida dimensões de um paralelepípedo retângulo (comprimento, largura e altura > 0) (RN02).
 */
export function validateDimensions(payload: unknown): Dimensions {
  if (!payload || typeof payload !== 'object') {
    throw new DomainValidationError('Dimensões inválidas.', [
      { field: 'dimensions', message: 'Informe comprimento, largura e altura.' },
    ]);
  }

  const data = payload as Record<string, unknown>;
  const errors: ValidationError[] = [];

  const lengthErr = validatePositiveNumber(data.length, 'length', 'O comprimento');
  const widthErr = validatePositiveNumber(data.width, 'width', 'A largura');
  const heightErr = validatePositiveNumber(data.height, 'height', 'A altura');

  if (lengthErr) errors.push(lengthErr);
  if (widthErr) errors.push(widthErr);
  if (heightErr) errors.push(heightErr);

  if (errors.length > 0) {
    throw new DomainValidationError(
      'As dimensões do veículo devem ser estritamente maiores que zero.',
      errors,
    );
  }

  return {
    length: data.length as number,
    width: data.width as number,
    height: data.height as number,
  };
}

/**
 * Valida os dados completos de cadastro/edição de um veículo (RF01, RN02).
 */
export function validateVehicleInput(payload: unknown): VehicleInput {
  if (!payload || typeof payload !== 'object') {
    throw new DomainValidationError('Dados do veículo inválidos.', [
      { field: 'body', message: 'Informe os dados do veículo.' },
    ]);
  }

  const data = payload as Record<string, unknown>;
  const errors: ValidationError[] = [];

  if (typeof data.name !== 'string' || data.name.trim().length === 0) {
    errors.push({ field: 'name', message: 'O nome do veículo é obrigatório.' });
  }

  const lengthErr = validatePositiveNumber(data.length, 'length', 'O comprimento');
  const widthErr = validatePositiveNumber(data.width, 'width', 'A largura');
  const heightErr = validatePositiveNumber(data.height, 'height', 'A altura');

  if (lengthErr) errors.push(lengthErr);
  if (widthErr) errors.push(widthErr);
  if (heightErr) errors.push(heightErr);

  if (errors.length > 0) {
    throw new DomainValidationError(
      'Dados do veículo inválidos. Verifique o nome e as dimensões informadas.',
      errors,
    );
  }

  return {
    name: (data.name as string).trim(),
    length: data.length as number,
    width: data.width as number,
    height: data.height as number,
  };
}

/**
 * Valida o preço por metro cúbico de um produto (> 0) (RF04, RN02).
 */
export function validatePricePerM3(value: unknown): number {
  const err = validatePositiveNumber(value, 'pricePerM3', 'O preço por m³');
  if (err) {
    throw new DomainValidationError(
      'Preço inválido. O valor por m³ deve ser estritamente maior que zero.',
      [err],
    );
  }
  return value as number;
}

/**
 * Valida o valor financeiro desejado pelo cliente na simulação (> 0) (RF10, RN02).
 */
export function validateDesiredAmount(value: unknown): number {
  const err = validatePositiveNumber(value, 'desiredAmount', 'O valor desejado');
  if (err) {
    throw new DomainValidationError(
      'O valor desejado pelo cliente deve ser estritamente maior que zero.',
      [err],
    );
  }
  return value as number;
}

/**
 * Valida um volume já calculado (número ou string decimal exata) garantindo que seja > 0 (RN02).
 */
export function validateTruckVolume(volume: unknown): string {
  if (typeof volume === 'number') {
    if (!isStrictlyPositiveNumber(volume)) {
      throw new DomainValidationError('O volume do baú deve ser estritamente maior que zero.', [
        { field: 'volume', message: 'O volume do baú deve ser estritamente maior que zero.' },
      ]);
    }
    return new PreciseDecimal(volume).toFixed();
  }

  if (typeof volume === 'string' && volume.trim().length > 0) {
    try {
      const decimalVolume = new PreciseDecimal(volume.trim());
      if (decimalVolume.isFinite() && decimalVolume.greaterThan(0)) {
        return decimalVolume.toFixed();
      }
    } catch {
      // Cai na exceção de validação abaixo
    }
  }

  throw new DomainValidationError('O volume do baú deve ser estritamente maior que zero.', [
    { field: 'volume', message: 'O volume do baú deve ser estritamente maior que zero.' },
  ]);
}
