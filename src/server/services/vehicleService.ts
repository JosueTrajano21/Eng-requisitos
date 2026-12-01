import type { ValidationError, Vehicle, VehicleInput } from '../../types/index.js';
import type { VehicleRepository } from '../repositories/vehicleRepository.js';
import { NotFoundAppError, ValidationAppError } from './errors.js';

function isValidPositiveNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0;
}

function validateVehiclePayload(payload: unknown): VehicleInput {
  if (!payload || typeof payload !== 'object') {
    throw new ValidationAppError('Dados do veículo inválidos.', [
      { field: 'body', message: 'Informe os dados do veículo.' },
    ]);
  }

  const data = payload as Record<string, unknown>;
  const errors: ValidationError[] = [];

  if (typeof data.name !== 'string' || data.name.trim().length === 0) {
    errors.push({ field: 'name', message: 'O nome do veículo é obrigatório.' });
  }

  if (!isValidPositiveNumber(data.length)) {
    errors.push({
      field: 'length',
      message: 'O comprimento deve ser um número estritamente maior que zero.',
    });
  }

  if (!isValidPositiveNumber(data.width)) {
    errors.push({
      field: 'width',
      message: 'A largura deve ser um número estritamente maior que zero.',
    });
  }

  if (!isValidPositiveNumber(data.height)) {
    errors.push({
      field: 'height',
      message: 'A altura deve ser um número estritamente maior que zero.',
    });
  }

  if (errors.length > 0) {
    throw new ValidationAppError(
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
 * Serviço de gerenciamento de veículos (RF01, RF02, RN01, RN02).
 */
export class VehicleService {
  constructor(private readonly repository: VehicleRepository) {}

  listVehicles(): Vehicle[] {
    return this.repository.findAll();
  }

  getVehicleById(id: number): Vehicle {
    const vehicle = this.repository.findById(id);
    if (!vehicle) {
      throw new NotFoundAppError(`Veículo com ID ${id} não encontrado.`);
    }
    return vehicle;
  }

  createVehicle(payload: unknown): Vehicle {
    const validInput = validateVehiclePayload(payload);
    return this.repository.create(validInput);
  }

  updateVehicle(id: number, payload: unknown): Vehicle {
    const validInput = validateVehiclePayload(payload);
    const updated = this.repository.update(id, validInput);

    if (!updated) {
      throw new NotFoundAppError(`Veículo com ID ${id} não encontrado.`);
    }

    return updated;
  }

  deleteVehicle(id: number): void {
    const deleted = this.repository.delete(id);
    if (!deleted) {
      throw new NotFoundAppError(`Veículo com ID ${id} não encontrado.`);
    }
  }
}
