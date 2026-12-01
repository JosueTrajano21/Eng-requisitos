import { validateVehicleInput } from '../../domain/index.js';
import type { Vehicle } from '../../types/index.js';
import type { VehicleRepository } from '../repositories/vehicleRepository.js';
import { NotFoundAppError } from './errors.js';

/**
 * Serviço de gerenciamento de veículos (RF01, RF02, RN01, RN02).
 * Reutiliza a validação pura de domínio como fonte única da verdade para RN02.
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
    const validInput = validateVehicleInput(payload);
    return this.repository.create(validInput);
  }

  updateVehicle(id: number, payload: unknown): Vehicle {
    const validInput = validateVehicleInput(payload);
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
