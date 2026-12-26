/**
 * People on the sidewalks, for any city. README.md in this folder says what a city gives and gets.
 *
 *   Pedestrians   the whole of it: make one, call update each frame
 *
 * and the parts it's made of, for a city that wants one by itself, and for the checks:
 *
 *   WalkGraph     the paths as a graph, and how much of each is clear to walk
 *   Obstacles     the city's colliders, sorted by where they are
 *   Lanes         its traffic as people on foot need it: gates, gaps and lights
 *   Crowd         who's where, and how they walk (no three.js)
 *   Cells         how near each square of the city is, as CityChunks reckons it
 *   Figure        what one person looks like and how they stand (no three.js)
 *   Figures       all of them drawn, in four instanced meshes
 */
export { Pedestrians } from './Pedestrians.js';
export { WalkGraph, KINDS } from './WalkGraph.js';
export { Obstacles } from './Obstacles.js';
export { Lanes, arrival } from './Lanes.js';
export { Crowd } from './Crowd.js';
export { Cells } from './Cells.js';
export { Figures } from './Figures.js';
export { PARTS, looks, pose, target } from './Figure.js';
