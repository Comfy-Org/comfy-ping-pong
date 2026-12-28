import * as THREE from 'three';
import { clippedStandardCrown } from './EntrancePlanters.js';
import { beam, turned } from './WaterfrontFixtures.js';
import { facadeLettering } from './FacadeLettering.js';
import { CurtainWallGlazing } from './CurtainWallGlazing.js';

// OSM footprints from bayview.json. SF Planning's 1 Market determination (2017)
// gives 43 and 27 stories on a six-story podium. Its 75 Howard draft EIR gives
// approximate heights of 583 and 400 feet. Bay divisions are estimated from
// Dead.rabbit's April 2021 street photographs and the 2010 aerial by Craig Howell.
const towers = [
  { name: 'Steuart Tower', height: 121.9, floors: 27, longBays: 5, parapet: 3.85, cornerShades: [5, 32, 113] },
  { name: 'Spear Tower', height: 177.7, floors: 43, longBays: 6, parapet: 4.4 },
];
const podiumHeight = 25;

function curtainWall(w, materials, bays, floors, base, cap, floorPitch, glazing) {
  const { frame, glass, sash, blinds } = materials;
  const bay = w.length / bays;
  if (glazing) glazing.addWall(w,bays,base,cap,floorPitch);
  else w.panel(glass, 0, w.length, base, cap, -.34);
  // Continuous dark mullions disappear behind the pale floor bands and columns.
  for (let i = 1; i < bays * 5; i++) {
    if (i % 5) w.panel(sash, i * bay / 5 - .03, i * bay / 5 + .03, base, cap, -.30);
  }
  for (let i = 0; i <= bays; i++) {
    const u = i * bay;
    w.box(frame, Math.max(0, u - .49), Math.min(w.length, u + .49), base, cap, -.37, .12);
  }
  for (let row = 0; row < floors; row++) {
    const y = base + row * floorPitch;
    w.box(frame, 0, w.length, y, y + .63, -.36, .06);
    if (glazing) continue;
    for (let i = 0; i < bays; i++) {
      const code = (i*73+row*37+Math.floor(w.length)*11) % 23;
      if(code<7) {
        const pane = code%5, u = (i+pane/5)*bay;
        w.panel(materials.coolGlass, u+.08, u+bay/5-.08, y+.65, y+floorPitch-.03,-.325);
      }
      // A few partly drawn blinds break up the glass without interrupting the grid.
      const n = (row * 29 + i * 53 + Math.floor(w.length)) % 17;
      if (n > 4) continue;
      const u = (i + .22) * bay;
      w.panel(blinds, u, u + .36 * bay, y + floorPitch - .45 - .22 * n,
        y + floorPitch - .04, -.32);
    }
  }
  w.box(frame, 0, w.length, base + floors * floorPitch, cap, -.36, .12);
}

// From the courts, each bank of five lights reads as one opening.
// The concrete piers run past the thinner floor edges. Return both
// surfaces to the recessed glass, with a deeper shadow under each slab.
function towerFrame(w, spec, bays, m, glazing) {
  const top = spec.height - spec.parapet, rows = spec.floors - 6;
  const pitch = (top - podiumHeight) / rows, bay = w.length / bays;
  const shadeBank = w.tz > .98 ? spec.cornerShades : undefined;
  const glassDepth = -.52;
  for (let i=0; i<=bays; i++) {
    const u = i*bay;
    const left = i===0 ? 0 : u-(i===bays ? .83 : .51);
    const right = i===bays ? u : u+(i===0 ? .83 : .51);
    w.box(m.towerStone,left,right,podiumHeight,top,glassDepth-.03,0);
    if (i===bays) break;
    const end = (i+1)*bay-(i===bays-1 ? .83 : .51);
    glazing.addPanel(w,[right,end],[podiumHeight,top],{
      columns:[i*5,i*5+5], rows:[6,spec.floors], depth:glassDepth,
      shadeBank, filter:shadeBank ? [.62,.64,.64] : [.58,.60,.67],
    });
    for (let j=1; j<5; j++) {
      const x = right + (end-right)*j/5;
      w.box(m.sash,x-.034,x+.034,podiumHeight,top,glassDepth-.01,glassDepth+.085);
    }
    for (let row=0; row<rows; row++) {
      const y = podiumHeight+row*pitch;
      const sill = y + (row===0 ? .88 : .62);
      w.box(m.towerStone,right,end,y,sill,glassDepth-.02,-.095);
      if (row) w.panel(m.towerShade,right,end,y-.14,y,glassDepth+.095);
    }
  }
  w.box(m.towerShade,0,w.length,top-.22,top,glassDepth,-.22);
  w.box(m.towerStone,0,w.length,top,spec.height,glassDepth-.06,0);
}

// Howell's aerial shows a single high, hollow screen on Steuart and
// lower banks of plant flanking a long central block on Spear. Fit
// them to the four surveyed corners, below the original roof limits.
function towerRoof(batch, sides, faces, spec, m) {
  const front = faces.findIndex(w=>w.tx<-.98);
  const [a,b,c,d] = faces.map((_,i)=>faces[(front+i)%4].origin);
  function point(u,v) {
    return a.map((x,i)=>THREE.MathUtils.lerp(
      THREE.MathUtils.lerp(x,b[i],u), THREE.MathUtils.lerp(d[i],c[i],u), v));
  }
  const rect = (x,z,r,t)=>[point(x,z),point(r,z),point(r,t),point(x,t)];
  const deck = spec.height-1.45;
  const inside = rect(.018,.022,.982,.978);
  batch.floor(m.roof,inside,deck);
  const at = ([x,z])=>[x,spec.height,z];
  for (const [i,w] of sides(inside).entries()) {
    const j = (i+1)%4;
    w.panel(m.towerShade,0,w.length,deck,spec.height);
    batch.quad(m.towerStone,at(faces[(front+i)%4].origin),at(faces[(front+j)%4].origin),
      at(inside[j]),at(inside[i]));
  }
  function housing(ring,top,finish) {
    for (const w of sides(ring)) {
      w.panel(finish,0,w.length,deck,top);
      w.box(m.trim,0,w.length,top-.16,top,-.04,.085);
    }
    batch.floor(m.roof,ring,top);
  }
  if (spec.name==='Steuart Tower') {
    housing(rect(.18,.26,.82,.74),spec.height+.25,m.towerShade);
    for (const w of sides(rect(.19,.27,.81,.73)))
      w.box(m.towerStone,0,w.length,spec.height+.25,spec.height+2.2,-.25,0);
    for (const x of [.27,.53]) housing(rect(x,.37,x+.20,.63),spec.height+1.42,m.trim);
  } else {
    housing(rect(.20,.33,.81,.65),spec.height+.62,m.towerStone);
    for (const x of [.12,.36,.60]) housing(rect(x,.69,x+.21,.88),spec.height+.16,m.trim);
    housing(rect(.08,.13,.35,.29),spec.height+1.2,m.towerShade);
    housing(rect(.69,.16,.83,.30),spec.height+2.2,m.towerStone);
  }
}

function towerExterior(ring, spec, batch, sides, materials, glazing) {
  const faces = sides(ring);
  for (const w of faces) {
    const bays = w.length > 39 ? spec.longBays : 4;
    curtainWall(w, materials, bays, 6, 0, podiumHeight, (podiumHeight - .85) / 6, glazing);
    towerFrame(w,spec,bays,materials,glazing);
  }
  towerRoof(batch,sides,faces,spec,materials);
}

// OSM entrance node 6530472567. The aperture, canopy and recess dimensions
// are estimates from the Steuart court photograph and SOM's renovation photos.
export const steuartThreshold = { x: -302.7, z: -78.9, recess: 2.32 };

function steuartDoorway(parent, w, m, glazing, left, right, height) {
  const back = -steuartThreshold.recess;
  const u = (steuartThreshold.x - w.origin[0]) * w.tx + (steuartThreshold.z - w.origin[1]) * w.tz;
  const mid = Math.min(u, right - 1.68);
  const head = 2.54, canopy = 3.48;
  const jambs = [left + .54, mid - 1.04, mid, mid + 1.04, right - .54];
  // Let the shallow foyer show through the glazing, including the return walls.
  w.box(m.reveal, left, right, .02, height, back - 2.1, back - 2);
  // Set a second glazed screen behind the entrance. Its reflections and sill
  // stay at the inner plane as the player moves past the outer door pulls.
  const inner = back - 1.94;
  w.panel(m.coolGlass, mid - 1.34, mid + 1.34, .04, head + .36, inner);
  for (const j of [mid - 1.34, mid, mid + 1.34]) {
    w.box(m.trim, j - .028, j + .028, .04, head + .36, inner, inner + .045);
  }
  w.panel(m.trim, mid - 1.34, mid + 1.34, head, head + .065, inner + .045);
  for (let j = left + .68; j < mid - 1.35; j += .55) {
    w.box(m.entryLining, j, Math.min(j + .53, mid - 1.35), .13, canopy - .14, inner, inner + .06);
  }
  w.box(m.soffitLight, left + .72, right - .72, canopy - .08, canopy - .044, back - 1.8, back - 1.65);
  w.box(m.entryLining, left + .48, left + .54, .02, height, back - 2, back);
  w.box(m.entryLining, right - .54, right - .48, .02, height, back - 2, back);
  w.box(m.entryLining, left, right, canopy, canopy + .12, back - 2, back);
  w.box(m.roof, left, right, .01, .026, back - 2, back);
  w.panel(m.doorGlass, jambs[0], jambs.at(-1), .04, canopy, back);
  glazing.addPanel(w, [jambs[0], jambs.at(-1)], [canopy, height], {
    columns: [4, 8], rows: [1, 2], depth: back, filter: [.43, .56, .59],
  });
  for (const j of jambs) w.box(m.sash, j - .036, j + .036, .04, head, back - .04, back + .04);
  for (const y of [head, canopy]) w.box(m.sash, jambs[0], jambs.at(-1), y, y + .075, back - .04, back + .05);
  for (const j of [mid - 1.04, mid + 1.04]) w.panel(m.sash, j - .035, j + .035, head, height, back + .04);
  for (const side of [-1, 1]) {
    const grip = mid + side * .16;
    w.box(m.trim, grip - .019, grip + .019, .79, 1.54, back + .09, back + .125);
    for (const y of [.83, 1.47]) w.box(m.trim, grip - .019, grip + .019, y, y + .036, back, back + .1);
  }
  w.box(m.trim, mid - 1.04, mid + 1.04, .04, .16, back, back + .03);
  const a = left + .32, b = right - .32, tip = .96;
  w.box(m.doorGlass, a, b, canopy, canopy + .065, back, tip);
  for (let rib = 0; rib <= 4; rib++) {
    const j = a + (b - a) * rib / 4;
    w.box(m.trim, j - .035, j + .035, canopy - .09, canopy, back, tip);
  }
  w.box(m.sash, a, b, canopy - .12, canopy + .48, tip - .14, tip);
  facadeLettering(parent, w, 'ONE MARKET', (a+b)/2, canopy+.17, tip+.012,
    3.3, .36, '#ecece9', 'Arial, sans-serif');
}

// Immediately right of the black canopy in the court view: shaded plate
// glass, a warm fascia, a narrower return at the left and dark kick panels.
// Only this shallow storefront recess is visible in the reference.
function steuartShopfront(w,m,left,right,depth) {
  const a=left+.52,b=right-.52,span=b-a,front=depth+.05;
  const bars=[0,.19,.46,.64,.82,1].map(t=>a+t*span);
  w.panel(m.shopBacking,a,b,.12,3.46,depth-.72);
  w.box(m.entryLining,a,a+.10,.06,3.47,depth-.73,front);
  w.box(m.shopBacking,b-.09,b,.06,3.47,depth-.73,front);
  // Carry the sidewalk finish between the piers to the recessed threshold.
  w.box(m.shopPaving,a,b,.014,.076,depth-.73,.12);
  for(let i=1;i<6;i++){
    const u=a+i*span/6;
    w.box(m.pavingJoint,u-.006,u+.006,.076,.079,front,.12);
  }
  w.box(m.trim,a,b,.076,.089,front-.022,front+.053);
  w.box(m.shopHeader,a,b,3.06,3.46,depth-.72,front+.07);
  w.box(m.sash,a,b,3.01,3.06,front-.012,front+.084);
  for(let i=0;i<bars.length-1;i++){
    const lo=bars[i]+.032,hi=bars[i+1]-.032;
    const sill=i===0?.10:i===2||i===3?.22:.56;
    w.panel(m.shopPane,lo,hi,sill,3.01,front);
    w.box(m.shopBacking,lo,hi,.05,sill,front-.045,front+.014);
    w.box(m.sash,lo,hi,sill,sill+.044,front,front+.038);
  }
  for(const u of bars)w.box(m.sash,u-.031,u+.031,.045,3.06,front-.035,front+.045);
  for(const side of [-1,1]){
    const u=bars[3]+side*.13;
    w.box(m.trim,u-.014,u+.014,.86,1.29,front+.072,front+.104);
    for(const y of [.88,1.25])w.box(m.trim,u-.014,u+.014,y,y+.023,front,front+.081);
  }
}

// The last bay towards Market Street has dark-framed glass behind the piers.
function steuartEndBay(w,m,left,right,depth){
  const a=left+.51,b=right-.51,span=b-a,front=depth+.045,head=2.38;
  const jambs=[0,.26,.55,.71,.87,1].map(t=>a+t*span);
  w.box(m.shopPaving,a,b,.012,.074,depth-.24,.10);
  w.panel(m.shopBacking,a,b,.075,4.40,depth-.22);
  w.box(m.sash,a,b,.075,.112,depth-.07,front+.065);
  for(let j=0;j<jambs.length-1;j++){
    const x=jambs[j]+.036,y=jambs[j+1]-.036;
    w.panel(m.endGlass,x,y,.112,head,front);
    w.panel(m.endGlass,x,y,head+.082,4.22,front);
  }
  for(const u of jambs) w.box(m.sash,u-.038,u+.038,.09,4.30,depth-.06,front+.055);
  w.box(m.sash,a,b,head,head+.082,depth-.07,front+.055);
  w.box(m.shopBacking,a,b,4.22,4.51,depth-.08,front+.047);
  const meeting=jambs[3],notice=meeting-.41;
  for(const x of [meeting-.10,meeting+.10]){
    w.box(m.trim,x-.011,x+.011,.90,1.25,front+.053,front+.085);
    for(const y of [.92,1.22])w.box(m.trim,x-.011,x+.011,y,y+.018,front,front+.06);
  }
  // The notice is visible through the glass. Its lettering is illegible.
  w.panel(m.entryLining,notice-.112,notice+.112,1.50,1.65,front+.002);
}

// The tree stands against the left sidelight, behind the line of the piers.
function steuartPottedTree(parent,w,m,u,depth){
  const at=(x,y,d)=>w.point(u+x,y,depth+d);
  const corners=[[-1,-1],[1,-1],[1,1],[-1,1]];
  const ring=(radius,y)=>corners.map(([x,d])=>at(x*radius,y,d*radius));
  // Soft contact beneath the square pot, over the already recessed paving.
  const shadowPoints=[],shadowColor=[];
  const rings=[[.15,.50],[.225,.29],[.31,.09],[.42,0]];
  for(let j=1;j<rings.length;j++){
    for(let i=0;i<corners.length;i++){
      const next=(i+1)%corners.length;
      for(const [layer,corner] of [[j-1,i],[j-1,next],[j,next],[j-1,i],[j,next],[j,i]]){
        const [r,alpha]=rings[layer], [x,z]=corners[corner];
        shadowPoints.push(...at(x*r,.076,z*r-.018*layer));
        shadowColor.push(.055,.045,.044,alpha);
      }
    }
  }
  const shade=new THREE.BufferGeometry();
  shade.setAttribute('position',new THREE.Float32BufferAttribute(shadowPoints,3));
  shade.setAttribute('color',new THREE.Float32BufferAttribute(shadowColor,4));
  parent.add(new THREE.Mesh(shade,new THREE.MeshBasicMaterial({
    vertexColors:true,transparent:true,side:THREE.DoubleSide,depthWrite:false,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
  })));
  const courses=[[.198,.075],[.203,.116],[.261,.507],[.285,.514],
    [.285,.574],[.249,.574],[.246,.548]];
  for(let j=1;j<courses.length;j++){
    const lower=ring(...courses[j-1]),upper=ring(...courses[j]);
    for(let i=0;i<4;i++){
      const next=(i+1)%4;
      w.batch.quad(m.clay,lower[i],lower[next],upper[next],upper[i]);
    }
  }
  w.batch.quad(m.soil,...ring(.246,.547));
  beam(w.batch,m.bark,at(0,.54,0),at(-.025,1.26,.017),.064);
  beam(w.batch,m.bark,at(-.025,1.22,.017),at(.033,1.52,.023),.035);
  const crown=clippedStandardCrown();
  crown.name='Steuart potted tree';
  crown.position.fromArray(at(-.01,1.05,.02));
  parent.add(crown);
}

// The court photograph shows four flush five-light bays beside one recessed
// stack. Reveal depths, frame sections and shade positions are photo estimates.
function steuartPodium(parent, w, m, glazing, entryHeight) {
  const width = w.length / 5;
  const floorPitch = (podiumHeight - entryHeight) / 4;
  const shades = [.01,.05,.02,.23,.01,.17,.04,.09,.03,.38,.02];
  for (let bay = 0; bay < 5; bay++) {
    const left = bay * width, right = left + width;
    const span = [left+.51,right-.51];
    const pane = (span[1]-span[0])/5;
    for (let row = 0; row < 4; row++) {
      const sill = entryHeight + row * floorPitch;
      const head = sill + floorPitch;
      // Don Chee view: the terrace stack stops below a flush top floor.
      // The open slabs project past the jambs, with a dark soffit and
      // a glass guard well forward of the recessed window wall.
      const terrace = bay === 0 && row < 3;
      const depth = terrace ? -2.22 : -.21;
      const edge = terrace ? .52 : .06;
      const lo = sill+.19, hi = head-(terrace ? .81 : .93);
      w.box(m.podiumStone,left,right,hi,head,depth-.10,edge);
      w.box(m.podiumStone,left,right,sill,lo,depth-.10,bay===0 && row>0 ? .52 : .06);
      w.box(terrace ? m.shopBacking : m.reveal,...span,hi-.074,hi,depth-.01,edge-.018);
      if(terrace){
        for(const u of span){
          const dir=u===span[0]?1:-1;
          w.box(m.lowerPier,u-.06,u+.06,lo,hi-.074,depth,.04);
          w.box(m.sash,u+dir*.06-.028,u+dir*.06+.028,lo,hi-.074,depth,-1.85);
        }
        w.panel(m.arcadeReflection,...span,lo+.07,lo+1.04,.19);
        w.box(m.podiumRail,...span,lo+1.04,lo+1.09,.15,.23);
        w.box(m.podiumRail,...span,lo,lo+.08,.15,.23);
      }
      // Vary shades by window, keeping the glass on the same world-space
      // reflection as the towers. The lower banks pick up warmer light.
      const warm=row===0 && (bay===2 || bay===3);
      const filter=terrace ? [.21,.20,.19] : row===0 ? [.74,.51,.33]
        : row===1 ? [.81,.68,.53] : [1.04,.97,.81];
      for(let i=0;i<5;i++){
        const u=span[0]+i*pane;
        const drop=shades[(bay*7+row*3+i)%shades.length];
        glazing.addPanel(w,[u,u+pane],[lo,hi],{
          columns:[bay*5+i,bay*5+i+1],rows:[row,row+1],depth,filter,
          blindDrop:terrace ? 0 : drop,interiorGlow:warm ? .075+.085*i : 0,
        });
        if(i){
          w.box(m.sash,u-.031,u+.031,lo,hi,depth-.008,depth+.094);
          if(terrace)w.box(m.podiumRail,u-.022,u+.022,lo,lo+1.04,.16,.22);
        }
      }
      w.box(m.sash,...span,hi-.58,hi-.53,depth,depth+.075);
      w.box(m.sash,...span,lo,lo+.087,depth,terrace ? depth+.13 : edge+.033);
      const joint=(left+right)/2;
      w.panel(m.podiumJoint,joint-.009,joint+.009,hi,head,edge+.004);
    }
    // Glazed double-height street bays are set back behind the stone piers.
    const setback = -steuartThreshold.recess;
    const a=left+.51, b=right-.51;
    // Bottom of each projecting bay, at the existing shop or canopy head.
    const base=[4.51,4.06,3.46,4.35,4.51][bay];
    if (bay === 0) {
      glazing.addPanel(w,[a,b],[.14,base],{
        columns:[0,4], rows:[0,1], depth:setback, filter:[.68,.54,.42],
      });
      for (let i=1; i<4; i++) {
        const u = a+i*(b-a)/4;
        w.box(m.sash,u-.045,u+.045,.14,base,setback-.03,setback+.05);
      }
      w.panel(m.sash,a,b,2.48,2.6,setback+.05);
    } else if (bay === 1) {
      steuartDoorway(parent, w, m, glazing, left, right, base);
    } else if (bay === 2) {
      steuartShopfront(w,m,left,right,setback);
    } else if (bay === 3) {
      w.box(m.shopPaving,left+.51,right-.51,.014,.076,setback,.10);
      // Opaque gray panels and a dark base between the two glazed bays.
      const lo=left+.51,hi=right-.51,front=setback+.14,mid=(lo+hi)/2;
      w.box(m.podiumBase,lo,hi,.035,.29,setback,front+.014);
      w.box(m.entryLining,lo,hi,.29,1.57,setback,front);
      w.box(m.podiumJoint,lo,hi,1.57,1.60,setback,front+.008);
      w.box(m.servicePanel,lo,hi,1.60,3.69,setback,front);
      w.box(m.podiumJoint,lo,hi,3.69,3.87,setback,front+.009);
      w.panel(m.shopBacking,lo,hi,3.87,4.35,front);
      w.panel(m.podiumJoint,mid-.010,mid+.010,.29,1.57,front+.004);
      // Only the outline and colors of this small plaque resolve in the photo.
      const plaque=lo+.57*(hi-lo);
      w.box(m.markerRim,plaque-.104,plaque+.104,2.19,2.355,front,front+.026);
      w.panel(m.entryLining,plaque-.057,plaque+.057,2.235,2.304,front+.027);
    } else {
      steuartEndBay(w,m,left,right,setback);
      steuartPottedTree(parent,w,m,left+1.50,setback+.52);
    }
    // The recessed service opening has a full-width grille under the
    // spandrel. Its neighbours step forward above the storefront heads.
    const service=bay===3;
    const soffit=entryHeight-.88;
    const face=service ? -1.46 : -.43;
    const nose=service ? .46 : .06;
    w.box(m.podiumStone,a,b,soffit,entryHeight,setback,nose);
    w.box(m.reveal,a,b,soffit-.095,soffit,setback,nose-.045);
    if(service){
      // The pale projecting hood over the service wall frames a deep,
      // dark upper opening with paired metal jambs in the streetcar photo.
      const lower=base+.61, upper=soffit-.095;
      w.box(m.lowerPier,a,b,base-.08,lower,setback,nose);
      w.box(m.reveal,a,b,base-.14,base-.08,setback,nose);
      w.panel(m.shopBacking,a,b,lower,upper,face);
      for(const u of [a,b])w.box(m.lowerPier,u-.065,u+.065,lower,upper,face,nose);
      for(let j=0;j<=5;j++){
        const u=a+.16+(b-a-.32)*j/5;
        for(const d of [-.074,.074])w.box(m.trim,u+d-.028,u+d+.028,lower,upper,-.49,.04);
      }
      w.box(m.trim,a,b,lower,lower+.07,face,nose+.02);
    }else{
      w.box(m.lowerPier,a,b,base,base+.57,setback,face+.12);
      w.box(m.sash,a,b,base+.57,base+.67,setback,face+.13);
      const lo=base+.67,hi=soffit-.095;
      glazing.addPanel(w,[a,b],[lo,hi],{
        columns:[bay*4,bay*4+4],rows:[0,1],depth:face,
        filter:[.89,.97,1.01],blindDrop:bay===1 ? .37 : .08,
        interiorGlow:bay===2 ? .13 : 0,
      });
      for(let i=1;i<4;i++){
        const u=a+(b-a)*i/4;
        w.box(m.trim,u-.042,u+.042,lo,hi,face,face+.10);
      }
      w.box(m.trim,a,b,hi-.38,hi-.32,face,face+.095);
    }
  }
  for (let i=0; i<=5; i++) {
    const u=i*width, left=Math.max(0,u-.51),right=Math.min(w.length,u+.51);
    // The return faces fall into shade behind the sidewalk line. A pale
    // stone foot on the last two piers rises roughly as high as the pot.
    const foot = i >= 4 ? .55 : .285;
    w.box(i >= 4 ? m.pierFoot : m.podiumBase,left,right,.02,foot,-2.36,.10);
    w.box(m.lowerPier,left,right,foot,entryHeight,-2.36,.09);
    w.box(m.lowerPier,left,right,entryHeight,podiumHeight,i<=1?-2.24:-.38,.09);
    // Above the sidewalk, the pale fins stand proud of the floor bands.
    w.box(m.podiumStone,left,right,entryHeight,podiumHeight,.085,.22);
    for(let course=0;course<=4;course++){
      const y=entryHeight+course*floorPitch-.20;
      w.panel(m.podiumJoint,left,right,y,y+.017,.224);
    }
  }
  // The terrace rail reads against the tower windows in the bocce photograph.
  // Set it behind the coping; bays, height and spindle pitch are estimates.
  const rail=m.podiumRail, inset=-.42, top=podiumHeight+.91;
  w.box(m.podiumStone,0,w.length,podiumHeight,podiumHeight+.06,-.44,.115);
  w.box(rail,.10,w.length-.10,top-.043,top,inset-.034,inset+.034);
  w.box(rail,.10,w.length-.10,podiumHeight+.14,podiumHeight+.168,inset-.02,inset+.02);
  const intervals=Math.ceil((w.length-.20)/1.40);
  const pitch=(w.length-.20)/intervals;
  for(let i=0;i<=intervals;i++){
    const start=.10+i*pitch;
    w.box(rail,start-.018,start+.018,podiumHeight+.04,top,inset-.019,inset+.019);
    if(i===intervals)break;
    for(let j=1;j<10;j++){
      const u=start+j*pitch/10;
      w.panel(rail,u-.007,u+.007,podiumHeight+.16,top-.035,inset);
    }
  }
}

function podiumExterior(parent, ring, batch, sides, materials, glazing) {
  const entryHeight = 8.35;
  const perimeter=sides(ring);
  const frontage=perimeter.find(w=>w.tx<-.98 && w.origin[1]<-75);
  for(const [i,w] of perimeter.entries()) {
    if (w===frontage) {
      steuartPodium(parent, w, materials, glazing, entryHeight);
      continue;
    }
    const bays = Math.max(1,Math.round(w.length/8.5)), width = w.length/bays;
    // At either end, stop the return glass behind the front window backing.
    // Running the inset pane to the outside corner produces an exposed fin.
    const previous=perimeter[(i+perimeter.length-1)%perimeter.length];
    const next=perimeter[(i+1)%perimeter.length];
    const start=previous===frontage?2.62:0, end=next===frontage?w.length-2.62:w.length;
    w.panel(materials.glass,start,end,0,entryHeight,-2.3);
    w.box(materials.frame,0,w.length,entryHeight-.4,entryHeight,-2.4,.12);
    for(let i=0;i<=bays;i++) {
      const u=i*width;
      w.box(materials.frame,Math.max(0,u-.56),Math.min(w.length,u+.56),0,entryHeight,-.9,.12);
    }
    curtainWall(w,materials,bays,4,entryHeight,podiumHeight,(podiumHeight-entryHeight-.85)/4);
  }
  batch.floor(materials.roof,ring,podiumHeight);
}

// Pale salmon running bond on the former railway offices. The approximately
// 235 mm brick module and 78 mm courses are estimates from the paired sashes.
function railwayBrick(){
  const tile=document.createElement('canvas');tile.width=512;tile.height=256;
  const ctx=tile.getContext('2d');
  ctx.fillStyle='#af9c91';ctx.fillRect(0,0,512,256);
  for(let row=0;row<16;row++){
    for(let col=-1;col<8;col++){
      const key=(col+8)%8;
      const noise=Math.sin((key*71+row*59+1)*1.19)*7;
      const x=col*64+(row%2)*32,y=row*16;
      ctx.fillStyle='rgb('+[183,148,136].map(c=>Math.round(c+noise)).join(',')+')';
      ctx.fillRect(x+.9,y+.9,62.4,14.6);
      ctx.fillStyle='rgba(103,77,69,.20)';ctx.fillRect(x+1,y+14.6,62,1);
    }
  }
  const map=new THREE.CanvasTexture(tile);map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;map.repeat.set(1/1.88,1/1.248);
  return map;
}

// The court photograph resolves a shaped baluster and a flower in each
// recessed frieze panel. Their profiles are estimated from the enlarged crop.
function railwayOrnaments(parent,batch,mats,balusters,medallions,spandrels){
  const map=new THREE.TextureLoader().load(new URL('./textures/railway-cast-spandrel.webp',import.meta.url).href);
  map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;
  const iron=new THREE.MeshStandardMaterial({map,bumpMap:map,bumpScale:.006,
    metalness:.22,roughness:.62,emissiveMap:map,emissive:'#b7c6c8',emissiveIntensity:.52});
  const panels=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),iron,spandrels.length);
  panels.name='Southern Pacific cast spandrel panels';
  spandrels.forEach((matrix,i)=>panels.setMatrixAt(i,matrix));
  panels.computeBoundingSphere();parent.add(panels);
  batch.instanceFixture(parent,'Southern Pacific stone balusters',balusters,fixture=>{
    turned(fixture,mats.terraCotta,0,0,[[0,.095],[.045,.095],[.07,.066],[.13,.058],
      [.20,.085],[.24,.084],[.31,.052],[.39,.045],[.425,.072],[.47,.072]],8);
  });
  batch.instanceFixture(parent,'Southern Pacific frieze rosettes',medallions,(fixture,frame)=>{
    const circle=(angle,r,d)=>frame.point(r*Math.cos(angle),r*Math.sin(angle),d);
    for(let i=0;i<24;i++){
      const a=i*Math.PI/12,b=(i+1)*Math.PI/12;
      fixture.quad(mats.reveal,circle(a,.208,0),circle(b,.208,0),circle(b,.187,.028),circle(a,.187,.028));
      fixture.quad(mats.terraCotta,circle(a,.187,.028),circle(b,.187,.028),circle(b,.156,.042),circle(a,.156,.042));
      fixture.triangle(mats.reveal,circle(a,.156,.038),circle(b,.156,.038),frame.point(0,0,.04));
    }
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      const tip=circle(a,.139,.057),left=circle(a-.32,.078,.052),right=circle(a+.32,.078,.052);
      const vein=circle(a,.064,.095),base=circle(a,.012,.068);
      fixture.triangle(mats.terraCotta,left,vein,tip);fixture.triangle(mats.terraCotta,vein,right,tip);
      fixture.triangle(mats.terraCotta,base,vein,left);fixture.triangle(mats.terraCotta,base,right,vein);
    }
  });
}

// The court view and the Southern Pacific corner photograph show a deep
// stone reveal, a black transom and three tall lights under each arch.
// Recesses, moulding depths and shade drops are estimates in metres.
function courtArcade(batch,w,m,mid,bay,base,index,glazing){
  const r=bay*.376, spring=base-r-.93, head=spring-.77;
  const {arcadeStone:stone,railShadow:shadow,reveal,arcadeIron:iron,arcadeGlass:pane}=m;
  // Keep masonry behind the arch crown, clear of the recessed lights.
  w.panel(m.terraCotta,mid-bay/2,mid+bay/2,spring,base);
  const left=mid-r,right=mid+r;
  const arc=(i,radius,d)=>{
    const a=i*Math.PI/24;
    return w.point(mid+radius*Math.cos(a),spring+radius*Math.sin(a),d);
  };
  const rings=[[r,.045,reveal],[r,.38,stone],[r+.09,.42,reveal],
    [r+.14,.37,stone],[r+.31,.37,stone],[r+.37,.455,reveal],[r+.37,.012]];
  for(let j=0;j<24;j++){
    batch.triangle(pane,w.point(mid,spring,.046),arc(j,r,.046),arc(j+1,r,.046));
    for(let k=1;k<rings.length;k++){
      const [a,d,mat]=rings[k-1],[b,e]=rings[k];
      batch.quad(mat,arc(j,a,d),arc(j,b,e),arc(j+1,b,e),arc(j+1,a,d));
    }
  }
  // Recess the lower three lights behind the piers and black canopy.
  // Use the same moving sky and room reflections as the upper sashes.
  const inset=-.46;
  glazing.addPanel(w,[left,right],[.12,head],{
    columns:[3*index,3*index+3],rows:[0,1],depth:inset,
    filter:[.36,.38,.36],blindDrop:0,
  });
  // Retain the nearer tree reflections over the deeper glass, below
  // the line of the arched transom.
  w.panel(m.arcadeReflection,left,right,.15,head-.2,inset+.028);
  w.box(shadow,left,right,head-.20,head,inset,.10);
  w.panel(pane,left,right,head,spring,.046);
  w.box(stone,left,right,0,.15,inset,.16);
  for(const side of [-1,1]){
    const u=mid+side*r,edge=mid+side*bay/2;
    const a=Math.min(u,edge),b=Math.max(u,edge);
    // Each half pier stops at the bay line. The capitals project beyond
    // the jambs and carry the archivolt across the corner.
    w.box(stone,a,b,0,spring,inset-.02,.38);
    w.box(reveal,a,b,0,.29,.38,.45);
    w.box(stone,a,b,.29,.37,.38,.47);
    w.box(reveal,a,b,spring-.36,spring-.13,.38,.47);
    w.box(stone,a-(side>0?.12:0),b+(side<0?.12:0),spring-.13,spring,.37,.55);
    const pilaster=edge-side*.46;
    w.box(stone,pilaster-.32,pilaster+.32,spring,base-.4,.01,.23);
    w.box(reveal,u-.05,u+.05,.06,head,inset,.21);
  }
  // The canopy reads as a continuous dark band from across the court.
  w.box(iron,left,right,head-.22,head+.12,.06,.58);
  w.box(shadow,left,right,head+.12,head+.18,.08,.62);
  w.box(iron,left,right,2.39,2.52,inset,inset+.11);
  const third=r/3;
  for(const u of [mid-third,mid+third]){
    w.box(iron,u-.052,u+.052,.12,head,inset,inset+.10);
    w.box(iron,u-.052,u+.052,head,spring+Math.sqrt(r*r-third*third),.05,.145);
  }
  w.box(iron,mid-.04,mid+.04,.12,2.4,inset,inset+.10);
  for(let i=0;i<3;i++){
    const drop=[.08,.76,.21,1.13,.32,.04,.58][(index*3+i)%7];
    const a=left+2*third*i+.06;
    w.panel(m.arcadeShade,a,a+2*third-.12,head-.22-drop,head-.22,inset+.014);
  }
  w.box(stone,mid-.24,mid+.24,base-.99,base-.45,.16,.51);
  w.box(reveal,mid-bay/2,mid+bay/2,base-.42,base-.18,.01,.42);
}

// Project the Howell oblique and Esri roof plan onto the existing four
// corners. u runs along the court elevation, v back towards the podium.
// Deck breaks and heights between the cornice and mapped peak are estimates.
function railwayRoof(batch, sides, ring, mats, eave, peak) {
  const {terraCotta, lanternBrick, railShadow, coolGlass, sash} = mats;
  const roof=mats.shopPaving.clone();
  roof.color.set('#979797');
  const origin = ring[2];
  const at = (u,v) => origin.map((a,i) => a + u*(ring[3][i]-a) + v*(ring[1][i]-a));
  const rect = (u,v,r,s) => [at(u,v),at(r,v),at(r,s),at(u,s)];
  const tier = (plan,lo,hi,material,lights=0) => {
    for(const w of sides(plan)){
      w.panel(material,0,w.length,lo,hi);
      if(lights){
        const bay=w.length/lights;
        for(let i=0;i<lights;i++){
          const mid=(i+.5)*bay;
          w.panel(railShadow,mid-.37*bay,mid+.37*bay,lo+.36,hi-.42,.04);
          w.panel(coolGlass,mid-.32*bay,mid+.32*bay,lo+.48,hi-.54,.075);
          w.panel(terraCotta,mid-.05,mid+.05,lo+.46,hi-.48,.12);
        }
      }
      w.box(terraCotta,-.2,w.length+.2,hi-.28,hi,0,.26);
    }
    batch.floor(roof,plan,hi);
  };
  batch.floor(roof,ring,eave);
  for(const w of sides(ring))w.box(terraCotta,0,w.length,eave,eave+.52,-.35,0);
  tier(rect(.08,.12,.36,.38),eave,eave+2.8,lanternBrick);
  tier(rect(.12,.42,.24,.85),eave,eave+1.5,terraCotta);

  // Four glazed slopes over the light court, with radial seams to the hips.
  const base=rect(.27,.45,.77,.80), top=rect(.45,.59,.59,.66);
  const lift=([x,z],y)=>[x,y,z];
  tier(base,eave,eave+1.2,sash);
  for(let i=0;i<4;i++){
    const next=(i+1)%4;
    const edge=(plan,t,y)=>lift(plan[i].map((a,k)=>a+(plan[next][k]-a)*t),y);
    const lo=(t,d=0)=>edge(base,t,eave+1.21+d),hi=(t,d=0)=>edge(top,t,eave+6.1+d);
    batch.quad(coolGlass,lo(0),lo(1),hi(1),hi(0));
    for(let j=0;j<14;j++){
      const t=j/14;
      batch.quad(sash,lo(t,.045),lo(t+.004,.045),hi(t+.019,.045),hi(t,.045));
    }
  }
  batch.floor(sash,top,eave+6.1);

  const tower=rect(.41,.21,.63,.415), shoulder=peak-6.3;
  tier(tower,eave,eave+4.8,lanternBrick);
  tier(tower,eave+4.8,shoulder,lanternBrick,6);
  const cap=rect(.482,.282,.558,.343);
  for(let i=0;i<4;i++){
    const next=(i+1)%4;
    batch.quad(roof,lift(tower[i],shoulder),lift(tower[next],shoulder),
      lift(cap[next],peak-3.6),lift(cap[i],peak-3.6));
  }
  tier(cap,peak-3.6,peak,lanternBrick,2);
}

function railwayBuilding(parent,ring, totalHeight, batch, sides, mats, glazing) {
  // The map height includes rooftop construction. The street photograph places
  // the eave near 44 m; the 2010 aerial shows a distinct central roof lantern.
  const height=44;
  const { brick, terraCotta, reveal, glass, sash } = mats;
  const base = height * .19, crown = height * .76;
  const balusters=[],medallions=[],spandrels=[];
  // Six paired rows between the belts in Ken Lund's corner view.
  // Approximate the banks of lowered shades, repeating on the returns.
  const shadeRows=[
    [.48,.57,.06,.09,.25,.98,.69,.64,.12,.04,.33,.08],
    [.45,.58,.22,.96,.03,.15,.05,.07,.98,.61,.22,.98],
    [1,.98,.48,.56,.47,.55,.63,.28,.19,.04,.96,.39],
    [.04,.45,.57,.02,.04,.09,.46,.32,.96,.93,.28,.13],
    [.04,.02,.03,.07,.05,.06,.04,.09,.17,.28,.05,.05],
    [.49,.98,.46,.48,.97,.95,.57,.72,.38,.21,.91,.96],
  ];
  const upperDrops=[.68,.57,.50,.77,.62,.47,.83,.64,.25,.17,.39,.68];
  const lowerDrops=[.83,.96,.93,.94,.88,.62,.91,.92,.96,.78,.97,.94];
  const stamp=(wall,u,y,d)=>new THREE.Matrix4().makeRotationY(-Math.atan2(wall.tz,wall.tx))
    .setPosition(...wall.point(u,y,d));
  for (const w of sides(ring)) {
    const bays = Math.max(1, Math.round(w.length / 7.7)), bay = w.length / bays;
    // Cap the outside corner where the two projecting stone courses meet.
    if(w.tx<-.9)w.box(mats.arcadeStone,w.length-.02,w.length+.38,0,base-.18,-.02,.38);
    const arcade = w.tx<-.9 || w.tz>.9;
    if(!arcade) w.panel(terraCotta, 0, w.length, 0, base);
    w.panel(terraCotta, 0, w.length, crown, height);
    // Salmon masonry returns between the pale engaged columns above the belt.
    w.panel(brick,0,w.length,crown+.44,height-2.25,.046);
    for (let i = 0; i < bays; i++) {
      const mid = (i + .5) * bay;
      if(arcade){
        courtArcade(batch,w,mats,mid,bay,base,i,glazing);
      }else{
        const radius = bay * .34, spring = base - radius - .75;
        w.panel(glass, mid - radius, mid + radius, .2, spring, .08);
        for (let j = 0; j < 12; j++) {
          const arc = (step, r) => w.point(mid + r * Math.cos(step * Math.PI / 12),
            spring + r * Math.sin(step * Math.PI / 12), .10);
          batch.triangle(glass, w.point(mid, spring, .10), arc(j, radius), arc(j + 1, radius));
          batch.quad(reveal, arc(j, radius), arc(j, radius + .30), arc(j + 1, radius + .30), arc(j + 1, radius));
        }
        // Street-level glazing follows the arch spring line and the central door jamb.
        w.panel(sash,mid-.075,mid+.075,.2,spring+radius,.14);
        for(const y of [2.6,spring])w.panel(sash,mid-radius,mid+radius,y,y+.13,.14);
      }
      // Paired double-hung windows in the brick shaft. At the corners, the
      // pale stone pilasters continue from the arcade through the crown.
      const outerBay = i===0 || i===bays-1;
      const pairSpacing=outerBay ? .146 : .179;
      if(outerBay){
        const pier=i===0?i*bay+.35:(i+1)*bay-.35;
        w.box(terraCotta,pier-.34,pier+.34,base,crown,.04,.18);
        const shoulder=mid+(i===0?1:-1)*bay*.47;
        w.box(reveal,shoulder-.27,shoulder+.27,base,crown,.04,.145);
        w.panel(terraCotta,shoulder-.175,shoulder+.175,base,crown,.154);
      }
      for (const offset of [-pairSpacing,pairSpacing]) {
        const u = mid + offset * bay, half = bay * .087;
        const col=i*2+(offset<0?0:1);
        const a=u-half,b=u+half,pitch=(crown-base)/6;
        const p=(x,y,d)=>w.point(x,y,d);
        // Solid piers and spandrels stop at the reveals. The sash sits
        // 22 cm behind the brick face, including on oblique approaches.
        w.panel(brick,offset<0?i*bay:mid,a,base,crown,.03);
        w.panel(brick,b,offset<0?mid:(i+1)*bay,base,crown,.03);
        let previous=base;
        for (let j = 0; j < 6; j++) {
          const sill=base+(j+.18)*pitch,head=sill+.61*pitch;
          w.panel(brick,a,b,previous,sill,.03);
          previous=head;
          for(const x of [a,b]){
            batch.quad(mats.railShadow,p(x,sill,.03),p(x,head,.03),p(x,head,-.21),p(x,sill,-.21));
          }
          batch.quad(mats.railShadow,p(a,head,.03),p(b,head,.03),p(b,head,-.21),p(a,head,-.21));
          batch.quad(reveal,p(a,sill,.09),p(b,sill,.09),p(b,sill,-.21),p(a,sill,-.21));
          w.panel(reveal,a-.045,b+.045,sill-.084,sill,.09);
          w.panel(sash,a,b,sill,head,-.21);
          const drop=shadeRows[j][col%shadeRows[j].length];
          glazing.addPanel(w,[a+.068,b-.068],[sill+.05,head-.055],{
            columns:[col,col+1],rows:[j,j+1],depth:-.19,
            blindDrop:drop,filter:drop>.8?[1.21,1.02,.87]:[.98,.71,.48],
          });
          w.panel(sash,a,b,sill+.295*pitch,sill+.295*pitch+.061,-.154);
        }
        w.panel(brick,a,b,previous,crown,.03);
        const radius=bay*.123, upperSill=crown+.48, upperHead=height-2.43;
        w.panel(reveal,u-radius-.11,u+radius+.11,upperSill-.055,upperHead+.11,.061);
        const bandCenter=(upperHead+upperSill)/2, bandHeight=1.32;
        for(const [lo,hi,row,drops] of [[upperSill,bandCenter,7,lowerDrops],[bandCenter,upperHead,8,upperDrops]]){
          glazing.addPanel(w,[u-radius,u+radius],[lo,hi],{
            columns:[col,col+1],rows:[row,row+1],depth:.085,filter:[1.21,1.01,.80],
            blindDrop:drops[col%drops.length],
          });
        }
        w.panel(mats.railwaySash,u-.030,u+.030,upperSill,upperHead,.112);
        for(const t of [.22,.49,.76]){
          const y=upperSill+(upperHead-upperSill)*t,halfRail=t===.49?.10:.032;
          w.box(mats.railwaySash,u-radius,u+radius,y-halfRail,y+halfRail,.09,.137);
        }
        // Each two-story opening has a cast iron spandrel between its
        // glazed sashes. From the courts its paired scrolls read as lace.
        spandrels.push(stamp(w,u,bandCenter,.164).scale(new THREE.Vector3(2*radius,bandHeight,1)));
        for(const y of [bandCenter-bandHeight/2,bandCenter+bandHeight/2])
          w.box(mats.railwaySash,u-radius,u+radius,y-.034,y+.034,.12,.198);
        const railWidth=radius+.12;
        w.panel(mats.railShadow,u-railWidth,u+railWidth,crown+.14,crown+.76,.145);
        w.box(terraCotta,u-railWidth,u+railWidth,crown+.14,crown+.20,.145,.50);
        w.box(terraCotta,u-railWidth,u+railWidth,crown+.67,crown+.76,.145,.51);
        const count=Math.max(4,Math.round(railWidth*2/.28));
        for(let j=0;j<count;j++)balusters.push(stamp(w,u+railWidth*((j+.5)*2/count-1),crown+.20,.38));
      }
      const pier=i*bay+.285;
      w.box(terraCotta,pier-.285,pier+.285,crown,height-1.55,.04,.295);
      for(const sign of [-1,1]){
        const edge=pier+sign*.252;
        w.box(terraCotta,edge-.033,edge+.033,crown+.60,height-2.41,.29,.43);
      }
      w.box(terraCotta,pier-.22,pier+.22,crown+.60,crown+.79,.29,.43);
      w.box(terraCotta,pier-.22,pier+.22,height-2.57,height-2.41,.29,.43);
      w.panel(terraCotta,pier-.187,pier+.187,crown+.82,height-2.60,.353);
      // Slender engaged columns stand between the upper sashes. Their
      // rounded shafts catch the daylight separately from the square capitals.
      for(const u of [mid-bay*.36,mid,mid+bay*.36]){
        const lo=crown+.69,hi=height-2.32;
        for(let k=0;k<6;k++){
          const at=(j,y,r)=>w.point(u+r*Math.cos(j*Math.PI/6),y,.18+r*Math.sin(j*Math.PI/6));
          batch.quad(terraCotta,at(k,lo,.242),at(k+1,lo,.242),at(k+1,hi,.203),at(k,hi,.203));
        }
        w.box(terraCotta,u-.27,u+.27,crown+.14,lo,.10,.48);
        w.box(reveal,u-.23,u+.23,hi-.12,hi+.03,.08,.40);
        w.box(terraCotta,u-.266,u+.266,hi+.03,hi+.15,.08,.45);
        w.box(terraCotta,u-.304,u+.304,hi+.15,hi+.28,.06,.50);
        for(let j=-2;j<=2;j++){
          const offset=j*.09,d=.412-.016*Math.abs(j);
          const foot=w.point(u+offset*.64,hi-.075,d-.055);
          const ridge=w.point(u+offset,hi+.055,d+.047);
          const left=w.point(u+offset-.047,hi+.143,d+.024);
          const right=w.point(u+offset+.047,hi+.143,d+.024);
          batch.triangle(terraCotta,foot,ridge,left);
          batch.triangle(terraCotta,foot,right,ridge);
        }
      }
      // Raised pale frames surround the salmon fields and circular rosettes.
      const low=height-2.06,high=height-1.53;
      for(const offset of [-.25,.25]){
        const center=mid+bay*offset,halfPanel=bay*.225;
        w.panel(reveal,center-halfPanel,center+halfPanel,low,low+.048,.38);
        w.panel(reveal,center-halfPanel,center+halfPanel,high-.048,high,.38);
        for(const sign of [-1,1]){
          const edge=center+sign*(halfPanel-.0275);
          w.panel(reveal,edge-.0275,edge+.0275,low+.048,high-.048,.38);
        }
        w.panel(mats.frieze,center-halfPanel+.055,center+halfPanel-.055,low+.048,high-.048,.38);
        medallions.push(stamp(w,center,(low+high)/2,.385));
      }
    }
    for (const [y, thickness, projection] of [[base-.18,.35,.38],[crown-.30,.44,.48],
      [height-2.31,.20,.52],[height-1.50,.10,.43],[height-1.16,.12,.61],
      [height-.64,.18,.91],[height-.38,.18,1.02],[height-.20,.20,1.12]]) {
      w.box(terraCotta,-.15,w.length+.15,y,y+thickness,0,projection);
    }
    w.panel(mats.railShadow,0,w.length,height-1.40,height-1.16,.24);
    w.panel(reveal,0,w.length,height-1.04,height-.64,.36);
    const brackets=Math.max(1,Math.round(w.length/.92)),spacing=w.length/brackets;
    for(let j=0;j<brackets;j++){
      const u=(j+.5)*spacing;
      w.box(terraCotta,u-.135,u+.135,height-1.035,height-.90,.24,.59);
      w.box(terraCotta,u-.16,u+.16,height-.90,height-.77,.27,.72);
      w.box(terraCotta,u-.18,u+.18,height-.77,height-.63,.28,.85);
      for(const offset of [-.31,0,.31]){
        const tooth=u+offset*spacing;
        w.box(terraCotta,tooth-.082,tooth+.082,height-1.39,height-1.163,.24,.46);
      }
    }
  }
  railwayOrnaments(parent,batch,mats,balusters,medallions,spandrels);
  railwayRoof(batch,sides,ring,mats,height,totalHeight);
}

export function buildOneMarketPlaza(parent, buildings, footprint, batch, sides, solid, glass, brickMap) {
  const modeled = new Set();
  const outline = buildings.find(b => b.n === 'One Market Plaza');
  if (!outline) return modeled;
  const matches = towers.map(spec => buildings.find(b => b.n === spec.name));
  // The low mapped part shares the tower recesses and the outline's outer corners.
  const corners = new Set(outline.p.map(p => p.join(',')));
  const podium = buildings.find(b => b.part && !b.n && b.p.length > 6 &&
    b.p.filter(p => corners.has(p.join(','))).length >= 4);
  if (!podium || matches.some(b => !b)) return modeled;

  const materials = {
    frame: solid('#dddcd5'), roof: solid('#858580'), sash: solid('#485054'),
    blinds: solid('#697d89'), glass, brick: solid('#ae7863'), terraCotta: solid('#c3b39c'),
    reveal: solid('#a59986'),
  };
  materials.railwaySash=solid('#b7bfc0');materials.railwaySash.emissive.set('#787f80');
  materials.frieze=solid('#be978b');materials.frieze.emissive.set('#85685e');
  materials.railShadow=solid('#595952');
  materials.trim = solid('#a6a9a7');
  materials.entryLining = solid('#b3b2a8');
  materials.soffitLight = solid('#fff2d9');
  materials.soffitLight.emissive.set('#f1d7af');
  materials.shopHeader = solid('#ba9e73');
  materials.shopHeader.emissive.set('#604b31');
  materials.shopBacking = solid('#29332f');
  // The paving inside the Steuart recesses reads muted red in the court
  // photograph. Its fine grain is estimated from the street-scale view.
  const grain = new THREE.TextureLoader().load(new URL('./textures/office-kitchen-concrete.webp',import.meta.url).href);
  grain.colorSpace=THREE.SRGBColorSpace;
  grain.wrapS=grain.wrapT=THREE.RepeatWrapping;
  grain.repeat.setScalar(1.25);
  materials.shopPaving = solid('#aa8188');
  materials.shopPaving.map=grain;
  materials.shopPaving.userData.groundTiling=true;
  materials.pavingJoint = solid('#635256');
  materials.lowerPier = solid('#e1e3de');
  materials.pierFoot = solid('#b4bcc1');
  for(const stone of [materials.lowerPier,materials.pierFoot]){
    stone.map=grain;
    stone.userData.wallBasis=[1,1];
    stone.userData.wallTiling=true;
    stone.emissive.set('#353e41');
    stone.emissiveIntensity=.52;
  }
  materials.towerStone = materials.lowerPier.clone();
  materials.towerStone.color.set('#edf0ea');
  materials.towerStone.emissive.set('#aebdca');
  materials.towerStone.emissiveIntensity=.74;
  materials.towerShade = solid('#424d54');
  materials.pierStone = materials.lowerPier.clone();
  materials.pierStone.emissive.set('#9daebe');
  materials.shopPane = glass.clone();
  materials.shopPane.name='Steuart storefront panes';
  materials.shopPane.color.set('#485c5b');
  const streetView=new THREE.TextureLoader().load(new URL('./textures/steuart-shopfront-reflection.webp',import.meta.url).href);
  streetView.colorSpace=THREE.SRGBColorSpace;
  streetView.mapping=THREE.EquirectangularReflectionMapping;
  materials.shopPane.envMap=streetView;
  materials.shopPane.reflectivity=.24;
  materials.shopPane.transparent=true;
  materials.shopPane.depthWrite=false;
  materials.shopPane.opacity=.70;
  materials.arcadeGlass=materials.shopPane.clone();
  materials.arcadeGlass.name='Court arcade glazing';
  materials.arcadeGlass.transparent=false;
  materials.arcadeGlass.depthWrite=true;
  materials.arcadeGlass.opacity=1;
  materials.arcadeGlass.color.set('#14232c');
  materials.arcadeGlass.reflectivity=.08;
  materials.arcadeReflection=materials.shopPane.clone();
  materials.arcadeReflection.opacity=.48;
  materials.arcadeReflection.reflectivity=.22;
  materials.arcadeStone=materials.lowerPier.clone();
  materials.arcadeStone.color.set('#d8cdbd');
  materials.arcadeStone.emissive.set('#706f6a');
  materials.arcadeStone.emissiveIntensity=.64;
  materials.arcadeIron=solid('#24282c',.44);
  materials.arcadeShade=solid('#9c998e');
  materials.endGlass=materials.shopPane.clone();
  materials.endGlass.name='Steuart end bay glazing';
  materials.endGlass.color.set('#485651');
  materials.endGlass.opacity=.84;
  materials.doorGlass = glass.clone();
  materials.doorGlass.color.set('#73898a');
  materials.doorGlass.transparent = true;
  materials.doorGlass.opacity = .42;
  materials.doorGlass.depthWrite = false;
  materials.coolGlass = glass.clone();
  materials.coolGlass.color.set('#41607b');
  materials.coolGlass.reflectivity = .16;
  materials.lanternBrick=solid('#ffdcbd');
  materials.lanternBrick.map=brickMap;
  materials.lanternBrick.userData.wallTiling=true;
  materials.lanternBrick.emissive.set('#58392a');
  materials.brick.map = railwayBrick();
  materials.brick.emissiveMap = materials.brick.map;
  materials.brick.color.set('#f5eee9');
  materials.brick.userData.wallBasis=[1,1];
  materials.brick.userData.wallTiling = true;
  materials.brick.emissive.set('#9c9795');
  materials.terraCotta.color.set('#bfbcb1');
  materials.terraCotta.emissive.set('#777976');
  materials.frame.emissive.set('#8f959a');
  materials.frame.emissiveIntensity = .68;
  const podiumRing = footprint(podium);
  materials.podiumJoint = solid('#abb6ba');
  materials.podiumJoint.emissive.set('#6c787c');
  materials.podiumRail = solid('#535f60',.44);
  materials.podiumBase = solid('#423e3c',.47);
  materials.servicePanel = solid('#667373',.64);
  materials.markerRim = solid('#895653');
  materials.clay = solid('#b48c71',.86);
  materials.soil = solid('#44392b');
  materials.bark = solid('#695840');
  materials.podiumStone = solid('#e6ebef');
  materials.podiumStone.emissive.set('#cbd8e5');
  materials.podiumStone.emissiveIntensity = .72;
  materials.podiumStone.map=grain;
  materials.podiumStone.userData.wallBasis=[1,1];
  materials.podiumStone.userData.wallTiling=true;
  modeled.add(outline);
  modeled.add(podium);
  // Reflect the two towers and their nearest distinctive office blocks in the same
  // world coordinates as the visible scene. Use the railway building's main eave.
  const heights = new Map(towers.map(t => [t.name,t.height]));
  heights.set('Southern Pacific Building',44);
  // Include the hotel opposite the plaza in the glass. Approximate its
  // stepped roof by the 14.6 m height of the wing facing the platforms.
  heights.set('1 Hotel San Francisco',14.6);
  const neighbors = ['The Spear','Federal Reserve Bank of San Francisco'];
  const bounds = buildings.filter(b => heights.has(b.n) || neighbors.includes(b.n)).map(b => {
    const box = new THREE.Box3();
    for(const [x,z] of footprint(b)) box.expandByPoint(new THREE.Vector3(x,0,z));
    box.max.y = heights.get(b.n) ?? b.h;
    return box;
  });
  const glazing = new CurtainWallGlazing(bounds);
  podiumExterior(parent, podiumRing, batch, sides, materials, glazing);
  for (const [i, b] of matches.entries()) {
    towerExterior(footprint(b), towers[i], batch, sides, materials, glazing);
    modeled.add(b);
  }
  const landmark = buildings.find(b => b.n === 'Southern Pacific Building');
  if (landmark) {
    railwayBuilding(parent,footprint(landmark), landmark.h, batch, sides, materials, glazing);
    modeled.add(landmark);
  }
  glazing.finish(parent);
  return modeled;
}
