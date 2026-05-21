import Dexie, { type Table } from 'dexie';
import type { FuelEntry, Vehicle } from './types';

class FuelDb extends Dexie {
  vehicles!: Table<Vehicle, number>;
  fuelEntries!: Table<FuelEntry, number>;

  constructor() {
    super('chileduoshao-db');
    this.version(1).stores({
      vehicles: '++id, name, plateNumber, updatedAt',
      fuelEntries: '++id, vehicleId, odometerKm, date, updatedAt'
    });
  }
}

export const db = new FuelDb();

export async function deleteVehicleWithEntries(vehicleId: number) {
  await db.transaction('rw', db.vehicles, db.fuelEntries, async () => {
    await db.fuelEntries.where('vehicleId').equals(vehicleId).delete();
    await db.vehicles.delete(vehicleId);
  });
}
