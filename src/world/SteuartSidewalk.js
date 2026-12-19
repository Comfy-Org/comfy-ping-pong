import * as THREE from 'three';
import { addPottedShrubs } from './EntrancePlanters.js';
import { griffonTrees } from './SteuartStreetTrees.js';

// Steuart hotel block. The Harbor Court entry photograph shows a short
// yellow curb, a dark inset mat and tapered pots. Sizes are estimates in m.
function hotelApron(batch, w, solid, harbor, parent, shade) {
  const door = 22.21;
  const bronze = solid('#af7846', .46), rim = solid('#d7a76d', .39);
  const charcoal = solid('#626269'), rubber = solid('#272725');
  const threshold = solid('#a49069', .48);
  charcoal.map = new THREE.TextureLoader().load(new URL('./textures/ferry-promenade-concrete.webp',import.meta.url).href);
  charcoal.map.wrapS = charcoal.map.wrapT = THREE.RepeatWrapping;
  charcoal.map.repeat.set(1, 2);
  charcoal.map.colorSpace = THREE.SRGBColorSpace;
  charcoal.userData.groundTiling = true;
  w.box(rubber, door-1.85, door+1.85, .001, .009, -.39, 2.27);
  w.box(charcoal, door-1.79, door+1.79, .009, .014, -.35, 2.21);
  w.box(threshold, door-1.82, door+1.82, .009, .024, -.41, -.31);
  for (const u of [door-.90, door+.90]) {
    w.box(rubber, u-.008, u+.008, .014, .016, -.31, 2.21);
  }
  shade(w.point(door, 0, .4), 3.65, 2.05, .50);
  const sites = [];
  for (const u of [door-2.40, door+2.40, 16.38, 9.72, 6.48, .68]) {
    const tall = u > 17;
    const width = tall ? .24 : .28, height = tall ? .91 : .69;
    const depth = .43;
    const corners = (r, y) => [[-r,-r],[r,-r],[r,r],[-r,r]].map(([x,z])=>w.point(u+x,y,depth+z));
    const foot = width-.065;
    w.box(rubber, u-foot, u+foot, 0, .035, depth-foot, depth+foot);
    const low = corners(foot, .035), high = corners(width, height);
    const lip = corners(width, height+.018), inside = corners(width-.024, height+.018);
    for (let i=0; i<4; i++) {
      const next = (i+1)%4;
      batch.quad(bronze, low[i], low[next], high[next], high[i]);
      batch.quad(rim, high[i], high[next], lip[next], lip[i]);
      batch.quad(rim, lip[i], lip[next], inside[next], inside[i]);
    }
    batch.quad(charcoal, ...inside);
    sites.push(w.point(u, height+.018, depth));
    shade(w.point(u, 0, depth), .72, .61, .57);
    shade(w.point(u, 0, depth), .49, .42, .92);
    harbor.fixtures.push({...harbor.bounds(u-width,u+width,-depth-width,-depth+width),
      name: 'Steuart entrance planter', top: height});
  }
  // Stretch the foliage upwards from the rim, following the narrow clipped
  // silhouette beside the doors. Group equal pot heights at their soil level.
  for (const tall of [true, false]) {
    const plants = new THREE.Group();
    const row = sites.filter(([,y]) => (y > .85) === tall);
    plants.position.y = row[0][1];
    plants.scale.y = tall ? 1.53 : 1.86;
    addPottedShrubs(plants, row.map(([x,,z]) => [x,0,z]), {
      branches: 96, scale: tall ? .64 : .81, green: true, name: 'Steuart entrance shrubs',
    });
    parent.add(plants);
  }
}

function treeWells(wall, solid, shade, parent) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const fade = ctx.createRadialGradient(32,32,8,32,32,32);
  fade.addColorStop(0,'#fff'); fade.addColorStop(1,'#000');
  ctx.fillStyle = fade; ctx.fillRect(0,0,64,64);
  const patchGeometry = new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2);
  const contact = new THREE.MeshBasicMaterial({color: '#171513', transparent: true, opacity: .77,
      depthWrite: false, alphaMap: new THREE.CanvasTexture(canvas)});
  const iron = solid('#484944', .64), edge = solid('#807f75', .62);
  for (const [x,z] of griffonTrees) {
    const frame = wall([x,z], [x+1,z]);
    // Fit the existing 1.3 m grate inside a narrow raised metal surround.
    for (const side of [-1,1]) {
      const center = side*.665;
      frame.box(iron, -.68,.68, .005,.016, center-.015,center+.015);
      frame.box(iron, center-.015,center+.015, .005,.016, -.65,.65);
      frame.box(edge, -.68,.68, .016,.019, center-.005,center+.005);
      frame.box(edge, center-.005,center+.005, .016,.019, -.65,.65);
    }
    // A single shared soft contact patch sits above the slotted grate.
    const patch = new THREE.Mesh(patchGeometry, contact);
    patch.position.set(x,.012,z);
    parent.add(patch);
    shade([x,0,z], 2.16, 1.98, .29);
    shade([x,0,z], 1.26, 1.26, .65);
  }
}

export function buildSteuartSidewalk(batch, ground, wall, solid, concrete, site) {
  const {west,east,wallZ,curbZ,harbor,griffon,parent} = site;
  const length = east-west, slope = (curbZ(east)-curbZ(west))/length;
  const curbLine = wall([west,curbZ(west)], [east,curbZ(east)]);
  const count = Math.round(length/2.05), pitch = curbLine.length/count;
  const walk = concrete.clone();
  // The shared paving texture contains joints. Align its rows and columns
  // with the curb blocks so there is a single grid, even at grazing angles.
  walk.map = concrete.map.clone();
  walk.map.matrixAutoUpdate = false;
  const {tx,tz} = curbLine;
  walk.map.matrix.set(tx/pitch,-tz/pitch,-(west*tx+curbZ(west)*tz)/pitch,
    tz/pitch,tx/pitch,((curbZ(west)-.22)*tx-west*tz)/pitch,0,0,1);
  walk.color.set('#d6d6d5');
  walk.map.anisotropy = 8;

  // Bake contact shade in street coordinates. Only the paved strip samples
  // this texture, with no per-frame shadow passes or new lights.
  const canvas = document.createElement('canvas');
  canvas.width = 4096; canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = 'white'; ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.scale(canvas.width/length, canvas.height/10);
  function shade([x,,z], rx, rz, strength) {
    ctx.save();
    ctx.translate(x-west, 10+z-curbZ(x));
    ctx.scale(rx,rz);
    const falloff = ctx.createRadialGradient(0,0,.08,0,0,1);
    falloff.addColorStop(0, 'rgba(0,0,0,'+strength+')');
    falloff.addColorStop(.54, 'rgba(0,0,0,'+strength*.38+')');
    falloff.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = falloff; ctx.fillRect(-1,-1,2,2);
    ctx.restore();
  }
  // Slight tonal variation between adjacent pours, aligned to the curb.
  ctx.save();
  ctx.transform(1,0,-slope,1,9.78*slope,0);
  for (let i=0; i<count; i++) {
    const left = i*length/count;
    ctx.fillStyle = 'rgba(0,0,0,' + (.028+.022*Math.sin(i*7.51)) + ')';
    ctx.fillRect(left,0,length/count,10);
  }
  ctx.restore();
  const wallShade = ctx.createLinearGradient(0,-.25,0,3.2);
  wallShade.addColorStop(0,'#3d3d3d'); wallShade.addColorStop(.55,'#acacac');
  wallShade.addColorStop(1,'white');
  ctx.fillStyle = wallShade; ctx.fillRect(0,0,length,3.2);
  // The hotel batches are already uploaded. Reuse their coordinate frames
  // on the sidewalk batch for thresholds, mat and canopy feet.
  function frontage({origin, tx, tz, length}) {
    return wall(origin, [origin[0]+tx*length, origin[1]+tz*length]);
  }
  if (harbor) hotelApron(batch,frontage(harbor.front),solid,harbor,parent,shade);
  if (griffon) {
    const mid = griffon.length*.455, canopy = frontage(griffon);
    const foot = solid('#574e48');
    shade(canopy.point(mid,0,1), 2.55,2.12,.47);
    for (const u of [mid-1.56,mid+1.56]) {
      canopy.box(foot, u-.086,u+.086, .001,.038, 1.93,2.105);
      shade(canopy.point(u,0,2.018), .36,.35,.82);
    }
  }
  treeWells(wall,solid,shade,parent);
  const ao = new THREE.CanvasTexture(canvas);
  ao.matrixAutoUpdate = false;
  ao.matrix.set(1/length,0,-west/length, slope/10,.1,curbZ(0)/10, 0,0,1);
  walk.aoMap = ao;
  walk.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <aomap_fragment>',
      '#include <aomap_fragment>\nreflectedLight.directDiffuse *= ambientOcclusion;');
  };
  ground.floor(walk, [[west,wallZ(west)-.35],[east,wallZ(east)-.35],
    [east,curbZ(east)],[west,curbZ(west)]], 0);

  const stone = solid('#ada99f'), bevel = solid('#c4bfb4'), joint = solid('#635e56');
  const yellow = solid('#dbaa49');
  curbLine.panel(joint,0,curbLine.length,-.17,0,-.007);
  for (let i=0; i<count; i++) {
    const start=i*pitch+.009, end=(i+1)*pitch-.009;
    const [x] = curbLine.point((start+end)/2,0,0);
    const painted = harbor && x>harbor.front.origin[0] && x<harbor.front.origin[0]+17;
    curbLine.box(stone,start,end,-.17,-.018,-.22,0);
    curbLine.box(stone,start,end,-.018,.008,-.22,-.024);
    batch.quad(painted?yellow:bevel,curbLine.point(start,-.018,0),curbLine.point(end,-.018,0),
      curbLine.point(end,.008,-.024),curbLine.point(start,.008,-.024));
    if (painted) {
      batch.quad(yellow,curbLine.point(start,.01,-.135),curbLine.point(end,.01,-.135),
        curbLine.point(end,.01,-.024),curbLine.point(start,.01,-.024));
    }
  }
}
