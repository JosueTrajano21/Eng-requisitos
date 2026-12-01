import { Router } from 'express';
import { ValidationAppError } from '../services/errors.js';
import type { VehicleService } from '../services/vehicleService.js';

function parseIdParam(rawId: string | string[] | undefined): number {
  const idText = Array.isArray(rawId) ? rawId[0] : rawId;
  if (!idText || !/^\d+$/.test(idText)) {
    throw new ValidationAppError('Identificador de veículo inválido.', [
      { field: 'id', message: 'O ID deve ser um número inteiro positivo.' },
    ]);
  }

  const parsed = Number(idText);
  if (!Number.isSafeInteger(parsed) || parsed <= 0) {
    throw new ValidationAppError('Identificador de veículo inválido.', [
      { field: 'id', message: 'O ID deve ser um número inteiro positivo.' },
    ]);
  }

  return parsed;
}

/**
 * Rotas REST de gerenciamento de veículos (RF01, RF02, RN01).
 */
export function createVehicleRouter(vehicleService: VehicleService): Router {
  const router = Router();

  router.get('/', (_req, res) => {
    const vehicles = vehicleService.listVehicles();
    res.json(vehicles);
  });

  router.get('/:id', (req, res) => {
    const id = parseIdParam(req.params.id);
    const vehicle = vehicleService.getVehicleById(id);
    res.json(vehicle);
  });

  router.post('/', (req, res) => {
    const created = vehicleService.createVehicle(req.body);
    res.status(201).json(created);
  });

  router.put('/:id', (req, res) => {
    const id = parseIdParam(req.params.id);
    const updated = vehicleService.updateVehicle(id, req.body);
    res.json(updated);
  });

  router.delete('/:id', (req, res) => {
    const id = parseIdParam(req.params.id);
    vehicleService.deleteVehicle(id);
    res.status(204).send();
  });

  return router;
}
