import * as THREE from 'three';
import { casting } from './parts.js';

// Half the width of the fan where it bears on the ring beam.
const headWidth = 1.91;
function blade(side, radius, bearing, slope) {
  const { root, tip, inner, outer, bottom, top, halfWidth } = bearing;
  const vertices = [], uv = [], colors = [], triangles = [];
  // Each head bears inside its own half-panel. Use the chord, not
  // the radial distance, so both edges seat on the same circle.
  const headAngle = Math.asin(tip / inner);
  const headZ = inner * Math.cos(headAngle);
  // The sunlit fan runs straight from half of the shared pin to the
  // full bearing. Set out the two end cuts in their own planes, then
  // rule between them. Only the folded web on the glass side deepens.
  const cut = (w, d, bevel, inside, project) => {
    const profile = [[inside - w, -d], [w - bevel, -d],
      [w, bevel - d], [w, d - bevel], [w - bevel, d],
      [inside - w, d], [-w, d - inside], [-w, inside - d]];
    return profile.map(([u, v]) => project(side * u, v));
  };
  const pin = cut(root, bearing.depth, bearing.bevel, 0, (u, v) =>
    [side * root + u, bottom + slope * v, outer + v - radius]);
  const angle = side * headAngle;
  const cos = Math.cos(angle), sin = Math.sin(angle);
  const head = cut(halfWidth, 0.69, 0.094, 0.085, (u, v) =>
    [side * tip + u * cos + v * sin, top, headZ + v * cos - u * sin - radius]);
  const section = (t, fold) => {
    const ring = pin.map((p, i) => p.map((v, j) => THREE.MathUtils.lerp(v, head[i][j], t)));
    // Gather the back face into a narrow keel underneath the fan.
    // The two edges at the centre of the V start on the same line.
    const centre = side * THREE.MathUtils.lerp(root, tip, t);
    for (const i of [0, 1]) {
      ring[i][0] += (centre - ring[i][0]) * 0.76 * fold;
      ring[i][2] -= 1.08 * fold;
    }
    // The two broad cheeks pitch down to the keel. Leave a narrow
    // straight return along the sunlit face all the way to the seat.
    for (const i of [2, 7]) {
      const target = ring[i === 2 ? 3 : 6];
      ring[i][2] = THREE.MathUtils.lerp(ring[i][2], target[2] - 0.24, fold);
      ring[i][1] = THREE.MathUtils.lerp(ring[i][1], target[1] - 0.19, fold);
    }
    return ring;
  };
  // Fraction along the rake, depth of fold, exposure under the eave.
  const stations = [[0, 0, 0.62], [0.018, 0.09, 0.97], [0.15, 0.61, 1.04],
    [0.42, 0.97, 1.13], [0.68, 1, 1.14], [0.85, 0.85, 1.08],
    [0.95, 0.58, 0.93], [0.987, 0.24, 0.61], [1, 0, 0.36]];
  const loops = stations.map(([t, fold]) => section(t, fold));
  // Keep the formwork continuous along each rake, with a hard normal
  // break between the wide face, chamfers and shaded returns.
  const exposure = [0.36, 0.56, 0.87, 0.98, 1, 0.92, 0.72, 0.48];
  for (let i = 0; i < pin.length; i++) {
    const j = (i + 1) % pin.length;
    const along = Math.hypot(...pin[i].map((v, k) => head[i][k] - v)) / 8;
    for (let row = 0; row < loops.length; row++) {
      const ring = loops[row], a = ring[i], b = ring[j];
      const k = vertices.length / 3;
      vertices.push(...a, ...b);
      const [t, , value] = stations[row];
      const span = Math.hypot(...a.map((v, k) => v - b[k])) / 8;
      // Lay the boards from the inner arris so their grooves run
      // straight up the widening face instead of fanning at the pin.
      uv.push(0, along * t, span * 2, along * t);
      const light = value * exposure[i];
      const blue = light * (0.98 + 0.2 * (1 - exposure[i]));
      colors.push(light, light, blue, light, light, blue);
      if (!row) continue;
      // The inner chamfers vanish at the common pin.
      const taper = row === 1 && (i === 5 || i === 7);
      if (side > 0) {
        triangles.push(k - 2, k, k + 1);
        if (!taper) triangles.push(k - 2, k + 1, k - 1);
      } else {
        triangles.push(k - 2, k + 1, k);
        if (!taper) triangles.push(k - 2, k - 1, k + 1);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setIndex(triangles);
  g.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g.toNonIndexed();
}

// One half in plan, from the gallery out to the plaza.
const foot = [[0.57, -3.42], [1.24, -2.96], [1.32, -2.62],
  [1.32, -0.57], [0.82, -0.44], [0.74, 1.43], [0.61, 1.55]];
const mirror = half => [...half, ...half.slice().reverse().map(([x, ...rest]) => [-x, ...rest])];
const pad = mirror(foot);

// The inclined bearing spreads into a central ramp and two shorter
// wings. Match each crease to a point on the pin so the stepped toe
// and the back of the shoe are a single closed skirt.
function shoe(pin) {
  const [y, width, depth, , z, slope, bevel] = pin;
  const w = width / 2, d = depth / 2;
  const head = [[w - bevel, -d], [w, bevel - d], [w, 0],
    [w, d * 0.56], [w, d * 0.8], [w, d - bevel], [w - bevel, d]];
  const neck = mirror(head).map(([x, v]) => [x, y + slope * v, z + v]);
  const level = (h, scale) => pad.map(([x, v]) => [x * scale, h, (v + 1) * scale - 1]);
  const vertices = [], uv = [], colors = [];
  // A low continuous kicker under a long forward ramp. Step the
  // footprint in on both sides of that ramp and carry the two
  // short wings back to the vertical heel on the gallery side.
  const toe = level(0.32, 1);
  const along = (i, t) => toe[i].map((v, k) => THREE.MathUtils.lerp(v, neck[i][k], t));
  const knee = mirror([[0.58, 1.19, -3.16], [0.92, 1.27, -2.83],
    [1.01, 1.35, -2.55], [0.98, 1.18, -1.32], [0.71, 1.24, -1.16],
    along(5, 0.46), along(6, 0.46)]);
  const courses = [[level(0, 0.975), 0.27], [level(0.055, 1), 0.54],
    [toe, 0.79], [toe, 1.04], [knee, 1.02], [neck, 0.78]];
  for (let i = 0; i < pad.length; i++) {
    const j = (i + 1) % pad.length;
    let run = 0;
    for (let k = 1; k < courses.length; k++) {
      const [lo, low] = courses[k - 1], [hi, high] = courses[k];
      if (lo === hi) continue; // change of finish at the plinth
      const span = ring => Math.hypot(ring[i][0] - ring[j][0], ring[i][2] - ring[j][2]) / 8;
      const base = span(lo), top = span(hi);
      const end = run + Math.hypot(...lo[i].map((v, axis) => v - hi[i][axis])) / 8;
      vertices.push(...lo[i], ...hi[i], ...hi[j], ...lo[i], ...hi[j], ...lo[j]);
      uv.push(0, run, 0, end, 2 * top, end, 0, run, 2 * top, end, 2 * base, run);
      const face = Math.min(i, pad.length - 2 - i);
      const light = i === pad.length - 1 ? 0.54 : face === 3 ? 0.68 : face === 4 ? 0.84 : 1;
      for (const t of [low, high, high, low, high, low]) {
        const k = t * light;
        colors.push(k, k, k * (0.96 + 0.12 * (1 - light)));
      }
      run = end;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}

export function buttress(radius, seat, soffit, step) {
  // The pin sits above the splayed knee. Offset the upper plate
  // along the joint normal, keeping the toe on its original pad.
  const heel = [2.05, 1.16, 1.54, 0, -1.88, 0.88, 0.055];
  const neck = heel.slice();
  const rise = 0.06;
  neck[0] += rise;
  neck[4] -= heel[5] * rise;
  const stone = [shoe(heel)];
  const joints = [casting([heel, neck], neck[6])];
  // Centre the two seats at the quarter points. Leave
  // visible soffit between the heads over each entrance.
  // Share the pin and head dimensions with the gallery reflections.
  const bearing = { bottom: neck[0], top: soffit + 0.04, inner: seat, outer: radius + neck[4],
    root: neck[1] / 4, depth: neck[2] / 2, tip: seat * Math.sin(step / 4),
    halfWidth: headWidth, bevel: neck[6], waist: 0, step };
  for (const side of [-1, 1]) {
    stone.push(blade(side, radius, bearing, neck[5]));
  }
  return { stone, joints, bearing };
}

// A complete curved unit with a projecting drip, a battered face and
// returns into the joint. Bend a straight extrusion around the drum.
export function rimPanel(radius, beam, lip, soffit, rim, span) {
  const h = rim - soffit;
  // The section in Segal & Adriaenssens, fig. 13, has a narrow
  // horizontal bearing and a long inclined face below the gutter.
  // Return to the drum behind the shoe instead of spanning the
  // entire overhang with a horizontal soffit.
  const edge = lip - radius;
  const seat = beam - radius;
  // A narrow ledge over each fork gives way to a broad, outward
  // leaning fascia. Roll its lower edge back over the shadow break
  // and leave room behind the upper edge for the collector lining.
  const outline = [[0, 0.055], [seat - 1.46, 0.055], [seat - 1.41, 0],
    [seat + 0.05, 0], [seat + 0.13, 0.075], [seat + 0.13, 0.15],
    [seat + .21, .15], [seat + .26, .11],
    [edge - .54, h - 1.08], [edge - .46, h - .99],
    [edge - .34, h - .99], [edge - .29, h - 1.035],
    [edge - .21, h - 1.035], [edge - .16, h - .97],
    [edge - .04, h - .22], [edge, h - .15], [edge, h - .10],
    [edge - .35, h - .10], [edge - .83, h - .96],
    [seat - 0.28, h - 0.96], [0, 0.67]];
  const face = new THREE.Shape(outline.map(([r, y]) => new THREE.Vector2(r, y)));
  const length = (lip - 0.3) * span - 0.025;
  const g = new THREE.ExtrudeGeometry(face, { depth: length, steps: 10, bevelEnabled: false });
  const { position, normal, uv } = g.attributes;
  const tone = [];
  for (let i = 0; i < position.count; i++) {
    const r = radius + position.getX(i), y = position.getY(i);
    const u = position.getZ(i) - length / 2;
    const a = -u / (lip - 0.3);
    const sin = Math.sin(a), cos = Math.cos(a);
    // A level edge runs right across the Vs. Rotate the original
    // extrusion normals with the face to keep the drip edge sharp.
    position.setXYZ(i, r * sin, soffit + y, r * cos);
    const radial = normal.getX(i), along = normal.getZ(i);
    normal.setXYZ(i, radial * sin - along * cos, normal.getY(i), radial * cos + along * sin);
    const contact = 1 - THREE.MathUtils.smoothstep(Math.abs(u), headWidth, headWidth + 0.69);
    const rise = THREE.MathUtils.smoothstep(y, 0.1, h - 0.18);
    // The rim projects over the inclined bank. Keep the underside
    // in shade all the way around, including above the fork heads.
    const fascia = radial > .96 && r > lip - .26;
    const light = Math.abs(along) > .9 ? .42 : fascia ? .86 + .33 * rise
      : y < .04 ? .65 - .38 * contact
        : normal.getY(i) < -.9 ? .32 : (.73 + .24 * rise) * (1 - .32 * contact * (1 - rise));
    uv.setXY(i, u / 4, (y + r - radius) / 8);
    tone.push(light, light, light * (1 - 0.06 * rise));
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(tone, 3));
  return g;
}

// A flush perimeter of sawn stone under each shoe. The shadow caulk
// follows the clipped corners and meets the brick at plaza level.
export function padStone({ apron, joints }, x, z, turn, shadows) {
  // Keep the contact shade tight to the splayed toe.
  const edge = d => pad.map(([u, v]) =>
    [u + Math.sign(u) * d, v + 0.95 + (v + 0.95) * d / 2]);
  shadows.patch(x, 0, z, turn, [[edge(-0.1), 0], [edge(-0.035), 0.81],
    [edge(0.09), 0.48], [edge(0.42), 0]], 0.004);
  shadows.pad(x, 0, z, 1.64, 3.95, turn, 1.65, 0.4);
  const c = Math.cos(turn), s = Math.sin(turn);
  const at = ([u, v]) => [x + c * u + s * v, z - s * u + c * v];
  // Extend the point of the paving to the inner chord of the plaza
  // band. It has six straight stones per bay, with a joint on axis.
  const nose = u => 0.95 + 1.84 - u * Math.tan(Math.PI / 144);
  const rim = [[0.68, -2.76], [1.51, -2.17], [1.63, -1.72],
    [1.63, 0.59], [1.11, 0.76], [1.03, 2.51], [0.79, nose(0.79)]];
  const outline = mirror(rim);
  outline.splice(rim.length, 0, [0, nose(0)]);
  const stones = outline.map(at);
  apron.shape(stones);
  joints.ribbon([...stones, stones[0]], 0.024, false);
  // A narrow mitred border surrounds the cut flags. Carry the cuts
  // from the creases of the splayed shoe to the inside of the border.
  const cuts = [[0.62, -2.62], [1.38, -2.09], [1.48, -1.7],
    [1.48, 0.48], [0.98, 0.64], [0.89, 2.44], [0.71, 2.63]];
  const border = mirror(cuts).map(at);
  joints.ribbon([...border, border[0]], 0.018, false);
  const seal = edge(0.026).map(at);
  joints.ribbon([...seal, seal[0]], 0.035, false);
  for (const side of [-1, 1]) {
    for (const [i, [u, v]] of cuts.entries()) {
      const [a, b] = foot[i];
      joints.ribbon([at([side * a, b + 0.95]), at([side * u, v])], 0.016, false);
    }
  }
}
