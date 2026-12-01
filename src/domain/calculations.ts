import type {
  BudgetSimulationResult,
  Dimensions,
  FullLoadQuoteResult,
  VolumeCalculationResult,
} from '../types/index.js';
import {
  PreciseDecimal,
  formatCurrencyBRL,
  formatPercentage,
  formatVolumeM3,
  roundToTwoDecimals,
} from '../utils/formatters.js';
import {
  validateDesiredAmount,
  validateDimensions,
  validatePricePerM3,
  validateTruckVolume,
} from './validators.js';

export type VolumeSource = number | string | Dimensions;

function resolveExactVolume(source: VolumeSource): InstanceType<typeof PreciseDecimal> {
  if (typeof source === 'object' && source !== null) {
    const validDimensions = validateDimensions(source);
    return new PreciseDecimal(validDimensions.length)
      .times(validDimensions.width)
      .times(validDimensions.height);
  }

  const validVolumeString = validateTruckVolume(source);
  return new PreciseDecimal(validVolumeString);
}

/**
 * RF06 — Calcula o volume total do baú (paralelepípedo retângulo):
 * Volume = Comprimento × Largura × Altura (em m³).
 * Mantém precisão completa em `volumeExact` para cálculos encadeados (RNF04)
 * e apresenta 2 casas decimais em `volume` e `volumeFormatted` (RF09).
 */
export function calculateTruckVolume(dimensions: Dimensions): VolumeCalculationResult {
  const validDimensions = validateDimensions(dimensions);

  const volumeDecimal = new PreciseDecimal(validDimensions.length)
    .times(validDimensions.width)
    .times(validDimensions.height);

  return {
    dimensions: validDimensions,
    volumeExact: volumeDecimal.toFixed(),
    volume: roundToTwoDecimals(volumeDecimal),
    volumeFormatted: formatVolumeM3(volumeDecimal),
  };
}

/**
 * RF08 — Calcula o valor total de uma carga cheia:
 * Valor total = Volume do baú × Preço por m³.
 * Quando recebe dimensões ou volume exato, preserva a precisão completa do volume
 * intermediário e arredonda para 2 casas decimais na saída final (RF09, RNF04).
 */
export function calculateFullLoadQuote(
  volumeSource: VolumeSource,
  pricePerM3: number,
  productName = 'Produto',
): FullLoadQuoteResult {
  const volumeDecimal = resolveExactVolume(volumeSource);
  const validPrice = validatePricePerM3(pricePerM3);
  const priceDecimal = new PreciseDecimal(validPrice);

  const totalPriceDecimal = volumeDecimal.times(priceDecimal);

  return {
    volumeExact: volumeDecimal.toFixed(),
    volume: roundToTwoDecimals(volumeDecimal),
    volumeFormatted: formatVolumeM3(volumeDecimal),
    productName: productName.trim() || 'Produto',
    pricePerM3: roundToTwoDecimals(priceDecimal),
    pricePerM3Formatted: formatCurrencyBRL(priceDecimal),
    totalPrice: roundToTwoDecimals(totalPriceDecimal),
    totalPriceFormatted: formatCurrencyBRL(totalPriceDecimal),
  };
}

/**
 * RF10 e RN03 — Simula compra por valor financeiro desejado pelo cliente:
 * - Volume correspondente = Valor desejado ÷ Preço por m³
 * - Percentual de ocupação = (Volume correspondente ÷ Volume do baú) × 100
 * Gera alerta bloqueante quando o volume correspondente exceder a capacidade física do baú.
 */
export function simulatePurchaseByAmount(
  desiredAmount: number,
  pricePerM3: number,
  truckVolumeSource: VolumeSource,
): BudgetSimulationResult {
  const validDesiredAmount = validateDesiredAmount(desiredAmount);
  const validPrice = validatePricePerM3(pricePerM3);
  const truckVolumeDecimal = resolveExactVolume(truckVolumeSource);

  const desiredAmountDecimal = new PreciseDecimal(validDesiredAmount);
  const priceDecimal = new PreciseDecimal(validPrice);

  const correspondingVolumeDecimal = desiredAmountDecimal.dividedBy(priceDecimal);
  const occupancyPercentageDecimal = correspondingVolumeDecimal
    .dividedBy(truckVolumeDecimal)
    .times(100);

  const exceedsCapacity = correspondingVolumeDecimal.greaterThan(truckVolumeDecimal);
  const excessVolumeDecimal = exceedsCapacity
    ? correspondingVolumeDecimal.minus(truckVolumeDecimal)
    : new PreciseDecimal(0);

  const blockingAlertMessage = exceedsCapacity
    ? `A carga correspondente (${formatVolumeM3(correspondingVolumeDecimal)}) excede a capacidade física do baú (${formatVolumeM3(truckVolumeDecimal)}) em ${formatVolumeM3(excessVolumeDecimal)}. Reduza o valor desejado ou selecione um veículo com maior capacidade.`
    : null;

  return {
    desiredAmount: roundToTwoDecimals(desiredAmountDecimal),
    desiredAmountFormatted: formatCurrencyBRL(desiredAmountDecimal),
    pricePerM3: roundToTwoDecimals(priceDecimal),
    pricePerM3Formatted: formatCurrencyBRL(priceDecimal),
    truckVolumeExact: truckVolumeDecimal.toFixed(),
    truckVolume: roundToTwoDecimals(truckVolumeDecimal),
    truckVolumeFormatted: formatVolumeM3(truckVolumeDecimal),
    correspondingVolumeExact: correspondingVolumeDecimal.toFixed(),
    correspondingVolume: roundToTwoDecimals(correspondingVolumeDecimal),
    correspondingVolumeFormatted: formatVolumeM3(correspondingVolumeDecimal),
    occupancyPercentage: roundToTwoDecimals(occupancyPercentageDecimal),
    occupancyPercentageFormatted: formatPercentage(occupancyPercentageDecimal),
    exceedsCapacity,
    excessVolume: roundToTwoDecimals(excessVolumeDecimal),
    excessVolumeFormatted: formatVolumeM3(excessVolumeDecimal),
    blockingAlertMessage,
  };
}
