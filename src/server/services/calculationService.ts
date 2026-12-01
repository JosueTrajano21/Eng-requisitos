import {
  DomainValidationError,
  calculateFullLoadQuote,
  calculateTruckVolume,
  simulatePurchaseByAmount,
} from '../../domain/index.js';
import type {
  BudgetSimulationResult,
  Dimensions,
  FullLoadQuoteResult,
  VolumeCalculationResult,
} from '../../types/index.js';
import type { ProductRepository } from '../repositories/productRepository.js';
import type { VehicleRepository } from '../repositories/vehicleRepository.js';
import { NotFoundAppError, ValidationAppError } from './errors.js';

interface DimensionSourcePayload {
  vehicleId?: unknown;
  dimensions?: unknown;
}

interface FullLoadPayload extends DimensionSourcePayload {
  productId?: unknown;
}

interface SimulationPayload extends FullLoadPayload {
  desiredAmount?: unknown;
}

function parsePositiveId(value: unknown, field: string, label: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value <= 0) {
    throw new ValidationAppError(`${label} inválido.`, [
      { field, message: `${label} deve ser um identificador inteiro positivo.` },
    ]);
  }
  return value;
}

/**
 * Serviço que conecta o banco local (veículos e preços atualizados)
 * às funções puras de cálculo do domínio (RF05–RF10, RN02, RN03).
 */
export class CalculationService {
  constructor(
    private readonly vehicleRepository: VehicleRepository,
    private readonly productRepository: ProductRepository,
  ) {}

  calculateVolume(payload: unknown): VolumeCalculationResult {
    if (!payload || typeof payload !== 'object') {
      throw new ValidationAppError('Informe as dimensões ou o veículo para calcular o volume.', [
        { field: 'body', message: 'Corpo da requisição inválido.' },
      ]);
    }

    const data = payload as DimensionSourcePayload & Record<string, unknown>;
    const dimensions = this.resolveDimensions(
      data.vehicleId !== undefined || data.dimensions !== undefined ? data : { dimensions: data },
    );

    return calculateTruckVolume(dimensions);
  }

  calculateFullLoad(payload: unknown): FullLoadQuoteResult {
    if (!payload || typeof payload !== 'object') {
      throw new ValidationAppError('Informe o veículo/dimensões e o produto desejado.', [
        { field: 'body', message: 'Corpo da requisição inválido.' },
      ]);
    }

    const data = payload as FullLoadPayload;
    const dimensions = this.resolveDimensions(data);
    const product = this.resolveProduct(data.productId);

    return calculateFullLoadQuote(dimensions, product.pricePerM3, product.name);
  }

  simulateByAmount(payload: unknown): BudgetSimulationResult {
    if (!payload || typeof payload !== 'object') {
      throw new ValidationAppError(
        'Informe o veículo/dimensões, o produto e o valor desejado para simular.',
        [{ field: 'body', message: 'Corpo da requisição inválido.' }],
      );
    }

    const data = payload as SimulationPayload;
    const dimensions = this.resolveDimensions(data);
    const product = this.resolveProduct(data.productId);

    return simulatePurchaseByAmount(data.desiredAmount as number, product.pricePerM3, dimensions);
  }

  private resolveDimensions(source: DimensionSourcePayload): Dimensions {
    if (source.vehicleId !== undefined && source.vehicleId !== null) {
      const vehicleId = parsePositiveId(source.vehicleId, 'vehicleId', 'O veículo selecionado');
      const vehicle = this.vehicleRepository.findById(vehicleId);

      if (!vehicle) {
        throw new NotFoundAppError(`Veículo com ID ${vehicleId} não encontrado.`);
      }

      return {
        length: vehicle.length,
        width: vehicle.width,
        height: vehicle.height,
      };
    }

    if (source.dimensions !== undefined && source.dimensions !== null) {
      return source.dimensions as Dimensions;
    }

    throw new DomainValidationError(
      'Selecione um veículo cadastrado ou informe manualmente as dimensões do baú.',
      [
        {
          field: 'dimensions',
          message: 'Informe vehicleId ou dimensions (comprimento, largura e altura).',
        },
      ],
    );
  }

  private resolveProduct(rawProductId: unknown) {
    const productId = parsePositiveId(rawProductId, 'productId', 'O produto selecionado');
    const product = this.productRepository.findById(productId);

    if (!product) {
      throw new NotFoundAppError(`Produto com ID ${productId} não encontrado.`);
    }

    return product;
  }
}
