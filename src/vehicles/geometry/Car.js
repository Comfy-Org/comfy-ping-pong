import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { KINDS, axles, wagonDoors } from '../Kinds.js';
import { vehicleShadowGeometry } from '../VehicleShadow.js';
import { cbox, clipZ, densify, extrudeProfile, flip, glassStrip, inset, lerp2, merge, sidePanel, tint } from './Parts.js';
import { archLiners, sill } from './Arches.js';
import { deform, passengerBody } from './Shell.js';
import { lampGeometry } from './Lamps.js';
import { wingMirrors } from './Mirrors.js';
import { wheelGeo } from './Wheels.js';
import { addIPaceFascia, roofSensors, wagonDoorHandle, workPickupRack } from './Specials.js';

// ------------------------------------------------------------------ cars, SUVs, the van

export function buildCar(k, curbSedan = false) {
  const { L, W, H } = k;
  const [zf, zr] = axles(k);
  const F = L / 2, B = -L / 2;
  const z = (off) => F - off; // stations are measured back from the nose
  const cowl = z(k.cowl), deckZ = z(k.deckZ);
  const ev = k.lights === 'slim';

  const trim = [];
  // Cargo vans carry a full-height metal box behind the cab.
  const lower = k.van ? extrudeProfile(densify([
    [B+0.06,k.clr+0.12], [B+0.2,k.clr], ...sill(k,[zr,zf]), [F-0.2,k.clr],
    [F,k.clr+0.16], [F+0.02,k.nose-0.2], [F-0.08,k.nose-0.02], [F-0.3,k.nose+0.03],
    [cowl,k.belt], [deckZ,k.belt], [deckZ-0.02,H-0.04], [B+0.08,H], [B,H-0.12], [B,k.clr+0.3],
  ]), W, 0.1) : passengerBody(k,trim);
  const body = [lower];
  const glass = [];
  const lights = [];
  const stops = [];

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
  const bz = k===KINDS.curbWagon ? wagonDoors.pillar : k.van ? deckZ : (z(k.roofF) + z(k.roofR)) / 2 + 0.1;
  const sideOutline=gh.slice(), seal=inset(gh,.045);
  if(k===KINDS.curbWagon){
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
  const win=k===KINDS.curbWagon ? inset(seal,.016) : inset(gh,.065);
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
      trim.push(tint(panel([seal[0],seal[1],lower[1],lower[0]], 0.004), '#b4bcba'));
    }
    if (k.van || k.workRack) glass.push(panel(win, 0));
    else if(k===KINDS.curbWagon){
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
      for (const [offset, direction] of [[0.048, 1], [-0.048, -1]]) {
        glass.push(panel(clipZ(win, bz + offset, direction), 0));
      }
      trim.push(tint(panel(clipZ(clipZ(win, bz - 0.048, 1), bz + 0.048, -1), 0.002), '#26282b'));
    }
  }
  // Shape the roof and windscreens over the same crowned cross-sections.
  // The perimeter is painted metal, leaving actual openings into the cabin.
  for (let edge = 1; edge < gh.length; edge++) {
    const a = gh[edge], b = gh[(edge + 1) % gh.length];
    const glazed = edge === 1 || (!k.van && edge === gh.length - 1);
    const point = (u, v) => {
      const [z, y] = lerp2(a, b, v);
      const crown = 0.055 * (1 - u*u) * Math.max(0, (y - k.belt) / (H - k.belt));
      return [u * sideX, y + crown, z];
    };
    if (edge === 1) {
      for (const anchor of [-0.53, 0.31]) {
        trim.push(glassStrip(point, [anchor - 0.19, 0.075], [anchor + 0.09, 0.16], 0.028, 0.016, '#35393a'));
        trim.push(glassStrip(point, [anchor - 0.22, 0.13], [anchor + 0.42, 0.19], 0.029, 0.021, '#202324'));
      }
    } else if (glazed) {
      for (let row = 0; row < 6; row++) {
        const v = 0.22 + row * 0.105;
        trim.push(glassStrip(point, [-0.83, v], [0.83, v], 0.005, -0.009, '#67564e'));
      }
      if (k.hatch) {
        trim.push(glassStrip(point, [-0.08, 0.89], [0.28, 0.77], 0.032, -0.024, '#373a3c'));
        trim.push(glassStrip(point, [0.01, 0.80], [0.64, 0.73], 0.038, -0.027, '#232627'));
      }
      // Just inside the upper edge of the rear glass, including fastbacks.
      const [x, y, zz] = point(0, 0.09);
      stops.push(cbox(0.35, 0.032, 0.026, x, y, zz - 0.012, '#641723'));
    }
    const cuts = [-1, -0.89, -0.45, 0, 0.45, 0.89, 1];
    for (let i = 1; i < cuts.length; i++) {
      const left = cuts[i-1], right = cuts[i];
      const bands = glazed ? [0, 0.06, 0.93, 1] : [0, 1];
      for (let j = 1; j < bands.length; j++) {
        const low = bands[j-1], high = bands[j];
        const surface = new THREE.BufferGeometry();
        const corners = [point(left,low), point(right,low), point(right,high), point(left,high)];
        surface.setAttribute('position', new THREE.Float32BufferAttribute(corners.flat(),3));
        surface.setIndex([0,1,2,0,2,3]);
        surface.computeVertexNormals();
        (glazed && j === 2 && left > -1 && right < 1 ? glass : body).push(surface);
      }
    }
  }
  const dashboard = k.belt + 0.025;
  trim.push(cbox(gw * 0.92, 0.10, 0.32, 0, dashboard, cowl - 0.20, '#363b3d'));
  for (const xx of [-0.27, 0.29]) trim.push(cbox(0.51, 0.018, 0.028, xx, k.belt + 0.065, cowl - 0.065, '#171a1c'));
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
        trim.push(tint(back, '#4e5152'));
        const headrest = new THREE.SphereGeometry(1, 12, 8).scale(0.122, 0.094, 0.072);
        headrest.translate(xx, k.belt + 0.225, seatZ - 0.052);
        trim.push(tint(headrest, '#43474a'));
      }
    }
  }
  const steering = new THREE.TorusGeometry(0.15, 0.018, 6, 18);
  steering.rotateX(0.42).translate(-gw * 0.24, k.belt + 0.09, cowl - 0.51);
  trim.push(tint(steering, '#24282a'));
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

  wingMirrors(k, body, trim, glass, lights);

  const dark = '#141516', plate = '#ecebe4', chrome = '#b8bcc0', seam = '#0e0f10';

  // Underbody and wheel wells, so you never see daylight under the car.
  const inner = W / 2 - k.tw - 0.09;
  trim.push(cbox(inner * 2, Math.max(0.08, k.clr - 0.06), L - 0.5, 0, (k.clr + 0.12) / 2 + 0.02, 0, '#0d0d0e'));
  trim.push(...archLiners(k, [zf, zr], W - 0.12));
  trim.push(cbox(W * 0.86, 0.04, 0.6, 0, k.clr + 0.02, F - 0.45, '#0d0d0e')); // front splash shield

  // Grille: frame, slats, a lower intake and plain bumpers. EVs get a smooth nose instead.
  const gy = k.nose - 0.27;
  if (k.autonomous) addIPaceFascia(k, trim, lights);
  else if (!ev) {
    trim.push(cbox(W * 0.48, 0.17, 0.05, 0, gy, F - 0.005, dark));
    for (let j = -1; j <= 1; j++) trim.push(cbox(W * 0.46, 0.014, 0.02, 0, gy + j * 0.05, F + 0.02, '#2c2e31'));
    trim.push(cbox(W * 0.5, 0.012, 0.02, 0, gy + 0.09, F + 0.005, chrome));
  }
  trim.push(cbox(W * 0.6, 0.11, 0.06, 0, k.clr + 0.11, F - 0.02, dark));
  for (let j = 0; j < 2; j++) trim.push(cbox(W * 0.58, 0.012, 0.02, 0, k.clr + 0.08 + j * 0.05, F + 0.012, '#2c2e31'));
  // Bumper lips, blank plates, exhaust.
  if(k===KINDS.curbWagon){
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
  }else{
    trim.push(cbox(W * 0.86, 0.08, 0.06, 0, k.clr + 0.08, B + 0.04, dark));
  }
  for (const [y, zz, f] of [[k.clr + (k.autonomous ? 0.10 : 0.27), F + (k.autonomous ? 0.05 : 0.012), 1], [k.van ? 0.75 : k.deck - 0.36, B - (k.hatch ? 0.036 : 0.012), -1]]) {
    if(k===KINDS.curbWagon && f<0)continue;
    trim.push(cbox(0.31, 0.155, 0.015, 0, y, zz, plate));
  }
  if (!ev && k!==KINDS.curbWagon) {
    const ex = new THREE.CylinderGeometry(0.035, 0.035, 0.12, 10).rotateX(Math.PI / 2).translate(-W * 0.3, k.clr + 0.05, B + 0.02);
    trim.push(tint(ex, '#8d9196'));
  }

  if (curbSedan) {
    // The photographed front wing has a tapered two-bar vent and a small
    // pale side repeater. Both follow the deformation of the sheet metal.
    const ventZ = zf - .35, ventY = k.belt - .16;
    for (const side of [-1,1]) {
      const face = (outline, lift, shade) => tint(sidePanel(
        outline.map(([dz,dy]) => [ventZ+dz,ventY+dy]), side*(W/2+lift), side), shade);
      trim.push(face([[-.125,.029],[.134,.035],[.089,-.032],[-.101,-.027]], .007, chrome));
      trim.push(face([[-.108,.017],[.110,.022],[.079,-.019],[-.092,-.017]], .009, '#42494a'));
      trim.push(face([[-.099,.001],[.095,.006],[.087,-.003],[-.095,-.009]], .011, chrome));
      trim.push(face([[-.071,-.12],[-.041,-.129],[.004,-.12],[-.001,-.102],[-.056,-.105]],
        .009,'#c6c8c1'));
    }
  }
  // Handles follow the two door openings shaded by vehiclePaint.
  for (const s of [-1, 1]) {
    if(k===KINDS.curbWagon)continue;
    const handles = k.workRack ? [deckZ+.22] : k.van ? [cowl - 0.55] : [bz + 0.22, bz - 0.75];
    for (const dz of handles) trim.push(cbox(k.autonomous ? 0.012 : 0.025, k.autonomous ? 0.024 : 0.035, 0.18, s * (W / 2 + 0.008), k.belt - 0.09, dz, k.autonomous ? '#c3c2bd' : chrome));
  }
  if (k.lights === 'suv' || k.van) {
    // Black arch cladding and side sills, the SUV/van tell.
    for (const s of [-1, 1]) {
      trim.push(cbox(0.03, 0.13, k.wb - 2 * k.r - 0.25, s * (W / 2 + 0.005), k.clr + 0.07, (zf + zr) / 2, dark));
    }
  }
  if (k.lights === 'suv') {
    const rf = z(k.roofF), rr = z(k.roofR);
    for (const s of [-1, 1]) trim.push(cbox(0.05, 0.05, (rf - rr) * 0.9, s * gw * 0.36, H + 0.03, (rf + rr) / 2, dark));
  }
  if (k.van) {
    for (const s of [-1, 1]) {
      // Cargo box rub strip, C-pillar seam and upper clearance lamp.
      trim.push(cbox(.03, .115, k.wb - 1.1, s * (W / 2 + .008), .67, (zf + zr) / 2, dark));
      trim.push(cbox(.018, H - k.belt - .21, .016, s * W / 2, (H + k.belt - .21) / 2, deckZ - 1.3, seam));
      lights.push(cbox(.05, .055, .12, s * W / 2, H - .18, B + .32, '#a8101a'));
      trim.push(cbox(0.012, 0.04, 1.1, s * (W / 2 + 0.006), k.belt + 0.25, deckZ - 1.95, seam)); // sliding-door rail
    }
    trim.push(cbox(0.02, H - k.clr - 0.4, 0.02, 0, (H + k.clr) / 2 + 0.05, B - 0.012, seam));
  }

  // Head-light clusters: dark housing, two projector lenses, an LED running-light strip, indicator.
  const hy = k.nose - (k.van ? 0.12 : 0.18);
  for (const s of [-1, 1]) {
    if (k.autonomous) continue; // I-PACE lamps follow the grille and wings.
    const hx = s * (W / 2 - (ev ? 0.3 : 0.28));
    // Sink each projector bucket into the bumper. The flanks follow the
    // same sweep as the nose so a grazing view can't see behind the lamps.
    const tall = k.pickup || k.van || k.hatch;
    const housing = new RoundedBoxGeometry(ev ? .46 : .405, tall ? .19 : .14, .145, 2, .037);
    trim.push(tint(housing.translate(hx, hy, F - .039), '#333d45'));
    for (const j of [-1, 1]) {
      const bezel = new THREE.CylinderGeometry(0.051, 0.057, 0.019, 14).rotateX(Math.PI / 2);
      bezel.translate(hx + j * 0.08 * s, hy, F + 0.035);
      trim.push(tint(bezel, '#acb8bf'));
      const lens = new THREE.CylinderGeometry(0.029, 0.036, 0.02, 12).rotateX(Math.PI / 2).translate(hx + j * 0.08 * s, hy, F + 0.045);
      lights.push(tint(lens, '#d4dce0'));
    }
    const strip = hy + (tall ? .072 : .052);
    lights.push(cbox(ev ? .42 : .36, .018, .024, hx, strip, F + .035, '#e8f1ff'));
    if (tall) lights.push(cbox(.02, .12, .024, hx + s * .17, strip - .06, F + .035, '#e8f1ff'));
    lights.push(cbox(0.08, 0.035, 0.03, s * (W / 2 - 0.08), hy - 0.07, F + 0.025, '#ff9b2e'));
  }

  // Rear-facing stamps use the same bumper sweep as their surrounding sheet metal.
  const rearPanel = (outline, zz, color) =>
    tint(sidePanel(outline, -zz, 1).rotateY(Math.PI / 2), color);
  if (k.hatch) {
    const rr = z(k.roofR);
    const lip = [[rr + 0.08, H - 0.02], [rr + 0.06, H + 0.036],
      [rr - 0.13, H + 0.025], [rr - 0.15, H - 0.003]];
    body.push(extrudeProfile(lip, gw * 0.93, 0.018));
    if(k===KINDS.curbWagon){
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
        trim.push(rearPanel(path.map(([x,y]) => [side*x,y]), B - 0.014, '#363a3c'));
      }
      trim.push(cbox(half * 1.78, 0.012, 0.01, 0, floor + 0.005, B - 0.016, '#363a3c'));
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
    for(let i=-6;i<=6;i++)trim.push(cbox(.027,.018,len-.07,i*.127,.838,mid,'#515352'));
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
  // Tail-light clusters: red outer, brighter inner bar, white reverse lamp, side markers.
  const tail = '#a8101a', tailHi = '#821a25', rev = '#d6d6d6';
  const ty = k.van ? 1.1 : k.deck - 0.1;
  const th = k.van ? 0.55 : 0.12;
  for (const s of [-1, 1]) {
    const tx = s * (W / 2 - (ev ? 0.3 : 0.22));
    if (k.lights==='pillar') {
      // Red lens wraps from the side stamping onto the sloped hatch edge.
      // Stay on the same undeformed corner as the glass, then bend all the
      // lamp parts with the surrounding body in the regular finishing pass.
      const top=gh.at(-1), bottom=gh[0];
      const corner=(v)=>lerp2(bottom,top,v);
      // Cross sections carry the face around the corner without a painted
      // strip between side and back. Small ribs sit under the clear lens.
      const points=[],indices=[],colors=[],tintColor=new THREE.Color();
      const rows=44,columns=40;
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
      trim.push(tint(sidePanel([[B+.034,cy-.134],[B+.16,cy-.092],
        [B+.18,cy+.104],[B+.045,cy+.135]],s*(W/2+.022),s),'#922d33'));
      continue;
    }
    if (k.van) lights.push(cbox(0.36, th, 0.04, tx, ty, B + 0.01, tail));
    else {
      const hw = ev ? 0.25 : 0.19;
      const lens = [[-hw, 0.036], [hw - 0.015, 0.078], [hw, 0.058],
        [hw - 0.016, -0.065], [-hw + 0.044, -0.049]];
      lights.push(rearPanel(lens.map(([x,y]) => [tx + s*x, ty+y]), B - 0.008, tail));
    }
    if (!k.van) {
      // The rear lenses turn the corner onto the quarter panel.
      const side = s * (W / 2 + 0.005);
      trim.push(tint(sidePanel([[B+0.09,ty-0.025],[B+0.32,ty],[B+0.49,ty+0.087],[B+0.11,ty+0.069]],side,s), '#842f39'));
      lights.push(tint(sidePanel([[B+0.12,ty+0.025],[B+0.30,ty+0.037],[B+0.42,ty+0.074],[B+0.12,ty+0.05]],side+s*0.004,s), '#db4650'));
    }
    stops.push(cbox(ev ? 0.44 : 0.28, 0.045, 0.02, tx, ty + th * 0.18, B - 0.015, tailHi));
    lights.push(cbox(0.1, k.van ? 0.12 : 0.04, 0.02, tx - s * (ev ? 0.12 : 0.08), ty - th * 0.3, B - 0.015, rev));
    lights.push(cbox(0.06, th, k.van ? 0.06 : 0.18, s * (W / 2 - 0.07), ty, B + (k.van ? 0.03 : 0.2), tail));
    lights.push(cbox(0.02, 0.035, 0.07, s * (W / 2 + 0.002), k.clr + 0.3, F - 0.35, '#ff9b2e'));
  }
  if (ev && !k.autonomous) lights.push(cbox(W * 0.5, 0.025, 0.03, 0, k.deck - 0.08, B + 0.02, tail)); // full-width light bar
  if (k.van) stops.push(cbox(0.3, 0.04, 0.03, 0, H - 0.1, B - 0.01, tailHi)); // third brake light

  const parts = { body: merge(body), glass: merge(glass), trim: merge(trim) };
  if (k === KINDS.curbWagon) {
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
  const wheelAt=[-1,1].flatMap(side=>[zf,zr].map(z=>[side*(W/2-k.tw/2-.04),z]));
  if(curbSedan){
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
  if(k===KINDS.curbWagon){
    const handles=[-1,1].flatMap(side=>wagonDoors.handles.map(z=>wagonDoorHandle(k,side,z)));
    parts.handles=deform(merge(handles),k);
    const plate=new THREE.PlaneGeometry(.303,.149,4,1);
    plate.rotateY(Math.PI).translate(0,.475,B+.046);
    parts.registration=deform(plate,k);
  }
  if (k.autonomous) parts.trim = merge([parts.trim, roofSensors(k)]);
  if (k.workRack) {
    const rack=workPickupRack(k);
    parts.trim=merge([parts.trim,rack.frame]);
    parts.stock=rack.stock;
  }
  return {
    ...parts,
    ...lampGeometry(lights, stops, k),
    shadow: vehicleShadowGeometry(k),
    wheel: wheelGeo(k.r,k.tw,{insetRim:true,graphite:k.autonomous || k.pickup,
      straightSpokes:curbSedan,steel:k===KINDS.curbWagon}),
    wheelAt,
  };
}
