import { BoxGeometry, Color, CylinderGeometry, Group, InstancedMesh, Matrix4, PlaneGeometry, Quaternion, Vector3 } from 'three';
import { FRONTAGE, aluminium, galleryMetal, stationPaving, walkMetal } from '../materials.js';
import { stationBay, tideAlignment, trackBedWidth } from '../Median.js';
import { indexStaticTriangles } from '../../shared/StaticTriangles.js';
import { casting, indexedCasting } from '../props/Casting.js';
import { Parts } from './parts.js';
import { STREET } from './Podium.js';

// Interpolate the two track axes independently through the flare.
// A pair of parallel offsets from the island would miss the approach.
export function stationAxis(side, z) {
  const i = tideAlignment.findIndex(p => p[1] >= z);
  const [x, a, d] = tideAlignment[i - 1], [u, b, e] = tideAlignment[i];
  return x + side * d + (u - x + side * (e - d)) * (z - a) / (b - a);
}

// Span wires take their bearings from the masonry bands above the
// shops. Nothing comes down into the boarding strip or either walk.
function suspension(group) {
  const iron = new Parts(), metal = new Parts();
  const up = new Vector3(0, 1, 0);
  function rod(batch, a, b, radius) {
    const d = b.clone().sub(a);
    const shaft = new CylinderGeometry(radius, radius, d.length(), 6, 1, true);
    shaft.applyQuaternion(new Quaternion().setFromUnitVectors(up, d.normalize()));
    const mid = a.clone().lerp(b, 0.5);
    batch.add(shaft, mid.x, mid.y, mid.z);
  }

  // [track station, west anchor, east anchor]. Pick up the projecting
  // gallery slabs and belt courses, staying off the recessed glass.
  // The first span fans out to the nearest tower pier.
  const spans = [
    [153, [-97.14, 8.8], [-67.51, 9.16, 155.64]],
    [186, [-97.26, 8.86], [-66.32, 9.86]],
    [214, [-94.85, 9.16], [-66.96, 9.86]],
    [238, [-94.75, 9.16], [-66.09, 9.86]],
    [258, [-94.66, 9.16], [-65.66, 9.56]],
  ];
  const previous = new Map();
  for (const [z, west, east] of spans) {
    const saddle = side => new Vector3(stationAxis(side, z), 6.88, z);
    rod(iron, saddle(-1), saddle(1), 0.024);
    for (const side of [-1, 1]) {
      const [wall, y, bearing = z] = side < 0 ? west : east;
      const anchor = new Vector3(wall - side * 0.13, y, bearing);
      const shoe = saddle(side);
      iron.box(0.31, 0.244, 0.32, wall, y - 0.122, bearing);
      metal.box(0.052, 0.166, 0.23, anchor.x - side * 0.045, y - 0.083, bearing);
      rod(iron, anchor, shoe, 0.023);
      // Ribbed strain insulators, outboard of the suspended fittings.
      const at = t => shoe.clone().lerp(anchor, t);
      rod(metal, at(0.21), at(0.25), 0.052);
      for (let j = 0; j < 4; j++) {
        const t = 0.213 + j * 0.01;
        rod(iron, at(t), at(t + 0.004), 0.094);
      }
      iron.box(0.22, 0.16, 0.24, shoe.x, shoe.y - 0.08, z);
      const stay = new Vector3(shoe.x - side * 0.84, shoe.y, z);
      rod(metal, shoe, stay, 0.04);
      rod(metal, stay, new Vector3(shoe.x, 6.06, z), 0.029);
      const contact = new Vector3(shoe.x, 5.8, z);
      rod(iron, shoe, contact, 0.036);
      metal.box(0.116, 0.088, 0.26, shoe.x, 5.78, z);

      // Keep the contact level above the rail. Only the messenger
      // sags between anchors, with short droppers at equal intervals.
      const from = previous.get(side);
      if (from) {
        rod(iron, from, contact, 0.024);
        const n = Math.ceil((z - from.z) / 4);
        let last;
        for (let j = 0; j <= n; j++) {
          const t = j / n;
          const foot = from.clone().lerp(contact, t);
          const head = foot.clone();
          head.y += 1.08 - 1.84 * t * (1 - t);
          if (j && j < n) rod(iron, foot, head, 0.013);
          if (last) rod(iron, last, head, 0.019);
          last = head;
        }
      }
      previous.set(side, contact);
    }
  }
  group.add(iron.mesh(galleryMetal(), 'Monticello span and contact wires'),
    metal.mesh(aluminium(), 'Monticello suspension fittings'));
}

// A single repeat of embedded street rail. Leave the dark flangeway
// on the gauge side. A narrow bright running face catches the light.
function railPanel(edgeKeys) {
  const pieces = [];
  const { silver, recess, roofs, paint, bronze, tires } = FRONTAGE;
  function strip(x, y, w, d, tone) {
    pieces.push([new PlaneGeometry(w, d).rotateX(-Math.PI / 2).translate(x, y, 0), tone]);
  }
  for (const side of [-1, 1]) {
    const rail = side * 0.72;
    // Sweep the section from the gauge side out. Two rubber
    // shoulders bed the guard and the crowned running rail. The
    // trough stays open along the inside of the polished face.
    const profile = [
      [-0.11, 0.001, tires], [-0.1, 0.008, roofs[1]], [-0.081, 0.008, recess],
      [-0.074, 0.002, tires], [-0.038, 0.002, recess], [-0.038, 0.009, paint[1]],
      [-0.028, 0.013, silver], [0.014, 0.014, paint[1]], [0.032, 0.011, bronze],
      [0.042, 0.006, tires], [0.056, 0.006, bronze], [0.068, 0.009, roofs[1]],
      [0.098, 0.009, tires], [0.11, 0.001],
    ];
    for (let i = 1; i < profile.length; i++) {
      const [a, y, tone] = profile[i - 1], [b, h] = profile[i];
      const g = new PlaneGeometry(1, 1);
      for (let j = 0; j < 4; j++) {
        g.attributes.position.setXYZ(j, rail + side * (j < 2 ? a : b), j < 2 ? y : h,
          side * (j % 2 ? -0.5 : 0.5));
      }
      g.computeVertexNormals();
      pieces.push([g, tone]);
    }
    // End the brick retaining keys before the first painted stripe.
    if (!edgeKeys) continue;
    const edge = side * (trackBedWidth / 2 - 0.095);
    strip(edge, 0.004, 0.178, 1, recess);
    strip(edge, 0.007, 0.148, 0.987, roofs[3]);
  }
  return indexedCasting(pieces);
}

// Flush channel between the rails with twin slotted iron covers.
function channel() {
  const pieces = [];
  const { tires, paint, recess, roofs } = FRONTAGE;
  const plate = (x, z, w, d, y, tone) =>
    pieces.push([new BoxGeometry(w, 0.007, d).translate(x, y, z), tone]);
  plate(0, 0, 1.17, 0.34, 0.002, roofs[2]);
  plate(0, 0, 1.074, 0.265, 0.007, tires);
  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) plate(side * 0.265, end * 0.103, 0.508, 0.032, 0.012, recess);
    for (let j = -5; j <= 5; j++) {
      plate(side * 0.265 + j * 0.048, 0, 0.024, 0.188, 0.012, paint[2]);
    }
  }
  return indexedCasting(pieces);
}

// Rose concrete between the ramp toes. The two shoulders and centre
// pour stop at the rubber boots, leaving the flangeways and drains open.
function trackSlab() {
  const pieces = [];
  const rose = new Color(FRONTAGE.paint[3]).lerp(new Color(FRONTAGE.silver), .38).multiplyScalar(2.15);
  const edge = trackBedWidth / 2 - .184;
  const section = [[-.5, .001], [-.497, .001], [-.49, .004], [.49, .004], [.497, .001], [.5, .001]];
  for (const [a, b] of [[-edge, -.83], [-.61, .61], [.83, edge]]) {
    // Sample the broomed field of the walk atlas. Roll its two ends
    // down to a narrow sealant joint across all three strips.
    const slab = new PlaneGeometry(1, 1, 1, section.length - 1);
    const { position, uv } = slab.attributes;
    section.forEach(([z, y], i) => {
      position.setXYZ(2 * i, a, y, z);
      position.setXYZ(2 * i + 1, b, y, z);
      uv.setXY(2 * i, z + .5, .5 - (b - a) * .25);
      uv.setXY(2 * i + 1, z + .5, .5 + (b - a) * .25);
    });
    const top = slab.toNonIndexed();
    top.computeVertexNormals();
    pieces.push([top, rose]);
  }
  return indexStaticTriangles(casting(pieces), { wide: true });
}

export function stationTrack(joints, crossingEnd) {
  const group = new Group();
  group.name = 'Monticello rail corridor';
  const wires = new Group();
  suspension(wires);
  wires.position.y = STREET;

  // Carry the embedded heads past the ramp and across the ladder.
  // Split on the change of alignment just beyond the platform toe.
  const rails = [], crossing = [], drains = [], slabs = [];
  const platformEnd = joints.at(-1);
  const stops = tideAlignment.filter(([, z]) => z >= 143 && z < crossingEnd).map(([, z]) => z);
  // Continue the platform cuts through both beds and their edge keys.
  stops.push(...joints, crossingEnd);
  stops.sort((a, b) => a - b);
  for (const side of [-1, 1]) {
    for (let i = 1; i < stops.length; i++) {
      const a = stops[i - 1], b = stops[i];
      if (b === a) continue;
      const platform = a >= joints[0] && b <= platformEnd;
      const count = platform ? 1 : Math.max(1, Math.round((b - a) / 1.55));
      const x = stationAxis(side, a), dz = (b - a) / count, dx = (stationAxis(side, b) - x) / count;
      const sites = a >= platformEnd ? crossing : rails;
      for (let j = 0; j < count; j++) {
        const mid = j + 0.5;
        const site = new Matrix4().set(
          1, 0, dx, x + mid * dx,
          0, 1, 0, 0,
          0, 0, dz, a + mid * dz,
          0, 0, 0, 1);
        sites.push(site);
        if (platform) slabs.push(site);
      }
    }
    for (const z of [150.2, 171.3, 197.6, 215.2, 233.5, 251.8, 263.1]) {
      drains.push(new Matrix4().makeTranslation(stationAxis(side, z), 0, z));
    }
  }
  for (const [geometry, sites, name, material = walkMetal()] of [
    [trackSlab(), slabs, 'Monticello jointed track concrete', stationPaving()],
    [railPanel(true), rails, 'Embedded rail heads and flangeways'],
    [railPanel(false), crossing, 'Flush rails across the Freemason walk'],
    [channel(), drains, 'Station track drains'],
  ]) {
    const mesh = new InstancedMesh(geometry, material, sites.length);
    mesh.name = name;
    mesh.receiveShadow = true;
    sites.forEach((matrix, i) => mesh.setMatrixAt(i, matrix));
    group.add(mesh);
  }
  group.position.y = STREET;
  // Roof pans added by the shelter already include the street elevation.
  return { track: group, overhead: new Group().add(wires) };
}

// Shallow gutter stones follow the curb normals, including around the
// parking tapers. Leave full openings for the shared iron inlet castings.
export function stationGutter(run, mass, drains, inlets = []) {
  // Match the parking taper without covering the white stall ends.
  const width = z => Math.min(0.25, 0.16 + 0.04 * stationBay(z));
  for (let i = 1; i < run.length; i++) {
    const a = run[i - 1], b = run[i];
    const [x, z] = a(0), [u, v] = b(0);
    const length = Math.hypot(u - x, v - z);
    if (length < 0.04) continue;
    const point = (t, d) => {
      const [ax, az] = a(-d), [bx, bz] = b(-d);
      return [ax + (bx - ax) * t, az + (bz - az) * t];
    };
    const inlet = length > 1.4 && inlets.some(k => k >= Math.min(z, v) && k < Math.max(z, v));
    const stone = (l, r, left, right) => {
      // Sample the sloping edge again after cutting the end joints.
      // This keeps the top bevel parallel to the splay on short stones.
      const edge = t => left + (right - left) * (t - l) / (r - l);
      const slab = (gap, bevel) => {
        const lo = l + gap / length, hi = r - gap / length;
        return [point(lo, edge(lo) - bevel), point(hi, edge(hi) - bevel),
          point(hi, bevel), point(lo, bevel)];
      };
      mass.loft(slab(0.004, 0), slab(0.012, 0.009), 0, 0.012, FRONTAGE.roofs[3], { cap: true });
    };
    if (inlet) {
      // Splay both end stones out to the mitred frame. A narrow
      // course closes the gap between the frame and the curb.
      drains.push([...point(0.5, 0.413), Math.atan2(z - v, u - x)]);
      const cut = 0.565 / length;
      stone(0, 0.5 - cut, width(z), 0.737);
      stone(0.5 - cut, 0.5 + cut, 0.086, 0.086);
      stone(0.5 + cut, 1, 0.737, width(v));
    } else stone(0, 1, width(z), width(v));
  }
}
