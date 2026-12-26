import * as THREE from 'three';
import { beam, turned } from './WaterfrontFixtures.js';

// Howard photo estimates in metres. Keep the projecting wings above the
// sidewalk, with their arcade supports behind the existing walking boundary.
const arcade = 7.35;
const terrace = 16.76;

let aggregate;
function facadeStone(solid) {
  if (!aggregate) {
    aggregate = new THREE.TextureLoader().load(new URL('./textures/pier-29-cast-concrete.webp',import.meta.url).href);
    aggregate.colorSpace = THREE.SRGBColorSpace;
    aggregate.wrapS = aggregate.wrapT = THREE.RepeatWrapping;
    aggregate.repeat.set(.24,.36);
  }
  const stone = solid('#e8e3d6');
  stone.map = aggregate;
  stone.userData.wallTiling = true;
  return stone;
}

// SurfaceBatch stores street-relative heights in metres. Use those directly
// so the soffit shading and pier joints stay independent of texture scale.
function shadeArcade(material, fragment) {
  material.customProgramCacheKey = () => fragment;
  material.onBeforeCompile = shader => {
    const height = 'varying float arcadeHeight;\n';
    shader.vertexShader = height + shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\narcadeHeight = position.y;');
    shader.fragmentShader = height + shader.fragmentShader.replace('#include <opaque_fragment>',
      fragment + '\n#include <opaque_fragment>');
  };
}

export function rinconPodium(batch, footprint, walls, solid, materials, roof, otherFace) {
  // Join the two shoulders across the mapped canopy and omit the near-collinear
  // split in the Steuart wing. The canopy has its own pitched surface below.
  const ring = footprint.filter(([x, z], i) => {
    if (x > -40.1 && z > -41 && z < -28) return false;
    if (x < -38 || z > -58) return true;
    const [a, b] = footprint[(i + footprint.length - 1) % footprint.length];
    const [c, d] = footprint[(i + 1) % footprint.length];
    return Math.abs((x - a) * (d - b) - (z - b) * (c - a)) > .05 * Math.hypot(c - a, d - b);
  });
  // Recess the two end wings only. Keep one edge per tier for each bay.
  const setBack = limit => ring.map(([x, z]) => [x > -39.5 ? limit : x, z]);
  const base = walls(batch, setBack(-40.08));
  const upperRing = setBack(-40.42);
  const upper = walls(batch, upperRing);
  const stone = facadeStone(solid);
  // Pale honed panels pick up the sky on the shaded side of Howard.
  stone.emissiveMap=stone.map;
  stone.emissive.set('#77746a');
  stone.userData.wallBasis=[1,1];
  const sash = materials.glass.clone();
  sash.color.set('#152129');
  sash.reflectivity = .07;
  const { trim, dark, frame, joint, glass, blueGlass, travertineShade } = materials;
  const office = sash.clone(), shop = glass.clone();
  office.color.set('#14222c');
  office.reflectivity = .11;
  shop.color.set('#21413f');
  shop.reflectivity = .15;
  shop.emissive.set('#122b2a');
  // The covered windows pick up less light towards the head. Keep
  // the reflections continuous through the corner and behind the piers.
  shadeArcade(shop, `
    outgoingLight *= mix(vec3(.46,.65,.65), vec3(.19,.23,.28), smoothstep(.74,3.36,arcadeHeight));
  `);
  const pierStone = stone.clone();
  shadeArcade(pierStone, `
    float h = arcadeHeight;
    float joint = abs(fract(h / 1.05 + .5) - .5);
    float width = max(.002,fwidth(h));
    float cut = (1.-smoothstep(.012,.018+width,joint))*(1.-smoothstep(.025,.12,width));
    outgoingLight *= (.41+.59*smoothstep(.0,.42,h))*(1.-.57*smoothstep(4.5,7.36,h))*(1.-.58*cut);
  `);
  const m = { trim, dark, frame, joint, glass, blueGlass, travertineShade, stone, sash, office, shop, pierStone };
  const faces = walls(batch, ring);
  // The clockwise outline turns from Spear onto Howard here.
  const corner = faces.findIndex(w => w.tz < -.99 && w.origin[0] > -42 && w.origin[1] > 8);
  const spearEnd = corner < 0 ? -1 : (corner + faces.length - 1) % faces.length;
  for (const [i, w] of faces.entries()) {
    const [x, z] = w.origin;
    // Include the first return at either end so the setbacks wrap the corners.
    if (Math.max(x, x + w.tx * w.length) < -42) {
      otherFace(w);
    } else if (i === spearEnd || i === corner) {
      const spear = i === spearEnd;
      cornerArcade(base[i], m, spear);
      cornerRibbon(w, m, arcade, 12.44, spear);
      cornerRibbon(w, m, 12.44, terrace, spear);
    } else if (w.tz < -.99 && z > -34 && z + w.tz * w.length < -34) {
      entry(w, m, roof);
    } else if (w.length < 1.6) {
      // The two short returns belong to the arch, including its joint spacing.
      coursed(w, m, 0, w.length, 0, roof, -.85, 0, 14);
    } else {
      arcadeBays(base[i], m);
      ribbon(w, m, arcade, 12.44);
      ribbon(w, m, 12.44, terrace);
      ribbon(upper[i], m, terrace, roof);
    }
  }
  batch.floor(materials.travertineShade, ring, arcade - .01);
  batch.floor(materials.trim, ring, terrace - .01);
  if (corner < 0) batch.floor(m.trim, upperRing, roof);
  else cornerRoof(batch, walls, upper, corner, m, roof);
}

// The Spear photograph shows the upper wing set back behind two
// continuous corner ribbons. Recess the top floor along Howard, turning
// back before the tower. Setbacks and bay widths are photo estimates.
function cornerRoof(batch, walls, upper, corner, m, roof) {
  const outline = upper.map(w => w.origin);
  const [x, z] = outline[corner];
  // Follow the slight skew of the two street faces. Only the two shortened
  // walls and the two new returns need rebuilding above the terrace.
  outline.splice(corner, 1, [x-4.64, z-.21], [x-4.12, -5.74], [x, -5.6]);
  const faces = walls(batch, outline);
  for (let offset = -1; offset <= 2; offset++) {
    const w = faces[(corner + offset + faces.length) % faces.length];
    if (offset === 1) ribbon(w, m, terrace, roof);
    else cornerRibbon(w, m, terrace, roof, offset === -1);
  }
  batch.floor(m.trim, outline, roof);
}

// The windows meet in a slim metal corner, with solid inserts between
// groups of lights on the short side. The horizontal joints wrap the
// spandrel, including the underside of the projecting sill.
function cornerRibbon(w, m, bottom, top, spear) {
  // A vertical bank of smoked glass separates the projecting corner
  // from the wing leading back to the arch in the Howard street view.
  const link = !spear && bottom < terrace;
  const L = link ? w.length-6.2 : w.length;
  if (link) {
    w.panel(m.office, L, w.length, bottom, top, -.39);
    w.box(m.dark, L, w.length, bottom, bottom+.46, -.40, -.31);
    for (let i = 0; i <= 4; i++) {
      const u = L+(w.length-L)*i/4;
      w.box(m.frame, u-.036, u+.036, bottom, top, -.41, -.26);
    }
    w.box(m.dark, L, w.length, top-.11, top, -.40, -.27);
    w.box(m.stone, w.length-.17, w.length, bottom, top, -.41, 0);
  }
  const sill = top-2.57, head = top-.47, depth = .24;
  coursed(w, m, 0, L, bottom, sill, -.62, 0, 3);
  w.box(m.trim, 0, L, sill-.06, sill+.05, -.35, .048);
  w.box(m.stone, 0, L, head, top, -.58, 0);
  w.box(m.dark, 0, L, head-.08, head, -.32, -.018);
  const lo = sill+.05, hi = head-.08;
  const a = spear ? .85 : depth, b = spear ? L-depth : L-.72;
  // The two inset window planes intersect one reveal depth from the end.
  if (spear) w.box(m.stone, 0, a, lo, hi, -.38, 0);
  else w.box(m.stone, b, L, lo, hi, -.42, 0);
  const count = Math.round((b-a)/1.44);
  for (let j = 0; j < count; j++) {
    const left = a+(b-a)*j/count, right = a+(b-a)*(j+1)/count;
    if (spear ? j === 3 : j === 1 || j === 3) {
      coursed(w, m, left, right, lo, hi, -.35, 0, 3);
    } else {
      w.panel(m.office, left, right, lo, hi, -depth);
      w.box(m.trim, left-.032, left+.032, lo, hi, -depth-.03, -depth+.062);
    }
  }
  w.box(m.trim, b-.035, b+.035, lo, hi, -depth-.03, -depth+.062);
}

// Deep shopfronts turn behind a freestanding corner pier. Use the
// existing recessed ground line, independent of the floor plates above.
function cornerArcade(w, m, spear) {
  const length = w.length, pier = 1.14, recess = 2.65;
  const end = spear ? length-recess : length;
  const start = spear ? 0 : recess;
  const bays = spear ? 4 : 3;
  const pitch = (end-start)/bays;
  const lights = bays*4;
  w.box(m.dark, start, end, 0, .24, -recess-.04, -recess+.14);
  w.panel(m.shop, start, end, .24, 3.46, -recess);
  w.box(m.dark, start, end, 3.46, 3.94, -recess-.04, -recess+.27);
  coursed(w, m, start, end, 3.94, 4.87, -recess-.05, -recess+.20, 2);
  w.panel(m.sash, start, end, 4.87, arcade, -recess);
  for (let i = 0; i <= lights; i++) {
    const u = start+i*(end-start)/lights;
    w.box(m.frame, u-.039, u+.039, .21, arcade, -recess-.02, -recess+.084);
  }
  w.box(m.frame, start, end, 2.78, 2.88, -recess, -recess+.13);
  w.box(m.frame, start, end, .24, .31, -recess, -recess+.12);
  w.box(m.dark, start, end, 4.87, 4.98, -recess, -recess+.22);
  // Stand the return pier just inside the sidewalk limit. Leave the
  // end bay open on both faces below the cantilever.
  if (!spear) w.box(m.pierStone, 0, pier, 0, arcade, -pier, 0);
  for (let i = 0; i < bays; i++) {
    const u = spear ? i*pitch : length-pier-i*pitch;
    w.box(m.pierStone, u, u+pier, 0, arcade, -1.32, 0);
  }
  const jamb = spear ? 0 : length-pier;
  w.box(m.travertineShade, jamb, jamb+pier, 0, arcade, -recess-.1, -1.30);
}

function coursed(w, m, a, b, y0, y1, back, front, rows) {
  w.box(m.stone, a, b, y0, y1, back, front);
  for (let i = 1; i < rows; i++) {
    const y = y0 + (y1 - y0) * i / rows;
    w.panel(m.joint, a, b, y - .022, y + .022, front + .006);
  }
}

function arcadeBays(w, m) {
  const L = w.length;
  if (L < 3.6) {
    coursed(w, m, 0, L, 0, arcade, -.98, 0, 5);
    return;
  }
  const count = Math.round(L / 5.3);
  const pier = .86;
  const pitch = (L - pier) / count;
  // Solid stone columns frame a darker clerestory above the shop windows.
  for (let i = 0; i <= count; i++) {
    const u = pitch * i;
    coursed(w, m, u, u + pier, 0, arcade, -1.16, 0, 5);
    if (i === count) break;
    const a = u + pier, b = u + pitch;
    w.box(m.travertineShade, a, b, 0, .38, -1.15, -.93);
    w.panel(m.glass, a, b, .38, 3.43, -1.12);
    w.box(m.dark, a, b, 3.43, 3.63, -1.15, -.24);
    w.box(m.travertineShade, a, b, 3.63, 4.28, -1.15, -.31);
    w.panel(m.sash, a, b, 4.28, arcade, -1.12);
    for (let j = 1; j < 4; j++) {
      const t = a + (b - a) * j / 4;
      w.box(m.frame, t - .033, t + .033, .38, arcade, -1.13, -1.02);
    }
    w.panel(m.frame, a, b, 2.87, 2.94, -1.08);
  }
}

function ribbon(w, m, bottom, top) {
  const L = w.length;
  if (L < 1) {
    coursed(w, m, 0, L, bottom, top, -.55, 0, 5);
    return;
  }
  const sill = top - 2.54, head = top - .56;
  coursed(w, m, 0, L, bottom, sill, -1, 0, 3);
  w.box(m.trim, 0, L, sill, sill + .09, -.58, .065);
  w.box(m.stone, 0, L, head, top, -1, 0);
  w.box(m.joint, 0, L, head - .1, head, -.55, -.045);
  const jamb = Math.min(.93, L * .16);
  for (const u of [0, L - jamb]) w.box(m.stone, u, u + jamb, sill + .09, head, -.56, 0);
  w.panel(m.sash, jamb, L - jamb, sill + .09, head, -.49);
  const panes = Math.max(1, Math.round((L - 2 * jamb) / 1.37));
  for (let j = 1; j < panes; j++) {
    const u = jamb + (L - 2 * jamb) * j / panes;
    w.box(m.frame, u - .034, u + .034, sill + .09, head, -.51, -.4);
  }
}

function entry(w, m, roof) {
  const { batch, length } = w;
  const mid = length / 2, radius = 5.86, spring = 15.2;
  const left = mid - radius, right = mid + radius;
  const arch = x => spring + Math.sqrt(Math.max(0, radius ** 2 - (x - mid) ** 2));
  // A single arched screen replaces the generic office bays across this opening.
  for (const [a, b] of [[0, left], [right, length]]) coursed(w, m, a, b, 0, roof, -1.24, 0, 14);
  const screen = m.blueGlass.clone();
  screen.color.set('#567591');
  screen.reflectivity = .26;
  const point = (u, d) => w.point(u, arch(u), d);
  for (let i = 0; i < 36; i++) {
    const a = mid - radius * Math.cos(Math.PI * i / 36);
    const b = mid - radius * Math.cos(Math.PI * (i + 1) / 36);
    batch.quad(screen, w.point(a, 3.5, -.26), w.point(b, 3.5, -.26), point(b, -.26), point(a, -.26));
    batch.quad(m.stone, point(a, 0), point(b, 0), w.point(b, roof, 0), w.point(a, roof, 0));
    batch.quad(m.joint, point(a, 0), point(a, -.26), point(b, -.26), point(b, 0));
    beam(batch, m.trim, point(a, .04), point(b, .04), .23);
  }
  for (let i = 0; i <= 12; i++) {
    const u = left + i * radius / 6;
    w.box(m.frame, u - .044, u + .044, 3.5, arch(u), -.27, -.14);
  }
  for (let y = 5.4; y < spring + radius; y += 1.64) {
    const half = Math.sqrt(radius ** 2 - Math.max(0, y + .07 - spring) ** 2);
    w.panel(m.frame, mid - half, mid + half, y, y + .07, -.2);
  }
  w.box(m.dark, left, right, 3.2, 3.5, -1.24, -.18);
  const door = radius / 5;
  w.panel(m.sash, left, mid - door, 0, 3.2, -1.18);
  w.panel(m.sash, mid + door, right, 0, 3.2, -1.18);
  w.panel(m.blueGlass, mid - door, mid + door, 0, 3.2, -1.18);
  for (const side of [-1, 1]) {
    const u = mid + side * door;
    w.box(m.frame, u - .09, u + .09, 0, 2.71, -1.2, -.94);
    const pull = mid + side * .16;
    w.box(m.trim, pull - .026, pull + .026, .64, 1.84, -1.18, -1.02);
  }
  for (let i = -4; i <= 4; i++) {
    if (Math.abs(i) === 1) continue;
    const u = mid + i * door;
    w.box(m.frame, u - .045, u + .045, 0, 3.2, -1.2, -1.08);
  }
  w.box(m.frame, left, right, 2.62, 2.71, -1.2, -1.07);
  for (const u of [left, mid + door]) w.box(m.dark, u, u + radius - door, 0, .19, -1.2, -1.03);
  canopy(w, m, mid);
}

function canopy(w, m, mid) {
  // Three glazed slopes share the hip rafters. Keep the eave inside the curb.
  const high = 6.94, low = 3.81, depth = 4.36;
  const back = -.24;
  const top = u => w.point(mid + u, high, back);
  const edge = u => w.point(mid + u, low, depth);
  const glass = m.blueGlass.clone();
  glass.color.set('#9fb9c9');
  glass.reflectivity = .3;
  const { batch } = w;
  const bar = (a, b) => beam(batch, m.frame, a, b, .087);
  batch.quad(glass, top(-3.3), top(3.3), edge(5.3), edge(-5.3));
  for (let i = -4; i <= 4; i++) bar(top(i * 3.3 / 4), edge(i * 5.3 / 4));
  for (const side of [-1, 1]) {
    const apex = top(side * 3.3);
    const hip = d => w.point(mid + side * 5.3, low, d);
    batch.triangle(glass, apex, hip(back), hip(depth));
    for (let i = 0; i < 4; i++) bar(apex, hip(back + i * (depth - back) / 4));
    bar(hip(back), hip(depth));
  }
  for (const t of [.25,.5,.75]) {
    const u = 3.3 + 2 * t, y = high + (low - high) * t, d = back + (depth - back) * t;
    bar(w.point(mid - u, y, d), w.point(mid + u, y, d));
    for (const x of [mid - u, mid + u]) bar(w.point(x, y, back), w.point(x, y, d));
  }
  w.box(m.frame, mid - 5.37, mid + 5.37, low - .22, low + .03, depth - .14, depth + .05);
  w.box(m.dark, mid - 5.37, mid + 5.37, low - .26, low - .22, depth - .16, depth + .06);
}

// Silver sash, transoms and differently drawn blinds in the curved
// glazing. Repeat a deterministic field of 16 lights by 12 floors.
// Share the canvas between both towers and keep the street reflections.
let residentialWindows;
function towerGlass(source) {
  const glass = source.clone();
  glass.color.set('#e4effa');
  glass.reflectivity = .22;
  if (!residentialWindows) {
    const sheet = document.createElement('canvas');
    sheet.width = 1024;
    sheet.height = 1536;
    const ctx = sheet.getContext('2d');
    const rect = (color, ...args) => {
      ctx.fillStyle = color;
      ctx.fillRect(...args);
    };
    for (let row = 0; row < 12; row++) {
      for (let col = 0; col < 16; col++) {
        const x = 64 * col, y = 128 * row;
        const unit = Math.floor(col / 3) + 6 * row;
        const tint = (unit * 17 + col % 3) % 5;
        rect(['#435876','#53647b','#354962','#687990','#526985'][tint], x,y,64,128);
        const blind = 82 * Math.max(0, Math.cos(4.36 * unit + .47 * col) - .22);
        rect('#97a3ad', x,y,64,blind);
        rect('#263a50', x,y+97,64,31);
        rect('#8195a6', x,y+99,64,21);
        rect('#b5c2ce', x,y+49,64,2);
        rect('#edf1f4', x,y+95,64,3);
        rect('#dbe4ea', x,y,3,128);
        rect('#364255', x+3,y,1,128);
      }
    }
    residentialWindows = new THREE.CanvasTexture(sheet);
    residentialWindows.colorSpace = THREE.SRGBColorSpace;
    residentialWindows.wrapS = residentialWindows.wrapT = THREE.RepeatWrapping;
    residentialWindows.anisotropy = 8;
  }
  glass.map = residentialWindows;
  return glass;
}

// OSM 944891683 and 944891684 share the same plan in different rotations.
// The Howard/Spear view shows three bowed bays stepping above the balcony
// wings. Curvature, floor breaks and mast heights are photo estimates.
// The existing mapped height includes the mast.
export function rinconTower(batch, ring, walls, solid, materials, base, height) {
  const { trim, frame, dark } = materials;
  const stone = facadeStone(solid);
  const glass = towerGlass(materials.blueGlass);
  const uv = [];
  batch.surfaceUVs ??= new Map();
  batch.surfaceUVs.set(glass, uv);
  const step = (height - 5.4 - base) / 20;
  const floor = i => base + i * step;
  const glazing = (w, a, b, start, end, offset, column) => {
    const panes = Math.max(1, Math.round((b-a)/1.32));
    const l = column/16, r = (column+panes)/16, y = start/12, top = end/12;
    w.panel(glass,a,b,floor(start),floor(end),offset);
    uv.push(l,y,r,y,r,top,l,y,r,top,l,top);
    return column + panes;
  };

  // Traverse the outer convex chain from the first balcony to the
  // opposite wing. Subdivide each bow on the vertical mullion lines.
  // In both source rings the chord from vertex 8 to 7 is the
  // middle bow. Work in its frame, independent of tower orientation.
  const [x0,z0] = ring[8], dx = ring[7][0]-x0, dz = ring[7][1]-z0;
  const span = Math.hypot(dx,dz), tx = dx/span, tz = dz/span;
  const xy = (u,d) => [x0+tx*u-tz*d,z0+tz*u+tx*d];
  const bows = [9,8,7].map((i, index) => {
    const [x,z] = ring[i], dx = ring[i-1][0]-x, dz = ring[i-1][1]-z;
    const span = Math.hypot(dx,dz);
    const n = Math.round(span/1.32);
    const depth = index === 1 ? 1.06 : .57;
    return Array.from({length:n+1}, (_,j) => {
      const t = j/n, rise = depth*4*t*(1-t)/span;
      return [x+dx*t-dz*rise,z+dz*t+dx*rise];
    });
  });
  const front = [...bows[0], ...bows[1].slice(1), ...bows[2].slice(1)];
  const station = ([x,z]) => (x-x0)*tx+(z-z0)*tz;
  const shoulder = [xy(station(front.at(-1))-2,-15),xy(station(front[0])+2,-15)];
  // Pull the shoulders in by three window lights before the final
  // setback. The upper walls land on the same mullions below.
  const upper = front.slice(3,-3);
  const screen = [xy(station(upper.at(-1)),-12),xy(station(upper[0]),-12)];
  const lantern = [xy(span,-9),xy(0,-9)];
  let column = 0;
  function tier(curve, rear, start, end) {
    const plan = [...curve,...rear];
    const faces = walls(batch,plan);
    const bottom = floor(start), top = floor(end);
    for (const [i,w] of faces.entries()) {
      const L = w.length;
      if (i < curve.length-1) {
        column = glazing(w,0,L,start,end,0,column);
        w.panel(trim,0,.091,bottom,top,.037);
        if (curve[i] === front[0] || curve[i] === bows[0].at(-1) || curve[i] === bows[1].at(-1)) {
          w.box(frame,0,.13,bottom,top,-.07,.12);
        }
        for (let j=start; j<end; j++) {
          const y = floor(j);
          w.panel(frame,0,L,y,y+.24,.018);
          w.panel(trim,0,L,y+.24,y+.355,.023);
        }
        w.box(trim,0,L,top-.21,top+.04,-.12,.14);
        continue;
      }
      const first = i === curve.length-1, last = i === faces.length-1;
      // Recess window groups between solid end piers. The two stacks
      // of balconies nearest the bows terminate at the lower terrace.
      const pier = Math.min(.88,L*.14);
      column = glazing(w,0,L,start,end,0,column);
      for (const a of [0,L-pier]) w.box(stone,a,a+pier,bottom,top,-.04,.24);
      const balcony = start === 0 && (first || last);
      const a = first ? pier : L-pier-4.65, b = a+4.65;
      if (balcony) w.box(stone,first?b:a-.55,first?b+.55:a,bottom,top,0,.41);
      if (balcony) {
        const solidWidth = L-2*pier-4.65;
        const u = first ? b+solidWidth/2 : a-solidWidth/2;
        w.box(stone,u-.33,u+.33,bottom,top,0,.24);
      }
      for (let j=start; j<end; j++) {
        const y = floor(j);
        w.box(stone,pier,L-pier,y,y+.78,-.04,.18);
        w.panel(dark,pier,L-pier,y+.78,y+.89,.03);
        if (!balcony) continue;
        w.box(trim,a,b,y+.48,y+.74,0,1.23);
        w.box(stone,a,b,y+.74,y+1.34,1.08,1.23);
        for (const u of [a,b-.14]) w.box(stone,u,u+.14,y+.74,y+1.34,.12,1.23);
        w.box(frame,a,b,y+1.53,y+1.62,1.11,1.23);
        for (const u of [a+.03,b-.09]) w.panel(frame,u,u+.06,y+1.34,y+1.53,1.18);
      }
      w.box(trim,0,L,top-.30,top+.04,-.12,.31);
    }
    batch.floor(materials.travertineShade,plan,top);
  }
  tier(front,ring.slice(0,6).reverse(),0,13);
  tier(front,shoulder,13,16);
  tier(upper,screen,16,18);
  tier(bows[1],lantern,18,20);
  // The silver head and narrow finial are visible above the centre
  // lights from the Spear crosswalk.
  const [x,z] = xy(span/2,-2.04);
  turned(batch,trim,x,z,[[floor(20),3.08],[floor(20)+.47,3.08],
    [floor(20)+.82,2.43],[floor(20)+.82,.20],[height,.12],[height,0]],20);
}
