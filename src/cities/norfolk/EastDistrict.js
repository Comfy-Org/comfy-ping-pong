// The east approaches and facades use the same row layouts. Fetch them
// together, then reuse the footprint helpers when the walls are indexed.
export { kindredStreet, poseyLane } from './KindredStreet.js';
export { eastWalks } from './props/EastWalks.js';
export { eastEdge, marinerReturn } from './landmarks/EastEdge.js';
export { marinerFootprint } from './landmarks/MarinerShops.js';
export { isKindred, kindred, kindredFootprint } from './landmarks/Kindred.js';
