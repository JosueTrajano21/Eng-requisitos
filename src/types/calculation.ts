import type { Dimensions } from './vehicle.js';

/**
 * Resultado do cálculo de volume do baú (RF06, RF09, RNF04).
 * Mantém o valor exato em string decimal para cálculos encadeados sem perda de precisão.
 */
export interface VolumeCalculationResult {
  dimensions: Dimensions;
  volumeExact: string;
  volume: number;
  volumeFormatted: string;
}

/**
 * Resultado do orçamento de carga cheia (RF07, RF08, RF09).
 */
export interface FullLoadQuoteResult {
  volumeExact: string;
  volume: number;
  volumeFormatted: string;
  productName: string;
  pricePerM3: number;
  pricePerM3Formatted: string;
  totalPrice: number;
  totalPriceFormatted: string;
}

/**
 * Resultado da simulação por valor desejado pelo cliente (RF10, RF09, RN03).
 */
export interface BudgetSimulationResult {
  desiredAmount: number;
  desiredAmountFormatted: string;
  pricePerM3: number;
  pricePerM3Formatted: string;
  truckVolumeExact: string;
  truckVolume: number;
  truckVolumeFormatted: string;
  correspondingVolumeExact: string;
  correspondingVolume: number;
  correspondingVolumeFormatted: string;
  occupancyPercentage: number;
  occupancyPercentageFormatted: string;
  exceedsCapacity: boolean;
  excessVolume: number;
  excessVolumeFormatted: string;
  blockingAlertMessage: string | null;
}

/**
 * Erro de validação associado a um campo específico (RN02).
 */
export interface ValidationError {
  field: string;
  message: string;
}

/**
 * Resposta padronizada de erro da API local.
 */
export interface ApiErrorResponse {
  error: string;
  details?: ValidationError[];
}
