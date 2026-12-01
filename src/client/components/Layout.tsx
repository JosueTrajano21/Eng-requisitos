import type { ReactNode } from 'react';
import { Calculator, LayoutDashboard, Package, Truck } from 'lucide-react';

export type PageId = 'dashboard' | 'vehicles' | 'products' | 'calculator';

interface LayoutProps {
  currentPage: PageId;
  onNavigate: (page: PageId) => void;
  children: ReactNode;
}

const NAV_ITEMS: Array<{ id: PageId; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'vehicles', label: 'Veículos', icon: Truck },
  { id: 'products', label: 'Produtos', icon: Package },
  { id: 'calculator', label: 'Calculadora de Entregas', icon: Calculator },
];

/**
 * Estrutura principal com navegação nos 4 módulos definidos para o sistema.
 */
export function Layout({ currentPage, onNavigate, children }: LayoutProps) {
  return (
    <div className="app-shell">
      <aside className="sidebar" aria-label="Navegação principal">
        <div className="brand">
          <div className="brand-icon" aria-hidden="true">
            <Truck size={22} />
          </div>
          <div>
            <p className="brand-title">Armazém Entregas</p>
            <p className="brand-subtitle">Gestão e Cálculo Local</p>
          </div>
        </div>

        <nav className="nav-list">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const isActive = currentPage === id;
            return (
              <button
                key={id}
                type="button"
                className={`nav-item${isActive ? ' active' : ''}`}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onNavigate(id)}
              >
                <Icon size={19} aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <span className="status-dot" aria-hidden="true" />
          <span>Operação local offline ativa</span>
        </div>
      </aside>

      <main className="main-content">{children}</main>
    </div>
  );
}
