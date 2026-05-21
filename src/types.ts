export interface Vehicle {
  id?: number;
  name: string;
  plateNumber: string;
  initialOdometerKm: number;
  createdAt: string;
  updatedAt: string;
}

export interface FuelEntry {
  id?: number;
  vehicleId: number;
  date: string;
  odometerKm: number;
  liters: number;
  totalCostCny: number;
  createdAt: string;
  updatedAt: string;
}

export interface EnrichedFuelEntry extends FuelEntry {
  distanceKm: number;
  unitPriceCny: number;
  consumptionL100Km: number;
  costPerKm: number;
}

export interface VehicleStats {
  entryCount: number;
  totalLiters: number;
  totalCostCny: number;
  totalDistanceKm: number;
  averageConsumptionL100Km: number;
  latestConsumptionL100Km: number | null;
  costPerKm: number;
}

export interface FuelEntryDraft {
  date: string;
  odometerKm: string;
  liters: string;
  totalCostCny: string;
}

export interface VehicleDraft {
  name: string;
  plateNumber: string;
  initialOdometerKm: string;
}
