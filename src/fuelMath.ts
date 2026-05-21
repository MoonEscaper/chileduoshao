import type { EnrichedFuelEntry, FuelEntry, Vehicle, VehicleStats } from './types';

export function sortEntries(entries: FuelEntry[]) {
  return [...entries].sort((a, b) => {
    if (a.odometerKm !== b.odometerKm) {
      return a.odometerKm - b.odometerKm;
    }
    return a.date.localeCompare(b.date);
  });
}

export function enrichEntries(vehicle: Vehicle, entries: FuelEntry[]): EnrichedFuelEntry[] {
  let previousOdometer = vehicle.initialOdometerKm;

  return sortEntries(entries).map((entry) => {
    const distanceKm = Math.max(0, entry.odometerKm - previousOdometer);
    previousOdometer = entry.odometerKm;

    return {
      ...entry,
      distanceKm,
      unitPriceCny: entry.totalCostCny / entry.liters,
      consumptionL100Km: distanceKm > 0 ? (entry.liters / distanceKm) * 100 : 0,
      costPerKm: distanceKm > 0 ? entry.totalCostCny / distanceKm : 0
    };
  });
}

export function calculateStats(enrichedEntries: EnrichedFuelEntry[]): VehicleStats {
  const totalLiters = enrichedEntries.reduce((sum, entry) => sum + entry.liters, 0);
  const totalCostCny = enrichedEntries.reduce((sum, entry) => sum + entry.totalCostCny, 0);
  const totalDistanceKm = enrichedEntries.reduce((sum, entry) => sum + entry.distanceKm, 0);
  const latestEntry = [...enrichedEntries].reverse().find((entry) => entry.distanceKm > 0);

  return {
    entryCount: enrichedEntries.length,
    totalLiters,
    totalCostCny,
    totalDistanceKm,
    averageConsumptionL100Km: totalDistanceKm > 0 ? (totalLiters / totalDistanceKm) * 100 : 0,
    latestConsumptionL100Km: latestEntry ? latestEntry.consumptionL100Km : null,
    costPerKm: totalDistanceKm > 0 ? totalCostCny / totalDistanceKm : 0
  };
}

export function validateVehicleDraft(name: string, plateNumber: string, initialOdometerKm: number) {
  if (!name.trim()) return '请输入车辆名称';
  if (!plateNumber.trim()) return '请输入车牌号';
  if (!Number.isFinite(initialOdometerKm) || initialOdometerKm < 0) return '请输入有效的满箱基准总里程';
  return '';
}

export function validateFuelEntry(
  vehicle: Vehicle,
  entries: FuelEntry[],
  candidate: Pick<FuelEntry, 'odometerKm' | 'liters' | 'totalCostCny'>,
  editingId?: number
) {
  if (!Number.isFinite(candidate.odometerKm) || candidate.odometerKm < vehicle.initialOdometerKm) {
    return '总里程不能低于车辆的满箱基准里程';
  }
  if (!Number.isFinite(candidate.liters) || candidate.liters <= 0) return '加油升数必须大于 0';
  if (!Number.isFinite(candidate.totalCostCny) || candidate.totalCostCny <= 0) return '总金额必须大于 0';

  const comparableEntries = entries.filter((entry) => entry.id !== editingId);
  if (comparableEntries.some((entry) => entry.odometerKm === candidate.odometerKm)) {
    return '同一辆车不能存在相同总里程的记录';
  }

  const previousEntries = comparableEntries.filter((entry) => entry.odometerKm < candidate.odometerKm);
  const previousOdometer = previousEntries.length
    ? Math.max(...previousEntries.map((entry) => entry.odometerKm))
    : vehicle.initialOdometerKm;
  const nextEntries = comparableEntries.filter((entry) => entry.odometerKm > candidate.odometerKm);
  const nextOdometer = nextEntries.length
    ? Math.min(...nextEntries.map((entry) => entry.odometerKm))
    : null;

  if (candidate.odometerKm <= previousOdometer) {
    return '总里程必须大于上一条记录或车辆基准里程';
  }
  if (nextOdometer !== null && candidate.odometerKm >= nextOdometer) {
    return '总里程必须小于下一条记录';
  }

  return '';
}

export function todayIsoDate() {
  return new Date().toISOString().slice(0, 10);
}
