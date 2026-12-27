import * as THREE from 'three';
import { KINDS, ROUNDING, axles } from '../Kinds.js';
import { flip, merge, tint } from './Parts.js';
import { wagonPlatePocket } from './Specials.js';

/**
 * Rounds a kind's flat-sided parts: the corners pull in towards the nose and tail (rounded in plan),
 * the sides tuck in at the sill and the shoulder, and the greenhouse leans in towards the roof.
 * Applied the same way to body, glass, trim and lights so everything stays on the skin.
 * (How far and by how much is ROUNDING, in Kinds.js: the paint's shut lines are laid out by it.)
 */
export function deform(geo, k) {
  const p = geo.attributes.position;
  const half = k.L / 2;
  const normals = geo.attributes.normal;
  const normal = new THREE.Vector3();
  const rz = k.bus ? 0.45 : ROUNDING.reach, pz = k.bus ? 0.05 : ROUNDING.tuck;
  const belt = k.belt, top = k.H;
  const axlesZ = k.van || k.bus ? null : axles(k);
  const stamp = new THREE.Vector3();
  const lean = k.bus ? 0.025 : k.van || k.lights==='pillar' ? 0.08 : 0.14;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), z = p.getZ(i);
    const e = Math.min(1, Math.max(0, (Math.abs(z) - (half - rz)) / rz));
    let s = 1 - pz * e * e;
    if (y > belt) s *= 1 - lean * Math.min(1, (y - belt) / (top - belt));
    else {
      const u = Math.min(1, Math.max(0, (y - k.clr) / (belt - k.clr)));
      s *= 1 - 0.04 * (2 * u - 1) ** 4;
    }
    let dy = 0, dz = 0;
    if (axlesZ) {
      panelStamp(stamp, y, z, k, axlesZ);
      s += stamp.x;
      dy = stamp.y;
      dz = stamp.z;
    }
    const x = p.getX(i), side = x / (k.W / 2);
    // A curved bumper sweeps back at the corners. Bend the lights and trim
    // with the same profile and rotate their surface normals for reflections.
    const sweep = k.bus ? 0 : ROUNDING.sweep * Math.sign(z) * e * e;
    p.setXYZ(i, x * s, y, z - sweep * side * side);
    normal.fromBufferAttribute(normals, i);
    normal.x = (normal.x + normal.z * 2 * sweep * side / (k.W / 2)) / s;
    if (y > belt && y < top) normal.y += normal.x * x * lean / (top - belt);
    normal.y -= normal.x * x * dy;
    normal.z -= normal.x * x * dz;
    normal.normalize();
    normals.setXYZ(i, normal.x, normal.y, normal.z);
  }
  p.needsUpdate = true;
  geo.computeBoundingSphere();
  return geo;
}

// Loft a continuous metal skin from bumper to bumper. The bottom edge rises
// over the wheels. Each section rolls from the side stamping into the hood or deck.
//
// `cabin` says what is under the greenhouse. Without it the skin is closed over at the window
// sills, a painted deck that only an opaque pane can sit on. With it, that deck is the cabin's
// own lining (`cabin.tone`), not paint, and goes to `trim`; and between `cabin.front` and
// `cabin.rear` it is sunk into a well down to `cabin.floor`, with the doors' linings for its
// walls. The strip of the bonnet at the foot of the screen goes with it, as the dark scuttle the
// wipers park on. None of it is a triangle more than the closed skin was.
export function passengerBody(k, trim, { sections = 120, pocket = true, cabin = null } = {}) {
  const [front, rear] = axles(k);
  const half = k.L / 2;
  const cowl = half - k.cowl;
  const deck = half - k.deckZ;
  const deckLength = deck + half;
  const profile = new THREE.SplineCurve([
    [-half, k.deck - 0.14], [-half + deckLength*0.27, k.deck],
    [deck, k.deck + 0.008], [deck + 0.45, k.belt], [cowl, k.belt],
    [cowl + k.cowl*0.28, k.nose + (k.belt-k.nose)*0.67],
    [half - 0.33, k.nose+0.05], [half-0.13,k.nose+0.005], [half,k.nose-0.09],
  ].map(([z,y]) => new THREE.Vector2(z,y)));
  const points = [], indices = [], lining = [], scuttle = [];
  const columns = 19;
  const fitted = cabin && k !== KINDS.curbWagon; // (the curb wagon's well is its own, below)
  const scuttleReach = Math.max(0.085, profile.getLength() / sections); // one section of it at least
  let behind = -half;
  for (let i = 0; i <= sections; i++) {
    const station = profile.getPointAt(i / sections), z=station.x;
    const top=k.pickup && z<deck ? k.deck : station.y;
    const dz = Math.min(Math.abs(z-front), Math.abs(z-rear));
    const arch = k.r + 0.05;
    const bottom = dz < arch ? k.r + Math.sqrt(arch*arch - dz*dz) : k.clr;
    const rise = top - bottom;
    const roll = Math.min(0.065, rise * 0.2);
    const corners = [[0.85,bottom], [0.955,bottom+0.025], [0.992,bottom+rise*0.21],
      [1,bottom+rise*0.5], [1,bottom+rise*0.75], [0.99,top-roll],
      [0.96,top-roll*0.48], [0.90,top-0.01], [0.65,top+0.01]];
    if (dz < arch) {
      // Over a wheel the panel comes down square to the opening and turns under in a short
      // flange, so the arch has an edge where the sill has a roll.
      corners[0] = [0.9, bottom];
      corners[1] = [0.978, bottom + 0.005];
      corners[2] = [0.998, bottom + Math.min(rise * 0.21, 0.04)];
    }
    // Lower only the inner part of the pickup bed, preserving the rails and
    // a closed tailgate at the rear. The cab starts at the deck station.
    let centerY=top+.02;
    if(k.pickup && z<deck){
      const recess=THREE.MathUtils.smoothstep(z,-half+.10,-half+.19)
        *(1-THREE.MathUtils.smoothstep(z,deck-.14,deck-.045));
      const bedY=THREE.MathUtils.lerp(centerY,.81,recess);
      corners[7]=[.93,top-.004];
      corners[8]=[.86,bedY];
      centerY=bedY;
    }
    if (k === KINDS.curbWagon) {
      // Keep the outer sills at belt height, with a well between them
      // below the seats seen through the clear front panes in IMG_0212.
      const opening=THREE.MathUtils.smoothstep(z,deck+.08,deck+.22)
        *(1-THREE.MathUtils.smoothstep(z,cowl-.25,cowl-.09));
      corners[8]=[.85,THREE.MathUtils.lerp(corners[8][1],.42,opening)];
      centerY=THREE.MathUtils.lerp(centerY,.42,opening);
    }
    if (fitted && z > deck && z < cowl) {
      // Under the glass the deck's inner edge stands just inside the door, and where there is a
      // well the floor drops away from it: a short ramp under the dashboard, another behind the
      // last seat.
      const open = cabin.floor == null ? 0 : THREE.MathUtils.smoothstep(z, cabin.rear, cabin.rear + 0.12)
        * (1 - THREE.MathUtils.smoothstep(z, cabin.front - 0.12, cabin.front));
      corners[8] = [0.855, THREE.MathUtils.lerp(corners[8][1], cabin.floor ?? 0, open)];
      centerY = THREE.MathUtils.lerp(centerY, cabin.floor ?? 0, open);
    }
    const ring = [...corners.map(([x,y])=>[-x,y]), [0,centerY], ...corners.slice().reverse()];
    for (const [x,y] of ring) points.push(x*k.W/2, y, z);
    const from = behind;
    behind = z;
    if (i === 0) continue;
    const middle = (from + z) / 2;
    for (let j = 0; j < columns-1; j++) {
      const a = (i-1)*columns+j, b = a+columns;
      // Between the door tops (the four middle strips), the skin under the glass is the cabin's.
      const inside = fitted && j >= 7 && j <= 10;
      // (Behind, only sections that are wholly under the back glass: no lining shows on the boot.)
      const to = !inside ? indices : from > deck - 0.004 && middle < cowl ? lining
        : middle >= cowl && middle < cowl + scuttleReach ? scuttle : indices;
      to.push(a,b,a+1,b,b+1,a+1);
    }
  }
  // Normals are worked out for the whole skin before it is sorted, so the paint's light runs
  // unbroken to the edge of the lining.
  const whole = new THREE.BufferGeometry();
  whole.setAttribute('position', new THREE.Float32BufferAttribute(points,3));
  whole.setIndex([...indices, ...lining, ...scuttle]);
  whole.computeVertexNormals();
  const sheet = (faces) => {
    const part = new THREE.BufferGeometry();
    part.setAttribute('position', whole.attributes.position);
    part.setAttribute('normal', whole.attributes.normal);
    part.setIndex(faces);
    return part.toNonIndexed();
  };
  const skin = sheet(indices);
  if (lining.length) trim.push(tint(sheet(lining), cabin.tone));
  if (scuttle.length) trim.push(tint(sheet(scuttle), '#16181a'));
  // Grid the end faces too: their centers and corners lie at different depths
  // after the bumper sweep, so a single triangulated polygon cuts across the lamps.
  const caps = [];
  for (const i of [0, sections]) {
    const ring = j => new THREE.Vector3().fromArray(points, 3*(i*columns+j));
    const rows = [], faces = [];
    const edge = ring(6);
    const across = [6,7,8,9,10,11,12].map(j => ring(j).x / Math.abs(edge.x));
    for (let row = 0; row <= 6; row++) {
      const left = ring(row);
      for (const [j, u] of across.entries()) {
        const top = ring(6+j);
        rows.push(-left.x*u, left.y+(top.y-edge.y)*(row/6)**3, left.z);
        if (!i && pocket && k===KINDS.curbWagon && row>=3 && row<=4 && (j===3 || j===4)) continue;
        if (row && j) {
          const b = row*across.length+j, a = b-across.length;
          faces.push(a-1,a,b,a-1,b,b-1);
        }
      }
    }
    if (!i && pocket && k===KINDS.curbWagon) {
      const boundary=[[2,2],[3,2],[4,2],[4,3],[4,4],[3,4],[2,4],[2,3]].map(([row,col])=>{
        const at=3*(row*across.length+col);return rows.slice(at,at+3);
      });
      wagonPlatePocket(boundary,caps,trim,-half);
    }
    const cap = new THREE.BufferGeometry();
    cap.setAttribute('position', new THREE.Float32BufferAttribute(rows,3));
    cap.setIndex(faces);
    cap.computeVertexNormals();
    if (!i) flip(cap);
    const normals = cap.attributes.normal;
    for (let j = 0; j < normals.count; j++) {
      const u = across[j % across.length];
      const v = Math.floor(j / across.length) / 6;
      const n = new THREE.Vector3(u**5 * 0.88, 0.75*v**4 - 0.28*(1-v)**4, i ? 1 : -1).normalize();
      normals.setXYZ(j,n.x,n.y,n.z);
    }
    caps.push(cap);
  }
  return merge([skin,...caps]);
}

// Die-stamped doors tuck under their shoulder, with extra fullness at each wheel.
// The derivatives keep reflected mullions continuous across the panel.
export function panelStamp(out, y, z, k, [front, rear]) {
  const height = k.belt - k.clr;
  const h = (y - k.clr) / height;
  const bell = t => Math.exp(-t*t);
  const shoulder = 0.041 * bell((h - 0.78) / 0.21);
  const lower = -0.025 * bell((h - 0.28) / 0.28);
  const arch = 0.042 * bell((h - 0.62) / 0.44);
  const frontFlare = arch * bell((z - front) / 0.50);
  const rearFlare = arch * bell((z - rear) / 0.50);
  const flares = frontFlare + rearFlare;
  out.set(shoulder + lower + flares,
    -2 / height * (shoulder*(h-0.78)/0.21**2 + lower*(h-0.28)/0.28**2 + flares*(h-0.62)/0.44**2),
    -2 / 0.50**2 * (frontFlare*(z-front) + rearFlare*(z-rear)));
}
