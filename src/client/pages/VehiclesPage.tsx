import { useState, type FormEvent } from 'react';
import { Pencil, Plus, Save, Trash2, Truck, X } from 'lucide-react';
import {
  DomainValidationError,
  calculateTruckVolume,
  validateVehicleInput,
} from '../../domain/index.js';
import type { Vehicle } from '../../types/index.js';
import { formatDecimalPtBr, parseDecimalInput } from '../../utils/index.js';
import { AlertBanner } from '../components/AlertBanner.js';
import { ConfirmModal } from '../components/ConfirmModal.js';
import { ApiClientError, createVehicle, deleteVehicle, updateVehicle } from '../services/api.js';

interface VehiclesPageProps {
  vehicles: Vehicle[];
  onDataChanged: () => Promise<void>;
}

interface VehicleFormState {
  name: string;
  length: string;
  width: string;
  height: string;
}

const EMPTY_FORM: VehicleFormState = {
  name: '',
  length: '',
  width: '',
  height: '',
};

/**
 * Módulo 1 — Gerenciamento de veículos (RF01, RF02, RN01, RN02).
 * Permite listar, adicionar, editar e remover veículos persistidos localmente.
 */
export function VehiclesPage({ vehicles, onDataChanged }: VehiclesPageProps) {
  const [form, setForm] = useState<VehicleFormState>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<{ variant: 'success' | 'error'; message: string } | null>(
    null,
  );
  const [submitting, setSubmitting] = useState(false);
  const [vehicleToDelete, setVehicleToDelete] = useState<Vehicle | null>(null);

  const parsedDimensions = {
    length: parseDecimalInput(form.length),
    width: parseDecimalInput(form.width),
    height: parseDecimalInput(form.height),
  };

  let previewVolume: string | null = null;
  try {
    if (
      Number.isFinite(parsedDimensions.length) &&
      Number.isFinite(parsedDimensions.width) &&
      Number.isFinite(parsedDimensions.height) &&
      parsedDimensions.length > 0 &&
      parsedDimensions.width > 0 &&
      parsedDimensions.height > 0
    ) {
      previewVolume = calculateTruckVolume(parsedDimensions).volumeFormatted;
    }
  } catch {
    previewVolume = null;
  }

  function updateField(field: keyof VehicleFormState, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
    setFieldErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  function handleStartEdit(vehicle: Vehicle) {
    setEditingId(vehicle.id);
    setForm({
      name: vehicle.name,
      length: formatDecimalPtBr(vehicle.length),
      width: formatDecimalPtBr(vehicle.width),
      height: formatDecimalPtBr(vehicle.height),
    });
    setFieldErrors({});
    setFeedback(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleCancelEdit() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFieldErrors({});
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setFeedback(null);
    setFieldErrors({});

    let validInput;
    try {
      validInput = validateVehicleInput({
        name: form.name,
        length: parseDecimalInput(form.length),
        width: parseDecimalInput(form.width),
        height: parseDecimalInput(form.height),
      });
    } catch (err) {
      if (err instanceof DomainValidationError) {
        const mappedErrors: Record<string, string> = {};
        for (const detail of err.details) {
          mappedErrors[detail.field] = detail.message;
        }
        setFieldErrors(mappedErrors);
        setFeedback({ variant: 'error', message: err.message });
        return;
      }
      setFeedback({ variant: 'error', message: 'Verifique os dados informados para o veículo.' });
      return;
    }

    setSubmitting(true);
    try {
      if (editingId !== null) {
        await updateVehicle(editingId, validInput);
        setFeedback({
          variant: 'success',
          message: `Veículo "${validInput.name}" atualizado com sucesso.`,
        });
      } else {
        await createVehicle(validInput);
        setFeedback({
          variant: 'success',
          message: `Veículo "${validInput.name}" cadastrado com sucesso no banco local.`,
        });
      }

      setEditingId(null);
      setForm(EMPTY_FORM);
      await onDataChanged();
    } catch (err) {
      if (err instanceof ApiClientError) {
        if (err.details) {
          const mappedErrors: Record<string, string> = {};
          for (const detail of err.details) {
            mappedErrors[detail.field] = detail.message;
          }
          setFieldErrors(mappedErrors);
        }
        setFeedback({ variant: 'error', message: err.message });
      } else {
        setFeedback({ variant: 'error', message: 'Não foi possível salvar o veículo.' });
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleConfirmDelete() {
    if (!vehicleToDelete) return;

    const target = vehicleToDelete;
    setVehicleToDelete(null);
    setFeedback(null);

    try {
      await deleteVehicle(target.id);
      if (editingId === target.id) {
        handleCancelEdit();
      }
      setFeedback({
        variant: 'success',
        message: `Veículo "${target.name}" removido com sucesso.`,
      });
      await onDataChanged();
    } catch (err) {
      const message =
        err instanceof ApiClientError ? err.message : 'Não foi possível remover o veículo.';
      setFeedback({ variant: 'error', message });
    }
  }

  return (
    <section aria-labelledby="vehicles-heading">
      <header className="page-header">
        <h1 id="vehicles-heading">Gerenciamento de Veículos</h1>
        <p>
          Cadastre, edite ou remova os caminhões do armazém informando nome e medidas internas do
          baú em metros.
        </p>
      </header>

      {feedback && (
        <AlertBanner
          variant={feedback.variant}
          message={feedback.message}
          onClose={() => setFeedback(null)}
        />
      )}

      <div className="card">
        <h2 className="card-title">
          <Truck size={20} aria-hidden="true" />
          {editingId !== null ? 'Editar veículo cadastrado' : 'Adicionar novo veículo'}
        </h2>
        <p className="card-subtitle">
          Todas as dimensões devem ser estritamente maiores que zero (RN02). Aceita vírgula ou ponto
          decimal.
        </p>

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-grid">
            <div className="field field-full">
              <label htmlFor="vehicle-name">Nome do veículo</label>
              <input
                id="vehicle-name"
                type="text"
                placeholder="Ex.: Caminhão 1 (Caçamba Toco)"
                value={form.name}
                onChange={(e) => updateField('name', e.target.value)}
                className={fieldErrors.name ? 'input-error' : undefined}
                aria-invalid={Boolean(fieldErrors.name)}
              />
              {fieldErrors.name && <span className="field-error">{fieldErrors.name}</span>}
            </div>

            <div className="field">
              <label htmlFor="vehicle-length">Comprimento (m)</label>
              <input
                id="vehicle-length"
                type="text"
                inputMode="decimal"
                placeholder="Ex.: 6,00"
                value={form.length}
                onChange={(e) => updateField('length', e.target.value)}
                className={fieldErrors.length ? 'input-error' : undefined}
                aria-invalid={Boolean(fieldErrors.length)}
              />
              {fieldErrors.length && <span className="field-error">{fieldErrors.length}</span>}
            </div>

            <div className="field">
              <label htmlFor="vehicle-width">Largura (m)</label>
              <input
                id="vehicle-width"
                type="text"
                inputMode="decimal"
                placeholder="Ex.: 2,20"
                value={form.width}
                onChange={(e) => updateField('width', e.target.value)}
                className={fieldErrors.width ? 'input-error' : undefined}
                aria-invalid={Boolean(fieldErrors.width)}
              />
              {fieldErrors.width && <span className="field-error">{fieldErrors.width}</span>}
            </div>

            <div className="field">
              <label htmlFor="vehicle-height">Altura (m)</label>
              <input
                id="vehicle-height"
                type="text"
                inputMode="decimal"
                placeholder="Ex.: 2,00"
                value={form.height}
                onChange={(e) => updateField('height', e.target.value)}
                className={fieldErrors.height ? 'input-error' : undefined}
                aria-invalid={Boolean(fieldErrors.height)}
              />
              {fieldErrors.height && <span className="field-error">{fieldErrors.height}</span>}
            </div>
          </div>

          {previewVolume && (
            <div className="preview-strip numeric">
              Volume estimado do baú: {previewVolume}
            </div>
          )}

          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={submitting}>
              {editingId !== null ? (
                <>
                  <Save size={17} aria-hidden="true" />
                  {submitting ? 'Salvando...' : 'Salvar alterações'}
                </>
              ) : (
                <>
                  <Plus size={17} aria-hidden="true" />
                  {submitting ? 'Cadastrando...' : 'Cadastrar veículo'}
                </>
              )}
            </button>

            {editingId !== null && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleCancelEdit}
                disabled={submitting}
              >
                <X size={17} aria-hidden="true" />
                Cancelar edição
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="card">
        <h2 className="card-title">Veículos cadastrados ({vehicles.length})</h2>
        <p className="card-subtitle">
          Os dados permanecem salvos localmente mesmo após fechar o navegador ou reiniciar o
          computador.
        </p>

        {vehicles.length === 0 ? (
          <div className="empty-state">
            <Truck size={32} aria-hidden="true" />
            <p>Nenhum veículo cadastrado até o momento. Use o formulário acima para adicionar.</p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Nome</th>
                  <th>Comprimento</th>
                  <th>Largura</th>
                  <th>Altura</th>
                  <th>Volume total</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {vehicles.map((vehicle) => {
                  const volumeResult = calculateTruckVolume({
                    length: vehicle.length,
                    width: vehicle.width,
                    height: vehicle.height,
                  });

                  return (
                    <tr key={vehicle.id}>
                      <td>
                        <strong>{vehicle.name}</strong>
                      </td>
                      <td className="numeric">{formatDecimalPtBr(vehicle.length)} m</td>
                      <td className="numeric">{formatDecimalPtBr(vehicle.width)} m</td>
                      <td className="numeric">{formatDecimalPtBr(vehicle.height)} m</td>
                      <td className="numeric">
                        <strong>{volumeResult.volumeFormatted}</strong>
                      </td>
                      <td>
                        <div className="table-actions">
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => handleStartEdit(vehicle)}
                          >
                            <Pencil size={15} aria-hidden="true" />
                            Editar
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger-outline btn-sm"
                            onClick={() => setVehicleToDelete(vehicle)}
                          >
                            <Trash2 size={15} aria-hidden="true" />
                            Remover
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmModal
        open={vehicleToDelete !== null}
        title="Remover veículo"
        message={
          vehicleToDelete
            ? `Tem certeza que deseja remover "${vehicleToDelete.name}" do cadastro local?`
            : ''
        }
        confirmLabel="Sim, remover veículo"
        onConfirm={handleConfirmDelete}
        onCancel={() => setVehicleToDelete(null)}
      />
    </section>
  );
}
