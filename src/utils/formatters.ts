import { Decimal } from 'decimal.js';

/**
 * Instância isolada do Decimal configurada com precisão elevada e arredondamento
 * matemático padrão (ROUND_HALF_UP), garantindo exatidão nas 2 casas decimais (RNF04).
 */
export const PreciseDecimal = Decimal.clone({
  precision: 28,
  rounding: Decimal.ROUND_HALF_UP,
});

/**
 * Arredonda um valor decimal para exatamente 2 casas decimais (RF09, RNF04).
 */
export function roundToTwoDecimals(value: Decimal.Value): number {
  return Number(new PreciseDecimal(value).toFixed(2, Decimal.ROUND_HALF_UP));
}

/**
 * Converte um valor decimal para string com exatamente 2 casas decimais e ponto decimal.
 */
export function toFixedTwo(value: Decimal.Value): string {
  return new PreciseDecimal(value).toFixed(2, Decimal.ROUND_HALF_UP);
}

/**
 * Formata um valor numérico com exatamente 2 casas decimais no padrão pt-BR
 * (separador de milhar "." e decimal ","), sem reconverter para ponto flutuante.
 */
export function formatDecimalPtBr(value: Decimal.Value): string {
  const fixed = toFixedTwo(value);
  const isNegative = fixed.startsWith('-');
  const unsigned = isNegative ? fixed.slice(1) : fixed;
  const [integerPart, decimalPart] = unsigned.split('.');
  const formattedInt = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.');

  return `${isNegative ? '-' : ''}${formattedInt},${decimalPart}`;
}

/**
 * Formata volume em metros cúbicos com 2 casas decimais (ex.: "26,40 m³") (RF06, RF09).
 */
export function formatVolumeM3(value: Decimal.Value): string {
  return `${formatDecimalPtBr(value)} m³`;
}

/**
 * Formata valor monetário em reais com 2 casas decimais (ex.: "R$ 1.409,50") (RF08, RF09).
 */
export function formatCurrencyBRL(value: Decimal.Value): string {
  return `R$ ${formatDecimalPtBr(value)}`;
}

/**
 * Formata percentual com 2 casas decimais (ex.: "37,88%") (RF10, RF09).
 */
export function formatPercentage(value: Decimal.Value): string {
  return `${formatDecimalPtBr(value)}%`;
}

/**
 * Converte entrada textual (aceitando vírgula ou ponto decimal) para número.
 * Retorna NaN para textos vazios ou inválidos, permitindo bloqueio seguro pela RN02.
 */
export function parseDecimalInput(raw: string | number): number {
  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? raw : Number.NaN;
  }

  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return Number.NaN;
  }

  let normalized = trimmed.replace(/\s+/g, '');

  if (normalized.includes(',') && normalized.includes('.')) {
    normalized = normalized.replace(/\./g, '').replace(',', '.');
  } else if (normalized.includes(',')) {
    normalized = normalized.replace(',', '.');
  }

  if (!/^[+-]?\d+(\.\d+)?$/.test(normalized)) {
    return Number.NaN;
  }

  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : Number.NaN;
}
