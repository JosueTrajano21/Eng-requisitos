import type { DatabaseSync } from 'node:sqlite';
import type { Vehicle, VehicleInput } from '../../types/index.js';

interface VehicleRow {
  id: number;
  name: string;
  length: number;
  width: number;
  height: number;
  created_at: string;
  updated_at: string;
}

function mapRowToVehicle(row: VehicleRow): Vehicle {
  return {
    id: row.id,
    name: row.name,
    length: row.length,
    width: row.width,
    height: row.height,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/**
 * Repositório responsável pelas operações de persistência de veículos no SQLite local (RF01, RF02).
 */
export class VehicleRepository {
  constructor(private readonly db: DatabaseSync) {}

  findAll(): Vehicle[] {
    const rows = this.db
      .prepare(`
        SELECT id, name, length, width, height, created_at, updated_at
        FROM vehicles
        ORDER BY name COLLATE NOCASE ASC, id ASC
      `)
      .all() as unknown as VehicleRow[];

    return rows.map(mapRowToVehicle);
  }

  findById(id: number): Vehicle | null {
    const row = this.db
      .prepare(`
        SELECT id, name, length, width, height, created_at, updated_at
        FROM vehicles
        WHERE id = ?
      `)
      .get(id) as unknown as VehicleRow | undefined;

    return row ? mapRowToVehicle(row) : null;
  }

  create(input: VehicleInput): Vehicle {
    const result = this.db
      .prepare(`
        INSERT INTO vehicles (name, length, width, height)
        VALUES (?, ?, ?, ?)
      `)
      .run(input.name.trim(), input.length, input.width, input.height);

    const insertedId = Number(result.lastInsertRowid);
    const created = this.findById(insertedId);

    if (!created) {
      throw new Error('Falha ao recuperar o veículo recém-cadastrado.');
    }

    return created;
  }

  update(id: number, input: VehicleInput): Vehicle | null {
    const result = this.db
      .prepare(`
        UPDATE vehicles
        SET
          name = ?,
          length = ?,
          width = ?,
          height = ?,
          updated_at = datetime('now')
        WHERE id = ?
      `)
      .run(input.name.trim(), input.length, input.width, input.height, id);

    if (result.changes === 0) {
      return null;
    }

    return this.findById(id);
  }

  delete(id: number): boolean {
    const result = this.db
      .prepare('DELETE FROM vehicles WHERE id = ?')
      .run(id);

    return Number(result.changes) > 0;
  }
}
