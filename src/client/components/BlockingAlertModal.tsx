import { AlertOctagon } from 'lucide-react';
import type { BudgetSimulationResult } from '../../types/index.js';

interface BlockingAlertModalProps {
  simulation: BudgetSimulationResult | null;
  onAcknowledge: () => void;
}

/**
 * Alerta bloqueante exigido pela RN03 quando o volume correspondente ao valor desejado
 * ultrapassa a capacidade física do baú. Exige confirmação explícita do operador.
 */
export function BlockingAlertModal({ simulation, onAcknowledge }: BlockingAlertModalProps) {
  if (!simulation || !simulation.exceedsCapacity) {
    return null;
  }

  return (
    <div className="modal-backdrop" role="presentation">
      <div
        className="modal-card modal-blocking"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="blocking-alert-title"
        aria-describedby="blocking-alert-desc"
      >
        <div className="modal-header">
          <div className="modal-icon-danger" aria-hidden="true">
            <AlertOctagon size={24} />
          </div>
          <div>
            <h2 id="blocking-alert-title" className="modal-title">
              Carga excede a capacidade física do baú
            </h2>
            <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
              Operação bloqueada pela regra de capacidade máxima (RN03)
            </p>
          </div>
        </div>

        <p id="blocking-alert-desc" className="modal-message">
          {simulation.blockingAlertMessage}
        </p>

        <div className="modal-metrics">
          <div className="modal-metric">
            <span>Volume solicitado</span>
            <strong className="numeric">{simulation.correspondingVolumeFormatted}</strong>
          </div>
          <div className="modal-metric">
            <span>Capacidade do baú</span>
            <strong className="numeric">{simulation.truckVolumeFormatted}</strong>
          </div>
          <div className="modal-metric">
            <span>Excesso de carga</span>
            <strong className="numeric">{simulation.excessVolumeFormatted}</strong>
          </div>
          <div className="modal-metric">
            <span>Ocupação calculada</span>
            <strong className="numeric">{simulation.occupancyPercentageFormatted}</strong>
          </div>
        </div>

        <div className="modal-actions">
          <button type="button" className="btn btn-danger" onClick={onAcknowledge} autoFocus>
            Entendi — ajustar valor ou veículo
          </button>
        </div>
      </div>
    </div>
  );
}
