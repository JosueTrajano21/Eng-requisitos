import type { Product, ValidationError } from '../../types/index.js';
import type { ProductRepository } from '../repositories/productRepository.js';
import { NotFoundAppError, ValidationAppError } from './errors.js';

function validatePricePayload(payload: unknown): number {
  if (!payload || typeof payload !== 'object') {
    throw new ValidationAppError('Dados de preço inválidos.', [
      { field: 'body', message: 'Informe o novo preço por metro cúbico.' },
    ]);
  }

  const data = payload as Record<string, unknown>;
  const errors: ValidationError[] = [];

  if (
    typeof data.pricePerM3 !== 'number' ||
    !Number.isFinite(data.pricePerM3) ||
    data.pricePerM3 <= 0
  ) {
    errors.push({
      field: 'pricePerM3',
      message: 'O preço por m³ deve ser um número estritamente maior que zero.',
    });
  }

  if (errors.length > 0) {
    throw new ValidationAppError(
      'Preço inválido. O valor por m³ deve ser estritamente maior que zero.',
      errors,
    );
  }

  return data.pricePerM3 as number;
}

/**
 * Serviço de consulta e atualização de preços dos produtos locais (RF03, RF04, RN01, RN02).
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
    const validPrice = validatePricePayload(payload);
    const updated = this.repository.updatePrice(id, validPrice);

    if (!updated) {
      throw new NotFoundAppError(`Produto com ID ${id} não encontrado.`);
    }

    return updated;
  }
}
