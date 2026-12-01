import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { ProductCode } from '../../types/index.js';

export const DEFAULT_DB_PATH = path.resolve(process.cwd(), 'data', 'armazem.db');

interface InitialProductSeed {
  code: ProductCode;
  name: string;
  pricePerM3: number;
}

/**
 * Produtos iniciais (RF03) com preços médios de referência de mercado em R$/m³.
 * Inseridos com INSERT OR IGNORE para nunca sobrescrever preços já alterados pelo operador (RNF01).
 */
export const INITIAL_PRODUCTS: readonly InitialProductSeed[] = [
  { code: 'areia', name: 'Areia', pricePerM3: 130.0 },
  { code: 'brita', name: 'Brita', pricePerM3: 160.0 },
] as const;

/**
 * Cria ou abre a conexão com o banco SQLite local, inicializa as tabelas
 * e garante a carga inicial idempotente de Areia e Brita.
 */
export function createDatabase(dbPath: string = process.env.DB_PATH || DEFAULT_DB_PATH): DatabaseSync {
  const isInMemory = dbPath === ':memory:';

  if (!isInMemory) {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }

  const db = new DatabaseSync(dbPath);

  if (!isInMemory) {
    db.exec('PRAGMA journal_mode = WAL;');
  }
  db.exec('PRAGMA foreign_keys = ON;');

  initializeSchema(db);
  seedInitialProducts(db);

  return db;
}

/**
 * Define as tabelas locais de veículos (RF01) e produtos (RF03),
 * aplicando restrições de integridade no próprio banco (RN02).
 */
function initializeSchema(db: DatabaseSync): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS vehicles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL CHECK (length(trim(name)) > 0),
      length REAL NOT NULL CHECK (length > 0),
      width REAL NOT NULL CHECK (width > 0),
      height REAL NOT NULL CHECK (height > 0),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE CHECK (code IN ('areia', 'brita')),
      name TEXT NOT NULL CHECK (length(trim(name)) > 0),
      price_per_m3 REAL NOT NULL CHECK (price_per_m3 > 0),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);
}

/**
 * Insere Areia e Brita apenas se ainda não existirem na tabela local.
 */
function seedInitialProducts(db: DatabaseSync): void {
  const insertStatement = db.prepare(`
    INSERT OR IGNORE INTO products (code, name, price_per_m3)
    VALUES (?, ?, ?)
  `);

  for (const product of INITIAL_PRODUCTS) {
    insertStatement.run(product.code, product.name, product.pricePerM3);
  }
}
