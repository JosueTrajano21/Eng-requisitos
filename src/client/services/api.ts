import type {
  ApiErrorResponse,
  BudgetSimulationResult,
  Dimensions,
  FullLoadQuoteResult,
  Product,
  ValidationError,
  Vehicle,
  VehicleInput,
} from '../../types/index.js';

const API_BASE = '/api';

/**
 * Erro padronizado para falhas retornadas pela API local.
 */
export class ApiClientError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly details?: ValidationError[],
  ) {
    super(message);
    this.name = 'ApiClientError';
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;

  try {
    response = await fetch(`${API_BASE}${path}`, {
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers ?? {}),
      },
      ...init,
    });
  } catch {
    throw new ApiClientError(
      'Não foi possível conectar ao servidor local. Verifique se a aplicação está em execução.',
      0,
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const contentType = response.headers.get('content-type') ?? '';
  const data = contentType.includes('application/json') ? await response.json() : null;

  if (!response.ok) {
    const apiError = data as ApiErrorResponse | null;
    throw new ApiClientError(
      apiError?.error ?? 'Erro ao comunicar com o servidor local.',
      response.status,
      apiError?.details,
    );
  }

  return data as T;
}

export function fetchVehicles(): Promise<Vehicle[]> {
  return request<Vehicle[]>('/vehicles');
}

export function createVehicle(input: VehicleInput): Promise<Vehicle> {
  return request<Vehicle>('/vehicles', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function updateVehicle(id: number, input: VehicleInput): Promise<Vehicle> {
  return request<Vehicle>(`/vehicles/${id}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  });
}

export function deleteVehicle(id: number): Promise<void> {
  return request<void>(`/vehicles/${id}`, {
    method: 'DELETE',
  });
}

export function fetchProducts(): Promise<Product[]> {
  return request<Product[]>('/products');
}

export function updateProductPrice(id: number, pricePerM3: number): Promise<Product> {
  return request<Product>(`/products/${id}/price`, {
    method: 'PATCH',
    body: JSON.stringify({ pricePerM3 }),
  });
}

export interface CalculationDimensionInput {
  vehicleId?: number;
  dimensions?: Dimensions;
}

export function calculateFullLoadApi(
  payload: CalculationDimensionInput & { productId: number },
): Promise<FullLoadQuoteResult> {
  return request<FullLoadQuoteResult>('/calculations/full-load', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function simulateByAmountApi(
  payload: CalculationDimensionInput & { productId: number; desiredAmount: number },
): Promise<BudgetSimulationResult> {
  return request<BudgetSimulationResult>('/calculations/simulate', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
