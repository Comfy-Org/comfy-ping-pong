import * as THREE from 'three';
import { merge, rim, soften, tint } from './Parts.js';

// The curbside sedan in IMG_0212 has nine narrow cast spokes. Cutting the
// openings from one face preserves the radiused web joining the rim and hub.
function curbWheelFace(ri, h) {
  const face=new THREE.Shape();
  const circle=(path,x,y,radius,count,dir)=>{
    path.moveTo(x+radius,y);
    for(let j=1;j<count;j++){
      const angle=dir*2*Math.PI*j/count;
      path.lineTo(x+radius*Math.cos(angle),y+radius*Math.sin(angle));
    }
    path.closePath();
  };
  circle(face,0,0,ri-.002,64,1);
  for(let i=0;i<9;i++){
    const angle=2*Math.PI*i/9,cos=Math.cos(angle),sin=Math.sin(angle);
    const turn=(x,y)=>[x*cos-y*sin,x*sin+y*cos];
    const hole=new THREE.Path(),outer=ri-.009;
    hole.moveTo(...turn(-.015,.074));
    hole.quadraticCurveTo(...turn(-.019,.074),...turn(-.023,.081));
    hole.lineTo(...turn(-.067,outer-.014));
    hole.quadraticCurveTo(...turn(-.070,outer-.009),...turn(-.062,outer-.008));
    hole.quadraticCurveTo(...turn(0,outer+.007),...turn(.062,outer-.008));
    hole.quadraticCurveTo(...turn(.070,outer-.009),...turn(.067,outer-.014));
    hole.lineTo(...turn(.023,.081));
    hole.quadraticCurveTo(...turn(.019,.074),...turn(.015,.074));
    hole.closePath();face.holes.push(hole);
  }
  const parts=[];
  for(let i=0;i<5;i++){
    const angle=2*Math.PI*i/5,x=.055*Math.sin(angle),z=.055*Math.cos(angle);
    const seat=new THREE.Path();
    circle(seat,x,-z,.0147,14,-1);
    face.holes.push(seat);
    const pocket=new THREE.CylinderGeometry(.015,.014,.006,18).translate(x,h*.61,z);
    parts.push(tint(pocket,'#343635'));
    const nut=new THREE.CylinderGeometry(.0087,.0095,.012,6).translate(x,h*.64,z);
    parts.push(tint(nut,'#c2c1b9'));
  }
  const casting=new THREE.ExtrudeGeometry(face,{depth:.011,bevelThickness:.002,
    bevelSize:.0018,bevelSegments:1,curveSegments:4,steps:1});
  const pos=casting.attributes.position;
  for(let i=0;i<pos.count;i++){
    const radius=Math.hypot(pos.getX(i),pos.getY(i));
    const shoulder=THREE.MathUtils.smoothstep(radius,.070,ri-.020);
    pos.setZ(i,pos.getZ(i)+.018*shoulder);
  }
  casting.computeVertexNormals();
  // The face rolls gently across each spoke. Smooth the face normals to
  // carry the window highlight along the cast edge without extra triangles.
  const normals=casting.attributes.normal,normal=new THREE.Vector3();
  const pitch=2*Math.PI/9;
  for(let i=0;i<pos.count;i++){
    if(normals.getZ(i)<.93)continue;
    const x=pos.getX(i),y=pos.getY(i),r=Math.hypot(x,y);
    if(r<.070 || r>ri-.008)continue;
    const angle=Math.atan2(y,x),mid=Math.round((angle-Math.PI/2)/pitch-.5)*pitch+pitch/2+Math.PI/2;
    const across=r*Math.sin(angle-mid);
    const width=.014+.006*(1-THREE.MathUtils.smoothstep(r,.08,ri));
    const slope=.25*THREE.MathUtils.clamp(across/width,-1,1);
    normal.set(-.10*x/r-slope*Math.sin(mid),-.10*y/r+slope*Math.cos(mid),1).normalize();
    normals.setXYZ(i,normal.x,normal.y,normal.z);
  }
  parts.push(tint(casting.rotateX(-Math.PI/2).translate(0,h*.63,0),'#e6e8e6'));
  const lip=new THREE.LatheGeometry([[ri-.006,h*.86],[ri-.004,h*.91],
    [ri+.001,h*.91],[ri+.004,h*.86],[ri+.003,h*.80]].map(([x,y])=>new THREE.Vector2(x,y)),64);
  parts.push(tint(lip,'#d2d1ca'));
  for(const [radius,y,height,color] of [[.038,h*.76,.006,'#545653'],[.035,h*.79,.006,'#c3c3bc']]){
    parts.push(tint(new THREE.CylinderGeometry(radius-.001,radius,height,32).translate(0,y,0),color));
  }
  // The centre cap is plain: no maker's mark on any wheel.
  return parts;
}

// The wheel visible between the door pulls has a near-black stamped
// centre. Vent count and dish depth are estimated from the unobstructed arc.
function pressedSteelFace(radius, halfWidth) {
  // Work in polar sections. Each pressed opening has its own turned-under
  // lip, so no triangle spans the dish or cuts across an adjacent vent.
  const positions=[],indices=[];
  const halfPitch=Math.PI/12, ventRadius=.704, radialSpan=.176;
  const faceHeight=r=>halfWidth*(.59+.32*(1-THREE.MathUtils.smoothstep(r,.32,.66))
    +.18*THREE.MathUtils.smoothstep(r,.78,.97));
  for(let vent=0;vent<12;vent++){
    const sector=2*halfPitch*vent,base=positions.length/3;
    for(let ring=0;ring<3;ring++)for(let i=0;i<16;i++){
      const a=i*Math.PI/8, u=Math.cos(a),v=Math.sin(a);
      const edge=Math.max(Math.abs(u),Math.abs(v));
      const phi=sector+(ring===2?halfPitch/edge:ring===1?.152:.137)*u;
      const r=ventRadius+(ring===2?radialSpan/edge:ring===1?.121:.105)*v;
      positions.push(radius*r*Math.cos(phi),faceHeight(r)-(ring===0?.004:0),radius*r*Math.sin(phi));
    }
    for(let j=0;j<2;j++)for(let i=0;i<16;i++){
      const a=base+16*j+i,b=base+16*j+(i+1)%16;
      indices.push(a,a+16,b+16,a,b+16,b);
    }
  }
  const pressing=new THREE.BufferGeometry();
  pressing.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  pressing.setIndex(indices);pressing.computeVertexNormals();
  const turn=(profile,color)=>tint(new THREE.LatheGeometry(profile.map(([r,h])=>
    new THREE.Vector2(radius*r,h)),96),color);
  const outer=ventRadius+radialSpan,inner=ventRadius-radialSpan;
  const rim=turn([[1.021,.72*halfWidth],[1.021,.82*halfWidth],[1.012,.88*halfWidth],
    [.98,.85*halfWidth],[.95,faceHeight(.95)],[outer-.002,faceHeight(outer)]],'#505253');
  const center=turn([[inner+.002,faceHeight(inner)],[.46,faceHeight(.46)],
    [.34,.92*halfWidth],[.27,.95*halfWidth],[0,.95*halfWidth]],'#454747');
  const parts=[tint(pressing,'#46484a'),rim,center];
  for(let i=0;i<5;i++){
    const angle=i*Math.PI*2/5;
    const lug=new THREE.CylinderGeometry(.009,.012,.014,6);
    parts.push(tint(lug.translate(.050*Math.cos(angle),halfWidth*.98,.050*Math.sin(angle)),'#656665'));
  }
  const hub=new THREE.LatheGeometry([[.036,.89],[.034,1.04],[.027,1.09],[0,1.09]]
    .map(([r,h])=>new THREE.Vector2(r,halfWidth*h)),20);
  parts.push(tint(hub,'#3f4141'));
  return parts;
}

// ------------------------------------------------------------------ the two wheels matched to a photograph

/**
 * The curb sedan's nine-spoke alloy ('nine') and the curb wagon's pressed steel wheel ('steel'), as
 * they were. Their tyres are the shape they were too, and are rubber like the rest.
 */
function photoWheel(r, tw, style) {
  const straightSpokes = style === 'nine', steel = style === 'steel';
  const ri = r * (straightSpokes ? .724 : .68), h = tw / 2;
  const parts = [];
  const shoulder = fittedFace(r, ri);
  const prof = [...shoulder.map(([rad, width]) => [rad, -width*h]),
    ...shoulder.slice().reverse().map(([rad, width]) => [rad, width*h])].map(([a, b]) => new THREE.Vector2(a, b));
  // Its tyre is rubber like any other, and says so (assemble): the tread and the wall are drawn on it.
  const rubber = [r, ri, h, 0];
  const carcass = tint(new THREE.LatheGeometry(prof, 48), '#151515');
  carcass.userData.tyre = rubber;
  parts.push(carcass);
  parts.push(disc(ri, h * 0.1, '#1d1e20'));
  parts.push(disc(ri * 0.78, h * 0.25, steel ? '#212323' : '#444744', straightSpokes ? 32 : 12));
  parts.push(disc(ri * 0.3, h * 0.3, '#3b3d40', 10));
  if (straightSpokes) {
    for(const radius of [ri*.61,ri*.71]){
      const track=new THREE.RingGeometry(radius-.0012,radius+.0012,40);
      parts.push(tint(track.rotateX(-Math.PI/2).translate(0,h*.25+.0005,0),'#696b66'));
    }
    parts.push(...curbWheelFace(ri,h));
    for(const [radius,offset] of [[r*.80,h*.997],[r*.88,h*1.00]]){
      const bead=new THREE.TorusGeometry(radius,.0012,5,64).rotateX(Math.PI/2);
      bead.userData.tyre = rubber;
      // Offsetting the rim below also moves these sidewall ridges back.
      parts.push(tint(bead.translate(0,offset+.004,0),'#1c1c1b'));
    }
  } else {
    parts.push(...pressedSteelFace(ri,h));
  }
  // The curb alloy lip almost meets the sidewall. Deeper rims on the
  // other models sit farther back from the shoulder.
  const setback=straightSpokes ? .004 : .023;
  for (const rim of parts.slice(1)) rim.translate(0,-setback,0);
  return assemble(parts);
}

function disc(rad, y, col, seg = 12) {
  const c = new THREE.CircleGeometry(rad, seg);
  c.rotateX(-Math.PI / 2);
  c.translate(0, y, 0);
  return tint(c, col);
}

// ------------------------------------------------------------------ every other wheel

/** What an alloy is finished in: its face, its barrel and its centre cap. */
const TONES = {
  silver: { face: '#c8ccd0', barrel: '#8d9195', cap: '#a6aaae', lug: '#5d6266' },
  graphite: { face: '#3f444a', barrel: '#2c3034', cap: '#4b5056', lug: '#8b9094' },
};

/**
 * Cast faces: how many spokes, their half widths at the hub (`root`) and at the rim (`tip`), a
 * `slot` down the middle of each for a twin spoke, where the hub ends (a share of the rim's radius)
 * and how far the face dishes back to it.
 */
const FACES = {
  twin: { count: 5, root: 0.034, tip: 0.03, slot: 0.0075, hub: 0.32, dish: 0.018 },
  seven: { count: 7, root: 0.019, tip: 0.014, hub: 0.31, dish: 0.02 },
  ten: { count: 10, root: 0.011, tip: 0.0085, hub: 0.29, dish: 0.022 },
  star: { count: 5, root: 0.029, tip: 0.047, hub: 0.34, dish: 0.014 },
  multi: { count: 15, root: 0.0068, tip: 0.0056, hub: 0.31, dish: 0.02 },
  // Nearly closed, for the electric car: five wedges let the brake breathe.
  aero: { count: 5, root: 0.05, tip: 0.1, hub: 0.42, dish: 0.006 },
};

/** The kinds of wheel `wheelGeo` makes. */
export const RIMS = [...Object.keys(FACES), 'cap', 'truck', 'steel', 'nine'];

/**
 * A disc with openings cut through it: its front face, and the wall of each opening. The back of
 * a wheel's face is turned to the brake and its outer edge is inside the rim, so neither is made.
 * Faces +z; `dish(radius)` is how far each point is pressed forward of the flat.
 */
function pierced(radius, openings, depth, dish, segments = 14) {
  const face = new THREE.Shape();
  face.absarc(0, 0, radius, 0, Math.PI * 2, false);
  for (const outline of openings) face.holes.push(new THREE.Path().setFromPoints(outline.map(([x, y]) => new THREE.Vector2(x, y))));
  const front = new THREE.ShapeGeometry(face, segments).translate(0, 0, depth).toNonIndexed();
  front.deleteAttribute('uv');
  front.deleteAttribute('normal');
  const walls = openings.map((outline) => rim(outline, 0, depth, false, Infinity));
  for (const wall of walls) wall.deleteAttribute('normal');
  const casting = mergePositions([front, ...walls]);
  const pos = casting.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setZ(i, pos.getZ(i) + dish(Math.hypot(pos.getX(i), pos.getY(i))));
  casting.computeVertexNormals();
  return casting;
}

function mergePositions(list) {
  const total = list.reduce((n, g) => n + g.attributes.position.count, 0);
  const at = new Float32Array(total * 3);
  let offset = 0;
  for (const g of list) { at.set(g.attributes.position.array, offset); offset += g.attributes.position.array.length; }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(at, 3));
  return out;
}

/**
 * One disc with the openings cut out of it, so every spoke keeps its thickness and the rim and
 * hub stay joined by it. Made facing +z in the wheel's plane; the caller lays it on the axle.
 */
function castFace(ri, { count, root, tip, slot = 0, hub, dish }) {
  const openings = [];
  const r0 = Math.max(ri * hub, 0.074), r1 = ri - 0.013;
  const pitch = 2 * Math.PI / count;
  const half = (r) => root + (tip - root) * (r - r0) / (r1 - r0);
  const polar = (r, a) => [r * Math.cos(a), r * Math.sin(a)];
  const lean = (r) => Math.asin(Math.min(0.95, half(r) / r)); // the angle a spoke's edge stands off its centre line
  for (let i = 0; i < count; i++) {
    const a0 = i * pitch, a1 = a0 + pitch;
    const outline = [];
    // Out along one spoke, round under the rim, back along the next, and round the hub.
    for (let j = 0; j <= 3; j++) { const r = r0 + (r1 - r0) * j / 3; outline.push(polar(r, a0 + lean(r))); }
    const span = pitch - 2 * lean(r1);
    const arc = Math.max(2, Math.round(span / 0.26)); // a rim the eye takes for round, however wide the opening
    for (let j = 1; j < arc; j++) outline.push(polar(r1, a0 + lean(r1) + span * j / arc));
    for (let j = 0; j <= 3; j++) { const r = r1 - (r1 - r0) * j / 3; outline.push(polar(r, a1 - lean(r))); }
    const back = pitch - 2 * lean(r0);
    for (let j = 1; j < 3; j++) outline.push(polar(r0, a1 - lean(r0) - back * j / 3));
    openings.push(soften(outline, 0.006));
    if (slot) {
      const from = r0 + 0.028, to = r1 - 0.02;
      const groove = [];
      for (const [r, sign] of [[from, 1], [to, 1], [to, -1], [from, -1]]) groove.push(polar(r, a0 + sign * Math.asin(slot / r)));
      openings.push(soften(groove, 0.004));
    }
  }
  for (let i = 0; i < 5; i++) { // seats for the five nuts
    const x = 0.052 * Math.sin(i * Math.PI * 0.4), y = 0.052 * Math.cos(i * Math.PI * 0.4);
    openings.push(Array.from({ length: 6 }, (_, j) => [x + 0.0125 * Math.cos(j * Math.PI / 3), y - 0.0125 * Math.sin(j * Math.PI / 3)]));
  }
  return pierced(ri - 0.002, openings, 0.014, (radius) => dish * THREE.MathUtils.smoothstep(radius, r0, ri - 0.02));
}

const lathe = (profile, segments, color) => tint(new THREE.LatheGeometry(profile.map(([rad, y]) => new THREE.Vector2(rad, y)), segments), color);

/**
 * What is moulded into a tyre besides its shape. None of it is a triangle: the rubber's finish
 * draws it (Finishes.js), where the tyre says it is rubber (`tyre`, below). And none of it is
 * writing: every mark is a ring round the wheel or one cut repeated evenly round it, and the
 * band of the wall where a maker's name would be is left plain.
 *
 * Across the tread, stations are shares of half the tyre's width, from its middle. Up the wall
 * they are shares of its height, from the edge of the rim to the shoulder (tyreWall).
 */
export const TYRE = {
  groove: [0.14, 0.31], // the two grooves that are in the mesh: where each begins and ends
  outer: [0.525, 0.585], // a narrower groove each side of them, where the tread turns down to the shoulder
  blocks: 64, // cuts across each shoulder, this many round: from the outer groove out over the shoulder
  cut: 0.17, // … each this share of the way from one to the next across
  lean: 0.4, // … and leaning back, by this share of that at the tyre's edge
  sipe: 0.055, // the ribs between the grooves are cut across too, in step with the shoulders: this fine
  guard: [0.07, 0.25], // on the wall: a rib round the rim, which keeps a kerb off it
  rings: [0.43, 0.75], // two fine raised rings, and nothing between them
  ribbed: [0.8, 0.95], // a band of fine ribs under the shoulder …
  ribs: 360, // … this many round
};

/** Where a tyre's wall is, as radii: from the edge of its rim to where its shoulder turns over. */
export const tyreWall = (r, ri) => [ri + 0.008, r * 0.95];

/** A tyre's outer face from its bead to the middle of its tread: [radius, share of half its width] at each turn of it. */
export function tyreFace(r, ri) {
  const [g0, g1] = TYRE.groove, [w0, w1] = tyreWall(r, ri);
  return [[ri - 0.01, 0.8], [w0, 0.86], [r * 0.78, 0.99], [r * 0.87, 1.01], [w1, 0.9], [r * 0.989, 0.68],
    [r, 0.46], [r, g1], [r - 0.009, (g0 + g1) / 2], [r, g0]];
}

/**
 * The same for the tyre of a wheel matched to a photograph: a squarer shoulder, and a tread with
 * no grooves in the mesh (the finish shades them where they would be).
 */
export function fittedFace(r, ri) {
  return [
    [ri - 0.01, 0.80], [ri + 0.008, 0.86], [r*0.76, 0.98], [r*0.84, 1.02],
    [r*0.91, 0.97], [r*0.96, 0.86], [r*0.989, 0.68], [r, 0.43],
  ];
}

/**
 * A tyre about the y axis: bead, a sidewall that bulges, a rounded shoulder and two grooves in the
 * tread. (Each groove is a V: from where a tyre is seen, its floor is under a pixel wide.)
 * `userData.tyre` is its radius, its rim's and half its width, and where its middle is along the axle.
 */
function tyre(r, ri, h, segments = 28, at = 0) {
  const face = tyreFace(r, ri);
  // The inner sidewall is only ever seen edge on, under the car.
  const inner = [face[0], [r * 0.9, 0.97], ...face.slice(6)];
  const g = lathe([...inner.map(([rad, w]) => [rad, -w * h]), ...face.slice().reverse().map(([rad, w]) => [rad, w * h])], segments, '#151515');
  g.userData.tyre = [r, ri, h, at];
  return at ? g.translate(0, at, 0) : g;
}

/**
 * The parts of a wheel as one mesh, axis along x, which says which of itself is rubber: `tyre`
 * is noughts on the metal, and on a tyre what tyre() said of it.
 */
function assemble(parts) {
  const counts = parts.map((part) => (part.index ? part.index.count : part.attributes.position.count));
  const g = merge(parts);
  g.rotateZ(-Math.PI / 2);
  const rubber = new Float32Array(g.attributes.position.count * 4);
  let from = 0;
  parts.forEach((part, i) => {
    if (part.userData.tyre) for (let j = from; j < from + counts[i]; j++) rubber.set(part.userData.tyre, j * 4);
    from += counts[i];
  });
  g.setAttribute('tyre', new THREE.BufferAttribute(rubber, 4));
  return g;
}

/** A wheel nut: six flats and a cap. (Its foot is in its seat.) */
function nut(radius, height, x, y, z, color) {
  const flats = new THREE.CylinderGeometry(radius, radius * 1.1, height, 6, 1, true);
  const cap = new THREE.CircleGeometry(radius, 6).rotateX(-Math.PI / 2).translate(0, height / 2, 0);
  return [tint(flats.translate(x, y, z), color), tint(cap.translate(x, y, z), color)];
}

/** What's behind any open face: the dark well, the barrel's inner wall, a brake disc on its hat, the rim's lip. */
function rimWell(ri, h, tone, lip = true) {
  const parts = [disc(ri, h * 0.08, '#17181a', 20)];
  parts.push(lathe([[ri + 0.002, h * 0.88], [ri - 0.01, h * 0.6], [ri - 0.016, h * 0.1]], 24, tone.barrel));
  parts.push(disc(ri * 0.8, h * 0.2, '#7d8185', 24));
  parts.push(disc(ri * 0.5, h * 0.2 + 0.002, '#5a5e62', 16));
  parts.push(lathe([[ri * 0.36, h * 0.2], [ri * 0.36, h * 0.4], [0, h * 0.4]], 12, '#4f5357'));
  if (lip) parts.push(lathe([[ri - 0.012, h * 0.83], [ri - 0.005, h * 0.905], [ri + 0.004, h * 0.9], [ri + 0.005, h * 0.8]], 36, tone.face));
  return parts;
}

function alloy(ri, h, style, tone) {
  const parts = rimWell(ri, h, tone);
  const base = h * 0.905 - 0.018 - FACES[style].dish; // the hub sits back so the spokes' ends meet the lip
  parts.push(tint(castFace(ri, FACES[style]).rotateX(-Math.PI / 2).translate(0, base, 0), tone.face));
  for (let i = 0; i < 5; i++) parts.push(...nut(0.0085, 0.012, 0.052 * Math.sin(i * Math.PI * 0.4), base + 0.006, -0.052 * Math.cos(i * Math.PI * 0.4), tone.lug));
  // A plain domed cap: nothing is marked on it.
  parts.push(lathe([[0.034, base + 0.012], [0.03, base + 0.021], [0, base + 0.026]], 12, tone.cap));
  return parts;
}

/**
 * How far out from a wheel's middle plane the brake disc stands, and how much room there is
 * between it and the back of the spokes: where a caliper goes (it belongs to the car, not the
 * wheel, so it is the car's to make). Null for a wheel whose face is closed.
 */
export function brakeRoom(tw, style) {
  if (!FACES[style]) return null;
  const h = tw / 2;
  return { disc: h * 0.2, room: h * 0.905 - 0.018 - FACES[style].dish - h * 0.2 };
}

/** A steel wheel under a plain plastic cover: a shallow dome with a ring of vents near its edge. */
function coveredSteel(ri, h) {
  const top = h * 0.9;
  const parts = [];
  parts.push(lathe([[ri + 0.004, top - 0.03], [ri * 0.985, top - 0.017], [ri * 0.9, top - 0.008], [ri * 0.55, top - 0.001],
    [ri * 0.28, top + 0.004], [ri * 0.2, top + 0.011], [0, top + 0.012]], 28, '#bfc3c6'));
  for (let i = 0; i < 9; i++) {
    const vent = new THREE.CircleGeometry(1, 8).scale(0.0115, 0.028, 1).rotateX(-Math.PI / 2);
    parts.push(tint(vent.translate(0, top - 0.0055, -ri * 0.74).rotateY(i * Math.PI * 2 / 9), '#2b2d2f'));
  }
  return parts;
}

/** A truck's steel disc: hand holes round a hub that stands proud (the steering axle) or sits deep (a driven pair). */
function truckDisc(ri, h, deep) {
  const openings = [];
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4 + Math.PI / 8;
    openings.push(Array.from({ length: 10 }, (_, j) => [ri * 0.66 * Math.cos(a) + ri * 0.115 * Math.cos(-j * Math.PI / 5), ri * 0.66 * Math.sin(a) + ri * 0.115 * Math.sin(-j * Math.PI / 5)]));
  }
  const hubY = deep ? -0.075 : 0.03;
  // The disc is pressed into a cone between rim and hub.
  const plate = pierced(ri - 0.004, openings, 0.008, (radius) => hubY * (1 - THREE.MathUtils.smoothstep(radius, ri * 0.4, ri * 0.92)));
  const y = h * 0.62;
  const steel = '#b7babb';
  const parts = [disc(ri, h * 0.05, '#141516', 20), tint(plate.rotateX(-Math.PI / 2).translate(0, y, 0), steel)];
  parts.push(lathe([[ri - 0.01, h * 0.8], [ri - 0.003, h * 0.9], [ri + 0.004, h * 0.9], [ri + 0.007, h * 0.84]], 32, steel));
  parts.push(lathe([[ri + 0.002, h * 0.86], [ri - 0.006, y + 0.008]], 24, '#8f9294'));
  const hub = y + hubY + 0.008;
  parts.push(lathe([[ri * 0.34, hub], [ri * 0.33, hub + (deep ? 0.03 : 0.07)], [ri * 0.24, hub + (deep ? 0.045 : 0.1)], [0, hub + (deep ? 0.047 : 0.104)]], 16, '#6d7173'));
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI / 5;
    parts.push(...nut(0.013, 0.024, ri * 0.46 * Math.cos(a), hub + 0.012, ri * 0.46 * Math.sin(a), '#8a8e90'));
  }
  return parts;
}

/**
 * A wheel, axis along x with its face on +x (a wheel on the other side is the same one mirrored).
 *
 *   style  one of RIMS: an alloy (twin, seven, ten, star, multi, aero), a covered steel wheel (cap),
 *          a truck's disc (truck), or one of the two matched to a photograph (steel, nine)
 *   tone   silver or graphite, for the alloys
 *   dual   a second tyre inboard of the first, and the deep face of a driven pair (truck only)
 *
 * Every wheel says which of itself is rubber (`tyre`: see assemble), so that its tread can be
 * drawn on it.
 */
export function wheelGeo(r, tw, style = 'twin', { tone = 'silver', dual = false } = {}) {
  if (style === 'nine' || style === 'steel') return photoWheel(r, tw, style);
  const truck = style === 'truck';
  const ri = r * (truck ? 0.6 : style === 'cap' ? 0.66 : 0.7), h = tw / 2;
  const parts = [tyre(r, ri, h)];
  if (truck) parts.push(...truckDisc(ri, h, dual));
  else if (style === 'cap') parts.push(...coveredSteel(ri, h));
  else parts.push(...alloy(ri, h, FACES[style] ? style : 'twin', TONES[tone] ?? TONES.silver));
  // The inboard tyre of a pair is seen past the outer one: its tread and the gap between them.
  if (dual) parts.push(tyre(r, ri, h, 20, -(tw + 0.035)), disc(ri, -(tw + 0.035) + h * 0.5, '#1a1b1c', 16));
  return assemble(parts);
}

/**
 * The same wheel for the middle distance, where a spoke is less than a pixel: the tyre, and a face
 * of plain rings in the tones the real one averages to. It needn't turn, so it's merged into the body.
 */
export function wheelFar(r, tw, style = 'twin', { tone = 'silver', dual = false } = {}) {
  const truck = style === 'truck';
  const ri = r * (truck ? 0.6 : 0.7), h = tw / 2;
  const light = truck || style === 'cap' || style === 'steel' ? (style === 'steel' ? '#4b4d4e' : '#b9bcbe') : (TONES[tone] ?? TONES.silver).face;
  const blur = new THREE.Color(light).lerp(new THREE.Color('#1c1d1f'), style === 'cap' || truck ? 0.2 : style === 'aero' ? 0.25 : 0.5).getStyle();
  const back = dual ? -(tw + 0.035) - h : -h;
  const parts = [lathe([[ri, back], [r * 0.93, back], [r, back + 0.03], [r, h * 0.5], [r * 0.9, h], [ri, h * 0.86]], 14, '#151515')];
  const y = h * 0.8;
  const ring = (inner, outer, color) => tint(new THREE.RingGeometry(inner, outer, 14, 1).rotateX(-Math.PI / 2).translate(0, y, 0), color);
  parts.push(ring(ri * 0.9, ri, light), ring(ri * 0.3, ri * 0.9, blur), tint(new THREE.CircleGeometry(ri * 0.3, 10).rotateX(-Math.PI / 2).translate(0, y + 0.004, 0), light));
  const g = merge(parts);
  g.rotateZ(-Math.PI / 2);
  return g;
}
