import * as THREE from 'three';
import { casting } from './parts.js';

// Half the width of the fan where it bears on the ring beam.
const headWidth = 1.85;
// Seat both edges of the tangential head inside the continuous ring.
const headDepth = 0.49;
function blade(side, radius, bearing, slope) {
  const { root, tip, inner, outer, bottom, top, halfWidth } = bearing;
  const vertices = [], uv = [], colors = [], triangles = [];
  // Each head bears inside its own half-panel. Use the chord, not
  // the radial distance, so both edges seat on the same circle.
  const headAngle = Math.asin(tip / inner);
  const headZ = inner * Math.cos(headAngle);
  // The sunlit fan runs straight from half of the shared pin to the
  // full bearing. Set out the two end cuts in their own planes, then
  // rule between them. The inner edges meet at the pin.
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
  const head = cut(halfWidth, headDepth, 0.06, 0.06, (u, v) =>
    [side * tip + u * cos + v * sin, top, headZ + v * cos - u * sin - radius]);
  // The two slender webs spread from the pin into broad fan heads.
  // Pull the arrises in together before folding the rear corners so
  // the light face and the dark side both narrow below the shoulder.
  // https://www.stadiumjourney.com/stadiums/norfolk-scope-s868
  const stations = [[0, .61], [.018, .92], [.12, .98], [.26, 1.04], [.42, 1.01],
    [.59, 1.07], [.73, 1.01], [.85, 1.04], [.95, .91], [.987, .73], [1, .51]];
  const loops = stations.map(([t]) => {
    const ring = pin.map((p, i) => p.map((v, j) => THREE.MathUtils.lerp(v, head[i][j], t)));
    const fold = 4 * t * (1 - t);
    const pinch = bearing.waist * fold / 4;
    for (let i = 0; i < ring.length; i++) {
      ring[i][0] += side * (i === 0 || i >= 5 ? pinch : -pinch);
    }
    const middle = ring[0].map((v, j) => (v + ring[1][j]) / 2);
    for (const [back, edge, front] of [[0, 7, 6], [1, 2, 3]]) {
      // Move along the actual ruled surfaces. The pin is inclined
      // and the head is skew in plan, so world offsets twist the web.
      ring[back] = ring[back].map((v, j) => THREE.MathUtils.lerp(v, middle[j], .56 * fold));
      const bevel = fold * (.23 + .64 * t);
      ring[edge] = ring[edge].map((v, j) => THREE.MathUtils.lerp(v, ring[front][j], bevel));
    }
    return ring;
  });
  // Keep the formwork continuous along each rake, with a hard normal
  // break between the wide face, chamfers and shaded returns.
  const exposure = [0.36, 0.48, 0.72, 1.02, 1.13, 1.08, 0.66, 0.48];
  for (let i = 0; i < pin.length; i++) {
    const j = (i + 1) % pin.length;
    let along = 0;
    for (let row = 0; row < loops.length; row++) {
      const ring = loops[row], a = ring[i], b = ring[j];
      const k = vertices.length / 3;
      vertices.push(...a, ...b);
      const value = stations[row][1];
      if (row) along += Math.hypot(...a.map((v, k) => v - loops[row - 1][i][k]));
      // Centre the boards on the rake. Both edges pick up cut boards
      // as the fan opens, with a different grain on the return faces.
      const half = Math.hypot(...a.map((v, k) => v - b[k])) / 6.4;
      const v = along / 6.4 + i * 0.23;
      uv.push(-half, v, half, v);
      const light = value * exposure[i];
      const blue = light * (0.99 + 0.2 * (1 - exposure[i]));
      const inner = i === 4 ? 0.88 : 1;
      // The exposed face is pale cement. Keep the warm formwork
      // visible on the returns that turn away from the sky.
      const face = i === 4 ? 1 : .35;
      const green = light * (1 + face * .04), cool = blue * (1 + face * .085);
      colors.push(light, green, cool, light * inner, green * inner, cool * inner);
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
  // The plaza side sweeps up into the split above a narrow waist.
  // Fold the wings in below the pin and keep a broad triangular
  // return on the gallery side, within the original stone pad.
  const knee = mirror([along(0, .41), [.76, 1.11, -3.12],
    [.85, 1.19, -2.83], [.78, 1.32, -1.82], [.61, 1.36, -1.61],
    [.57, 1.27, -.14], [.48, 1.27, -.03]]);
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
  // The split is about a quarter of the way up to the beam as
  // seen from the plaza. Offset the plate along the joint normal.
  const heel = [2.52, .98, 1.22, 0, -2.42, .92, .055];
  const neck = heel.slice();
  const rise = 0.036;
  neck[0] += rise;
  neck[4] -= heel[5] * rise;
  const stone = [shoe(heel)];
  const joints = [casting([heel, neck], neck[6])];
  // Centre the two seats at the quarter points. Leave
  // visible soffit between the heads over each entrance.
  // Share the pin and head dimensions with the gallery reflections.
  const bearing = { bottom: neck[0], top: soffit + 0.04, inner: seat, outer: radius + neck[4],
    root: neck[1] / 4, depth: neck[2] / 2, tip: seat * Math.sin(step / 4),
    halfWidth: headWidth, bevel: neck[6], waist: .52, step };
  // The rakes run straight into the beam, without separate capitals.
  // Sink their open end cuts into the horizontal bed of the beam.
  for (const side of [-1, 1]) stone.push(blade(side, radius, bearing, neck[5]));
  return { stone, joints, bearing };
}

// A complete curved unit with a projecting drip, a battered face and
// returns into the joint. Bend a straight extrusion around the drum.
export function rimPanel(radius, beam, lip, soffit, rim, support) {
  const h = rim - soffit;
  // The section in Segal & Adriaenssens, fig. 13, has a narrow
  // horizontal bearing and a long inclined face below the gutter.
  // Return to the drum behind the shoe instead of spanning the
  // entire overhang with a horizontal soffit.
  const edge = lip - radius;
  const seat = beam - radius;
  // The inclined gutter face runs nearly to the bearing. Keep only
  // a short drip below it so the rim reads as a single flared band.
  const outline = [[0, .04], [seat - 1.68, .04], [seat - 1.56, -.22],
    [seat + .06, -.22], [seat + .13, -.15], [seat + .13, .21],
    [seat + .21, .27], [seat + .29, .27], [seat + .34, .22],
    [seat + .45, .22], [seat + .51, .28], [edge - .69, .65],
    [edge - .53, .75], [edge - .16, h - .23], [edge, h - .10],
    [edge - .29, h - .10], [edge - .53, .86], [edge - .69, .77],
    [seat - .13, h - .59], [0, .67]];
  const face = new THREE.Shape(outline.map(([r, y]) => new THREE.Vector2(r, y)));
  const length = (lip - 0.3) * support.step / 2 - 0.025;
  // Project the width at the bearing onto the larger extrusion circle.
  const shoulder = (support.halfWidth + .08) * (lip - .3) / support.inner;
  const g = new THREE.ExtrudeGeometry(face, { depth: length, steps: 10, bevelEnabled: false });
  const { position, normal, uv } = g.attributes;
  const tone = [];
  for (let i = 0; i < position.count; i++) {
    const r = radius + position.getX(i), y = position.getY(i);
    const u = position.getZ(i) - length / 2;
    const a = -u / (lip - 0.3);
    const sin = Math.sin(a), cos = Math.cos(a);
    position.setXYZ(i, r * sin, soffit + y, r * cos);
    const radial = normal.getX(i), along = normal.getZ(i);
    normal.setXYZ(i, radial * sin - along * cos, normal.getY(i), radial * cos + along * sin);
    // Contact darkens the soffit only above the fan, leaving the
    // vertical concrete between the heads lit across the whole bay.
    const arc = Math.abs(u);
    const contact = 1 - THREE.MathUtils.smoothstep(arc, shoulder, shoulder + 0.69);
    const rise = THREE.MathUtils.smoothstep(y, 0.1, h - 0.18);
    // Keep the underside cool and the drip in shadow all the way
    // around the drum. The exposed fascia takes the afternoon light.
    const drip = r > beam + .15 && r < beam + .34 && y < .28;
    const bearing = r < beam + .14 && y < .33;
    const light = Math.abs(along) > .9 ? .42
      : bearing ? (radial > .9 ? .96 : .54) - .24 * contact
        : drip ? .29 : normal.getY(i) < -.9 ? .63 : (.88 + .18 * rise) * (1 - .17 * contact * (1 - rise));
    uv.setXY(i, u / 4, (y + r - radius) / 8);
    tone.push(light, light, light * (1 - 0.06 * rise));
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(tone, 3));
  return g;
}

// Each fork and half-bay is a separate pour. Vary the exposed cement
// across the boards and down the rake, keeping the shared mould intact.
export function arenaPour(mould, bay) {
  const piece = mould.clone();
  const { position, color } = piece.attributes;
  const batch = .95 + .065 * Math.sin(bay * 4.27);
  for (let i = 0; i < color.count; i++) {
    const x = position.getX(i), y = position.getY(i);
    const board = Math.sin(5.6 * x + bay * 7.2 + .32 * y);
    const mottling = Math.cos(2.3 * y - 1.7 * x + bay);
    const tone = batch + .075 * board + .054 * mottling;
    color.setXYZ(i, color.getX(i) * tone, color.getY(i) * tone, color.getZ(i) * tone);
  }
  return piece;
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
