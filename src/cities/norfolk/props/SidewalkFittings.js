import * as THREE from 'three';
import { indexedCasting, sidewalkFittings } from './Casting.js';
import { sill } from './BrambletonWalk.js';
import { walkMetal, FRONTAGE } from '../materials.js';
import { STREET } from '../landmarks/Podium.js';

// Fetch street builders together. Install each district while its paving
// is open, then build the remaining fittings from the finished layout.
export * from './StreetProps.js';
export { AvenueSlabs, sidewalkSites } from './BrambletonWalk.js';
export { brambletonCrossings } from './BrambletonCrossings.js';
export { inletSeat, saintPaulsCrossings } from './SaintPaulsCrossings.js';
export { boulevardWalk } from './BoulevardWalk.js';
export { northWalks } from './NorthWalks.js';
export { westWalks } from './WestWalks.js';
export { transitAprons } from '../landmarks/TransitCenter.js';
export { transitCenter } from '../landmarks/TransitShelters.js';
// The platform buses and the moving fleet share the same vehicle models.
export { makeStreetTraffic } from '../../shared/StreetTraffic.js';
export { buildGreenBenches } from './GreenBenches.js';
export { buildChryslerBenches } from './ChryslerFittings.js';
// The median and facades share the warehouse bay and station entry layouts.
export { monticelloMedian, stationAprons } from '../MonticelloMedian.js';
export { addMonticello } from '../landmarks/Monticello.js';
export { buildStationLamps } from './MonticelloLampFittings.js';
export { buildStationSeats } from './MonticelloFittings.js';
export { buildSignals } from './SignalFittings.js';
export { surfaceLots } from './SurfaceLots.js';
export { paintBays } from './LotPaving.js';
export { parkInLots } from './SurfaceCars.js';
export { boulevardBenches } from './BoulevardBenches.js';
export { brambletonFittings } from './BrambletonFittings.js';
export { poseyCourts } from '../PoseyLane.js';
export { granbyWalk } from './GranbyWalk.js';
export { granbyFittings } from './GranbyFittings.js';
export { saintPaulsFittings } from './SaintPaulsFittings.js';

const { slate, silver, windows, tires } = FRONTAGE;

const top = (w, d, y) => new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(0, y, 0);
const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);

// Small unmarked valve boxes set into the curb-side margin of a slab.
// The dark seat shows through the joint around the removable lid.
function valveCover() {
  const parts = [];
  const ring = (a, b, y, color) => parts.push([
    new THREE.RingGeometry(a, b, 32).rotateX(-Math.PI / 2).translate(0, y, 0), color,
  ]);
  ring(0.155, 0.196, 0.002, tires);
  ring(0.166, 0.187, 0.004, windows[2]);
  ring(0.18, 0.185, 0.005, silver);
  parts.push([new THREE.CircleGeometry(0.156, 32).rotateX(-Math.PI / 2).translate(0, 0.004, 0), slate]);
  for (let i = -4; i <= 4; i++) {
    const z = i * 0.03, width = 2 * Math.sqrt(0.14 ** 2 - z ** 2);
    parts.push([top(width, 0.012, 0.005).translate(0, 0, z), windows[0]]);
  }
  for (const side of [-1, 1]) {
    parts.push([top(0.022, 0.044, 0.006).translate(side * 0.112, 0, 0), tires]);
  }
  return indexedCasting(parts);
}

// Shallow ribbed drain in a recessed bed with four pin heads.
function inlet() {
  const parts = [[box(0.87, 0.014, 0.4, 0, 0.007, 0), tires]];
  for (const s of [-1, 1]) {
    parts.push([box(0.9, 0.033, 0.042, 0, 0.017, s * 0.192), slate]);
    parts.push([box(0.047, 0.033, 0.342, s * 0.425, 0.017, 0), slate]);
    for (const t of [-1, 1]) parts.push([
      new THREE.CircleGeometry(0.012, 6).rotateX(-Math.PI / 2).translate(s * 0.42, 0.036, t * 0.19), silver,
    ]);
  }
  for (let i = -7; i <= 7; i++) parts.push([top(0.026, 0.35, 0.033).translate(i * 0.053, 0, 0), windows[0]]);
  return indexedCasting(parts);
}

// Both avenues use the three-panel casting with rolled edges,
// inset fasteners and truncated domes.
function tactilePlate() {
  const studs = new THREE.CylinderGeometry(0.011, 0.021, 0.008, 6, 1, true);
  const profile = [[studs, FRONTAGE.masonry[1]]];
  // Each four-triangle top uses just the six rim corners. Leave out the
  // centre and duplicate seam before copying the cap to every stud.
  const circle = new THREE.CircleGeometry(0.011, 6, Math.PI / 2).rotateX(-Math.PI / 2);
  const cap = new THREE.BufferGeometry();
  for (const [name, { array, itemSize }] of Object.entries(circle.attributes)) {
    cap.setAttribute(name, new THREE.BufferAttribute(array.subarray(itemSize, 7 * itemSize), itemSize));
  }
  cap.setIndex([0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5]);
  profile.push([cap.translate(0, 0.004, 0), FRONTAGE.masonry[3]]);
  const parts = [[box(2.04, 0.009, 0.62, 0, 0.0045, 0), FRONTAGE.bronze]];
  for (let i = -1; i <= 1; i++) {
    const centre = i * 0.677;
    parts.push([top(0.667, 0.602, 0.011).translate(centre, 0, 0), FRONTAGE.awnings[3]]);
    for (const s of [-1, 1]) {
      parts.push([box(0.644, 0.005, 0.012, centre, 0.012, s * 0.287), FRONTAGE.masonry[1]]);
      parts.push([box(0.012, 0.005, 0.557, centre + s * 0.319, 0.012, 0), FRONTAGE.masonry[1]]);
      for (const k of [-1, 1]) {
        const x = centre + s * 0.289, z = k * 0.251;
        parts.push([new THREE.CylinderGeometry(0.025, 0.028, 0.004, 10).translate(x, 0.012, z), FRONTAGE.bronze]);
        parts.push([new THREE.CylinderGeometry(0.016, 0.018, 0.004, 6).translate(x, 0.016, z), silver]);
      }
    }
    for (let j = -4; j <= 4; j++) for (let k = 0; k < 8; k++) {
      if (Math.abs(j) === 4 && (k === 0 || k === 7)) continue;
      for (const [piece, tint] of profile) {
        parts.push([piece.clone().translate(centre + j * 0.071, 0.015, (k - 3.5) * 0.071), tint]);
      }
    }
  }
  return indexedCasting(parts);
}

// Flush two-leaf utility covers on St Paul's. A continuous dark seat
// shows between the bevelled frame and the two ribbed iron panels.
function accessCover() {
  const parts = [];
  const outline = (w, d, cut) => new THREE.Shape(sill(w, d, cut).map(([u, v]) => new THREE.Vector2(u, v)));
  const cast = (shape, x, height, tone) => {
    const piece = new THREE.ExtrudeGeometry(shape, { depth: height - 0.003,
      bevelThickness: 0.0015, bevelSize: 0.004, bevelSegments: 1 });
    parts.push([piece.rotateX(-Math.PI / 2).translate(x, 0.0015, 0), tone]);
  };
  parts.push([new THREE.ShapeGeometry(outline(0.43, 0.255, 0.046)).rotateX(-Math.PI / 2).translate(0, 0.002, 0), tires]);
  const frame = outline(0.416, 0.241, 0.039);
  frame.holes.push(outline(0.394, 0.219, 0.033));
  cast(frame, 0, 0.008, windows[0]);
  for (const s of [-1, 1]) {
    const x = s * 0.197;
    cast(outline(0.184, 0.207, 0.024), x, 0.006, slate);
    for (let i = -4; i <= 4; i++) {
      const rib = box(0.236, 0.003, 0.018, 0, 0.0075, 0).rotateY(s * 0.16);
      parts.push([rib.translate(x + s * 0.033, 0, i * 0.038), windows[0]]);
    }
    parts.push([top(0.045, 0.124, 0.008).translate(s * 0.065, 0, 0), tires]);
    parts.push([top(0.015, 0.096, 0.009).translate(s * 0.055, 0, 0), silver]);
    for (const t of [-1, 1]) {
      const pin = new THREE.CircleGeometry(0.012, 8).rotateX(-Math.PI / 2);
      parts.push([pin.translate(s * 0.329, 0.01, t * 0.177), silver]);
    }
  }
  return indexedCasting(parts);
}

export function downtownFittings({ valves, covers, drains, panels }) {
  // CityChunks culls each plate separately, so both avenues can use
  // one draw. The indexed valve covers already share every reusable corner.
  const group = sidewalkFittings('Downtown sidewalk fittings', STREET, [
    [valves, valveCover(), walkMetal(), 'Avenue valve covers', false],
    [covers, accessCover(), walkMetal(), 'Downtown access covers'],
    [drains, inlet(), walkMetal(), 'Gutter grates'],
    [panels, tactilePlate(), walkMetal(), 'Tactile crossing plates'],
  ]);
  return { group };
}
