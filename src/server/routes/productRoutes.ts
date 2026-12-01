import { Router } from 'express';
import { ValidationAppError } from '../services/errors.js';
import type { ProductService } from '../services/productService.js';

function parseIdParam(rawId: string | string[] | undefined): number {
  const idText = Array.isArray(rawId) ? rawId[0] : rawId;
  if (!idText || !/^\d+$/.test(idText)) {
    throw new ValidationAppError('Identificador de produto inválido.', [
      { field: 'id', message: 'O ID deve ser um número inteiro positivo.' },
    ]);
  }

  const parsed = Number(idText);
  if (!Number.isSafeInteger(parsed) || parsed <= 0) {
    throw new ValidationAppError('Identificador de produto inválido.', [
      { field: 'id', message: 'O ID deve ser um número inteiro positivo.' },
    ]);
  }

  return parsed;
}

/**
 * Rotas REST de gerenciamento de produtos e preços por m³ (RF03, RF04, RN01).
 */
export function createProductRouter(productService: ProductService): Router {
  const router = Router();

  router.get('/', (_req, res) => {
    const products = productService.listProducts();
    res.json(products);
  });

  router.get('/:id', (req, res) => {
    const id = parseIdParam(req.params.id);
    const product = productService.getProductById(id);
    res.json(product);
  });

  router.patch('/:id/price', (req, res) => {
    const id = parseIdParam(req.params.id);
    const updated = productService.updateProductPrice(id, req.body);
    res.json(updated);
  });

  router.put('/:id', (req, res) => {
    const id = parseIdParam(req.params.id);
    const updated = productService.updateProductPrice(id, req.body);
    res.json(updated);
  });

  return router;
}
