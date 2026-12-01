import fs from 'node:fs';
import path from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import cors from 'cors';
import express, { type Express, type NextFunction, type Request, type Response } from 'express';
import { DomainValidationError } from '../domain/index.js';
import type { ApiErrorResponse } from '../types/index.js';
import { ProductRepository } from './repositories/productRepository.js';
import { VehicleRepository } from './repositories/vehicleRepository.js';
import { createCalculationRouter } from './routes/calculationRoutes.js';
import { createProductRouter } from './routes/productRoutes.js';
import { createVehicleRouter } from './routes/vehicleRoutes.js';
import { CalculationService } from './services/calculationService.js';
import { AppError } from './services/errors.js';
import { ProductService } from './services/productService.js';
import { VehicleService } from './services/vehicleService.js';

const DEFAULT_ALLOWED_ORIGINS = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:3001',
  'http://127.0.0.1:3001',
];

function getAllowedOrigins(): Set<string> {
  const configured = process.env.CORS_ORIGINS
    ?.split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);

  return new Set(configured && configured.length > 0 ? configured : DEFAULT_ALLOWED_ORIGINS);
}

/**
 * Monta e exporta a aplicação Express conectada ao banco SQLite recebido.
 * Separada de index.ts para facilitar reutilização e futuros testes de integração.
 */
export function createApp(db: DatabaseSync): Express {
  const app = express();
  const allowedOrigins = getAllowedOrigins();

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.has(origin)) {
          callback(null, true);
          return;
        }
        callback(null, false);
      },
    }),
  );
  app.use(express.json());

  const vehicleRepository = new VehicleRepository(db);
  const productRepository = new ProductRepository(db);

  const vehicleService = new VehicleService(vehicleRepository);
  const productService = new ProductService(productRepository);
  const calculationService = new CalculationService(vehicleRepository, productRepository);

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use('/api/vehicles', createVehicleRouter(vehicleService));
  app.use('/api/products', createProductRouter(productService));
  app.use('/api/calculations', createCalculationRouter(calculationService));

  // Em produção local (após npm run build), serve a interface React estática offline (RNF05)
  const clientDistDir = path.resolve(process.cwd(), 'dist', 'client');
  const clientIndexHtml = path.join(clientDistDir, 'index.html');

  if (fs.existsSync(clientIndexHtml)) {
    app.use(express.static(clientDistDir));
    app.use((req, res, next) => {
      if (req.method === 'GET' && !req.path.startsWith('/api')) {
        res.sendFile(clientIndexHtml);
        return;
      }
      next();
    });
  }

  app.use('/api', (_req, res) => {
    const body: ApiErrorResponse = { error: 'Rota da API não encontrada.' };
    res.status(404).json(body);
  });

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof DomainValidationError) {
      const body: ApiErrorResponse = {
        error: err.message,
        details: err.details,
      };
      res.status(400).json(body);
      return;
    }

    if (err instanceof AppError) {
      const body: ApiErrorResponse = {
        error: err.message,
        ...(err.details ? { details: err.details } : {}),
      };
      res.status(err.statusCode).json(body);
      return;
    }

    if (
      err instanceof SyntaxError &&
      'status' in err &&
      (err as { status?: number }).status === 400
    ) {
      const body: ApiErrorResponse = {
        error: 'Corpo da requisição JSON inválido.',
      };
      res.status(400).json(body);
      return;
    }

    console.error('[Erro interno da API]', err);
    const body: ApiErrorResponse = {
      error: 'Ocorreu um erro interno ao processar a solicitação.',
    };
    res.status(500).json(body);
  });

  return app;
}
