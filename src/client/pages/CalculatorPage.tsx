import { useEffect, useState, type FormEvent } from 'react';
import { Calculator, Coins, Package, Ruler, Truck } from 'lucide-react';
import {
  DomainValidationError,
  calculateFullLoadQuote,
  calculateTruckVolume,
  validateDesiredAmount,
  validateDimensions,
} from '../../domain/index.js';
import type {
  BudgetSimulationResult,
  Dimensions,
  FullLoadQuoteResult,
  Product,
  Vehicle,
  VolumeCalculationResult,
} from '../../types/index.js';
import { formatCurrencyBRL, formatDecimalPtBr, parseDecimalInput } from '../../utils/index.js';
import { AlertBanner } from '../components/AlertBanner.js';
import { BlockingAlertModal } from '../components/BlockingAlertModal.js';
import type { PageId } from '../components/Layout.js';
import { ApiClientError, simulateByAmountApi } from '../services/api.js';

type DimensionMode = 'vehicle' | 'manual';

interface CalculatorPageProps {
  vehicles: Vehicle[];
  products: Product[];
  initialVehicleId: number | null;
  onNavigate: (page: PageId) => void;
}

/**
 * Módulos 3, 4, 5 e 6 — Calculadora de Entregas (RF05–RF10, RN02, RN03).
 * Toda lógica matemática e validação é delegada ao módulo puro `src/domain` e à API local.
 */
export function CalculatorPage({
  vehicles,
  products,
  initialVehicleId,
  onNavigate,
}: CalculatorPageProps) {
  const [mode, setMode] = useState<DimensionMode>(
    initialVehicleId !== null || vehicles.length > 0 ? 'vehicle' : 'manual',
  );
  const [selectedVehicleId, setSelectedVehicleId] = useState<number | ''>(
    initialVehicleId ?? vehicles[0]?.id ?? '',
  );
  const [manualDimensions, setManualDimensions] = useState({
    length: '',
    width: '',
    height: '',
  });
  const [selectedProductId, setSelectedProductId] = useState<number | ''>(products[0]?.id ?? '');

  const [desiredAmountInput, setDesiredAmountInput] = useState('');
  const [simulationResult, setSimulationResult] = useState<BudgetSimulationResult | null>(null);
  const [blockingModalSimulation, setBlockingModalSimulation] =
    useState<BudgetSimulationResult | null>(null);
  const [simulationError, setSimulationError] = useState<string | null>(null);
  const [simulating, setSimulating] = useState(false);

  // Sincroniza seleção inicial quando um veículo é escolhido a partir do Dashboard
  useEffect(() => {
    if (initialVehicleId !== null) {
      setMode('vehicle');
      setSelectedVehicleId(initialVehicleId);
      setSimulationResult(null);
      setSimulationError(null);
    }
  }, [initialVehicleId]);

  // Mantém veículo selecionado coerente caso a frota seja atualizada
  useEffect(() => {
    if (vehicles.length === 0) {
      setSelectedVehicleId('');
      return;
    }
    const stillExists = vehicles.some((vehicle) => vehicle.id === selectedVehicleId);
    if (!stillExists) {
      setSelectedVehicleId(vehicles[0].id);
    }
  }, [vehicles, selectedVehicleId]);

  // Mantém produto selecionado coerente após carga dos produtos
  useEffect(() => {
    if (products.length === 0) {
      setSelectedProductId('');
      return;
    }
    const stillExists = products.some((product) => product.id === selectedProductId);
    if (!stillExists) {
      setSelectedProductId(products[0].id);
    }
  }, [products, selectedProductId]);

  const selectedVehicle =
    mode === 'vehicle'
      ? vehicles.find((vehicle) => vehicle.id === selectedVehicleId) ?? null
      : null;

  const selectedProduct = products.find((product) => product.id === selectedProductId) ?? null;

  // Avalia dimensões atuais (veículo selecionado ou entrada manual) usando validadores do domínio
  const manualFieldErrors: Record<string, string> = {};
  let activeDimensions: Dimensions | null = null;
  let manualValidationBanner: string | null = null;

  if (mode === 'vehicle') {
    if (selectedVehicle) {
      activeDimensions = {
        length: selectedVehicle.length,
        width: selectedVehicle.width,
        height: selectedVehicle.height,
      };
    }
  } else {
    const anyTyped =
      manualDimensions.length.trim().length > 0 ||
      manualDimensions.width.trim().length > 0 ||
      manualDimensions.height.trim().length > 0;
    const allFilled =
      manualDimensions.length.trim().length > 0 &&
      manualDimensions.width.trim().length > 0 &&
      manualDimensions.height.trim().length > 0;

    if (anyTyped) {
      const candidate = {
        length: parseDecimalInput(manualDimensions.length),
        width: parseDecimalInput(manualDimensions.width),
        height: parseDecimalInput(manualDimensions.height),
      };

      try {
        activeDimensions = validateDimensions(candidate);
      } catch (err) {
        if (err instanceof DomainValidationError) {
          for (const detail of err.details) {
            const rawField = manualDimensions[detail.field as keyof typeof manualDimensions];
            if (allFilled || (rawField && rawField.trim().length > 0)) {
              manualFieldErrors[detail.field] = detail.message;
            }
          }
          if (Object.keys(manualFieldErrors).length > 0) {
            manualValidationBanner = err.message;
          }
        }
      }
    }
  }

  // RF06 e RF08 calculados exclusivamente pelas funções puras do domínio
  let volumeResult: VolumeCalculationResult | null = null;
  let fullLoadQuote: FullLoadQuoteResult | null = null;

  if (activeDimensions) {
    volumeResult = calculateTruckVolume(activeDimensions);
    if (selectedProduct) {
      fullLoadQuote = calculateFullLoadQuote(
        activeDimensions,
        selectedProduct.pricePerM3,
        selectedProduct.name,
      );
    }
  }

  function resetSimulationState() {
    setSimulationResult(null);
    setSimulationError(null);
  }

  function handleModeChange(nextMode: DimensionMode) {
    setMode(nextMode);
    resetSimulationState();
  }

  function handleManualChange(field: keyof typeof manualDimensions, value: string) {
    setManualDimensions((prev) => ({ ...prev, [field]: value }));
    resetSimulationState();
  }

  async function handleSimulate(event: FormEvent) {
    event.preventDefault();
    setSimulationError(null);
    setSimulationResult(null);

    if (!activeDimensions) {
      setSimulationError(
        mode === 'vehicle'
          ? 'Selecione um veículo cadastrado ou informe as dimensões manuais válidas antes de simular.'
          : 'Informe comprimento, largura e altura estritamente maiores que zero antes de simular (RN02).',
      );
      return;
    }

    if (!selectedProduct) {
      setSimulationError('Selecione um produto (Areia ou Brita) para simular.');
      return;
    }

    let validAmount: number;
    try {
      validAmount = validateDesiredAmount(parseDecimalInput(desiredAmountInput));
    } catch (err) {
      setSimulationError(
        err instanceof DomainValidationError
          ? err.message
          : 'O valor desejado pelo cliente deve ser estritamente maior que zero (RN02).',
      );
      return;
    }

    setSimulating(true);
    try {
      const payload =
        mode === 'vehicle' && selectedVehicle
          ? {
              vehicleId: selectedVehicle.id,
              productId: selectedProduct.id,
              desiredAmount: validAmount,
            }
          : {
              dimensions: activeDimensions,
              productId: selectedProduct.id,
              desiredAmount: validAmount,
            };

      const result = await simulateByAmountApi(payload);
      setSimulationResult(result);

      if (result.exceedsCapacity) {
        setBlockingModalSimulation(result);
      }
    } catch (err) {
      const message =
        err instanceof ApiClientError
          ? err.message
          : 'Não foi possível executar a simulação no momento.';
      setSimulationError(message);
    } finally {
      setSimulating(false);
    }
  }

  const occupancyBarWidth = simulationResult
    ? Math.min(100, Math.max(0, simulationResult.occupancyPercentage))
    : 0;

  return (
    <section aria-labelledby="calculator-heading">
      <header className="page-header">
        <h1 id="calculator-heading">Calculadora de Entregas</h1>
        <p>
          Calcule o volume do baú, o orçamento da carga cheia e simule quanto material o cliente leva
          para um valor específico em dinheiro.
        </p>
      </header>

      {/* Passo 1: Seleção de veículo ou dimensões manuais (RF05) */}
      <div className="card">
        <h2 className="card-title">
          <Ruler size={20} aria-hidden="true" />
          1. Dimensões do baú
        </h2>
        <p className="card-subtitle">
          Escolha um veículo já cadastrado ou digite manualmente as medidas de um paralelepípedo
          retângulo em metros.
        </p>

        <div className="mode-toggle" role="tablist" aria-label="Origem das dimensões">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'vehicle'}
            className={`mode-btn${mode === 'vehicle' ? ' active' : ''}`}
            onClick={() => handleModeChange('vehicle')}
          >
            <Truck size={17} aria-hidden="true" />
            Selecionar veículo cadastrado
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'manual'}
            className={`mode-btn${mode === 'manual' ? ' active' : ''}`}
            onClick={() => handleModeChange('manual')}
          >
            <Ruler size={17} aria-hidden="true" />
            Informar dimensões manuais
          </button>
        </div>

        {mode === 'vehicle' ? (
          vehicles.length === 0 ? (
            <div className="empty-state">
              <Truck size={28} aria-hidden="true" />
              <p>
                Nenhum veículo cadastrado ainda. Cadastre um veículo ou troque para &ldquo;Informar
                dimensões manuais&rdquo;.
              </p>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => onNavigate('vehicles')}
              >
                Ir para Gerenciamento de Veículos
              </button>
            </div>
          ) : (
            <div className="field">
              <label htmlFor="calc-vehicle-select">Veículo cadastrado</label>
              <select
                id="calc-vehicle-select"
                value={selectedVehicleId}
                onChange={(e) => {
                  setSelectedVehicleId(e.target.value ? Number(e.target.value) : '');
                  resetSimulationState();
                }}
              >
                {vehicles.map((vehicle) => (
                  <option key={vehicle.id} value={vehicle.id}>
                    {vehicle.name} — {formatDecimalPtBr(vehicle.length)} m ×{' '}
                    {formatDecimalPtBr(vehicle.width)} m × {formatDecimalPtBr(vehicle.height)} m
                  </option>
                ))}
              </select>
            </div>
          )
        ) : (
          <>
            {manualValidationBanner && (
              <AlertBanner
                variant="error"
                title="Dimensão inválida (RN02)"
                message={manualValidationBanner}
              />
            )}

            <div className="form-grid">
              <div className="field">
                <label htmlFor="manual-length">Comprimento (m)</label>
                <input
                  id="manual-length"
                  type="text"
                  inputMode="decimal"
                  placeholder="Ex.: 6,00"
                  value={manualDimensions.length}
                  onChange={(e) => handleManualChange('length', e.target.value)}
                  className={manualFieldErrors.length ? 'input-error' : undefined}
                  aria-invalid={Boolean(manualFieldErrors.length)}
                />
                {manualFieldErrors.length && (
                  <span className="field-error">{manualFieldErrors.length}</span>
                )}
              </div>

              <div className="field">
                <label htmlFor="manual-width">Largura (m)</label>
                <input
                  id="manual-width"
                  type="text"
                  inputMode="decimal"
                  placeholder="Ex.: 2,20"
                  value={manualDimensions.width}
                  onChange={(e) => handleManualChange('width', e.target.value)}
                  className={manualFieldErrors.width ? 'input-error' : undefined}
                  aria-invalid={Boolean(manualFieldErrors.width)}
                />
                {manualFieldErrors.width && (
                  <span className="field-error">{manualFieldErrors.width}</span>
                )}
              </div>

              <div className="field">
                <label htmlFor="manual-height">Altura (m)</label>
                <input
                  id="manual-height"
                  type="text"
                  inputMode="decimal"
                  placeholder="Ex.: 2,00"
                  value={manualDimensions.height}
                  onChange={(e) => handleManualChange('height', e.target.value)}
                  className={manualFieldErrors.height ? 'input-error' : undefined}
                  aria-invalid={Boolean(manualFieldErrors.height)}
                />
                {manualFieldErrors.height && (
                  <span className="field-error">{manualFieldErrors.height}</span>
                )}
              </div>
            </div>
          </>
        )}
      </div>

      {/* Passo 2: Produto + Volume + Orçamento de Carga Cheia (RF06, RF07, RF08, RF09) */}
      <div className="card">
        <h2 className="card-title">
          <Package size={20} aria-hidden="true" />
          2. Produto e orçamento de carga cheia
        </h2>
        <p className="card-subtitle">
          Selecione o material desejado. Todos os valores são exibidos com exatamente 2 casas
          decimais.
        </p>

        <div className="product-selector" role="radiogroup" aria-label="Produto desejado">
          {products.map((product) => {
            const isSelected = product.id === selectedProductId;
            return (
              <button
                key={product.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                className={`product-option${isSelected ? ' selected' : ''}`}
                onClick={() => {
                  setSelectedProductId(product.id);
                  resetSimulationState();
                }}
              >
                <span className="product-option-name">{product.name}</span>
                <span className="product-option-price numeric">
                  {formatCurrencyBRL(product.pricePerM3)} / m³
                </span>
              </button>
            );
          })}
        </div>

        {volumeResult && fullLoadQuote ? (
          <div className="result-grid">
            <div className="result-box">
              <div className="result-label">Volume total do baú (RF06)</div>
              <div className="result-value numeric">{volumeResult.volumeFormatted}</div>
            </div>

            <div className="result-box">
              <div className="result-label">Preço atual — {fullLoadQuote.productName}</div>
              <div className="result-value numeric">{fullLoadQuote.pricePerM3Formatted} / m³</div>
            </div>

            <div className="result-box highlight">
              <div className="result-label">Valor total da carga cheia (RF08)</div>
              <div className="result-value numeric">{fullLoadQuote.totalPriceFormatted}</div>
            </div>
          </div>
        ) : (
          <div className="preview-strip" style={{ marginTop: 18 }}>
            Selecione um veículo ou preencha as três dimensões válidas (&gt; 0) para visualizar o
            volume e o valor da carga cheia.
          </div>
        )}
      </div>

      {/* Passo 3: Simulação por valor desejado (RF10, RF09, RN02, RN03) */}
      <div className="card">
        <h2 className="card-title">
          <Coins size={20} aria-hidden="true" />
          3. Simulação por valor desejado pelo cliente
        </h2>
        <p className="card-subtitle">
          Informe quanto o cliente deseja gastar em reais para saber o volume de material e o
          percentual de ocupação do baú.
        </p>

        {simulationError && (
          <AlertBanner
            variant="error"
            title="Não foi possível simular"
            message={simulationError}
            onClose={() => setSimulationError(null)}
          />
        )}

        <form onSubmit={handleSimulate} noValidate>
          <div className="form-grid" style={{ alignItems: 'end' }}>
            <div className="field">
              <label htmlFor="desired-amount">Valor desejado pelo cliente (R$)</label>
              <input
                id="desired-amount"
                type="text"
                inputMode="decimal"
                placeholder="Ex.: 533,90"
                value={desiredAmountInput}
                onChange={(e) => {
                  setDesiredAmountInput(e.target.value);
                  setSimulationError(null);
                }}
              />
              <span className="field-hint">
                Informe um valor maior que zero (aceita vírgula ou ponto).
              </span>
            </div>

            <div className="field">
              <button type="submit" className="btn btn-primary" disabled={simulating}>
                <Calculator size={18} aria-hidden="true" />
                {simulating ? 'Calculando...' : 'Simular compra'}
              </button>
            </div>
          </div>
        </form>

        {simulationResult && (
          <div style={{ marginTop: 20 }}>
            {simulationResult.exceedsCapacity && simulationResult.blockingAlertMessage && (
              <AlertBanner
                variant="error"
                title="Alerta bloqueante: capacidade do baú excedida (RN03)"
                message={simulationResult.blockingAlertMessage}
              />
            )}

            <div className="result-grid">
              <div className="result-box">
                <div className="result-label">Valor informado</div>
                <div className="result-value numeric">
                  {simulationResult.desiredAmountFormatted}
                </div>
              </div>

              <div className={`result-box${simulationResult.exceedsCapacity ? ' danger' : ''}`}>
                <div className="result-label">Volume correspondente</div>
                <div className="result-value numeric">
                  {simulationResult.correspondingVolumeFormatted}
                </div>
              </div>

              <div
                className={`result-box${simulationResult.exceedsCapacity ? ' danger' : ' highlight'}`}
              >
                <div className="result-label">Percentual de ocupação do baú</div>
                <div className="result-value numeric">
                  {simulationResult.occupancyPercentageFormatted}
                </div>
              </div>
            </div>

            <div className="occupancy-block">
              <div className="occupancy-header">
                <span>
                  Ocupação física ({simulationResult.correspondingVolumeFormatted} de{' '}
                  {simulationResult.truckVolumeFormatted})
                </span>
                <span
                  className="numeric"
                  style={{
                    color: simulationResult.exceedsCapacity ? 'var(--danger)' : 'var(--success)',
                  }}
                >
                  {simulationResult.exceedsCapacity
                    ? `Excede em ${simulationResult.excessVolumeFormatted}`
                    : 'Dentro da capacidade física'}
                </span>
              </div>
              <div className="occupancy-track" aria-hidden="true">
                <div
                  className={`occupancy-fill${simulationResult.exceedsCapacity ? ' exceeded' : ''}`}
                  style={{ width: `${occupancyBarWidth}%` }}
                />
              </div>
            </div>
          </div>
        )}
      </div>

      <BlockingAlertModal
        simulation={blockingModalSimulation}
        onAcknowledge={() => setBlockingModalSimulation(null)}
      />
    </section>
  );
}
