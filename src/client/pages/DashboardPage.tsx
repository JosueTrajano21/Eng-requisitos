import { ArrowRight, Calculator, Package, PlusCircle, Truck } from 'lucide-react';
import { calculateTruckVolume } from '../../domain/index.js';
import type { Product, Vehicle } from '../../types/index.js';
import { formatCurrencyBRL, formatDecimalPtBr } from '../../utils/index.js';
import type { PageId } from '../components/Layout.js';

interface DashboardPageProps {
  vehicles: Vehicle[];
  products: Product[];
  onNavigate: (page: PageId) => void;
  onOpenCalculatorWithVehicle: (vehicleId: number) => void;
}

/**
 * Tela inicial com visão rápida da frota cadastrada, preços atuais dos produtos
 * e atalhos diretos para os módulos do armazém.
 */
export function DashboardPage({
  vehicles,
  products,
  onNavigate,
  onOpenCalculatorWithVehicle,
}: DashboardPageProps) {
  const areia = products.find((product) => product.code === 'areia');
  const brita = products.find((product) => product.code === 'brita');

  return (
    <section aria-labelledby="dashboard-heading">
      <header className="page-header">
        <h1 id="dashboard-heading">Dashboard do Armazém</h1>
        <p>
          Resumo rápido dos veículos cadastrados e dos preços atualizados por metro cúbico (m³).
        </p>
      </header>

      <div className="stats-grid">
        <div className="stat-card">
          <span className="stat-label">
            <Truck size={18} aria-hidden="true" />
            Veículos cadastrados
          </span>
          <span className="stat-value numeric">{vehicles.length}</span>
          <span className="stat-helper">Prontos para uso imediato na calculadora</span>
        </div>

        <div className="stat-card">
          <span className="stat-label">
            <Package size={18} aria-hidden="true" />
            Preço atual — Areia
          </span>
          <span className="stat-value numeric">
            {areia ? formatCurrencyBRL(areia.pricePerM3) : '--'}
          </span>
          <span className="stat-helper">Valor por metro cúbico (m³)</span>
        </div>

        <div className="stat-card">
          <span className="stat-label">
            <Package size={18} aria-hidden="true" />
            Preço atual — Brita
          </span>
          <span className="stat-value numeric">
            {brita ? formatCurrencyBRL(brita.pricePerM3) : '--'}
          </span>
          <span className="stat-helper">Valor por metro cúbico (m³)</span>
        </div>
      </div>

      <div className="card">
        <h2 className="card-title">Ações rápidas</h2>
        <p className="card-subtitle">
          Escolha o que deseja fazer agora. Não é necessário login para alterar cadastros ou preços.
        </p>
        <div className="quick-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onNavigate('calculator')}
          >
            <Calculator size={18} aria-hidden="true" />
            Abrir calculadora de entregas
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => onNavigate('vehicles')}
          >
            <PlusCircle size={18} aria-hidden="true" />
            Gerenciar veículos
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => onNavigate('products')}
          >
            <Package size={18} aria-hidden="true" />
            Atualizar preços dos produtos
          </button>
        </div>
      </div>

      <div className="card">
        <h2 className="card-title">Veículos disponíveis para cálculo</h2>
        <p className="card-subtitle">
          Clique em &ldquo;Calcular entrega&rdquo; para abrir o orçamento já com as medidas do
          veículo preenchidas.
        </p>

        {vehicles.length === 0 ? (
          <div className="empty-state">
            <Truck size={32} aria-hidden="true" />
            <p>Nenhum veículo cadastrado ainda. Cadastre um veículo ou use dimensões manuais.</p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => onNavigate('vehicles')}
            >
              Cadastrar primeiro veículo
            </button>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Veículo</th>
                  <th>Dimensões (C × L × A)</th>
                  <th>Volume do baú</th>
                  <th>Ação</th>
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
                      <td className="numeric">
                        {formatDecimalPtBr(vehicle.length)} m × {formatDecimalPtBr(vehicle.width)} m
                        × {formatDecimalPtBr(vehicle.height)} m
                      </td>
                      <td className="numeric">
                        <strong>{volumeResult.volumeFormatted}</strong>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => onOpenCalculatorWithVehicle(vehicle.id)}
                        >
                          Calcular entrega
                          <ArrowRight size={15} aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
