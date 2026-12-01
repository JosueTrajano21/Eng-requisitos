export const referenceVehicle = {
  name: 'Caminhão de teste 6x2,2x2',
  length: 6,
  width: 2.2,
  height: 2,
};

export const referencePricePerM3 = 53.39;
export const referenceDesiredAmount = 533.9;

export function vehiclePayload(overrides: Record<string, unknown> = {}) {
  return { ...referenceVehicle, ...overrides };
}
