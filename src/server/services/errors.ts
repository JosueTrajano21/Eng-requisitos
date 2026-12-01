import type { ValidationError } from '../../types/index.js';

/**
 * Erro base da camada de aplicação com código HTTP associado.
 */
export class AppError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
    public readonly details?: ValidationError[],
  ) {
    super(message);
    this.name = new.target.name;
  }
}

/**
 * Erro disparado quando os dados informados violam regras de validação (RN02).
 */
export class ValidationAppError extends AppError {
  constructor(message: string, details: ValidationError[]) {
    super(message, 400, details);
  }
}

/**
 * Erro disparado quando um registro solicitado não existe no banco local.
 */
export class NotFoundAppError extends AppError {
  constructor(message: string) {
    super(message, 404);
  }
}
