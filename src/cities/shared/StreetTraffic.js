import { Traffic } from '../../vehicles/Traffic.js';
import { makeCar } from '../../vehicles/Cars.js';

// Stage with the street builders that already need vehicle geometry.
// Supply the city's finishes at entry, after capturing its empty street.
export function makeStreetTraffic(parent, routes, { finishes, ...options } = {}) {
  if (finishes) options.makeVehicle = (i, model) => makeCar(i, { ...model, finishes });
  return new Traffic(parent, routes, options);
}
