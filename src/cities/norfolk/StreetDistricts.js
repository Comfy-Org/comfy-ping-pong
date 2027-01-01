// The south and Young Terrace walks join Boush and the east approaches
// in the same paving batches. Load their builders with the street layout.
export { southWalks } from './props/SouthWalks.js';
export { youngWalks } from './props/YoungWalks.js';
export * from './BoushDistrict.js';
export * from './EastDistrict.js';
export * from './GranbyDistrict.js';
export * from './MarketDistrict.js';
export * from './TownPointDistrict.js';

// The west and north sidewalks meet the other approaches in the same
// paint pass. Prefetch their fittings here, then install by district.
export * from './props/SidewalkFittings.js';
