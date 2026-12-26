import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { KINDS, axles, wagonDoors } from '../Kinds.js';
import { vehicleShadowGeometry } from '../VehicleShadow.js';
import { cbox, clipZ, densify, extrudeProfile, flip, glassStrip, inset, lerp2, merge, reveal, sidePanel, sink, tint } from './Parts.js';
import { archLiners, archLips, sill } from './Arches.js';
import { deform, passengerBody } from './Shell.js';
import { AMBER, headlamps, lampGeometry, taillamps } from './Lamps.js';
import { wingMirrors } from './Mirrors.js';
import { wheelFar, wheelGeo } from './Wheels.js';
import { roofSensors, sensorCarFascia, wagonDoorHandle, workPickupRack } from './Specials.js';
import { hull } from './Hull.js';
import { blankPlate, noseOpenings, tailOpenings } from './Fascia.js';

// ------------------------------------------------------------------ cars, SUVs, the van

/** How far the side glass sits behind its frame, and the two screens behind theirs. */
const SIDE_SET = 0.017, SCREEN_SET = 0.011;
const RUBBER = '#14161a', FRIT = '#0b0c0e', LINING = '#3b3e40';


/**
 * One kind of car, SUV, pickup or van, at one level of detail:
 *
 *   0  everything: the interior, wipers, handles and shut lines, and wheels that turn
 *   1  for the middle distance: a lighter body, no small parts, flat lamps, wheels merged in
 *   2  for far away: one hull of about fifteen hundred triangles, its glass and lamps as plain panels
 *
 * Parts are sorted as they're made. `trim` is in levels 0 and 1; `fine` only in 0; `rough` stands
 * in for fine parts at 1; `bulk` is the little that level 2 keeps of the trim.
 */
export function buildCar(k, curbSedan = false, level = 0) {
  const { L, W, H } = k;
  const [zf, zr] = axles(k);
  const F = L / 2, B = -L / 2;
  const z = (off) => F - off; // stations are measured back from the nose
  const cowl = z(k.cowl), deckZ = z(k.deckZ);
  const ev = k.lights === 'slim';
  const wagon = k === KINDS.curbWagon;
  const near = level === 0, far = level === 2;

  const bulk = [];
  const trim = far ? sink() : [];
  const fine = near ? [] : sink();
  const rough = level === 1 ? [] : sink();
  // Cargo vans carry a full-height metal box behind the cab.
  const lower = k.van ? extrudeProfile(densify([
    [B+0.06,k.clr+0.12], [B+0.2,k.clr], ...sill(k,[zr,zf]), [F-0.2,k.clr],
    [F,k.clr+0.16], [F+0.02,k.nose-0.2], [F-0.08,k.nose-0.02], [F-0.3,k.nose+0.03],
    [cowl,k.belt], [deckZ,k.belt], [deckZ-0.02,H-0.04], [B+0.08,H], [B,H-0.12], [B,k.clr+0.3],
  ], far ? 0.8 : 0.22), W, far ? 0 : 0.1)
    : passengerBody(k, trim, near ? {} : { sections: far ? 18 : 44, pocket: false });
  const body = [lower];
  const glass = [];
  const lights = [];
  const stops = [];
  const plus = [], minus = []; // the flashers on the +x and −x sides

  // Greenhouse: cowl → up the windshield → roof → down the back glass to the deck.
  const gw = W * (k.van ? 0.95 : 0.9);
  let gh;
  if (k.van) {
    gh = [[deckZ, k.belt], [cowl, k.belt], [z(k.roofF), H - 0.05], [deckZ, H - 0.05]];
  } else {
    const roofF = z(k.roofF), roofR = z(k.roofR);
    gh = [[deckZ,k.belt], [cowl,k.belt], [roofF+0.16,H-0.12], [roofF+0.04,H-0.051],
        [roofF-0.16,H-0.014], [(roofF+roofR)/2,H], [roofR+0.16,H-0.018],
        [roofR-0.018,H-0.057], [roofR-0.15,H-0.13]];
  }
  const sideX = gw / 2;
  const bz = wagon ? wagonDoors.pillar : k.van ? deckZ : (z(k.roofF) + z(k.roofR)) / 2 + 0.1;
  const sideOutline=gh.slice(), seal=inset(gh,.045);
  if(wagon){
    // The fixed light narrows towards the belt. Match its radiused corner
    // independently of the outer roof and the back window.
    seal[0][0]=-1.064;
    seal[6]=[-1.30,1.535];seal[7]=[-1.383,1.522];seal[8]=[-1.423,1.491];
    const edge=[[-1.428,1.459],[-1.420,1.425],[-1.226,1.124],[-1.172,1.078],[-1.126,1.059]];
    for(const [i,point] of edge.entries()){
      const t=(i+1)/(edge.length+1);
      sideOutline.push(gh[0].map((value,j)=>THREE.MathUtils.lerp(gh.at(-1)[j],value,t)));
      seal.push(point);
    }
  }
  const win=wagon ? inset(seal,.016) : inset(gh,.065);
  for (const side of [-1, 1]) {
    const panel = (points, lift) => sidePanel(points, side * (sideX + lift), side);
    for (let i = 0; i < sideOutline.length; i++) {
      const j = (i + 1) % sideOutline.length;
      body.push(panel([sideOutline[i], sideOutline[j], seal[j], seal[i]], 0));
      trim.push(tint(panel([seal[i], seal[j], win[j], win[i]], 0.002), '#24282b'));
    }
    if (!k.van) {
      const lower = seal.map(([zz, y]) => [zz, y - 0.014]);
      // Narrow brightwork follows the sill under both side windows.
      fine.push(tint(panel([seal[0],seal[1],lower[1],lower[0]], 0.004), '#b4bcba'));
    }
    // Each pane sits back from its frame, at the bottom of a rubber-lined opening. (The curb
    // wagon's side glass is as it was fitted to its photograph. Far away, a pane is a flush panel.)
    const set = wagon || far ? 0 : -SIDE_SET;
    const pane = (outline) => {
      glass.push(panel(outline, set));
      if (set) trim.push(tint(reveal(outline, side * (sideX + 0.002), side * (sideX + set)), RUBBER));
    };
    if (k.van || k.workRack) pane(win);
    else if(wagon){
      // The B-pillar leans back; a second narrow fixed light is visible
      // between the upright window seal and the painted rear pillar.
      const unshear=outline=>outline.map(([z,y])=>[z-wagonDoors.rake*(y-k.belt),y]);
      const window=win.map(([z,y])=>[z+wagonDoors.rake*(y-k.belt),y]);
      glass.push(panel(unshear(clipZ(window,bz+.048,1)),0));
      const back=unshear(clipZ(window,bz-.048,-1)), divider=wagonDoors.rearDivider;
      glass.push(panel(clipZ(back,divider+.016,1),0),panel(clipZ(back,divider-.016,-1),0));
      const pillar=unshear(clipZ(clipZ(window,bz-.048,1),bz+.048,-1));
      const post=clipZ(clipZ(back,divider-.016,1),divider+.016,-1);
      trim.push(tint(panel(pillar,.002),'#282b2e'),tint(panel(post,.003),'#282927'));
      // Looking through the near window, the far-side door posts and
      // quarter-panel lining still obscure the street behind the cabin.
      const lining=(outline,color)=>tint(sidePanel(outline,side*(sideX-.019),-side),color);
      trim.push(lining(pillar,'#555552'),lining(post,'#373a39'));
      for(let i=0;i<sideOutline.length;i++){
        const j=(i+1)%sideOutline.length;
        trim.push(lining([sideOutline[i],sideOutline[j],win[j],win[i]],'#51514c'));
      }
    }else {
      for (const [offset, direction] of [[0.048, 1], [-0.048, -1]]) pane(clipZ(win, bz + offset, direction));
      const pillar = clipZ(clipZ(win, bz - 0.048, 1), bz + 0.048, -1);
      (far ? bulk : trim).push(tint(panel(pillar, 0.002), '#26282b'));
      trim.push(tint(sidePanel(pillar, side * (sideX - 0.03), -side), LINING));
    }
    if (!wagon) {
      // Lined on the inside, so the far pillars are seen through the near windows and not the street.
      for (let i = 0; i < sideOutline.length; i++) {
        const j = (i + 1) % sideOutline.length;
        trim.push(tint(sidePanel([sideOutline[i], sideOutline[j], win[j], win[i]], side * (sideX - 0.03), -side), LINING));
      }
    }
  }
  // The roof and the two screens are one skin over crowned cross-sections, rolled over into the
  // sides along the cant rails. Its normals are worked out for the whole of it before it is sorted
  // into painted metal and panes, so the light runs unbroken from the bonnet's edge to the boot's.
  const crown = (u) => {
    const w = Math.max(0, (Math.abs(u) - 0.8) / 0.2);
    return 0.032 * (1 - u * u) + 0.026 * Math.sqrt(Math.max(0, 1 - w * w));
  };
  const PANE = 0.89; // the screens reach this far across; the pillars are outside it
  const across = near ? [-1, -0.985, -0.95, -PANE, -0.67, -0.45, -0.22, 0, 0.22, 0.45, 0.67, PANE, 0.95, 0.985, 1]
    : far ? [-1, -PANE, 0, PANE, 1] : [-1, -0.96, -PANE, -0.45, 0, 0.45, PANE, 0.96, 1];
  const edges = [];
  for (let edge = 1; edge < gh.length; edge++) {
    const a = gh[edge], b = gh[(edge + 1) % gh.length];
    const glazed = edge === 1 || (!k.van && edge === gh.length - 1);
    // Out of the screen: forwards and up for the windshield, backwards and up for the back glass.
    const run = Math.hypot(b[0] - a[0], b[1] - a[1]);
    let nz = -(b[1] - a[1]) / run, ny = (b[0] - a[0]) / run;
    if (nz * (edge === 1 ? 1 : -1) < 0) { nz = -nz; ny = -ny; }
    const point = (u, v, set = 0) => {
      const [z, y] = lerp2(a, b, v);
      return [u * sideX, y + crown(u) * Math.max(0, (y - k.belt) / (H - k.belt)) - set * ny, z - set * nz];
    };
    edges.push({ glazed, run, point, bands: glazed ? [0, 0.06, 0.93, 1] : [0, 1] });
  }
  {
    // One grid over all of it: a row at each end of each band, a column at each cut.
    const rows = [];
    for (const [e, edge] of edges.entries()) for (const [j, v] of edge.bands.entries()) if (j || !e) rows.push({ edge, v, band: j });
    const grid = new THREE.BufferGeometry();
    const at = [], faces = [];
    for (const { edge, v } of rows) for (const u of across) at.push(...edge.point(u, v));
    const columns = across.length;
    for (let r = 1; r < rows.length; r++) for (let c = 1; c < columns; c++) {
      const p = (r - 1) * columns + c - 1, q = r * columns + c - 1;
      faces.push(p, p + 1, q + 1, p, q + 1, q);
    }
    grid.setAttribute('position', new THREE.Float32BufferAttribute(at, 3));
    grid.setIndex(faces);
    grid.computeVertexNormals();
    const normals = grid.attributes.normal;
    // Where the skin turns down into the side, it ends square to it.
    for (let r = 0; r < rows.length; r++) for (const c of [0, columns - 1]) {
      const i = r * columns + c, t = Math.max(0, Math.min(1, (at[i * 3 + 1] - k.belt) / (H - k.belt)));
      const n = new THREE.Vector3().fromBufferAttribute(normals, i).lerp(new THREE.Vector3(c ? 1 : -1, 0, 0), 0.75 * t).normalize();
      normals.setXYZ(i, n.x, n.y, n.z);
    }
    const metal = { position: [], normal: [] }, panes = { position: [], normal: [] };
    for (let r = 1; r < rows.length; r++) {
      const { edge, band } = rows[r];
      const low = edge.bands[band - 1], high = rows[r].v;
      for (let c = 1; c < columns; c++) {
        const left = across[c - 1], right = across[c];
        const pane = edge.glazed && band === 2 && left >= -PANE && right <= PANE;
        const set = pane && !far ? SCREEN_SET : 0;
        const to = pane ? panes : metal;
        const corner = [[r - 1, c - 1, left, low], [r - 1, c, right, low], [r, c, right, high], [r, c - 1, left, high]];
        for (const i of [0, 1, 2, 0, 2, 3]) {
          const [row, column, u, v] = corner[i];
          to.position.push(...(set ? edge.point(u, v, set) : at.slice((row * columns + column) * 3, (row * columns + column) * 3 + 3)));
          to.normal.push(normals.getX(row * columns + column), normals.getY(row * columns + column), normals.getZ(row * columns + column));
        }
      }
    }
    for (const [list, sheet] of [[body, metal], [glass, panes]]) {
      if (!sheet.position.length) continue;
      const surface = new THREE.BufferGeometry();
      surface.setAttribute('position', new THREE.Float32BufferAttribute(sheet.position, 3));
      surface.setAttribute('normal', new THREE.Float32BufferAttribute(sheet.normal, 3));
      list.push(surface);
    }
  }
  const patch = (corners, both = false) => {
    const surface = new THREE.BufferGeometry();
    surface.setAttribute('position', new THREE.Float32BufferAttribute(corners.flat(),3));
    surface.setIndex(both ? [0,1,2,0,2,3,0,2,1,0,3,2] : [0,1,2,0,2,3]);
    surface.computeVertexNormals();
    return both ? surface.toNonIndexed() : surface;
  };
  for (const [e, { glazed, run, point, bands }] of edges.entries()) {
    if (!glazed) continue;
    if (!e) {
      for (const anchor of [-0.53, 0.31]) {
        fine.push(glassStrip(point, [anchor - 0.19, 0.075], [anchor + 0.09, 0.16], 0.028, 0.016, '#35393a'));
        fine.push(glassStrip(point, [anchor - 0.22, 0.13], [anchor + 0.42, 0.19], 0.029, 0.021, '#202324'));
      }
    } else {
      for (let row = 0; row < 6; row++) {
        const v = 0.22 + row * 0.105;
        fine.push(glassStrip(point, [-0.83, v], [0.83, v], 0.005, -0.009, '#67564e'));
      }
      if (k.hatch) {
        fine.push(glassStrip(point, [-0.08, 0.89], [0.28, 0.77], 0.032, -0.024, '#373a3c'));
        fine.push(glassStrip(point, [0.01, 0.80], [0.64, 0.73], 0.038, -0.027, '#232627'));
      }
      // The third brake lamp, inside the top of the rear glass (fastbacks too). Far away the
      // glass is a solid panel, and the lamp is on the outside of it.
      const [x, y, zz] = point(0, far ? 0.105 : bands[1] + 0.105 / run, far ? -0.012 : SCREEN_SET + 0.014);
      stops.push(cbox(0.35, 0.03, 0.02, x, y, zz, '#641723'));
    }
    if (far) continue;
    // The glass lies in from the painted surround, between rubber walls, with a black band printed round its edge.
    const set = SCREEN_SET, lift = set - 0.0015;
    const [low, high] = [bands[1], bands[2]];
    const band = 0.045 / run;
    const inside = across.filter((u) => u >= -PANE && u <= PANE);
    for (let c = 1; c < inside.length; c++) {
      const left = inside[c - 1], right = inside[c];
      for (const v of [low, high]) trim.push(tint(patch([point(left,v), point(right,v), point(right,v,set), point(left,v,set)], true), RUBBER));
      fine.push(tint(patch([point(left,low,lift), point(right,low,lift), point(right,low+band*1.5,lift), point(left,low+band*1.5,lift)]), FRIT));
      fine.push(tint(patch([point(left,high-band,lift), point(right,high-band,lift), point(right,high,lift), point(left,high,lift)]), FRIT));
    }
    for (const u of [-PANE, PANE]) {
      trim.push(tint(patch([point(u,low), point(u,high), point(u,high,set), point(u,low,set)], true), RUBBER));
      const inner = u - Math.sign(u) * 0.04 / sideX;
      const [u0, u1] = [Math.min(u, inner), Math.max(u, inner)];
      fine.push(tint(patch([point(u0,low,lift), point(u1,low,lift), point(u1,high,lift), point(u0,high,lift)]), FRIT));
    }
  }
  const dashboard = k.belt + 0.025;
  trim.push(cbox(gw * 0.92, 0.10, 0.32, 0, dashboard, cowl - 0.20, '#363b3d'));
  for (const xx of [-0.27, 0.29]) fine.push(cbox(0.51, 0.018, 0.028, xx, k.belt + 0.065, cowl - 0.065, '#171a1c'));
  // The headliner, so a low look through the side glass doesn't find the sky.
  if (!wagon) {
    const [from, to] = k.van ? [deckZ + 0.05, z(k.roofF) - 0.1] : [z(k.roofR) + 0.18, z(k.roofF) - 0.18];
    trim.push(cbox(gw * 0.86, 0.012, to - from, 0, H - (k.van ? 0.11 : 0.06), (from + to) / 2, '#3c3f41'));
  }
  const frontSeatZ = cowl - (k.van ? 0.78 : 0.93);
  if (k === KINDS.curbWagon) {
    // IMG_0212 shows the back of a mirror and a small hanging silhouette.
    // Shape and depth of its unseen face are estimated.
    const mirrorZ=cowl-.56, mirrorY=H-.158;
    trim.push(cbox(.026,.071,.034,0,mirrorY+.049,mirrorZ+.018,'#27292a',.36));
    const housing=new RoundedBoxGeometry(.237,.075,.043,2,.017);
    housing.rotateY(-.13).translate(0,mirrorY,mirrorZ);
    trim.push(tint(housing,'#252a2b'));
    trim.push(cbox(.002,.044,.002,-.014,mirrorY-.055,mirrorZ,'#333432'));
    const pendant=new THREE.Shape();
    pendant.moveTo(-.014,0);pendant.lineTo(.011,0);pendant.lineTo(.018,-.020);
    pendant.lineTo(.010,-.024);pendant.lineTo(.016,-.035);pendant.lineTo(.004,-.041);
    pendant.lineTo(.005,-.051);pendant.lineTo(-.006,-.051);pendant.lineTo(-.006,-.042);
    pendant.lineTo(-.017,-.038);pendant.lineTo(-.011,-.026);pendant.lineTo(-.018,-.019);
    pendant.closePath();
    const tag=new THREE.ExtrudeGeometry(pendant,{depth:.003,bevelEnabled:false});
    tag.rotateY(-.43).translate(-.014,mirrorY-.077,mirrorZ);
    trim.push(tint(tag,'#343336'));
    const slip=cbox(.14,.002,.09,.21,dashboard+.052,cowl-.19,'#dfddcd');
    trim.push(slip,cbox(.068,.075,.002,-.32,dashboard+.087,cowl-.13,'#c1cbb9',-.21));

    const wellLength=cowl-deckZ-.34, wellZ=(cowl+deckZ)/2-.02;
    trim.push(cbox(gw*.96,.058,wellLength,0,.45,wellZ,'#424240'));
    for(const side of [-1,1]){
      trim.push(cbox(.065,.52,wellLength,side*gw*.478,.73,wellZ,'#444648'));
      trim.push(cbox(.108,.065,wellLength,side*gw*.464,k.belt-.010,wellZ,'#36393a'));
    }
    const seat=(w,h,d,r,x,y,z,angle,color)=>{
      const shape=new RoundedBoxGeometry(w,h,d,2,r);
      shape.rotateX(angle).translate(x,y,z);trim.push(tint(shape,color));
    };
    for(const seatZ of [frontSeatZ,deckZ+.61])for(const x of [-gw*.24,gw*.24]){
      seat(.46,.13,.44,.057,x,.61,seatZ+.16,-.06,'#545657');
      seat(.438,.506,.134,.061,x,.891,seatZ,-.14,'#505354');
      seat(.321,.323,.027,.013,x,.902,seatZ+.070,-.14,'#5d6060');
      for(const offset of [-.056,.056])
        trim.push(cbox(.011,.063,.012,x+offset,1.155,seatZ-.043,'#888d8b'));
      seat(.223,.142,.129,.049,x,1.243,seatZ-.055,-.10,'#494c4d');
    }
  } else {
    for (const seatZ of k.van || k.workRack ? [frontSeatZ] : [frontSeatZ, deckZ + 0.61]) {
      for (const xx of [-gw * 0.24, gw * 0.24]) {
        const back = new THREE.SphereGeometry(1, 12, 8).scale(0.236, 0.30, 0.092);
        back.rotateX(-0.12).translate(xx, k.belt - 0.10, seatZ);
        fine.push(tint(back, '#4e5152'));
        const headrest = new THREE.SphereGeometry(1, 12, 8).scale(0.122, 0.094, 0.072);
        headrest.translate(xx, k.belt + 0.225, seatZ - 0.052);
        fine.push(tint(headrest, '#43474a'));
        // From across the street, a seat is its outline against the far windows.
        rough.push(cbox(0.4, 0.5, 0.12, xx, k.belt - 0.06, seatZ, '#4e5152', -0.12));
        rough.push(cbox(0.2, 0.15, 0.1, xx, k.belt + 0.235, seatZ - 0.052, '#43474a'));
      }
    }
  }
  const steering = new THREE.TorusGeometry(0.15, 0.018, 6, 18);
  steering.rotateX(0.42).translate(-gw * 0.24, k.belt + 0.09, cowl - 0.51);
  fine.push(tint(steering, '#24282a'));
  // The central hood stamping rises toward the cowl, catching a narrow highlight
  // along each shoulder. Its perimeter tapers into the existing hood profile.
  if (k.van) {
    const hood = new THREE.PlaneGeometry(1, 1, 8, 5);
    const verts = hood.attributes.position;
    for (let i = 0; i < verts.count; i++) {
      const across = verts.getX(i) * 2, along = verts.getY(i) + 0.5;
      const zz = THREE.MathUtils.lerp(F - 0.31, cowl + 0.01, along);
      const top = THREE.MathUtils.lerp(k.nose + 0.03, k.belt, along);
      const shoulder = Math.min(1, (1 - Math.abs(across)) * 8);
      verts.setXYZ(i, across * W * (0.28 + 0.11 * along),
        top + 0.004 + shoulder * 0.034 * Math.sin(Math.PI * along), zz);
    }
    hood.computeVertexNormals();
    body.push(hood);
  }

  wingMirrors(k, far ? sink() : body, trim, far ? sink() : glass, { plus: far ? sink() : plus, minus: far ? sink() : minus });

  const dark = '#141516', chrome = '#b8bcc0', seam = '#0e0f10';

  // Underbody and wheel wells, so you never see daylight under the car.
  const inner = W / 2 - k.tw - 0.09;
  (far ? bulk : trim).push(cbox(inner * 2, Math.max(0.08, k.clr - 0.06), L - 0.5, 0, (k.clr + 0.12) / 2 + 0.02, 0, '#0d0d0e'));
  trim.push(...archLiners(k, [zf, zr], W - 0.12));
  trim.push(cbox(W * 0.86, 0.04, 0.6, 0, k.clr + 0.02, F - 0.45, '#0d0d0e')); // front splash shield
  // The rolled edge of each wheel opening, in the car's own paint.
  if (near && !k.van) body.push(...archLips(k, [zf, zr]));

  // Headlamps, set into the flat of the nose, and the grille and intake between and below them.
  // (The driverless car's follow its own grille and wings. EVs have a smooth nose.)
  const lamps = { body: far ? sink() : body, trim: far ? bulk : trim, fine, bulk, fixed: lights, stops, plus, minus };
  if (k.autonomous) {
    sensorCarFascia(k, trim, lights);
    blankPlate(k.clr + 0.1, F + 0.034, 1, lamps, level);
  } else {
    // (A van's nose leans forward a little: its lamps and grille stand on the foremost of it.)
    const face = k.van ? F + 0.02 : F;
    const hy = headlamps(k, face, k.nose - (k.van ? 0.21 : 0.1), lamps, level);
    noseOpenings(k, face, hy, lamps, level);
  }
  // A small repeater on each front wing flashes with them.
  if (!far) for (const s of [-1, 1]) (s > 0 ? plus : minus).push(cbox(0.02, 0.035, 0.07, s * (W / 2 + 0.002), k.clr + 0.3, F - 0.35, AMBER));

  if(wagon){
    // A moulded lower valance rolls under the bumper below the plate.
    // Follow the rear sweep in small sections so neither corner clips the skin.
    const points=[],faces=[],sections=28;
    for(const [halfWidth,height,dz] of [[.83,.004,.004],[.87,.033,-.015],
      [.92,.096,-.024],[.92,.114,-.014],[.915,.121,-.003]]){
      for(let j=0;j<=sections;j++){
        const u=2*j/sections-1;
        points.push(u*halfWidth*W/2,k.clr+height+.023*u*u,B+dz);
        const i=points.length/3-1;
        if(j && i>sections){const a=i-sections-2;faces.push(a,i-1,i,a,i,a+1);}
      }
    }
    const valance=new THREE.BufferGeometry();
    valance.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
    valance.setIndex(faces);valance.computeVertexNormals();trim.push(tint(valance,'#4c5050'));
  } else {
    // The valance under the boot and the rear plate, blank in its pocket.
    tailOpenings(k, B, k.van ? 0.75 : k.pickup ? k.deck - 0.42 : k.deck - 0.37, lamps, level, { pipe: !ev });
  }

  if (curbSedan) {
    // The photographed front wing has a tapered two-bar vent and a small
    // pale side repeater. Both follow the deformation of the sheet metal.
    const ventZ = zf - .35, ventY = k.belt - .16;
    for (const side of [-1,1]) {
      const face = (outline, lift, shade) => tint(sidePanel(
        outline.map(([dz,dy]) => [ventZ+dz,ventY+dy]), side*(W/2+lift), side), shade);
      fine.push(face([[-.125,.029],[.134,.035],[.089,-.032],[-.101,-.027]], .007, chrome));
      fine.push(face([[-.108,.017],[.110,.022],[.079,-.019],[-.092,-.017]], .009, '#42494a'));
      fine.push(face([[-.099,.001],[.095,.006],[.087,-.003],[-.095,-.009]], .011, chrome));
      fine.push(face([[-.071,-.12],[-.041,-.129],[.004,-.12],[-.001,-.102],[-.056,-.105]],
        .009,'#c6c8c1'));
    }
  }
  // Handles follow the two door openings shaded by vehiclePaint.
  for (const s of [-1, 1]) {
    if(wagon)continue;
    const handles = k.workRack ? [deckZ+.22] : k.van ? [cowl - 0.55] : k.doors === 2 ? [bz + 0.22] : [bz + 0.22, bz - 0.75];
    for (const dz of handles) fine.push(cbox(k.autonomous ? 0.012 : 0.025, k.autonomous ? 0.024 : 0.035, 0.18, s * (W / 2 + 0.008), k.belt - 0.09, dz, k.autonomous ? '#c3c2bd' : chrome));
  }
  if (k.lights === 'suv' || k.van) {
    // Black arch cladding and side sills, the SUV/van tell.
    for (const s of [-1, 1]) {
      trim.push(cbox(0.03, 0.13, k.wb - 2 * k.r - 0.25, s * (W / 2 + 0.005), k.clr + 0.07, (zf + zr) / 2, dark));
    }
  }
  if (k.lights === 'suv' || k.rails) {
    const rf = z(k.roofF), rr = z(k.roofR);
    for (const s of [-1, 1]) {
      trim.push(cbox(0.045, 0.035, (rf - rr) * 0.9, s * gw * 0.36, H + 0.075, (rf + rr) / 2, dark));
      for (const f of [-0.4, 0, 0.4]) trim.push(cbox(0.05, 0.06, 0.09, s * gw * 0.36, H + 0.04, (rf + rr) / 2 + f * (rf - rr), dark)); // its feet
    }
  }
  if (k.slider) {
    // The track the rear door slides back along, under the quarter window.
    for (const s of [-1, 1]) fine.push(cbox(0.012, 0.024, 1.05, s * (W / 2 + 0.004), k.belt - 0.07, bz - 1.2, seam));
  }
  if (k.van) {
    for (const s of [-1, 1]) {
      // Cargo box rub strip, C-pillar seam and upper clearance lamp.
      trim.push(cbox(.03, .115, k.wb - 1.1, s * (W / 2 + .008), .67, (zf + zr) / 2, dark));
      fine.push(cbox(.018, H - k.belt - .21, .016, s * W / 2, (H + k.belt - .21) / 2, deckZ - 1.3, seam));
      lights.push(cbox(.05, .055, .12, s * W / 2, H - .18, B + .32, '#a8101a'));
      fine.push(cbox(0.012, 0.04, 1.1, s * (W / 2 + 0.006), k.belt + 0.25, deckZ - 1.95, seam)); // sliding-door rail
    }
    fine.push(cbox(0.02, H - k.clr - 0.4, 0.02, 0, (H + k.clr) / 2 + 0.05, B - 0.012, seam));
  }

  // Rear-facing stamps use the same bumper sweep as their surrounding sheet metal.
  const rearPanel = (outline, zz, color) =>
    tint(sidePanel(outline, -zz, 1).rotateY(Math.PI / 2), color);
  if (k.hatch) {
    const rr = z(k.roofR);
    const lip = [[rr + 0.08, H - 0.02], [rr + 0.06, H + 0.036],
      [rr - 0.13, H + 0.025], [rr - 0.15, H - 0.003]];
    if (!far) body.push(extrudeProfile(lip, gw * 0.93, 0.018));
    if(wagon){
      // A fine shadow traces the rounded hatch corners above the bumper.
      // Fold the single ribbon through the corners so the join has no overlap.
      const half = W * .32, floor = .635, radius = .065, gap = .0038;
      const path = [[-half, k.deck-.16, 1, 0]];
      for (const side of [-1, 1]) {
        for (let j=0; j<=6; j++) {
          const angle = (side<0 ? Math.PI : -Math.PI/2) + j*Math.PI/12;
          const dx=Math.cos(angle), dy=Math.sin(angle);
          path.push([side*(half-radius)+radius*dx, floor+radius+radius*dy, -dx, -dy]);
        }
        // The bottom edge must follow the bumper sweep through the centre.
        if (side<0) for (let j=1; j<12; j++) path.push([(half-radius)*(j/6-1),floor,0,1]);
      }
      path.push([half, k.deck-.16, -1, 0]);
      const vertices=[], faces=[];
      for (const [x,y,nx,ny] of path) {
        const i=vertices.length/3;
        vertices.push(x,y,B-.013, x+gap*nx,y+gap*ny,B-.013);
        if (i) faces.push(i-2,i-1,i, i,i-1,i+1);
      }
      const ribbon = new THREE.BufferGeometry();
      ribbon.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
      ribbon.setIndex(faces);
      ribbon.computeVertexNormals();
      trim.push(tint(ribbon, '#666561'));
      trim.push(cbox(.316,.160,.007,0,.475,B+.052,'#383d3d'));
      trim.push(cbox(.215,.016,.037,0,.575,B+.014,'#353a3a'));
    }else{
      const floor = k.clr + 0.22, top = k.deck - 0.16, half = W * 0.32;
      for (const side of [-1, 1]) {
        const path = [[half, top], [half * 0.99, floor + 0.085], [half * 0.89, floor],
          [half * 0.89 - 0.005, floor + 0.011], [half * 0.99 - 0.011, floor + 0.089], [half - 0.011, top]];
        fine.push(rearPanel(path.map(([x,y]) => [side*x,y]), B - 0.014, '#363a3c'));
      }
      fine.push(cbox(half * 1.78, 0.012, 0.01, 0, floor + 0.005, B - 0.016, '#363a3c'));
      const py = k.deck - 0.36;
      trim.push(rearPanel([[-0.255,py+0.096], [0.255,py+0.096], [0.209,py-0.098],
        [-0.209,py-0.098]], B - 0.019, '#5b6061'));
      trim.push(cbox(0.21, 0.022, 0.045, 0, py + 0.11, B - 0.025, '#343739'));
    }
  }
  if(k.pickup){
    const lo=B+.20,hi=deckZ-.15,mid=(lo+hi)/2,len=hi-lo;
    // Black bed liner, stamped floor ribs and the wheel tubs inside the box.
    trim.push(cbox(W*.85,.02,len,0,.820,mid,'#3d4040'));
    for(let i=-6;i<=6;i++)fine.push(cbox(.027,.018,len-.07,i*.127,.838,mid,'#515352'));
    trim.push(cbox(W*.85,.38,.035,0,1.017,lo+.018,'#484b49'));
    trim.push(cbox(W*.85,.38,.035,0,1.017,hi-.018,'#484b49'));
    for(const side of [-1,1]){
      trim.push(cbox(.027,.38,len,side*W*.423,1.017,mid,'#484b49'));
      const tub=new THREE.SphereGeometry(1,16,8,0,2*Math.PI,0,Math.PI/2);
      tub.scale(.17,.21,.53).translate(side*W*.425,.828,zr);
      trim.push(tint(tub,'#454746'));
      trim.push(cbox(.095,.018,len+.075,side*.945*W/2,k.deck+.005,mid,'#393d3c'));
      trim.push(cbox(.018,.37,.024,side*W*.39,k.deck-.224,B-.008,'#656864'));
      trim.push(cbox(.033,.20,k.wb-.72,side*(W/2+.012),k.clr+.11,(zf+zr)/2,'#343638'));
      // Dark moulded flares follow the cutout at both axles.
      for(const axle of [zf,zr]){
        const outer=[],inner=[];
        for(let j=0;j<=18;j++){
          const theta=-.08+(Math.PI+.16)*j/18, c=Math.cos(theta),s=Math.sin(theta);
          outer.push([axle+Math.sign(c)*Math.abs(c)**.74*(k.r+.112),
            Math.max(k.clr,k.r+Math.sign(s)*Math.abs(s)**.74*(k.r+.13))]);
          inner.push([axle+c*(k.r+.063),Math.max(k.clr,k.r+s*(k.r+.063))]);
        }
        const flare=sidePanel([...outer,...inner.reverse()],side*(W/2+.021),side);
        trim.push(tint(flare,'#383a3a'));
      }
    }
    // Rear step bumper, inset tread and the narrow gap under the tailgate.
    trim.push(cbox(W*.92,.13,.13,0,k.clr+.078,B-.055,'#a8aaaa'));
    trim.push(cbox(W*.80,.022,.13,0,k.clr+.147,B-.068,'#323535'));
    trim.push(cbox(W*.71,.013,.010,0,.68,B-.018,'#535653'));
    trim.push(cbox(.23,.065,.021,0,k.deck-.099,B-.012,'#383b3a'));
  }
  // Tail lamps. The curb wagon's wrap its glazed corner and the pickup's stand at the ends of its
  // bed; every other kind has a cluster set into the flat of its tail.
  const tail = '#a8101a', tailHi = '#821a25', rev = '#d6d6d6'; // (the two fitted to a photograph keep their own reds)
  const custom = k.lights === 'pillar' || k.pickup;
  const ty = custom ? k.deck - 0.1
    : k.van ? taillamps(k, B, 1.384, lamps, 'column', level) : taillamps(k, B, k.deck - 0.15, lamps, undefined, level);
  for (const s of [-1, 1]) {
    if (k.lights==='pillar') {
      // Red lens wraps from the side stamping onto the sloped hatch edge.
      // Stay on the same undeformed corner as the glass, then bend all the
      // lamp parts with the surrounding body in the regular finishing pass.
      if (far) continue; // (its side lamps are part of the glazed corner)
      const top=gh.at(-1), bottom=gh[0];
      const corner=(v)=>lerp2(bottom,top,v);
      // Cross sections carry the face around the corner without a painted
      // strip between side and back. Small ribs sit under the clear lens.
      const points=[],indices=[],colors=[],tintColor=new THREE.Color();
      const rows=near ? 44 : 10,columns=near ? 40 : 10;
      const reflector=new THREE.Color('#cb3435'),redCup=new THREE.Color('#70101b');
      const clearCup=new THREE.Color('#c9d2d2');
      for(let i=0;i<=rows;i++){
        const v=i/rows, [zz,y]=corner(.014+.97*v);
        const crown=Math.sin(Math.PI*v)**.51;
        const depth=.052+.118*crown,width=.044+.104*crown;
        for(let j=0;j<=columns;j++){
          const u=j/columns;
          let x,dz;
          if(u<.4){
            x=sideX+.008+.025*u/.4;
            dz=THREE.MathUtils.lerp(depth,.027,u/.4);
          }else if(u<=.7){
            const a=(u-.4)*Math.PI/.6;
            x=sideX-.024+.057*Math.cos(a);
            dz=.027-.057*Math.sin(a);
          }else{
            const t=(u-.7)/.3;
            x=sideX-THREE.MathUtils.lerp(.024,width,t);
            dz=-.030+.020*t;
          }
          // Two scalloped red reflector cups and a narrow clear insert. The
          // pressed facets change direction where the two chambers meet.
          const upper=v>.49,centerY=upper ? .73 : .265;
          const bowl=Math.hypot((u-.49)*1.93,(v-centerY)*(upper?3.75:4.30));
          const flute=.5+.5*Math.cos(30*u+(upper?7:-5)*(v-centerY)+1.9*bowl);
          const rim=Math.min(u,1-u,1.6*v,1.6*(1-v));
          // Rounded corners on the fluted reverse lens, with narrow chrome
          // shoulders visible through the red cover at the hatch corner.
          const rx=Math.abs(u-.781)-.044,ry=Math.abs(v-.513)-.127;
          const clearEdge=Math.hypot(Math.max(rx,0),Math.max(ry,0))+Math.min(Math.max(rx,ry),0)-.024;
          const bulge=.006*Math.sin(Math.PI*u)*crown+.002*flute*Math.max(0,1-bowl);
          x+=bulge*Math.cos(u*Math.PI/2);
          dz-=bulge*Math.sin(u*Math.PI/2);
          points.push(s*x,y+.055*(1-(x/sideX)**2)*v,zz+dz);
          tintColor.copy(redCup).lerp(reflector,.20+.68*flute*Math.max(0,1-Math.abs(bowl-.60)));
          if(Math.abs(v-.49)<.014)tintColor.multiplyScalar(.74);
          const clearMix=1-THREE.MathUtils.smoothstep(clearEdge,-.008,.015);
          clearCup.setRGB(.41+.30*flute,.44+.32*flute,.44+.34*flute);
          tintColor.lerp(clearCup,clearMix);
          if(rim<.026)tintColor.set(rim<.008?'#b2aea2':'#442d32');
          colors.push(tintColor.r,tintColor.g,tintColor.b);
          if(i && j){
            const n=i*(columns+1)+j,above=n-columns-1;
            indices.push(above-1,above,n-1,above,n,n-1);
          }
        }
      }
      const lamp=new THREE.BufferGeometry();
      lamp.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
      lamp.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
      lamp.setIndex(indices);lamp.computeVertexNormals();
      if(s<0)flip(lamp);
      stops.push(lamp);
      continue;
    }
    if (k.pickup) {
      // The upright lens wraps onto the end of the bedside. Its reverse
      // and brake inserts fit within the same narrow housing.
      const lx=s*(W/2-.105),cy=k.deck-.204;
      trim.push(cbox(.163,.309,.036,lx,cy,B-.019,'#513c3c'));
      lights.push(cbox(.139,.284,.027,lx,cy,B-.043,tail));
      lights.push(cbox(.113,.039,.010,lx,cy-.049,B-.061,rev));
      stops.push(cbox(.116,.037,.010,lx,cy+.076,B-.061,tailHi));
      (s > 0 ? plus : minus).push(cbox(.113,.037,.010,lx,cy+.014,B-.061,AMBER)); // the flasher, between them
      continue;
    }
    // A red marker on each rear quarter, as the amber one on each front wing.
    if (!k.van && !far) lights.push(cbox(0.02, 0.035, 0.09, s * (W / 2 + 0.002), k.clr + 0.3, B + 0.36, '#c9141f'));
  }
  if (k.van) stops.push(cbox(0.3, 0.04, 0.03, 0, H - 0.1, B - 0.01, tailHi)); // third brake light

  const wheelAt=[-1,1].flatMap(side=>[zf,zr].map(z=>[side*(W/2-k.tw/2-.04),z]));
  const rims = curbSedan ? 'nine' : k.rims ?? 'twin', rim = { tone: k.rimColor };
  if (far) return hull(k, { body, glass, bulk, lights: [...lights, ...plus, ...minus], stops }, wheelAt);

  const parts = { body: merge(body), glass: merge(glass), trim: merge(near ? [...trim, ...fine] : [...trim, ...rough]) };
  if (wagon) {
    // Each pane ends at the pillar. Encode its tint and transmission in
    // vertex RGBA so both panes retain the shared grazing-angle reflection.
    const position=parts.glass.attributes.position;
    const paneTint=new THREE.Float32BufferAttribute(new Float32Array(position.count*4),4);
    for (let i=0;i<position.count;i++) {
      if (position.getZ(i)+wagonDoors.rake*(position.getY(i)-k.belt)>bz) paneTint.setXYZW(i,.84,.96,1,.28);
      else paneTint.setXYZW(i,.20,.26,.29,.62);
    }
    parts.glass.setAttribute('color',paneTint);
  }
  for (const key in parts) deform(parts[key], k);
  if(curbSedan && near){
    // The stationary caliper is visible beyond the openings. It belongs
    // to the axle, so spinning the wheel never rotates it with the spokes.
    const calipers=[];
    for(const [x,z] of wheelAt){
      const side=Math.sign(x);
      const caliper=new THREE.Shape();
      caliper.moveTo(-.068,-.021);caliper.quadraticCurveTo(-.084,.030,-.053,.054);
      caliper.lineTo(.045,.046);caliper.quadraticCurveTo(.069,.036,.069,.006);
      caliper.lineTo(.050,-.021);caliper.lineTo(.012,-.012);caliper.closePath();
      const casting=new THREE.ExtrudeGeometry(caliper,{depth:.026,bevelSize:.005,
        bevelThickness:.003,bevelSegments:2,steps:1,curveSegments:5});
      casting.rotateZ(.90).rotateY(side*Math.PI/2);
      calipers.push(tint(casting.translate(x+side*.013,k.r+.055,z+.140),'#898880'));
    }
    parts.trim=merge([parts.trim,...calipers]);
  }
  if(wagon && near){
    const handles=[-1,1].flatMap(side=>wagonDoors.handles.map(z=>wagonDoorHandle(k,side,z)));
    parts.handles=deform(merge(handles),k);
    const plate=new THREE.PlaneGeometry(.303,.149,4,1);
    plate.rotateY(Math.PI).translate(0,.475,B+.046);
    parts.registration=deform(plate,k);
  }
  if (k.autonomous) parts.trim = merge([parts.trim, roofSensors(k, !near)]);
  if (k.workRack) {
    const rack=workPickupRack(k);
    parts.trim=merge([parts.trim,rack.frame]);
    if (near) parts.stock=rack.stock;
    else parts.trim=merge([parts.trim,rack.stock]);
  }
  const lit = lampGeometry({ fixed: lights, stops, plus, minus }, k);
  if (!near) {
    // In the middle distance the wheels needn't turn: they join the trim, and four draws are saved.
    const still = wheelAt.map(([x, z]) => wheelFar(k.r, k.tw, rims, rim).rotateY(x < 0 ? Math.PI : 0).translate(x, k.r, z));
    parts.trim = merge([parts.trim, ...still]);
    return { ...parts, ...lit };
  }
  return {
    ...parts,
    ...lit,
    shadow: vehicleShadowGeometry(k),
    wheel: wheelGeo(k.r, k.tw, rims, rim),
    wheelAt,
  };
}
