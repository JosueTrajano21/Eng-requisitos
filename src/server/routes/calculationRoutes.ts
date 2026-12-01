import { Router } from 'express';
import type { CalculationService } from '../services/calculationService.js';

/**
 * Rotas REST de cálculos de volume, orçamento de carga cheia e simulação por valor (RF05–RF10).
 */
export function createCalculationRouter(calculationService: CalculationService): Router {
  const router = Router();

  router.post('/volume', (req, res) => {
    const result = calculationService.calculateVolume(req.body);
    res.json(result);
  });

  router.post('/full-load', (req, res) => {
    const result = calculationService.calculateFullLoad(req.body);
    res.json(result);
  });

  router.post('/simulate', (req, res) => {
    const result = calculationService.simulateByAmount(req.body);
    res.json(result);
  });

  return router;
}
