import { DomainValidationError, validatePricePerM3 } from '../../domain/index.js';
import type { Product } from '../../types/index.js';
import type { ProductRepository } from '../repositories/productRepository.js';
import { NotFoundAppError } from './errors.js';

function extractValidPrice(payload: unknown): number {
  if (!payload || typeof payload !== 'object') {
    throw new DomainValidationError('Dados de preço inválidos.', [
      { field: 'body', message: 'Informe o novo preço por metro cúbico.' },
    ]);
  }

  const data = payload as Record<string, unknown>;
  return validatePricePerM3(data.pricePerM3);
}

/**
 * Serviço de consulta e atualização de preços dos produtos locais (RF03, RF04, RN01, RN02).
 * Reutiliza a validação pura de domínio como fonte única da verdade para RN02.
 */
export class ProductService {
  constructor(private readonly repository: ProductRepository) {}

  listProducts(): Product[] {
    return this.repository.findAll();
  }

  getProductById(id: number): Product {
    const product = this.repository.findById(id);
    if (!product) {
      throw new NotFoundAppError(`Produto com ID ${id} não encontrado.`);
    }
    return product;
  }

  updateProductPrice(id: number, payload: unknown): Product {
    const validPrice = extractValidPrice(payload);
    const updated = this.repository.updatePrice(id, validPrice);

    if (!updated) {
      throw new NotFoundAppError(`Produto com ID ${id} não encontrado.`);
    }

    return updated;
  }
}
