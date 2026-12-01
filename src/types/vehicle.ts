/**
 * Dimensões geométricas de um baú (paralelepípedo retângulo), em metros.
 */
export interface Dimensions {
  length: number;
  width: number;
  height: number;
}

/**
 * Veículo cadastrado no banco de dados local (RF01).
 */
export interface Vehicle extends Dimensions {
  id: number;
  name: string;
  createdAt: string;
  updatedAt: string;
}

/**
 * Dados de entrada para cadastro ou atualização de um veículo (RF01, RF02).
 */
export interface VehicleInput extends Dimensions {
  name: string;
}
