import type { DatabaseSync } from 'node:sqlite';
import type { Product, ProductCode } from '../../types/index.js';

interface ProductRow {
  id: number;
  code: ProductCode;
  name: string;
  price_per_m3: number;
  updated_at: string;
}

function mapRowToProduct(row: ProductRow): Product {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    pricePerM3: row.price_per_m3,
    updatedAt: row.updated_at,
  };
}

/**
 * Repositório responsável pela consulta e atualização de preços dos produtos locais (RF03, RF04).
 */
export class ProductRepository {
  constructor(private readonly db: DatabaseSync) {}

  findAll(): Product[] {
    const rows = this.db
      .prepare(`
        SELECT id, code, name, price_per_m3, updated_at
        FROM products
        ORDER BY id ASC
      `)
      .all() as unknown as ProductRow[];

    return rows.map(mapRowToProduct);
  }

  findById(id: number): Product | null {
    const row = this.db
      .prepare(`
        SELECT id, code, name, price_per_m3, updated_at
        FROM products
        WHERE id = ?
      `)
      .get(id) as unknown as ProductRow | undefined;

    return row ? mapRowToProduct(row) : null;
  }

  findByCode(code: ProductCode): Product | null {
    const row = this.db
      .prepare(`
        SELECT id, code, name, price_per_m3, updated_at
        FROM products
        WHERE code = ?
      `)
      .get(code) as unknown as ProductRow | undefined;

    return row ? mapRowToProduct(row) : null;
  }

  updatePrice(id: number, pricePerM3: number): Product | null {
    const result = this.db
      .prepare(`
        UPDATE products
        SET
          price_per_m3 = ?,
          updated_at = datetime('now')
        WHERE id = ?
      `)
      .run(pricePerM3, id);

    if (result.changes === 0) {
      return null;
    }

    return this.findById(id);
  }
}
