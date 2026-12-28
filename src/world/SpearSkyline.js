import * as THREE from 'three';
import { gardenWing } from './SpearApproach.js';
import { buildMira } from './MiraTower.js';
import { CurtainWallGlazing } from './CurtainWallGlazing.js';
import { reflectionBox } from './PierOne.js';

const SPEAR_HIGH = 1550628438;
const SPEAR_LOW = 1550628439;
const MIRA = 939499092;
const TOWER = 693630796;
const PODIUM = 693630795;
const SPEAR_CORNER = 192026937;
const MAIN_GLASS = 154217696;
const HOWARD = 192026934;
const MAIN = 288714525;
const FOLSOM = 93817368;
const OFFICE = 944981401;
const LANTERN = 1487162810;
const CAP = 1487162811;
const CORNICE = 65;
const FOLSOM_PARTS = [FOLSOM, OFFICE, LANTERN, CAP];

// Strada's elevated garden view shows twelve rows above the three-row
// garden wing. The survey puts the eastern roof four storeys too low.
// Estimate the parapet step inside the main tower's height envelope.
const gardenRoof = height => height - 2.7;

// Replace only complete sets of mapped shells. The surrounding block, including
// the sawtooth corner and the warehouse, supplies the dark returns in the glass.
export function buildSpearSkyline(parent, list, batch, walls, solid, brickMap, podium) {
  const byId = new Map(list.map(b => [b.id, b]));
  const modeled = new Set();
  const main = byId.get(MAIN);
  const folsom = byId.get(FOLSOM);
  const reflectors = [
    MAIN, OFFICE, 192305907, SPEAR_HIGH, SPEAR_LOW, TOWER,
    944891683, 944891685, MAIN_GLASS, // Rincon tower, podium and the block across Howard
  ]
    .filter(id => byId.has(id)).map(id => {
      const b = byId.get(id);
      if (id === SPEAR_LOW && podium && byId.has(SPEAR_HIGH))
        return reflectionBox(b.ring, gardenRoof(byId.get(SPEAR_HIGH).h));
      return reflectionBox(b.ring, id === OFFICE ? CORNICE : b.h);
    });
  const glass = new CurtainWallGlazing(reflectors);
  const m = {
    glass, stone: solid('#d9d2c7'), pearl: solid('#e1dbd8'), taupe: solid('#a6978d'),
    fascia: solid('#b3aaa4'), reveal: solid('#554e4c'), sash: solid('#383b40', .49),
    roof: solid('#797672'), brick: solid('#ffe0d7'),
  };
  m.brick.map = brickMap.clone();
  m.brick.emissiveMap = m.brick.map;
  m.brick.emissive.set('#766563');
  m.brick.map.repeat.set(.43, .43);
  m.brick.userData = { wallTiling: true, wallBasis: [1, 1] };

  if (podium && byId.has(SPEAR_HIGH) && byId.has(SPEAR_LOW)) {
    const court = byId.get(gardenWing.id);
    foldedTower(byId.get(SPEAR_HIGH), byId.get(SPEAR_LOW), podium, batch, walls, m, court);
    if (court) modeled.add(court.id);
    modeled.add(SPEAR_HIGH).add(SPEAR_LOW);
  }
  if (byId.has(TOWER) && byId.has(PODIUM)) {
    buildMira(byId.get(TOWER), byId.get(PODIUM), batch, walls, solid, glass);
    modeled.add(MIRA).add(TOWER).add(PODIUM);
  }
  if (byId.has(SPEAR_CORNER)) {
    spearCorner(byId.get(SPEAR_CORNER), batch, walls, m, solid);
    modeled.add(SPEAR_CORNER);
  }
  if (byId.has(MAIN_GLASS)) {
    bronzeTower(byId.get(MAIN_GLASS), batch, walls, m, solid);
    modeled.add(MAIN_GLASS);
  }
  if (byId.has(HOWARD)) {
    howardTower(byId.get(HOWARD), batch, walls, m);
    modeled.add(HOWARD);
  }
  if (main) {
    mainStreet(main.ring, main.h, batch, walls, m);
    modeled.add(MAIN);
  }
  if (FOLSOM_PARTS.every(id => byId.has(id))) {
    folsomStreet(folsom, byId, batch, walls, m);
    for (const id of FOLSOM_PARTS) modeled.add(id);
  }
  glass.finish(parent, 'Spear ribbon and warehouse glazing');
  return modeled;
}

// The Spear corner photo and Strada's courtyard view (201Spear0264) show
// continuous brick returns and twelve rows above the three-storey garden wing.
// Fit the teeth between surveyed corners. Short edges in the raw ring include
// survey splits through windows, so their lengths alone cannot identify glass.
function foldedTower(main, wing, { base, brick }, batch, walls, m, court) {
  const a = main.ring, b = wing.ring;
  // Clockwise from one projecting tip to the next. The glazed leg follows
  // the short brick return. Fold depths and the floor pitch are estimates.
  const glazedLegs = new Set();
  function run(start, end, count, depth, fraction) {
    const dx = (end[0]-start[0])/count, dz = (end[1]-start[1])/count;
    const scale = depth / Math.hypot(dx, dz);
    const result = [];
    for (let i=0; i<count; i++) {
      const x = start[0]+i*dx, z = start[1]+i*dz;
      const valley = [x+dx*fraction+dz*scale, z+dz*fraction-dx*scale];
      glazedLegs.add(valley);
      result.push(i === 0 ? start : [x,z], valley);
    }
    return result;
  }
  // Howard has complete tip/valley pairs in the survey. Keep the little
  // changes in pitch and setback visible along the street and parapet.
  const howard = a.slice(49, 67);
  const howardFaces = new Set(howard);
  for (let i=1; i<howard.length; i+=2) glazedLegs.add(howard[i]);
  const exterior = [
    ...run(a[22],a[47],12,1.28,.27), a[47], a[48],
    ...howard, a[67], a[68],
    ...run(a[69],a[0],13,1.27,.25),
  ];
  // The low wing meets the tower at the first valley. Only build the
  // dividing elevation above its roof, avoiding coincident internal walls.
  const divider = [a[2], ...run(a[3],a[20],8,1.32,.34), a[20]];
  // The narrow light at the Spear end turns the corner before the
  // eight deeper folds. Leave the shared face below the terrace solid.
  const partyWall = [...run(b[8],b[24],8,1.32,.29), b[24]];
  const gardenFaces = new Set([b[7], ...partyWall.slice(0,-1)]);
  if (court) glazedLegs.add(b[7]);
  const low = [a[2], ...run(b[2],b[6],2,1.27,.25), b[6],
    ...(court ? [b[7]] : []), ...partyWall, ...run(b[25],b[30],2,1.22,.27), b[30]];
  const highRing = [...exterior, a[0], ...divider];
  const lowRing = [...low, ...divider.slice(1).reverse()];
  const clay = brick.clone();
  clay.side = m.brick.side;
  clay.color.set('#fff2df');
  clay.map = brick.map.clone();
  clay.map.repeat.set(.39,.39);
  clay.userData = { wallTiling: true, wallBasis: [1.36,-.32] };
  clay.emissiveMap = clay.map;
  clay.emissive.set('#a6917d');

  // The court shares the tower's brick courses, but its primary elevation
  // runs down Z. Projecting all the returns on the tower's X basis stretches
  // the headers across the face. Keep the folds in shade on the narrow leg.
  const courtBrick = clay.clone();
  courtBrick.userData.wallBasis = [.38, 1.34];
  const returnBrick = clay.clone();
  returnBrick.color.set('#bdafa4');
  returnBrick.emissive.set('#625653');
  // The two sides of a fold face nearly at right angles. Project brick
  // courses along each face and shade the valleys progressively.
  const foldBrick = (tx,tz) => {
    const mat = clay.clone();
    mat.userData.wallBasis = [tx,tz];
    mat.color.set('#e2eaf2');
    mat.emissive.set('#675e62');
    const [x,z] = howard[0];
    const slope = (a[67][0]-x)/(a[67][1]-z);
    mat.onBeforeCompile = shader => {
      shader.uniforms.howardEdge = { value: new THREE.Vector3(x,z,slope) };
      shader.vertexShader = 'uniform vec3 howardEdge; varying float setback;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>', `#include <begin_vertex>
          setback = position.x-howardEdge.x-(position.z-howardEdge.y)*howardEdge.z;`);
      shader.fragmentShader = 'varying float setback;\n' + shader.fragmentShader.replace(
        '#include <opaque_fragment>', `outgoingLight *= mix(vec3(1.), vec3(.55,.60,.69),smoothstep(.0,1.46,setback));
          #include <opaque_fragment>`);
    };
    return mat;
  };
  const cheek = foldBrick(.84,.54), windowBrick = foldBrick(-.56,.83);
  // Project brick courses along the two near-perpendicular legs of
  // the courtyard folds. The short returns pick up less skylight.
  const jamb = returnBrick.clone(), bay = clay.clone();
  jamb.userData.wallBasis = [-.84,-.54];
  bay.userData.wallBasis = [.52,-.85];
  const bronze = m.sash.clone();
  bronze.color.set('#453932');
  let column = 0;
  function elevation(path, cap, garden = false) {
    const pitch = garden ? (cap - gardenWing.parapet - base)/3 : 4.55;
    for (let i=1; i<path.length; i++) {
      const [w] = walls([path[i-1],path[i]]);
      const L = w.length;
      const alongHoward = howardFaces.has(path[i-1]);
      const courtyard = !garden && gardenFaces.has(path[i-1]);
      const startRow = courtyard && court ? 3 : 0;
      const bottom = startRow ? gardenWing.height : base;
      const recess = alongHoward ? -.15 : garden ? -.34 : courtyard ? -.32 : -.19;
      const face = alongHoward ? (glazedLegs.has(path[i-1]) ? windowBrick : cheek)
        : courtyard ? (glazedLegs.has(path[i-1]) ? bay : jamb)
        : garden && Math.abs(w.tz) > .7 ? courtBrick : clay;
      // The short wing starts halfway through a tooth, on its glass leg.
      if (!glazedLegs.has(path[i-1]) && path[i] !== b[2]) {
        w.panel(garden && L < 1.65 ? returnBrick : face,0,L,bottom,cap);
        continue;
      }
      const left = alongHoward ? .16 : courtyard ? .18 : .24;
      const right = L-(alongHoward ? .14 : courtyard ? .16 : .21);
      w.panel(face,0,left,bottom,cap);
      w.panel(face,right,L,bottom,cap);
      const p = (x,y,d) => w.point(x,y,d);
      let prev = bottom;
      for (let row=startRow; row<(garden ? 3 : 15); row++) {
        const sill = base + row*pitch + (garden ? .8 : .89);
        const head = sill + (garden ? 2.69 : 2.97);
        w.panel(face,left,right,prev,sill);
        for (const x of [left,right]) batch.quad(m.reveal,
          p(x,sill,0),p(x,head,0),p(x,head,recess),p(x,sill,recess));
        for (const y of [sill,head]) batch.quad(y===head ? m.reveal : face,
          p(left,y,0),p(right,y,0),p(right,y,recess),p(left,y,recess));
        if (courtyard) {
          // The shaded sill and head turn into the inset window plane.
          w.box(bronze,left,right,sill,sill+.095,recess-.01,-.065);
          w.panel(bronze,left,right,head-.1,head,recess+.012);
        }
        // The upper Spear panes clear the street wall opposite in the
        // corner view. Let more of the reflected sky through on that face.
        const sky = (alongHoward || w.tx > .7) ? Math.max(0, Math.min(1, (row-4)/4)) : 0;
        m.glass.addPanel(w,[left,right],[sill,head],{
          depth: recess, columns:[column,column+1], rows:[row,row+1],
          // Bronze garden glass reflects the opposite court in shade.
          filter: alongHoward ? [1.06+.75*sky,.79+.58*sky,.60+.47*sky]
            : courtyard ? [1.08,.74,.53]
            : garden ? [1.27,.69,.37] : [1.14+.67*sky,.89+.56*sky,.69+.45*sky],
        });
        prev = head;
      }
      w.panel(face,left,right,prev,cap);
      column++;
    }
  }
  const highCap = main.h-1.6, eastCap = gardenRoof(main.h);
  elevation([...exterior,a[0],a[2]],highCap);
  elevation([...low,a[20]],eastCap);
  elevation([a[20],a[22]],highCap);
  // Only the short brick step remains exposed between the two roofs.
  for (let i=1; i<divider.length; i++) {
    const [w] = walls([divider[i-1],divider[i]]);
    w.panel(courtBrick,0,w.length,eastCap,highCap);
  }
  batch.floor(m.reveal,[...exterior,a[0],...low,a[20]],base);
  // Lower the roof planes behind the folded brick parapets. Miter the
  // coping at each valley so the sawtooth stays open against the sky.
  function roof(ring, cap) {
    const faces = walls(ring);
    const inside = faces.map((w,i) => {
      const prev = faces.at(i-1);
      const d = .24 / (1 + w.tx*prev.tx + w.tz*prev.tz);
      return [w.origin[0]+d*(w.tz+prev.tz), w.origin[1]-d*(w.tx+prev.tx)];
    });
    const point = ([x,z],y) => [x,y,z];
    for (let i=0; i<ring.length; i++) {
      const j = (i+1)%ring.length;
      batch.quad(clay,point(ring[i],cap),point(ring[j],cap),point(inside[j],cap),point(inside[i],cap));
      batch.quad(m.reveal,point(inside[i],cap),point(inside[j],cap),
        point(inside[j],cap-.69),point(inside[i],cap-.69));
    }
    batch.floor(m.roof,inside,cap-.69);
  }
  roof(lowRing,eastCap);
  roof(highRing,highCap);
  if (court) {
    // Strada courtyard view 0264. Nine glazed folds face the garden,
    // with solid end cheeks. The short street and alley returns carry
    // two and three more windows. The old length test glazed the cheeks.
    const outline = court.ring.slice(0,33);
    for (const i of [0,2,6,8,10,12,14,16,18,20,22,26,28,30])
      glazedLegs.add(outline[i]);
    elevation(outline,gardenWing.height,true);
    const plan = [...outline,...partyWall.slice().reverse()];
    batch.floor(m.reveal,plan,base);
    roof(plan,gardenWing.height);
  }
  // Stepped equipment screen visible from the garden. Keep the highest
  // section at the mapped height, set in from both street elevations.
  const screen = [[3,-12],[3,-5],[7,-5],[7,-2],[17,-2],[17,-5],
    [23,-5],[23,-10],[17,-10],[17,-12]];
  for (const w of walls(screen)) {
    w.panel(m.sash,0,w.length,highCap-.69,main.h);
    for (let y=highCap; y<main.h-.1; y+=.32)
      w.panel(m.reveal,0,w.length,y,y+.12,.04);
  }
  batch.floor(m.reveal,screen,main.h);
  const lower = [[23,-10],[23,-5],[25,-5],[25,-10]];
  for (const w of walls(lower)) {
    if (w.origin[0] === 23 && w.tx === 0) continue; // shared face
    w.panel(m.reveal,0,w.length,highCap-.69,main.h-.88);
  }
  batch.floor(m.sash,lower,main.h-.88);
}

// A shared recessed window plane behind the projecting floor edges. Keep the
// shader's floor coordinates continuous but give each elevation its own bays.
function glazing(w, m, lo, hi, rows, columns, depth, filter) {
  m.glass.addPanel(w, [0, w.length], [lo, hi], {
    columns: [0, columns], rows: [0, rows], depth, filter,
  });
  for (let j = 1; j < columns; j++) {
    const x = w.length * j / columns;
    w.panel(m.sash, x - .045, x + .045, lo, hi, depth + .025);
  }
}

// The two roofs share a set-back service enclosure. CoStar's elevated
// view shows two separate pale housings behind the bronze parapet and
// a broad brick screen above the concrete cap across Howard. Fit the
// estimated setbacks in the local axes of the surveyed quadrilateral.
function roofHousing(corners, u0, u1, v0, v1, base, top, finish, batch, walls, m) {
  const mix = (a,b,t) => a.map((x,i) => x+(b[i]-x)*t);
  const point = (u,v) => mix(mix(corners[0],corners[1],u),mix(corners[3],corners[2],u),v);
  const ring = [point(u0,v0),point(u1,v0),point(u1,v1),point(u0,v1)];
  for (const w of walls(ring)) {
    w.panel(m.reveal,0,w.length,base,base+.22);
    w.panel(finish,0,w.length,base+.22,top-.12);
    w.box(m.fascia,0,w.length,top-.12,top,-.22,.07);
  }
  batch.floor(m.roof,ring,top-.065);
}

// The upper sixteen floors have nearly flush bronze spandrels and
// slender full-height mullions. Group shades by bay so the dark glass
// can still reflect the warehouse and the folded tower across Spear.
function bronzeTower({ring, h}, batch, walls, m, solid) {
  const corners = [0, 2, 5, 7].map(i => ring[i]);
  const bronze = solid('#594741', .39), fin = solid('#968780', .43);
  // The opaque glass catches the same cool sky as the windows at
  // grazing angles, but retains a warmer core when viewed face on.
  bronze.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
      float angle = 1.0 - abs(dot(normal, normalize(vViewPosition)));
      outgoingLight += vec3(.021,.017,.016) + vec3(.10,.18,.29)*angle*angle;
      #include <opaque_fragment>
    `);
  };
  fin.emissive.set('#433e39');
  const base = 5.6, roof = h - 1.9, crown = roof - 2.92;
  const pitch = (crown - base) / 16;
  // Local, repeatable shade positions without changing scene randomness.
  const shade = (bay, row, face) => {
    const value = Math.sin(17*bay + 311*row + 73*face) * 43758.5453;
    return value - Math.floor(value);
  };
  for (const [side,w] of walls(corners).entries()) {
    const L = w.length, panes = L > 45 ? 40 : 32, unit = L / panes;
    // Carry the dark transfer beam around the recessed ground floor.
    glazing(w, m, 0, base - .85, 1, panes, -1.52, [.45,.35,.28]);
    for (let j = 0; j <= panes; j += 4) {
      const u = j * unit;
      w.box(m.taupe, Math.max(0,u-.48), Math.min(L,u+.48), 0, base-.85, -1.65, -.56);
    }
    w.box(m.reveal, 0, L, base-.85, base, -1.62, 0);
    for (let i = 0; i < 16; i++) {
      const y = base+i*pitch, sill = y+pitch*(i ? .32 : .56), head = y+pitch;
      w.box(bronze,0,L,y,sill,-.26,-.095);
      w.panel(fin,0,L,sill-.045,sill,-.08);
      // Recessed louvres replace a pair of opaque panels in the riser.
      const u = (side%2 ? 6 : panes-9)*unit;
      w.panel(m.reveal,u,u+2*unit,y+.08,sill-.09,-.075);
      for (let j=0;j<5;j++) {
        const slat = y+.16+.21*j;
        w.panel(m.taupe,u,u+2*unit,slat,slat+.05,-.065);
      }
      for (let j=0;j<panes;j+=2) {
        const key = shade(j,i,side);
        const drop = key < .25 ? .16 + key*3.25 : 0;
        m.glass.addPanel(w,[j*unit,(j+2)*unit],[sill,head],{
          columns:[j,j+2], rows:[i,i+1], depth:-.12, blindDrop:drop,
          filter:drop ? [.32,.25,.16] : [1.16,.69,.47],
        });
      }
    }
    w.box(bronze,0,L,crown,roof-.16,-.34,-.095);
    for (let j=0;j<=panes;j++) {
      const u = j*unit, half = j===0 || j===panes ? .17 : .036;
      w.box(fin,Math.max(0,u-half),Math.min(L,u+half),base,roof-.16,-.24,0);
    }
    w.box(m.sash,0,L,roof-.16,roof,-.45,0);
  }
  // Drop the membranes behind the coping so the cap and roof never
  // compete for the same depth from the elevated waterfront views.
  const deck = roof-.11;
  batch.floor(m.roof,corners,deck);
  roofHousing(corners,.21,.76,.14,.42,deck,h,m.stone,batch,walls,m);
  roofHousing(corners,.32,.81,.51,.79,deck,h-.32,m.fascia,batch,walls,m);
}

// Ridge Capital exterior view across Howard. Eight four-light bays between
// brick piers with clipped corner returns under a continuous concrete cap.
function howardTower({ring, h}, batch, walls, m) {
  const corners = ring.slice(0, 4);
  const outline = walls(corners).flatMap(w => [.46, w.length - .46].map(u => {
    const [x,,z] = w.point(u, 0, 0);
    return [x,z];
  }));
  const base = 5.3, roof = h - 2.95;
  const pitch = (roof - base) / 12;
  for (const w of walls(outline)) {
    const L = w.length;
    // Overhang the recessed ribbons while staying inside the chamfer.
    w.box(m.stone, 0, L, roof - 1.24, roof, -1.32, 0);
    w.box(m.reveal, 0, L, roof - 1.5, roof - 1.24, -1.32, -.12);
    if (L < 1) {
      w.box(m.brick, 0, L, 0, roof - 1.24, -.32, 0);
      continue;
    }
    const bay = (L - .88) / 8;
    glazing(w, m, 0, base, 1, 32, -.94, [.27,.23,.17]);
    w.box(m.sash, 0, L, 3.36, 3.54, -.98, -.78);
    w.box(m.reveal, 0, L, 0, .32, -.99, -.74);
    // The glass and concrete turn behind the piers. Separate the
    // spans at each opening so the four lights line up with the sash.
    for (let i = 0; i < 12; i++) {
      const y = base + i * pitch;
      w.box(m.stone, 0, L, y - .33, y + .91, -1.05, -.45);
      w.box(m.fascia, 0, L, y + .91, y + 1, -.86, -.39);
      w.panel(m.reveal, 0, L, y - .44, y - .33, -.64);
    }
    for (let j = 0; j <= 8; j++) {
      const u = .44 + j * bay;
      const left = Math.max(0,u-.48), right = Math.min(L,u+.48);
      w.box(m.brick,left,right,0,roof-1.24,-1.06,-.06);
      w.box(m.brick,left+.07,right-.07,0,roof-1.24,-.08,0);
      if (j === 8) break;
      m.glass.addPanel(w,[u+.48,u+bay-.48],[base,roof-1.24],{
        columns:[4*j,4*j+4], rows:[0,12-1.24/pitch], depth:-.74,
        filter:[.45,.53,.70], blindDrop:0,
      });
      // Paired diagonal braces in front of the recessed Main storefronts.
      if (w.tx > .9 && (j === 0 || j === 1 || j === 6 || j === 7)) {
        const foot = u + (j % 2 ? bay - .6 : .6), head = 2*u + bay - foot;
        const p = (x,y) => w.point(x,y,-.54);
        batch.quad(m.sash, p(foot-.23,0), p(foot+.23,0), p(head+.23,base-.33), p(head-.23,base-.33));
      }
      for (let k = 1; k < 4; k++) {
        const x = u + .48 + k * (bay - .96) / 4;
        w.panel(m.fascia, x - .035, x + .035, base, roof - 1.24, -.69);
      }
    }
  }
  const deck = roof-.32;
  batch.floor(m.roof, outline, deck);
  roofHousing(corners,.085,.915,.09,.91,deck,h,m.brick,batch,walls,m);
}

// 221 Main exterior gallery and the left edge of Strada's courtyard
// view. Four piers on the pale ends, with the darker side cantilevers
// stopping one floor short. Recesses, pitches and plant are estimates.
function mainStreet(ring, height, batch, walls, m) {
  const terrace = 14.4, roof = height - 4.5, pitch = (roof - terrace) / 13;
  const shoulder = roof - pitch;
  // Use the surveyed Spear end and the two flanks. The outline includes
  // the low terrace on Main, so close the upper cross at its two notches.
  const back = [[82, 78.6], [81.9, 83.3], [49.67, 82.74]];
  const shaft = [...ring.slice(0, 6), ...back, ring[11], ring[12], ring[13]];
  const crown = [ring[1], ring[2], back[1], back[2]];
  const cast = new THREE.TextureLoader().load(new URL('./textures/pier-29-cast-concrete.webp', import.meta.url).href);
  cast.wrapS = cast.wrapT = THREE.RepeatWrapping;
  cast.repeat.set(1/8, 1/pitch);
  cast.colorSpace = THREE.SRGBColorSpace;
  cast.anisotropy = 4;
  const precast = (color, bounce) => {
    const material = m.pearl.clone();
    material.color.set(color);
    material.emissive.set(bounce);
    material.map = material.emissiveMap = cast;
    material.userData = { wallTiling: true, wallBasis: [1, 1] };
    return material;
  };
  const white = precast('#faf7f1', '#777778');
  const grey = precast('#ada19a', '#575158');

  // Intersect adjacent recessed glass lines in plan. Carry the soffit
  // right to that joint, including the four inside corners of the cross.
  function tier(outline, lo, hi, floors, podium = false) {
    const faces = walls(outline);
    const sections = faces.map(w => {
      const end = Math.abs(w.tx) > .9 && w.length > 24 && (!podium || w.tx < 0);
      return { end, depth: end ? .65 : podium ? .94 : 1.18 };
    });
    const step = (hi - lo) / floors;
    faces.forEach((w, i) => {
      const L = w.length;
      const {end, depth} = sections[i];
      const face = end || podium ? white : grey;
      const offset = j => {
        const k = (i + j + faces.length) % faces.length;
        const n = faces[k];
        const cross = w.tx*n.tz - w.tz*n.tx;
        return (sections[k].depth - depth*(w.tx*n.tx + w.tz*n.tz)) / cross;
      };
      const left = offset(-1), right = L + offset(1);
      // Split the ribbon at actual pier centres so a narrow cut pane
      // never peeks out alongside an upright on the oblique approach.
      const piers = end ? [.10, .367, .633, .90].map(t => L*t) : [];
      const stops = [left, ...piers, right];
      const lights = [];
      for (let j = 1; j < stops.length; j++) {
        const a = stops[j-1], b = stops[j];
        const n = Math.max(1, Math.round((b-a)/1.68));
        for (let k = 0; k < n; k++) lights.push(a+(b-a)*k/n);
      }
      lights.push(right);
      const band = (mat, y, z) => batch.quad(mat,
        w.point(0,y,0), w.point(L,y,0), w.point(right,z,-depth), w.point(left,z,-depth));
      const cap = floors === 1;
      for (let row = 0; row < floors; row++) {
        const sill = lo + step*row;
        const top = sill + step;
        const head = top - (cap ? 2.14 : podium ? 1.98 : 1.64);
        const base = podium && !row ? .27 : sill;
        // Keep the reflected glass and interior lights inside the clear
        // opening. The ground-floor sill meets the existing sidewalk.
        const level = podium ? row : row + (cap ? 15 : 3);
        for (let j = 1; j < lights.length; j++) {
          m.glass.addPanel(w, [lights[j-1],lights[j]], [base,head], {
            columns: [j-1,j], rows: [level,level+1], depth: -depth,
            filter: [.79,.54,.40], interiorGlow: podium && !row ? .032 : .008,
          });
        }
        if (base > sill) {
          w.panel(m.reveal, 0, L, sill, base-.07, 0);
          w.panel(grey, 0, L, base-.07, base, 0);
          band(m.fascia, base, base);
        }
        band(end ? m.fascia : m.reveal, head, head);
        w.panel(face, 0, L, head, top, 0);
        w.panel(m.sash, left, right, head-.13, head, .03-depth);
        w.panel(m.reveal, left, right, base, base+.08, .02-depth);
        // Narrow joints and a continuous shadow line on the precast bands.
        const panels = Math.max(1, Math.round(L/3.95));
        for (let j = 1; j < panels; j++) {
          const u = L*j/panels;
          w.panel(end || podium ? m.fascia : m.reveal, u-.018, u+.018, head, top, .008);
        }
        w.panel(m.fascia, 0, L, head, head+.06, .009);
        if (row < floors-1) band(m.stone, top, top);
      }
      for (const x of lights.slice(1,-1)) {
        if (!piers.includes(x)) w.panel(m.sash, x-.033, x+.033, lo, hi, .015-depth);
      }
      if (end) {
        // Three full lights between the four uprights and short corner
        // windows at either end. The pale piers rise through the bands.
        for (const x of piers) {
          w.box(white, x-.49, x+.49, lo, cap ? hi-2.14 : hi, -depth-.02, .075);
        }
      } else {
        // Thin supports sit behind the projecting floor plates.
        for (let j = 4; j < lights.length-2; j += 5) {
          const x = lights[j];
          w.box(face, x-.25, x+.25, lo, hi, -depth-.04, .24-depth);
        }
      }
    });
    batch.floor(m.roof, outline, hi);
  }
  tier(ring, 0, terrace, 3, true);
  tier(shaft, terrace, shoulder, 12);
  tier(crown, shoulder, roof, 1);

  // Set the plant screen back behind the top floor. Recess the louvres
  // between continuous base and coping bands at the mapped roof height.
  const plant = [[54,49],[78,49.4],[77.6,72],[53.6,71.6]];
  for (const w of walls(plant)) {
    w.panel(m.reveal, 0, w.length, roof, height, 0);
    w.box(grey, 0, w.length, roof, roof+.64, -.12, .10);
    w.box(white, 0, w.length, height-.39, height, -.12, .10);
    for (let j = 1; j < 10; j++) {
      const y = roof+.64+j*.34;
      w.panel(m.fascia, 0, w.length, y, y+.14, .06);
    }
    for (let j = 0; j <= 6; j++) {
      const u = w.length*j/6;
      w.box(grey, u-.12, u+.12, roof+.64, height-.39, -.06, .10);
    }
  }
  batch.floor(m.roof, plant, height);
}

// RAMSA, Gap Inc. Offices. The outer polygon is the six-storey warehouse
// base. The nested parts describe the setback office mass and its two caps.
// Use the 15-storey composition from the elevations, with estimated pitches.
function folsomStreet(site, byId, batch, walls, m) {
  // Omit the thin forecourt strip along Spear. Keep the light wells on
  // the two side elevations and avoid tiny collinear entrance segments.
  const base = site.ring.filter(([x, z]) => z < 0 || (z > 6 && z < 10 && (x < 74 || x > 149)));
  const tower = byId.get(OFFICE).ring;
  const lantern = byId.get(LANTERN).ring;
  const crown = byId.get(CAP).ring;
  const terrace = 27, step = 39.6;
  function tier(ring, lo, hi, floors, pale = false) {
    for (const w of walls(ring)) {
      const L = w.length;
      if (L < 3) {
        w.panel(pale ? m.stone : m.brick, 0, L, lo, hi);
        continue;
      }
      const bays = Math.max(1, Math.round(L / (pale ? 4.25 : 5.4)));
      const pitch = (hi - lo) / floors;
      const pier = pale ? m.stone : m.brick;
      glazing(w, m, lo, hi, floors, bays * (pale ? 1 : 3), -.39, [.64,.58,.52]);
      for (let j = 0; j <= bays; j++) {
        const u = L * j / bays;
        const width = j === 0 || j === bays ? .72 : pale ? .46 : .32;
        const left = Math.max(0, u - width), right = Math.min(L, u + width);
        if (lo === 0) w.box(m.stone, left, right, 0, 2 * pitch, -.48, .06);
        w.box(pier, left, right, lo || 2 * pitch, hi, -.46, .045);
      }
      for (let j = 1; j <= floors; j++) {
        const y = lo + pitch * j;
        const ledge = j === floors || (lo === 0 && j === 2);
        w.box(pale || (lo === 0 && j <= 2) ? m.stone : pier, 0, L, y - 1.06, y, -.45, 0);
        w.box(m.stone, 0, L, y - (ledge ? .55 : .18), y + .04, -.03, ledge ? .46 : .12);
        w.panel(m.reveal, 0, L, y - 1.18, y - 1.06, -.23);
      }
    }
    batch.floor(m.roof, ring, hi);
  }
  tier(base, 0, terrace, 6);
  // Tall stone surround of the waterfront atrium, centered under the lantern.
  const front = walls(base).find(w => w.tx < -.99 && w.length > 70);
  if (front) {
    const c = front.length / 2;
    const half = 9;
    m.glass.addPanel(front, [c - half, c + half], [0, terrace], {
      columns: [0, 12], rows: [0, 6], depth: .58, filter: [.58,.64,.64],
    });
    for (const dx of [-9, -3, 3, 9]) {
      const width = Math.abs(dx) === 9 ? 1.4 : .62;
      front.box(m.stone, c + dx - width, c + dx + width, 0, terrace + .85, 0, 1.38);
    }
    for (const y of [8.7, 22.3, terrace + .85]) {
      front.box(m.stone, c - 10.4, c + 10.4, y - 1.45, y, 0, 1.42);
    }
    front.box(m.stone, c - 10.6, c + 10.6, terrace + .85, terrace + 1.26, 0, 1.65);
  }
  // The lower three floors of the shaft have a wider shoulder.
  const shoulder = tower.map(([x, z]) => [112 + (x - 112) * 1.17, z]);
  tier(shoulder, terrace, step, 3);
  tier(tower, step, CORNICE, 6);
  // A short limestone attic stands back from the brick parapet. The
  // outer course follows the office walls around the atrium notch.
  for (const w of walls(tower)) w.box(m.stone, 0, w.length, CORNICE, CORNICE + .78, -.32, .12);
  const attic = [[91,4], [91.4,-31], [130.8,-30.6], [130.4,4.3]];
  for (const w of walls(attic)) {
    w.panel(m.stone, 0, w.length, CORNICE, CORNICE + 3.8);
    w.box(m.fascia, 0, w.length, CORNICE + 3.5, CORNICE + 3.8, -.04, .31);
  }
  batch.floor(m.roof, attic, CORNICE + 3.8);
  // Project the two mapped caps towards the water to meet the forward face
  // of the shaft in the Embarcadero elevation. The offset is estimated.
  const offset = (ring, dz) => ring.map(([x, z]) => [x, z + dz]);
  tier(offset(lantern, -11), terrace, 69, 10, true);
  tier(offset(crown, -11), 69, 76, 1, true);
  tier(offset(crown.map(([x, z]) => [112 + (x - 112) * .64, -36 + (z + 36) * .64]), -11), 76, 80, 1, true);
}

// The former Howard office block has eight existing floors and four added
// floors (Brereton Architects, gb&d, July 2014). Bay counts and the wrap at
// the addition follow the Cushman & Wakefield corner photo. Floor pitches,
// arch rise and screen setbacks are estimates within the mapped height.
function spearCorner(site, batch, walls, m, solid) {
  // The final survey point subdivides the straight alley wall.
  // Keep the projecting cap inside the straight sidewalk limit at the
  // narrow end of the mapped plot.
  const ring = site.ring.slice(0, 4).map(([x, z]) => [x, Math.max(34.6, z)]);
  const base = 8.2, shoulder = 28, roof = site.h - 1.8;
  const pitch = (roof - shoulder) / 4;
  const brick = m.brick.clone();
  brick.emissive.set('#efddcf');
  brick.emissiveIntensity = .49;
  const alloy = solid('#92a5a8', .46);
  alloy.emissive.set('#4b5354');
  const entry = solid('#f2dfba');
  entry.emissive.set('#665941');

  for (const w of walls(ring)) {
    const L = w.length;
    const spear = w.tx < -.9;
    const bays = Math.abs(w.tx) > .9 ? 8 : 7;
    const bay = L / bays;
    const howard = w.tz < -.9;
    const halfPier = i => i === 0 || i === bays ? 1.12 : .41;
    const glass = (i, a, b, lo, hi, row, d, tint) => {
      m.glass.addPanel(w, [a, b], [lo, hi], {
        columns: [4*i, 4*i+4], rows: [row, row + 1], depth: d, filter: tint, interiorGlow: row === 0 ? .034 : 0,
      });
    };
    // Continuous brick piers, broad corner posts and dark shop spandrels.
    for (let i = 0; i <= bays; i++) {
      const u = bay * i;
      const half = halfPier(i);
      w.box(brick, Math.max(0, u-half), Math.min(L, u+half), 0, shoulder, -.52, 0);
    }
    for (let i = 0; i < bays; i++) {
      const a = i * bay + halfPier(i);
      const b = (i + 1) * bay - halfPier(i+1);
      const portal = spear && i >= 3 && i < 6;
      const depth = portal ? -1.18 : -.34;
      glass(i, a, b, .12, 3.8, 0, depth, [.45, .29, .18]);
      glass(i, a, b, 4.5, base, 1, depth, [.65, .45, .32]);
      w.box(m.sash, a, b, 0, .19, depth-.03, 0);
      w.box(m.sash, a, b, 3.48, 4.73, depth-.03, portal ? -.92 : -.04);
      w.panel(alloy, a, b, 2.64, 2.73, depth+.015);
      for (let j = 1; j < 4; j++) {
        const u = a + j * (b-a) / 4;
        w.panel(m.sash, u-.055, u+.055, .18, base, depth+.025);
      }
      if (portal) {
        // Three segmental arches with a continuous soffit back to the glass.
        for (const u of [a, b]) w.box(entry, u-.06, u+.06, 0, base, -1.21, .04);
        const point = (t, d) => w.point(a+(b-a)*t, 6.89+2.62*t*(1-t), d);
        for (let j = 0; j < 12; j++) {
          const t = j/12, next = (j+1)/12;
          const left = point(t, .06), right = point(next, .06);
          batch.quad(entry, left, right, [right[0], base, right[2]], [left[0], base, left[2]]);
          batch.quad(m.taupe, left, right, point(next, -1.2), point(t, -1.2));
        }
      }
    }
    if (spear) {
      for (let i = 3; i <= 6; i++) w.box(entry, i*bay-.43, i*bay+.43, 0, base, 0, .05);
      w.box(alloy, 3*bay-.42, 6*bay+.42, 3.55, 3.68, -1.2, .2);
      w.panel(m.pearl, 3*bay-.42, 6*bay+.42, 3.56, 3.65, .21);
    }

    // Six punched-window rows, then a double-height grid with a metal
    // spandrel. The corner switches to continuous glazing above the shoulder.
    for (let i = 0; i < 6; i++) {
      const y = base + i*(shoulder-base)/6;
      w.box(brick, 0, L, y-.34, y+.62, -.45, -.01);
      w.panel(m.sash, 0, L, y+.62, y+.74, -.13);
      w.panel(m.fascia, 0, L, y-.43, y-.34, -.08);
    }
    for (let i = 0; i < bays; i++) {
      const a = i * bay, b = a + bay;
      const left = a + halfPier(i), right = b - halfPier(i+1);
      m.glass.addPanel(w, [left, right], [base, shoulder], {
        columns: [4*i, 4*i+4], rows: [2, 8], depth: -.23, filter: [.57, .43, .29],
      });
      // Dark, shallow arched heads visible behind the straight lintels.
      if (spear || howard) {
        const head = (t, y) => w.point(left+t*(right-left), y-.54+1.55*t*(1-t), -.22);
        for (let row = 1; row <= 6; row++) {
          const y = base + row*(shoulder-base)/6 - (row === 6 ? .67 : .43);
          for (let j = 0; j < 6; j++) {
            const p = head(j/6, y), q = head((j+1)/6, y);
            batch.quad(m.sash, p, q, [q[0], y, q[2]], [p[0], y, p[2]]);
          }
        }
      }
      const start = a + (i === 0 && spear ? 0 : .36);
      const end = b - (i === bays-1 && howard ? 0 : .36);
      m.glass.addPanel(w, [start, end], [shoulder, roof], {
        columns: [4*i, 4*i+4], rows: [8, 12], depth: -.115, filter: [.95, .88, .71],
      });
      for (let j = 1; j < 4; j++) {
        const u = left + j*(right-left)/4;
        w.panel(m.sash, u-.044, u+.044, base, shoulder, -.205);
        const v = start + j*(end-start)/4;
        w.panel(alloy, v-.034, v+.034, shoulder, roof, -.09);
      }
    }
    for (let i = 0; i <= bays; i++) {
      const corner = (i === 0 && spear) || (i === bays && howard);
      const u = i * bay, width = corner ? .14 : .36;
      w.box(corner ? alloy : brick, Math.max(0, u-width), Math.min(L, u+width),
        shoulder, roof-pitch, -.27, -.025);
      w.box(alloy, Math.max(0, u-width), Math.min(L, u+width), roof-pitch, roof+.28, -.24, 0);
      if (i && i < bays) w.box(m.sash, u-.06, u+.06, roof-pitch, roof+.43, 0, .13);
    }
    for (let i = 0; i <= 4; i++) {
      const y = shoulder + pitch*i;
      const metal = i === 1 || i === 4;
      w.box(metal ? alloy : brick, 0, L, y-.67, y+.43, -.38, metal ? -.04 : .015);
      if (metal) w.panel(m.sash, 0, L, y-.21, y-.15, -.03);
      if (i < 4) w.panel(alloy, 0, L, y+1.14, y+1.21, -.075);
    }
    w.box(m.fascia, 0, L, roof+.43, roof+.56, -.31, .065);
  }
  batch.floor(m.roof, ring, roof+.44);
  const inset = ring.map(([x, z], i) => {
    const [u, v] = ring[(i+2)%4];
    return [x + (u-x)*.185, z + (v-z)*.185];
  });
  for (const w of walls(inset)) {
    w.panel(m.fascia, 0, w.length, roof, site.h);
    for (let i = 0; i < 6; i++) {
      const y = site.h - .21*i;
      w.panel(m.reveal, 0, w.length, y-.053, y, .02);
    }
  }
  batch.floor(m.roof, inset, site.h);
}
