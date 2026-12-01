import { useEffect, useState, type FormEvent } from 'react';
import { Package, Save } from 'lucide-react';
import { DomainValidationError, validatePricePerM3 } from '../../domain/index.js';
import type { Product } from '../../types/index.js';
import { formatCurrencyBRL, formatDecimalPtBr, parseDecimalInput } from '../../utils/index.js';
import { AlertBanner } from '../components/AlertBanner.js';
import { ApiClientError, updateProductPrice } from '../services/api.js';

interface ProductsPageProps {
  products: Product[];
  onDataChanged: () => Promise<void>;
}

/**
 * Módulo 2 — Gerenciamento de produtos (RF03, RF04, RN01, RN02).
 * Exibe Areia e Brita e permite alterar livremente o preço por metro cúbico (m³).
 */
export function ProductsPage({ products, onDataChanged }: ProductsPageProps) {
  const [priceInputs, setPriceInputs] = useState<Record<number, string>>({});
  const [fieldErrors, setFieldErrors] = useState<Record<number, string>>({});
  const [savingId, setSavingId] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ variant: 'success' | 'error'; message: string } | null>(
    null,
  );

  useEffect(() => {
    setPriceInputs((prev) => {
      const next: Record<number, string> = {};
      for (const product of products) {
        next[product.id] = prev[product.id] ?? formatDecimalPtBr(product.pricePerM3);
      }
      return next;
    });
  }, [products]);

  function handlePriceChange(productId: number, value: string) {
    setPriceInputs((prev) => ({ ...prev, [productId]: value }));
    setFieldErrors((prev) => {
      if (!prev[productId]) return prev;
      const next = { ...prev };
      delete next[productId];
      return next;
    });
  }

  async function handleSavePrice(event: FormEvent, product: Product) {
    event.preventDefault();
    setFeedback(null);
    setFieldErrors((prev) => {
      const next = { ...prev };
      delete next[product.id];
      return next;
    });

    const rawValue = priceInputs[product.id] ?? '';
    let validPrice: number;

    try {
      validPrice = validatePricePerM3(parseDecimalInput(rawValue));
    } catch (err) {
      const message =
        err instanceof DomainValidationError
          ? err.details[0]?.message ?? err.message
          : 'O preço por m³ deve ser estritamente maior que zero.';
      setFieldErrors((prev) => ({ ...prev, [product.id]: message }));
      setFeedback({
        variant: 'error',
        message: `Não foi possível atualizar ${product.name}: ${message}`,
      });
      return;
    }

    setSavingId(product.id);
    try {
      const updated = await updateProductPrice(product.id, validPrice);
      setPriceInputs((prev) => ({
        ...prev,
        [product.id]: formatDecimalPtBr(updated.pricePerM3),
      }));
      setFeedback({
        variant: 'success',
        message: `Preço de ${updated.name} atualizado para ${formatCurrencyBRL(updated.pricePerM3)}/m³ e já aplicado aos cálculos.`,
      });
      await onDataChanged();
    } catch (err) {
      const message =
        err instanceof ApiClientError ? err.message : 'Não foi possível salvar o novo preço.';
      setFieldErrors((prev) => ({ ...prev, [product.id]: message }));
      setFeedback({ variant: 'error', message });
    } finally {
      setSavingId(null);
    }
  }

  return (
    <section aria-labelledby="products-heading">
      <header className="page-header">
        <h1 id="products-heading">Gerenciamento de Produtos</h1>
        <p>
          Mantenha os preços por metro cúbico (m³) sempre atualizados. Qualquer alteração entra em
          vigor imediatamente nos cálculos de entrega.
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
          <Package size={20} aria-hidden="true" />
          Tabela local de materiais
        </h2>
        <p className="card-subtitle">
          Acesso livre sem autenticação (RN01). Informe um valor estritamente maior que zero (RN02).
        </p>

        <div className="products-grid">
          {products.map((product) => {
            const error = fieldErrors[product.id];
            const isSaving = savingId === product.id;

            return (
              <form
                key={product.id}
                className="product-card"
                onSubmit={(event) => handleSavePrice(event, product)}
                noValidate
              >
                <div className="product-header">
                  <h3 className="product-name">{product.name}</h3>
                  <span className="price-badge numeric">
                    {formatCurrencyBRL(product.pricePerM3)} / m³
                  </span>
                </div>

                <div className="field">
                  <label htmlFor={`price-${product.code}`}>Novo preço por m³ (R$)</label>
                  <input
                    id={`price-${product.code}`}
                    type="text"
                    inputMode="decimal"
                    placeholder="Ex.: 130,00"
                    value={priceInputs[product.id] ?? ''}
                    onChange={(e) => handlePriceChange(product.id, e.target.value)}
                    className={error ? 'input-error' : undefined}
                    aria-invalid={Boolean(error)}
                  />
                  {error ? (
                    <span className="field-error">{error}</span>
                  ) : (
                    <span className="field-hint">
                      Exemplo: 65,50 ou 130,00 (apenas valores maiores que zero).
                    </span>
                  )}
                </div>

                <div>
                  <button type="submit" className="btn btn-primary" disabled={isSaving}>
                    <Save size={17} aria-hidden="true" />
                    {isSaving ? 'Salvando...' : `Salvar preço de ${product.name}`}
                  </button>
                </div>
              </form>
            );
          })}
        </div>
      </div>
    </section>
  );
}
