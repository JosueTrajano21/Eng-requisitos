import { useCallback, useEffect, useState } from 'react';
import type { Product, Vehicle } from '../types/index.js';
import { AlertBanner } from './components/AlertBanner.js';
import { Layout, type PageId } from './components/Layout.js';
import { CalculatorPage } from './pages/CalculatorPage.js';
import { DashboardPage } from './pages/DashboardPage.js';
import { ProductsPage } from './pages/ProductsPage.js';
import { VehiclesPage } from './pages/VehiclesPage.js';
import { ApiClientError, fetchProducts, fetchVehicles } from './services/api.js';

/**
 * Componente raiz que coordena navegação entre os 4 módulos e mantém
 * veículos e preços de produtos sincronizados com o banco SQLite local.
 */
export function App() {
  const [currentPage, setCurrentPage] = useState<PageId>('dashboard');
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [calculatorVehicleId, setCalculatorVehicleId] = useState<number | null>(null);

  const refreshData = useCallback(async () => {
    try {
      setLoadError(null);
      const [vehiclesData, productsData] = await Promise.all([fetchVehicles(), fetchProducts()]);
      setVehicles(vehiclesData);
      setProducts(productsData);
    } catch (err) {
      const message =
        err instanceof ApiClientError
          ? err.message
          : 'Erro ao carregar os dados locais do armazém.';
      setLoadError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshData();
  }, [refreshData]);

  function handleNavigate(page: PageId) {
    if (page !== 'calculator') {
      setCalculatorVehicleId(null);
    }
    setCurrentPage(page);
  }

  function handleOpenCalculatorWithVehicle(vehicleId: number) {
    setCalculatorVehicleId(vehicleId);
    setCurrentPage('calculator');
  }

  return (
    <Layout currentPage={currentPage} onNavigate={handleNavigate}>
      {loadError && (
        <AlertBanner
          variant="error"
          title="Falha ao carregar dados locais"
          message={loadError}
          onClose={() => setLoadError(null)}
        />
      )}

      {loading ? (
        <div className="card">
          <p style={{ margin: 0, color: 'var(--text-secondary)' }}>
            Carregando dados do banco local...
          </p>
        </div>
      ) : (
        <>
          {currentPage === 'dashboard' && (
            <DashboardPage
              vehicles={vehicles}
              products={products}
              onNavigate={handleNavigate}
              onOpenCalculatorWithVehicle={handleOpenCalculatorWithVehicle}
            />
          )}

          {currentPage === 'vehicles' && (
            <VehiclesPage vehicles={vehicles} onDataChanged={refreshData} />
          )}

          {currentPage === 'products' && (
            <ProductsPage products={products} onDataChanged={refreshData} />
          )}

          {currentPage === 'calculator' && (
            <CalculatorPage
              vehicles={vehicles}
              products={products}
              initialVehicleId={calculatorVehicleId}
              onNavigate={handleNavigate}
            />
          )}
        </>
      )}
    </Layout>
  );
}
