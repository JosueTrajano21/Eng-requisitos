/**
 * Códigos fixos dos produtos suportados pelo sistema (RF03).
 */
export type ProductCode = 'areia' | 'brita';

/**
 * Produto cadastrado no banco de dados local com preço por metro cúbico (RF03, RF04).
 */
export interface Product {
  id: number;
  code: ProductCode;
  name: string;
  pricePerM3: number;
  updatedAt: string;
}

/**
 * Dados de entrada para atualização do preço por m³ de um produto (RF04).
 */
export interface UpdateProductPriceInput {
  pricePerM3: number;
}
