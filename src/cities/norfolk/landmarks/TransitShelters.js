import * as THREE from 'three';
import { FRONTAGE as t, castStone } from '../materials.js';
import { strips } from '../plan.js';
import { around, face } from './StreetFront.js';
import { STREET } from './Podium.js';
import { Parts } from './parts.js';
import { tube } from './NauticusSteel.js';
import { hallPost, platformBays, platformFittings, postOffset, shelterOffset } from './TransitPlatform.js';
import { streetShelterId } from '../TransitLayout.js';

// The architect's public project views show the silver panel grid wrapping
// over each lip and continuing across the underside. Keep the material in
// metres on the returns and the panel count integral on the curved faces.
// https://www.tmarchitects.com/projects/hrt-downtown-transit-station/
// Height fraction and horizontal projection of each fascia fold,
// from the lower drip to the turned-in cap.
// The lower drip folds back under the screen. The upper fold projects
// just beyond it to form the rolled edge of the roof.
const sill = [.105, .055], coping = [.904, .19];
const fascia = [[0, 0], [.06, .084], sill, coping, [.932, .224], [.983, .224], [1, .18]];

// The middle panels of each outer fascia screen an open steel web.
// Cut only the upright face between the two folds. The same half-panel
// stations drive the backing, diagonals and fine horizontal screen.
function screenedEdge(shell, g, bays, warp, side) {
  const { position, normal } = g.attributes;
  const first = Math.round(bays / 3), last = bays - first;
  const solid = [], index = g.index.array, screenRow = fascia.indexOf(sill);
  for (let j = 0; j < index.length; j += 3) {
    const a = index[j], b = index[j + 1], c = index[j + 2];
    if (normal.getZ(a) === -side) {
      const u = .5 + (position.getX(a) + position.getX(b) + position.getX(c)) / 3;
      const h = (position.getY(a) + position.getY(b) + position.getY(c)) / 3;
      const row = Math.floor((h + .5) * (fascia.length - 1));
      if (row === screenRow && u * bays > first && u * bays < last) continue;
    }
    solid.push(a, b, c);
  }
  g.setIndex(solid);

  const at = [], uv = [], color = [];
  const v = side > 0 ? 0 : 1;
  const section = (u, h, depth) => warp(u / bays, v,
    sill[0] + (coping[0] - sill[0]) * h, sill[1] + (coping[1] - sill[1]) * h - depth);
  const panel = (l, r, bottom, top, depth, tone, slope = 0) => {
    const tint = new THREE.Color(tone);
    const left = section(l, bottom, depth), right = section(r, bottom + slope, depth);
    const a = section(l, top, depth), b = section(r, top + slope, depth);
    const points = [left, a, b, left, b, right];
    for (const p of side > 0 ? points : points.reverse()) {
      at.push(...p);
      uv.push(.5, .5);
      color.push(tint.r, tint.g, tint.b);
    }
  };
  for (let j = first; j < last; j += .5) {
    panel(j, j + .5, -.016, 1.016, .21, t.windows[1]);
    const up = Number.isInteger(j);
    panel(j, j + .5, up ? 0 : .8, up ? .2 : 1, .12, t.silver, up ? .8 : -.8);
    panel(j, j + .036, 0, 1, .08, t.slate);
    for (let k = 0; k < 9; k++) panel(j, j + .5, k / 9, (k + .68) / 9, 0, t.silver);
  }
  for (let j = first; j <= last; j++) panel(j - .014, j + .014, 0, 1, -.016, t.lintel);
  const screen = new THREE.BufferGeometry();
  screen.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  screen.setAttribute('color', new THREE.Float32BufferAttribute(color, 3));
  screen.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  screen.computeVertexNormals();
  shell.add(screen);
}

// Aluminium strips follow the diagonals of the folded soffit. Sample
// the displaced half-panel vertices so the seams follow the arch and
// the kick at the post line, including the break at each diamond centre.
function soffitJoints(shell, grid) {
  const at = [], index = [];
  const seam = (a, b, c) => {
    const start = at.length / 3;
    const length = Math.hypot(c[0] - a[0], c[2] - a[2]);
    const dx = .012 * (c[2] - a[2]) / length, dz = .012 * (a[0] - c[0]) / length;
    for (const [x, y, z] of [a, b, c]) {
      at.push(x + dx, y - .016, z + dz, x - dx, y - .016, z - dz);
    }
    for (const i of [start, start + 2]) index.push(i, i + 2, i + 1, i + 1, i + 2, i + 3);
  };
  for (let j = 0; j < grid.length - 1; j += 2) {
    for (let k = 0; k < grid[j].length - 1; k += 2) {
      const mid = grid[j + 1][k + 1];
      seam(grid[j][k], mid, grid[j + 2][k + 2]);
      seam(grid[j][k + 2], mid, grid[j + 2][k]);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(at.length / 3 * 2).fill(.5), 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(at.length).fill(2.15), 3));
  g.setIndex(index);
  g.computeVertexNormals();
  shell.add(g);
}

function skin(shell, bays, rows, warp, finish, screenSide = 0) {
  const steel = finish === 'steel';
  const canopy = finish === 'folded' || finish === 'return';
  const enamel = finish === 'enamel';
  const folds = canopy ? fascia.length - 1 : 1;
  const g = new THREE.BoxGeometry(1, 1, 1, steel ? 1 : bays * 2, folds, steel ? 1 : rows * 2);
  if (screenSide) screenedEdge(shell, g, bays, warp, screenSide);
  const { position, normal, uv } = g.attributes;
  const colours = [];
  const joints = finish === 'folded' && Array.from({ length: 2 * bays + 1 }, () => []);
  for (let i = 0; i < position.count; i++) {
    const u = position.getX(i) + .5, v = position.getZ(i) + .5, h = position.getY(i) + .5;
    // Break the silver fascia at the drip and again at the cap. Use
    // the same profile around the curved ends and along both wings.
    const fold = canopy && fascia[Math.round(h * folds)];
    const lift = canopy ? fold[0] : h;
    const p = warp(u, v, lift, canopy ? fold[1] : 0);
    // Break the reflections at alternating panel corners. Leave the
    // perimeter untouched so the fascia and neighbouring bays still fit.
    if (canopy && !h && Math.round(2 * u * bays) % 2 && Math.round(2 * v * rows) % 2) {
      // The straight bays have diamond folds. Keep the much broader
      // return sheets nearly flat as they turn round the end columns.
      p[1] -= (finish === 'return' ? .009 : .021) * Math.sin(Math.PI * u * bays) * Math.sin(Math.PI * v * rows);
    }
    position.setXYZ(i, ...p);
    const vertical = Math.abs(normal.getY(i)) < .5;
    if (joints && normal.getY(i) < -.5) {
      joints[Math.round(u * 2 * bays)][Math.round(v * 2 * rows)] = p;
      // Turn the underside seams on the diagonal. Whole panel counts
      // bring the two folds back into register at every transverse rib.
      uv.setXY(i, u * bays + v * rows, u * bays - v * rows);
    } else uv.setXY(i, Math.abs(normal.getX(i)) > .5 ? v * rows : u * bays, vertical ? lift : v * rows);
    const light = vertical ? 1.04 : normal.getY(i) < 0 ? 1.26 : .94;
    if (steel) colours.push(.085, .103, .13);
    else if (enamel) {
      const value = vertical ? 1.46 : h ? 1.03 : 1.85;
      colours.push(value, value, value * 1.025);
    } else if (canopy && (vertical || !h)) {
      // Cooler reflected light under the vault and on the sloping rim.
      const bounce = vertical ? .96 + .46 * lift : 1.23;
      colours.push(.86 * bounce, bounce, 1.19 * bounce);
    } else colours.push(light, light, light);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  // Use separate face normals to keep the break at each fold.
  const sheets = canopy ? g.toNonIndexed() : g;
  sheets.computeVertexNormals();
  if (canopy) {
    const { normal, color } = sheets.attributes;
    for (let i = 0; i < normal.count; i++) {
      const ny = normal.getY(i);
      if (ny > .8) continue;
      // Dark reflected paving at the rolled underside, cooler sky on
      // the upright face. Keep the diagonal facets distinct in shade.
      const gain = ny < -.8 ? Math.max(.44, 1.03 + 4.6 * normal.getX(i) - 2.35 * normal.getZ(i))
        : 1.06 + .35 * normal.getX(i) + .32 * ny;
      color.setXYZ(i, color.getX(i) * gain, color.getY(i) * gain, color.getZ(i) * gain);
    }
  }
  shell.add(sheets);
  if (joints) soffitJoints(shell, joints);
}

// The recessed web and both flanges follow the same bend up to the
// bearing plate. Keep the anchors within a single stone cap.
function shelterLeg(mass, { rect, point, band }, center, leg, head, spring) {
  const plate = (x, w, d) => rect(x - w, x + w, center + d, center - d);
  mass.loft(plate(leg, .416, .414), plate(leg, .392, .39), .67, .737, t.slate, { cap: true });
  band(leg - .37, leg + .37, .737, .78, center + .37, t.windows[3], center - .37);
  for (const dx of [-.309, .309]) for (const d of [-.302, .302]) {
    const bolt = Array.from({ length: 6 }, (_, k) => {
      const a = k * Math.PI / 3;
      return point(leg + dx + .039 * Math.cos(a), center + d + .039 * Math.sin(a));
    });
    mass.block(bolt, { base: .78, top: .834, tone: t.silver, edges: false });
  }
  const knee = head - Math.sign(head - leg) * .19;
  const member = (x, w, side) => side ? plate(x + side * w, .032, .232) : plate(x, w, .111);
  for (const side of [-1, 0, 1]) {
    const bend = member(knee, .236, side);
    const tone = side ? t.slate : t.windows[2];
    mass.loft(member(leg, .195, side), bend, .78, spring, tone);
    mass.loft(bend, member(head, .565, side), spring, spring + .32, tone);
  }
  band(head - .62, head + .62, spring + .32, spring + .402, center + .269, t.slate, center - .269);
}

// Centre the lens on the underside of a tapered rib. Its incline
// combines the pitch of the roof with the changing depth of the rib.
function ribLight(mass, { rect }, root, center, side, reach, rake, low) {
  const slope = shelterPitch + shelterFall * rake + .19 / reach;
  const strip = (start, end, width, drop, thickness, tone) => {
    const cut = d => {
      const s = root + d * rake, z = center + side * d;
      return rect(s - width, s + width, z + thickness / slope, z - thickness / slope);
    };
    mass.loft(cut(start), cut(end), low + start * slope - drop, low + end * slope - drop,
      tone, { cap: true, soffit: true });
  };
  const end = Math.min(3.4, reach - .44);
  strip(.82, end, .119, .026, .036, t.slate);
  strip(.89, end - .07, .084, .073, .018, t.lintel);
}

// The precast seat rises from a recessed foot to a ridge under the
// steel. The joint faces share the same rake, including both end caps.
function shelterSeat({ axis, mass, block, shadow }, mid, center) {
  const { rect } = axis;
  const base = rect(mid - 4.4, mid + 4.4, center + .81, center - .81);
  block(base, .075, t.recess);
  shadow(mid, center, 8.8, 1.62);
  const pour = (l, r, inset, tone) => {
    const section = w => rect(l, r, center + w - inset, center - w + inset);
    const toe = section(.805), shoulder = section(.779), ridge = section(.473);
    mass.loft(section(.758), toe, .074, .123, t.windows[2]);
    mass.loft(toe, shoulder, .123, .391, tone);
    mass.loft(shoulder, ridge, .391, .652, tone);
    mass.loft(ridge, section(.45), .652, .67 - inset, t.silver, { cap: true });
  };
  pour(mid - 4.37, mid + 4.37, .014, t.windows[2]);
  for (let i = 0; i < 8; i++) {
    const a = mid - 4.4 + i * 1.1;
    pour(a + .008, a + 1.092, 0, t.silver);
  }
}

const shelterPitch = .166, shelterFall = .026;

// Perpendicular offsets from the valley to the two surveyed eaves.
// The north leaf reaches its widest point one station after the south.
// Split the roof at every change of bearing, but run the tapered steel
// ribs only at the main supports and the two cantilevered ends.
function streetShelter(ctx) {
  const { axis, mass, shell } = ctx;
  const { point, length } = axis;
  const mid = length / 2, center = shelterOffset;
  const roof = (s, d) => 3.97 + shelterFall * (s - mid) + shelterPitch * Math.abs(d);
  // Last value is the bearing on the spine. Splay the end ribs
  // towards the angled tips and land the lit pair over the legs.
  const sections = [[0, 1.7, .89, 0], [.95, 2.46, 3.81, 2.26], [3.75, 4.71, 5.04, 3.94],
    [4.97, 4.87, 5.57, mid - 3.86], [6.23, 5.04, 5.15, 6.23], [8.57, 4.85, 4.37, mid],
    [11.39, 4.62, 3.43, 11.39], [12.06, 4.35, 3.21, mid + 3.86],
    [16.05, 2.83, 1.26, 14.64], [length, 1.7, .58, length]];
  for (let j = 0; j < sections.length; j++) {
    const [s, north, south, root] = sections[j], next = sections[j + 1];
    for (const side of [-1, 1]) {
      const reach = side > 0 ? north : south;
      const fraction = v => side > 0 ? 1 - v : v;
      if (next) {
        const run = next[0] - s, change = next[side > 0 ? 1 : 2] - reach;
        const panels = Math.max(1, Math.round(run / 1.25));
        skin(shell, panels, 4, (u, v, h) => {
          const q = fraction(v), foot = root + (next[3] - root) * u;
          const x = foot + (s + run * u - foot) * q, d = side * q * (reach + change * u);
          const [px, pz] = point(x, center + d);
          return [px, roof(x, d) + .255 * h, pz];
        }, 'enamel');
        // Turn the pale edge down past the cut ends of the sheets.
        skin(shell, panels, 1, (u, v, h) => {
          const x = s + run * u, d = side * (reach + change * u - .046 + .094 * fraction(v));
          const [px, pz] = point(x, center + d);
          return [px, roof(x, d) - .057 + .341 * h, pz];
        }, 'enamel');
      }
      if (j === 2 || j === 4 || j === 6) continue;
      const rake = (s - root) / reach;
      const rib = (width, flange) => skin(shell, 1, 1, (u, v, h) => {
        const q = fraction(v), d = side * q * (reach - .066);
        const x = root + rake * Math.abs(d) + width * (u - .5);
        const [px, pz] = point(x, center + d);
        const low = roof(x, d) - .365 + .19 * q;
        return [px, flange ? low - .043 + .048 * h : low + h * (.39 - .19 * q), pz];
      }, 'steel');
      rib(.096, false);
      rib(.215, true);
      if (j === 3 || j === 7) ribLight(mass, axis, root, center, side, reach - .066, rake, roof(root, 0) - .408);
    }
  }
  // Collect the two enamel leaves in a metal valley. The upstands
  // follow the fall to the street and cover both cut sheet edges.
  for (const d of [0, -.176, .176]) {
    skin(shell, 1, 1, (u, v, h) => {
      const s = u * length, offset = d + (.5 - v) * (d ? .055 : .35);
      const [x, z] = point(s, center + offset);
      return [x, roof(s, 0) + .254 + (d ? .125 : .043) * h, z];
    }, d ? 'enamel' : 'steel');
  }
  // Recess the web from the flanges of the projecting spine.
  for (const [half, base, height] of [[.14, -.49, .47], [.237, -.542, .055], [.237, -.045, .067]]) {
    skin(shell, 1, 1, (u, v, h) => {
      const s = -.42 + (length + .84) * u;
      const [x, z] = point(s, center + half * (1 - 2 * v));
      return [x, roof(s, 0) + base + height * h, z];
    }, 'steel');
  }
  shelterSeat(ctx, mid, center);
  for (const side of [-1, 1]) {
    const leg = mid + side * 2.68, head = mid + side * 3.86;
    shelterLeg(mass, axis, center, leg, head, roof(head, 0) - .87);
  }
}

// Each return wraps the open wings into a single canopy. Blend the
// half ellipse into a straight cut at the rib, keeping the panel joints
// in register with the next bay. Flare the fascia out above the soffit.
const slot = 1.54, wing = 9.75, bow = 8.6;
// Two panels from the open slot to the column line, five more out to
// the boarding edge. The rounded ends meet the wings on this same cut.
function wingOffset(row) {
  return row <= 2 ? slot + (postOffset - slot) * row / 2 :
    postOffset + (slot + wing - postOffset) * (row - 2) / 5;
}

// The outer leaves deepen from the column line towards the kerb.
// Hold the surveyed roof envelope and turn the bottom edge back in
// under the fascia. The folds meet the columns at their original height.
function leafHeight(soffit, offset, h) {
  const reach = Math.max(0, (offset - postOffset) / (slot + wing - postOffset));
  return soffit + .43 * h - .21 * reach * (1 - h);
}

// Narrow aluminium joints pick up light across the shaded bows.
// Follow the same half-panel chords as the soffit. The uprights in
// the grid end one file short of the squeezed corners of the ellipse.
function returnJoints(shell, panels, surface) {
  const joint = (along, station) => {
    const n = along ? panels * 2 : 32;
    const strip = new THREE.PlaneGeometry(1, 1, n, 1);
    const { position, uv } = strip.attributes;
    for (let i = 0; i < position.count; i++) {
      const s = position.getX(i) + .5, d = position.getY(i) * .016;
      const u = along ? s : (station - d) / panels;
      const v = along ? (station + d) / 16 : s;
      const [x, y, z] = surface(u, v, 0, 0);
      position.setXYZ(i, x, y - .008, z);
      uv.setXY(i, .5, .5);
    }
    strip.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(position.count * 3).fill(2), 3));
    strip.computeVertexNormals();
    shell.add(strip);
  };
  for (let j = 2; j < 16; j += 2) joint(true, j);
  for (let j = 1; j < panels; j += 2) joint(false, j);
}

function endCanopy({ axis, shell, spans, center, height }, arrival) {
  const [a, b] = arrival ? spans.slice(0, 2) : spans.slice(-2);
  const panels = Math.round((b - a) / 1.6);
  const nose = (u, q, h, lip) => {
    const t = arrival ? 1 - u : u;
    // Turn the bevel with the ellipse. A constant longitudinal
    // projection leaves a wide dark shelf at the flanks of the bow.
    const cos = Math.sqrt(Math.max(0, 1 - q * q));
    const setback = bow * (1 - cos) + (.18 - lip) * cos;
    const s = a + (b - a) * u + (arrival ? t : -t) * setback;
    const offset = (slot + wing) * Math.abs(q);
    const flare = lip * ((1 - t) * Math.max(0, (offset - slot) / wing) + t * Math.abs(q));
    const d = center(s) + (slot + wing) * q + Math.sign(q) * flare;
    const [x, z] = axis.point(s, d);
    // Carry the full fascia depth around the bow, easing the lower
    // fold back to the wing section by the first bearing.
    const roll = .185 * t * t * (1 - Math.abs(q)) * (1 - h);
    return [x, leafHeight(height(s, d), offset, h) - roll, z];
  };
  const surface = (u, v, h, lip) => {
    // At the tip use equal angles so the outside panels roll smoothly
    // round the corners. At the join use the vault's two regular grids.
    const row = 8 - 16 * v;
    const line = Math.abs(row) <= 1 ? row * slot : Math.sign(row) * wingOffset(Math.abs(row) - 1);
    const t = arrival ? 1 - u : u;
    const q = line / (slot + wing);
    // Leave the first course square against the vault and start
    // fanning the sheets before the turn at the last pair of posts.
    return nose(u, q + t * t * (3 - 2 * t) * (Math.sin(row * Math.PI / 16) - q), h, lip);
  };
  skin(shell, panels, 16, surface, 'return');
  returnJoints(shell, panels, surface);
}

// The head follows the coping while the sill follows the wing below.
// Keep the posts vertical and share both heights at every panel joint.
function monitorLights({ mass, glass }, f, count, profile) {
  const { point, length, band } = f;
  const [x, z] = point(0), [dx, dz] = point(0, 1);
  const nx = dx - x, nz = dz - z;
  const pitch = length / count;
  const joints = Array.from({ length: count + 1 }, (_, j) => profile(j / count));
  const slate = new THREE.Color(t.slate), silver = new THREE.Color(t.silver);
  const low = new THREE.Color(t.tires), high = new THREE.Color(t.officeGlass[1]);
  for (let j = 0; j < count; j++) {
    const [sill, head] = joints[j], [nextSill, nextHead] = joints[j + 1];
    // Slope the two edges independently, including the narrow rebates
    // on either side of each pane. The face normal stays horizontal.
    const strip = (batch, d, inset, edges, colour, upper = colour) => {
      const end = u => {
        const [px, pz] = point((j + u) * pitch, d);
        const [base, cap] = edges(sill + (nextSill - sill) * u, head + (nextHead - head) * u);
        return [[px, base, pz, nx, 0, nz, colour], [px, cap, pz, nx, 0, nz, upper]];
      };
      const [left, leftTop] = end(inset / pitch), [right, rightTop] = end(1 - inset / pitch);
      for (const vertex of [left, rightTop, right, left, leftTop, rightTop]) batch._corner(...vertex);
    };
    strip(mass, 0, 0, (s, h) => [s - .18, h + .065], slate);
    strip(glass, .024, .05, (s, h) => [s + .064, h - .06], low, high);
    strip(mass, .032, 0, s => [s - .04, s + .046], silver);
    strip(mass, .032, 0, (_, h) => [h - .042, h + .012], silver);
    const l = j * pitch;
    band(l - .036, l + .036, sill - .012, head + .006, .068, t.silver, -.035);
  }
}

// The roof over the waiting hall is level. The silver apron beneath
// it climbs and dips independently, giving the high glass much more
// depth at the supports than at the crown of each vault.
function clerestory(ctx) {
  const { axis, mass, shell, spans, center, height } = ctx;
  // Keep the ridge below the canopy batch ceiling (6.75 m above grade).
  const end = spans[3], radius = 4.42, cap = 6.66;
  const at = (s, d) => axis.point(s, center(s) + d);
  const arc = Array.from({ length: 13 }, (_, i) => {
    const theta = Math.PI * i / 12;
    return [tangent - 4.3 * Math.sin(theta), -radius * Math.cos(theta)];
  });
  // Split the straight runs at the bearings so the sill follows the
  // same arch stations as the aluminium wings. Close the east face
  // across the slot just before the open-air boarding bays.
  const sides = spans.slice(1, 4);
  const rim = [...sides.slice().reverse().map(s => [s, -radius]), ...arc,
    ...sides.map(s => [s, radius]), [end, -radius]];
  for (let i = 1; i < rim.length; i++) {
    const [a, d] = rim[i - 1], [b, e] = rim[i];
    const f = face(mass, at(a, d), at(b, e));
    const n = Math.max(1, Math.round(f.length / 1.6));
    monitorLights(ctx, f, n, u => {
      const s = a + (b - a) * u;
      return [height(s, center(s) + d + (e - d) * u) + .43, cap - .16];
    });
    // The coping shades the upper gasket. Turn it across the end of
    // the slot as well as round the bow, clear of the glass stops.
    f.band(-.015, f.length + .015, cap - .19, cap - .118, .112, t.slate, .035);
    f.band(-.021, f.length + .021, cap - .118, cap + .032, .146, t.silver, -.04);
  }
  const half = arc.slice(0, 7).reverse();
  const rows = [[half[0][0], .035], ...half.slice(1).map(([s, d]) => [s, .09 - d]),
    [end - 3.2, radius + .09], [end, radius + .09]];
  for (let j = 1; j < rows.length; j++) {
    const [a, width] = rows[j - 1], [b, span] = rows[j];
    skin(shell, Math.max(1, Math.round((b - a) / 1.6)), 6, (u, v, h) => {
      // A shallow fall from the centre ridge to the level coping.
      const s = a + (b - a) * u, reach = width + (span - width) * u;
      const d = reach * (1 - 2 * v), [x, z] = at(s, d);
      const rise = .075 * Math.min((reach - Math.abs(d)) / (radius + .09), (end - s) / 3.2);
      return [x, cap - .16 * (1 - h) + h * rise, z];
    });
  }
}

// Beyond the waiting room the silver girders deepen at the bearings.
// Trace the same arch as the roof panels, returning the lower flange
// to the cross ties at the two ends of each open span.
function openSlot({ axis, shell, center, height }, a, b, panels, ties) {
  const { point, band } = axis;
  const bottom = u => -.075 - .145 * (2 * u - 1) ** 2;
  for (const side of [-1, 1]) {
    const strip = (width, low, high) => skin(shell, panels, 1, (u, v, h) => {
      const s = a + u * (b - a), d = center(s) + side * slot;
      const [x, z] = point(s, d - side * .072 + (.5 - v) * width);
      return [x, height(s, d) + (h ? high(u) : low(u)), z];
    });
    strip(.192, bottom, () => .43);
    strip(.254, u => bottom(u) - .045, u => bottom(u) + .016);
    strip(.246, () => .408, () => .462);
    // Pick out the web stiffeners at the panel joints. Keep them on
    // the exposed side of the girder, below the upper flange.
    for (let j = 1; j < panels; j++) {
      const u = j / panels, s = a + u * (b - a), d = center(s) + side * slot;
      const y = height(s, d), inner = d - side * .18;
      band(s - .026, s + .026, y + bottom(u) + .012, y + .412, inner + .022, t.silver, inner - .022);
    }
  }

  // The intermediate ties sit high in the opening. Fold the bottom
  // edge under the web and seat both ends on short bearing plates.
  for (const u of [1 / 3, 2 / 3]) {
    const s = a + (b - a) * u, c = center(s), y = height(s, c);
    const reach = slot - .16;
    ties.push({ s, d: c, base: y + .042 });
    band(s - .074, s + .074, y + .081, y + .341, c + reach, t.silver, c - reach);
    band(s - .096, s + .096, y + .042, y + .081, c + reach, t.windows[3], c - reach);
    for (const side of [-1, 1]) {
      const d = c + side * (reach - .019);
      band(s - .136, s + .136, y + .01, y + .374, d + .032, t.slate, d - .032);
    }
  }
}

function vaults(ctx) {
  const ties = [];
  const { axis, mass, shell, spans, center, height } = ctx;
  const { point, band } = axis;
  for (let i = 2; i < spans.length - 1; i++) {
    const a = spans[i - 1], b = spans[i];
    const panels = Math.round((b - a) / 1.6);
    // Keep the fold on the column line as the outer panels sweep
    // towards the berth and back within the bay.
    for (const side of [-1, 1]) {
      skin(shell, panels, 7, (u, v, h, lip) => {
        const row = 7 * (side > 0 ? 1 - v : v);
        const s = a + (b - a) * u;
        const sweep = .82 * Math.sin(2 * Math.PI * u);
        const offset = wingOffset(row);
        const d = center(s) + side * (offset + lip * (offset - slot) / wing)
          + sweep * Math.max(0, (row - 2) / 5);
        const [x, z] = point(s, d);
        return [x, leafHeight(height(s, d), offset, h), z];
      }, 'folded', side);
    }
    // The roof monitor gives the waiting hall a band of high glass.
    // Beyond the hall the same slot opens to the sky between the wings.
    if (i > 3) openSlot(ctx, a, b, panels, ties);
    else {
      const lights = 11;
      skin(shell, lights, 2, (u, v, h) => {
        const s = a + u * (b - a), d = center(s) + slot * (1 - 2 * v);
        const [x, z] = point(s, d);
        return [x, height(s, d) + .35 * h, z];
      });
    }
  }
  // Carry the low ties out to the bearings in the open bays. The
  // flanges taper into the columns and stop short of the uplights.
  for (const s of spans.slice(1, -1)) {
    const c = center(s);
    band(s - .13, s + .13, 4.31, 4.64, c + 1.6, t.silver, c - 1.6);
    if (s < spans[3]) continue;
    for (const side of [-1, 1]) {
      const bearing = c + side * postOffset;
      const seat = c + side * (slot - .1);
      const plate = end => axis.rect(s - .076, s + .076, Math.max(end, bearing), Math.min(end, bearing));
      mass.loft(plate(bearing - side * .38), plate(seat), 4.13, 4.31, t.silver, { soffit: true });
      band(s - .076, s + .076, 4.31, 4.54, Math.max(seat, bearing), t.silver, Math.min(seat, bearing));
      const flange = d => axis.rect(s - .123, s + .123, d + .23, d - .23);
      mass.loft(flange(bearing - side * .19), flange(seat), 4.104, 4.284, t.windows[3], { cap: true, soffit: true });
      band(s - .155, s + .155, 4.284, 4.34, seat + .16, t.slate, seat - .16);
    }
  }
  return ties;
}

const hallRadius = 4.52, tangent = 6.5;

// Vary the reflected sky by bay as the glass turns round the hall.
// The slim waist rail sits proud of a single pane below the transom.
const hallSky = [t.sky, t.officeGlass[2], t.sky, t.silver];
const hallBase = [t.patina, t.lancet, t.windows[2], t.patina];
function hallLight(pane, bay, head, entry = false) {
  const k = bay % 4;
  pane(2.65, head - .03, hallSky[k], t.lancet);
  if (!entry) pane(.14, 2.56, hallBase[k], hallSky[k]);
}

// Split each chord of the rounded entrance into two lights. Set the
// centre joint out by the sagitta of the curve, keeping the glazing,
// spandrel and rails on the same fold within the wall clearance.
function arrivalBay(mass, glass, shell, f, ceiling, head, bay) {
  const half = f.length / 2;
  const rise = hallRadius - Math.sqrt(hallRadius * hallRadius - half * half);
  const at = (u, d) => f.point(f.length * u, d + rise * (1 - Math.abs(2 * u - 1)));
  skin(shell, 2, 1, (u, v, h) => {
    const [x, z] = at(u, .166 - .31 * v - .063 * h);
    return [x, head + h * (ceiling(u) - head + .13), z];
  }, 'enamel');
  for (const u of [0, .5]) {
    // Offset from the chord so both halves share an exact mitre.
    const v = u + .5;
    const trim = (base, top, front, back, tone) => mass.block(
      [at(u, front), at(v, front), at(v, back), at(u, back)],
      { base, top, tone, edges: false, soffit: true });
    const pane = (bottom, top, lo, hi) =>
      glass.panel(at(u, .049), at(v, .049), bottom, top, lo, 0, hi);
    // The silver skirt stands clear of the blue transom glass.
    // Wrap its lower shadow line around each half of the entrance.
    trim(head - .105, head + .02, .151, -.04, t.lancet);
    trim(head - .012, head + .05, .183, .031, t.silver);
    hallLight(pane, 2 * bay + 2 * u, head);
    trim(0, .115, .088, -.17, t.slate);
    trim(.115, .14, .099, -.17, t.silver);
    trim(1.11, 1.18, .098, -.02, t.slate);
    trim(1.162, 1.188, .114, .098, t.silver);
    trim(2.56, 2.65, .121, -.02, t.slate);
    trim(2.614, 2.65, .142, .11, t.silver);
  }
  f.band(half - .031, half + .031, .14, head, rise + .122, t.slate, rise - .02);
  f.band(half - .019, half + .019, .14, head, rise + .137, t.paint[4], rise + .118);
  f.band(-.042, .042, .14, head, .124, t.slate, -.02);
  f.band(-.027, .027, .14, head, .141, t.studioPaint[0], .12);
  // Recessed round downlight beneath the leading edge of the canopy.
  const rim = r => Array.from({ length: 12 }, (_, j) => {
    const a = j * Math.PI / 6;
    return f.point(half + r * Math.cos(a), .47 - r * Math.sin(a));
  });
  const y = ceiling(.5);
  mass.loft(rim(.11), rim(.14), y - .09, y + .09, t.silver, { soffit: true });
  mass.loft(rim(.078), rim(.088), y - .107, y - .09, t.lintel, { soffit: true });
}

// The waiting hall pulls stand clear of the waist rails. Turn the
// round stock back onto stepped bosses on the narrow meeting stiles.
function hallPull(mass, point, mid, side) {
  const mount = mid + side * .05, grip = point(mid + side * .147, .225);
  const foot = d => point(mount, d);
  tube(mass, grip, .886, grip, 1.446, .019, t.silver, .019, 10);
  for (const y of [.921, 1.411]) {
    tube(mass, foot(.117), y, foot(.131), y, .037, t.slate);
    tube(mass, foot(.131), y, foot(.148), y, .033, t.silver, .024);
    tube(mass, foot(.136), y, grip, y, .016, t.windows[3]);
  }
}

// Hinge leaves step forward from the door face to the projecting
// jamb. Keep the barrels behind the outer edge of the sensor hood.
function hallHinges(mass, { band, point }, jamb, side) {
  const joint = jamb - side * .096;
  const pin = point(joint, .211), leaf = joint - side * .033;
  const lug = joint + side * .027;
  for (const y of [.337, 1.312, 2.211]) {
    band(leaf - .034, leaf + .034, y, y + .12, .134, t.windows[3], .117);
    band(joint - .012, joint + .012, y + .039, y + .081, .214, t.slate, .128);
    for (const h of [y, y + .084]) {
      band(lug - .029, lug + .029, h, h + .036, .213, t.windows[3], .164);
    }
    tube(mass, pin, y - .005, pin, y + .125, .014, t.silver);
    tube(mass, pin, y + .039, pin, y + .081, .017, t.slate, .017, 6);
  }
}

// The paired doors sit one glazing pocket behind the platform wall.
// Keep the silver header in line with the transom and tuck the threshold
// inside the jambs, short of the adjacent canopy posts.
function hallEntrance(mass, glass, f, left, pitch) {
  const { band, point, rect, panel } = f;
  const mid = left + pitch, right = left + 2 * pitch;
  // Split the saddle on the door seam. Its ribbed nose pitches out
  // towards the platform, short of the grates on the end elevation.
  for (const [l, r] of [[left + .091, mid - .003], [mid + .003, right - .091]]) {
    const threshold = d => rect(l, r, d, 0);
    mass.loft(threshold(.251), threshold(.209), 0, .025, t.windows[3], { cap: true });
    for (const d of [.133, .159, .185]) band(l, r, .025, .028, d + .012, t.silver, d);
  }
  band(left + .09, right - .09, .025, .038, .113, t.tires);
  band(mid - .009, mid + .009, .038, 2.413, .093, t.tires, .02);
  for (const x of [left, right]) {
    band(x - .09, x + .09, 0, 2.56, .188, t.slate);
    band(x - .068, x + .068, 0, 2.56, .199, t.silver, .141);
    band(x - .076, x + .076, 0, .206, .205, t.windows[3], .136);
  }
  band(left - .09, right + .09, 2.413, 2.56, .192, t.slate);
  // Two removable covers share a recessed rail. A folded drip cap
  // overlaps their ends and shelters the angled sensor below the joint.
  band(left - .09, right + .09, 2.443, 2.65, .226, t.slate, .17);
  for (const [l, r] of [[left - .068, mid - .005], [mid + .005, right + .068]]) {
    mass.loft(rect(l, r, .229, .202), rect(l, r, .254, .202), 2.443, 2.469, t.windows[3], { soffit: true });
    band(l, r, 2.469, 2.611, .254, t.silver, .211);
  }
  const drip = d => rect(left - .09, right + .09, d, .188);
  mass.loft(drip(.279), drip(.237), 2.622, 2.65, t.silver, { cap: true, soffit: true });
  const hood = (r, d) => rect(mid - r, mid + r, d, .25);
  mass.loft(hood(.118, .267), hood(.157, .293), 2.465, 2.553, t.tires, { soffit: true });
  for (const u of [mid - .054, mid + .054]) {
    tube(mass, point(u, .273), 2.519, point(u, .289), 2.514, .028, t.windows[2], .021, 10);
  }
  mass.loft(hood(.17, .301), hood(.155, .288), 2.553, 2.584, t.slate, { cap: true, soffit: true });

  for (const side of [-1, 1]) {
    const l = side < 0 ? left + .103 : mid + .009;
    const r = side < 0 ? mid - .009 : right - .103;
    // Carry a single reflection up each leaf, with a narrow dark
    // gasket separating the glass from the brushed metal stops.
    panel(l, r, .028, 2.413, t.tires, .032);
    glass.panel(point(l + .102), point(r - .102), .226, 2.304, t.windows[2], .059, t.sky);
    for (const x of [l, r - .082]) band(x, x + .082, .028, 2.413, .117, t.silver, .018);
    band(l + .082, r - .082, 2.324, 2.413, .117, t.silver, .018);
    band(l + .082, r - .082, .028, .205, .117, t.silver, .018);
    // Keep the glazing continuous behind the two-part waist rail.
    // Fold the upper edge of the kick plate back under the glass stop.
    band(l + .082, r - .082, 1.11, 1.18, .108, t.slate, .059);
    band(l + .082, r - .082, 1.162, 1.188, .123, t.silver, .103);
    band(l + .01, r - .01, .047, .165, .13, t.windows[3], .117);
    const lip = d => rect(l + .01, r - .01, d, .112);
    mass.loft(lip(.13), lip(.117), .165, .18, t.silver);
    band(l + .015, r - .015, .041, .051, .132, t.slate, .117);
    hallPull(mass, point, mid, side);
    hallHinges(mass, f, side < 0 ? left : right, side);
  }
}

// Three removable grates in one flush channel outside the end doors.
// The silver rails and short ties stay below the threshold bevel.
function thresholdDrain(mass, { rect }, left, pitch) {
  const width = (pitch * 2 - .14) / 3;
  const strip = (a, b, d, w, y, tone) => {
    const rim = rect(a, b, d + w, d);
    mass.loft(rim, rim, .004, y, tone, { cap: true });
  };
  const start = left + .07;
  strip(start, start + width * 3, .28, .184, .009, t.tires);
  for (let i = 0; i < 3; i++) {
    const l = start + width * i + .006, r = l + width - .012;
    for (let j = 0; j < 5; j++) strip(l, r, .28 + j * .042, .016, .017, t.silver);
    for (let j = 0; j <= 6; j++) {
      const x = l + (r - l - .018) * j / 6;
      strip(x, x + .018, .28, .184, .015, t.slate);
    }
  }
}

// Infill only the western waiting room. Its rounded end sits well inside
// the boarding edge, leaving a continuous route around the glazed wall.
function waitingRoom({ axis, mass, shell, glass, center, height, hallEnd: end, block, shadows }) {
  const wall = [[2.2, 0], [2.7, 2.23], [4.25, 3.91], [tangent, hallRadius],
    [end - 1.4, hallRadius], [end, 3.12], [end, -3.12], [end - 1.4, -hallRadius],
    [tangent, -hallRadius], [4.25, -3.91], [2.7, -2.23]];
  const ring = wall.map(([s, d]) => axis.point(s, center(s) + d));
  const head = 3.95;
  block(ring, head, t.recess);
  around(mass, ring, (f, i) => {
    const { length, point, band } = f;
    const [a, l] = wall[i], [b, r] = wall[(i + 1) % wall.length];
    const ceiling = u => {
      const s = a + u * (b - a);
      return height(s, center(s) + l + u * (r - l));
    };
    const [x, z] = point(length / 2), [u, v] = point(0);
    shadows.pad(x, STREET, z, length, .24, Math.atan2(v - z, x - u), 1.18, .6);
    if (a <= tangent && b <= tangent) {
      arrivalBay(mass, glass, shell, f, ceiling, head, i);
      if (a < tangent) {
        // Bisect the corner so the lamp points out across the crossing.
        const prev = ring.at(i - 1), next = ring[(i + 1) % ring.length];
        hallPost(mass, face(mass, ring[i], [u + next[0] - prev[0], v + next[1] - prev[1]]), ceiling(0));
      } else band(-.05, .05, 0, ceiling(0), .165, t.slate);
      return;
    }
    const n = Math.max(1, Math.round(length / 1.56)), pitch = length / n;
    // Return the silver head panels over a continuous shaded reveal.
    // Set the top of each panel into the actual vault, including the
    // short canted walls at the end of the hall.
    skin(shell, n, 1, (s, d, h) => {
      const [px, pz] = point(s * length, .215 - .33 * d - .105 * h);
      return [px, head + .068 + h * (ceiling(s) - head + .062), pz];
    }, 'enamel');
    band(0, length, head - .03, head + .07, .128, t.tires);
    band(0, length, head + .064, head + .101, .229, t.silver, .11);
    const doors = n > 8 ? [4, n - 6] : i === 5 ? [1] : [];
    for (let j = 0; j < n; j++) {
      const left = j * pitch, right = left + pitch;
      const first = doors.includes(j), entry = first || doors.includes(j - 1);
      const jamb = entry || doors.includes(j - 2);
      const pane = (lo, hi, base, top) =>
        glass.panel(point(left + .04), point(right - .04), lo, hi, base, .12, top);
      hallLight(pane, j + i, head, entry);
      // Stop the curtain wall mullions at the door head so the two
      // meeting stiles have a clear recess below the centre light.
      const post = j % 4 === 0, foot = jamb ? 2.65 : 0;
      const depth = post ? .225 : .17;
      band(left - .05, left + .05, foot, head, depth, post ? t.lancet : t.slate);
      if (post) {
        band(left - .031, left + .031, Math.max(foot, .16), head, depth + .017, t.silver, depth);
        band(left + .05, left + .115, Math.max(foot, .16), head, .145, t.studioPaint[0]);
      }
      if (first) {
        hallEntrance(mass, glass, f, left, pitch);
        if (i === 5) thresholdDrain(mass, f, left, pitch);
      }
      if (entry) continue;
      // A stepped lower lip casts shade along the transom rail.
      band(left + .04, right - .04, 2.51, 2.565, .154, t.windows[2], .115);
      band(left, right, 0, .14, .16, t.slate);
      band(left, right, 1.11, 1.18, .17, t.slate);
      band(left, right, 1.162, 1.188, .185, t.silver, .17);
    }
    band(0, length, 2.56, 2.65, .19, t.slate);
    band(0, length, 2.615, 2.65, .208, t.silver, .19);
    band(0, length, head - .05, head, .2, t.slate);
  });
}

export function transitCenter(mass, { id, ring }, glass, shadows, colliders, shell) {
  const kiosk = id === streetShelterId;
  const axis = kiosk ? face(mass, ring[1], ring[6]) : face(mass, ring[32], ring[16]);
  const [x0, z0] = axis.point(0), [x1, z1] = axis.point(1);
  const block = (foot, top, tone) => {
    mass.block(foot, { top, tone, edges: false });
    colliders.push(...strips(foot, { step: .4 }));
  };
  const shadow = (s, d, w, depth) => {
    const [x, z] = axis.point(s, d);
    shadows.pad(x, STREET, z, w, depth, Math.atan2(z0 - z1, x1 - x0), .64, .59);
  };
  const ctx = { axis, mass, shell, glass, block, shadow, shadows, colliders };
  if (kiosk) {
    // Put the street shelter next to the west end of the vaults. A view
    // across both can then skip the eastern spans seen only by the sun.
    const panels = new Parts();
    streetShelter({ ...ctx, shell: panels });
    shell.list.unshift(...panels.list);
    return null;
  } else {
    const group = new THREE.Group();
    group.name = 'Transit island';
    group.position.y = STREET;
    const { spans, center, hallEnd } = platformBays(axis, ring);
    const height = (s, d) => {
      const offset = Math.abs(d - center(s));
      const out = Math.max(0, offset - slot) / wing;
      // At the valley the soffit falls to the post, then kicks up
      // towards the curb. Ease the fold away at the arch crown.
      const inner = Math.min(1, out * wing / (postOffset - slot));
      const outer = Math.max(0, offset - postOffset) / (slot + wing - postOffset);
      const spring = 4.53 - .19 * inner + .89 * outer;
      if (s <= spans[1] || s >= spans.at(-2)) {
        const arrival = s <= spans[1];
        const rib = arrival ? spans[1] : spans.at(-2);
        const end = arrival ? spans[0] : spans.at(-1);
        const q = Math.min(1, offset / (slot + wing));
        const run = Math.abs(end - rib) - bow * (1 - Math.sqrt(1 - q * q));
        const u = Math.max(0, 1 - Math.abs(s - rib) / run);
        // Crown the centre of the return and dip the soffit towards
        // the two standards before it kicks back up at the curb.
        const nose = 5.36 + .34 * (1 - q * q);
        return nose + (spring - nose) * u * u;
      }
      const i = spans.findIndex(end => end >= s);
      const u = (s - spans[i - 1]) / (spans[i] - spans[i - 1]);
      const crown = 5.29 + .95 * out;
      // Ease the outside edge into the next saddle while retaining
      // the sharper bearing over the posts and the open slot's arch.
      const arch = 4 * u * (1 - u);
      const curve = arch + outer * (Math.sin(Math.PI * u) ** 2 - arch);
      return spring + (crown - spring) * curve;
    };
    const stone = new Parts();
    const stationPlan = { ...ctx, group, spans, center, height, stone, hallEnd };
    endCanopy(stationPlan, true);
    endCanopy(stationPlan, false);
    clerestory(stationPlan);
    const ties = vaults(stationPlan);
    waitingRoom(stationPlan);
    platformFittings(stationPlan, ring, ties);
    group.add(stone.mesh(castStone(), 'Transit platform precast bases'));
    return group;
  }
}
