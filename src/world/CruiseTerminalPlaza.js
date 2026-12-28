// Plan in local metres, © OpenStreetMap contributors: wharf 575233151,
// terminal 262476981, lawn/planting 565797493–500 and footways 1217947929–32.
// Elevations, roof breaks and furniture sizes estimated from the Port's
// Cruise Terminal Plaza photograph and SF Public Works' Cruise Ship Terminal gallery.
import * as THREE from 'three';
import {buildBerthWing} from './CruiseTerminalQuay.js';
import {pickupAsphalt} from './CruisePassengerWalk.js';
import {buildArrivalPlaza,allowArrivalPlaza,arrivalZone} from './CruiseArrivalPlaza.js';
import {uprightReflection} from './WaterfrontReflections.js';
import {GroundSunMask} from './GroundSunMask.js';
import {buildCruiseTerminal, allowTerminalArcade, terminalZone} from './CruiseTerminalFacade.js';
import {buildOrnamentalBeds} from './OrnamentalBeds.js';
import {buildCruiseStreet} from './CruiseTerminalStreet.js';
import plan from './CruisePlazaPlan.json';
import {pierPoint as xy, pierCoordinates} from './PierOne.js';
import {allowFootprint} from './WalkableFootprint.js';
import {facadeLettering} from './FacadeLettering.js';
import {beam, parkBench, turned} from './WaterfrontFixtures.js';

const deck=1.06, street=.055;
// Model-space calibration shared by the materials and the offline shadow bake.
// The bin and pylon shadows in the Public Works photograph set the direction.
const sunOrigin=xy([-1072,-2]);
const relativeAxis=point=>xy(point).map((value,index)=>value-sunOrigin[index]);
export const cruisePlazaSun={
  origin:sunOrigin,axisU:relativeAxis([-1071,-2]),axisV:relativeAxis([-1072,-1]),
  size:[168,120],throwPerMetre:[.20,2.03],referenceHeight:deck,
  // RGB stores occlusion above the deck, soil and lower sidewalk respectively.
  casterCutoffs:[deck+.035,deck+.173,street+.024],shade:[.14,.25,.41],
};
const curb=[[-907,5.54],[-992.55,6.23],[-1029.77,3.94],[-1056,.7]];
const bed=plan.streetBed;
const lower=[...curb,[-1056,11],...bed.slice(0,10),[-917.88,13.84],[-907,24.55]];
const upper=[[-920.36,19.85],[-935.95,33.36],[-1010.46,102.73],...plan.terminal.slice(16),
  plan.terminal[0],[-1037.34,64],[-1055,42.5],[-1064,30.4],[-1052.2,12],...bed.slice(10).reverse(),[-923.84,13.61],[-924.00,15.87]];
const steps=[[-920.68,16.49],[-922.18,17.86]];
const northRamp=[[-1048.62,4.83],[-1050.28,12.97]];
const zone={id:'cruise-terminal-plaza',name:'Pier 27 · Cruise Terminal Plaza'};
export const cruiseMedianPalms=plan.medianPalms.map(xy);
export function cruisePlazaZone(x,z) {
  const [u,v]=pierCoordinates(x,z);
  const terminal=terminalZone(u,v,zone);
  if(terminal)return terminal;
  if(u< -1064){
    const arrival=arrivalZone(u,v);
    if(arrival)return arrival;
  }
  return u < -908 && u > -1066 && v>0 && v<104 ? zone : null;
}
// The coarse hillside mesh reaches past the fence (v=104) and through
// the eastern apron. Clip its final cell under the existing quay too.
export const cruiseTerrainCut=[p=>pierCoordinates(p[0],p[2])[0]+1066,p=>-908-pierCoordinates(p[0],p[2])[0],
  p=>pierCoordinates(p[0],p[2])[1]+44,p=>134-pierCoordinates(p[0],p[2])[1]];

function strip(a,b,half,from=0,to=1){
  const dx=b[0]-a[0],dz=b[1]-a[1],scale=half/Math.hypot(dx,dz);
  return [[from,1],[to,1],[to,-1],[from,-1]].map(([t,k])=>[a[0]+dx*t-dz*scale*k,a[1]+dz*t+dx*scale*k]);
}
const entry=strip(...steps,2.7,-2.7,2),ramp=strip(...northRamp,2.05,-.1,1.17);
// The terminal and Embarcadero beds follow OSM. The low silver wedge
// and benches at the south tip are estimated from the Public Works view
// along the fence and the aerial outline relative to the first narrow bed.
const silverBed=[[-941.2,23.35],[-941.3,26.32],[-942.0,27.72],[-949.72,37.42],
  [-952.1,35.65],[-952.62,32.70],[-945.24,23.45]];
const raisedBeds=[silverBed,...plan.beds];
const plants=[
  {ring:bed,kind:'green',inset:.39,spacing:1.24},
  {ring:silverBed,kind:'silver',inset:.56,spacing:.63},
  {ring:plan.beds[0],kind:'bronze',inset:.46,spacing:.78},
  {ring:plan.beds[1],kind:'bronze',inset:.46,spacing:.85},
  {ring:plan.beds[2],kind:'straw',inset:.43,spacing:1.12},
  {ring:plan.beds[3],kind:'straw',inset:.43,spacing:1.02},
  {ring:plan.beds[4],kind:'green',inset:.39,spacing:1.07},
];
const walkBenches=[[-945.52,32.89],[-947.49,35.22],[-976.3,60.97],[-978.31,62.83]];
const benchGroups=[
  {sites:plan.benches,along:[-1,0]},
  {sites:walkBenches,along:[-.73,.683]},
];
const litterBin=[-943.68,30.90];
const pylon=[-925.4,17.05];
export function allowCruisePlaza(extend,colliders){
  allowTerminalArcade(extend,colliders);
  allowArrivalPlaza(extend,colliders);
  for(const ring of [lower,upper,entry,ramp])allowFootprint(ring.map(xy),extend,.15,.42);
  function block(p,radius,name){
    const [x,z]=xy(p);colliders.push({name,minX:x-radius,maxX:x+radius,minZ:z-radius,maxZ:z+radius});
  }
  for(const p of plan.lamps)block(p,.17,'Pier 27 light standard');
  for(const p of plan.trees)block(p,.32,'Plaza cypress');
  block(pylon,.43,'Pier 27 wayfinding');
  for(const {sites,along} of benchGroups)for(const [u,v] of sites){
    for(const d of [-1.16,-.76,-.38,0,.38,.76,1.16])block([u+d*along[0],v+d*along[1]],.28,'Plaza bench');
  }
  block(litterBin,.28,'Plaza litter bin');
  // The low beds stand above the paving. Follow each perimeter through the
  // L-shaped corner bed so its adjacent paved routes remain open.
  for(const ring of raisedBeds)for(let i=0;i<ring.length;i++){
    const a=ring[i],b=ring[(i+1)%ring.length],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.60);
    for(let k=0;k<n;k++)block([a[0]+(b[0]-a[0])*k/n,a[1]+(b[1]-a[1])*k/n],.16,'Raised planting bed');
  }
}

// SF Public Works plaza and stepped walk views. Section widths, chamfers
// and pour lengths are estimated. Keep the original 55 mm outside face,
// taking the extra coping width from the gravel side of each perimeter.
function planterWalls(parent,grain,arrival){
  const stone={position:[],color:[],uv:[]},shade={position:[],color:[]};
  const pourColor=new THREE.Color('#abb0b0');
  const soil=arrival ? arrival.soil : deck+.14;
  const rings=arrival ? plan.arrivalBeds : [bed,...raisedBeds];
  for(const ring of rings){
    const points=ring.map(p=>new THREE.Vector2(...p));
    const sign=Math.sign(THREE.ShapeUtils.area(points));
    const edges=points.map((a,i)=>points[(i+1)%points.length].clone().sub(a));
    const normals=edges.map(e=>new THREE.Vector2(e.y,-e.x).normalize().multiplyScalar(sign));
    // Both sides of a corner use one miter, including the inside elbow.
    const miters=normals.map((n,i)=>{
      const m=normals[(i+normals.length-1)%normals.length].clone().add(n);
      return m.divideScalar(m.dot(n));
    });
    const streetWall=ring===bed;
    const top=arrival ? arrival.top : deck+(streetWall ? .215 : .265);
    for(const [i,a] of points.entries()){
      const next=(i+1)%points.length,len=edges[i].length();
      // The road-facing run and two end returns retain the upper lawn.
      const low=streetWall && (i<10 || next===0);
      const base=arrival ? arrival.base : low ? street : deck;
      const point=(t,d,y)=>{
        const u=a.x+t*edges[i].x+d*THREE.MathUtils.lerp(miters[i].x,miters[next].x,t);
        const v=a.y+t*edges[i].y+d*THREE.MathUtils.lerp(miters[i].y,miters[next].y,t);
        const [x,z]=xy([u,v]);
        return [x,y,z];
      };
      // A narrow recessed toe below the face, then a bevel into the cap.
      // The taller arrival beds keep the old 86 mm outside cap line.
      // Widen the coping over the soil and tuck a drip below its bevel.
      const profile=arrival ? [
        [.041,base-.008,.29],[.041,base+.04,.47],[.065,base+.059,.79],
        [.065,base+.13,.97],[.065,top-.079,1.08],[.053,top-.067,.49],
        [.053,top-.057,.39],[.086,top-.048,.85],[.086,top-.014,1.16],
        [.072,top,1.55],[-.148,top,1.48],[-.162,top-.014,.82],[-.162,soil-.01,.45],
      ] : [
        [.042,base-.01,.32],[.042,base+.032,.53],[.055,base+.044,.81],
        [.055,top-.014,1],[.041,top,1.47],[-.122,top,1.39],
        [-.136,top-.014,.78],[-.136,soil-.008,.4],
      ];
      // Keep paired runs in phase even on slightly skewed survey edges.
      const opposite=edges[(i+2)%edges.length].length();
      const count=arrival ? Math.round((len+opposite)/3.6) : Math.max(1,Math.round(len/(low ? 1.85 : 2.35)));
      const section=(t,recess,light)=>profile.map(([d,h,tint],k)=>{
        const depth=d-Math.sign(d)*recess;
        const y=h-(k>=3 && k<profile.length-1 ? recess : 0);
        return {p:point(t,depth,y),uv:[len*t,y-depth],value:tint*light};
      });
      const span=(left,right)=>{
        for(let k=1;k<profile.length;k++){
          for(const v of [left[k-1],right[k-1],right[k],left[k-1],right[k],left[k]]){
            stone.position.push(...v.p);
            stone.uv.push(...v.uv);
            stone.color.push(pourColor.r*v.value,pourColor.g*v.value,pourColor.b*v.value);
          }
        }
      };
      let last=section(0,0,1);
      for(let j=1;j<count;j++){
        const t=j/count,half=.013/len;
        const before=section(t-half,0,1),joint=section(t,.009,.23),after=section(t+half,0,1);
        span(last,before);span(before,joint);span(joint,after);
        last=after;
      }
      span(last,section(1,0,1));

      // Short contact falloff on both receiving surfaces complements the
      // existing directional sun bake. Don't cast a floating strip at the ramp.
      const fade=(y,inner,outer,opacity)=>{
        for(const [t,d] of [[0,inner],[1,inner],[1,outer],[0,inner],[1,outer],[0,outer]]){
          shade.position.push(...point(t,d,y+.003));
          shade.color.push(.014,.018,.024,d===inner?opacity:0);
        }
      };
      fade(soil,arrival ? -.161 : -.135,arrival ? -.36 : -.28,.54);
      if(arrival){
        fade(base,.04,.123,.58);
        fade(base,.04,.34,.32);
      }else if(!streetWall || (i!==9 && next!==0)){
        fade(base,.04,.107,.49);
        fade(base,.04,low ? .32 : .21,.29);
      }
    }
  }
  const cast=new THREE.MeshStandardMaterial({map:grain,vertexColors:true,side:THREE.DoubleSide,roughness:.91});
  const contact=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:THREE.DoubleSide});
  contact.forceSinglePass=true;
  for(const [data,material,label] of [[stone,cast,'precast walls'],[shade,contact,'contact shadows']]){
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(data.position,3));
    geometry.setAttribute('color',new THREE.Float32BufferAttribute(data.color,data.uv?3:4));
    if(data.uv){
      geometry.setAttribute('uv',new THREE.Float32BufferAttribute(data.uv,2));
      geometry.computeVertexNormals();
    }
    const mesh=new THREE.Mesh(geometry,material);
    mesh.name=(arrival ? 'Cruise arrival planter ' : 'Cruise plaza planter ')+label;
    mesh.receiveShadow=mesh.castShadow=material===cast;
    parent.add(mesh);
  }
  return cast;
}

function plazaPlants(batch,solid,parent){
  let seed=27231;
  const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  buildOrnamentalBeds(parent,[...plants,...plan.arrivalBeds.map((ring,i)=>({ring,kind:'green',accent:i%2?'straw':'bronze',spacing:i%2?.67:.73,inset:i%2 ? .45 : .41,height:1.60}))],xy,deck+.145);
  const bark=solid('#68594c'),needles=['#394f3b','#495e41','#55694b'].map(c=>solid(c));
  for(const p of plan.trees){
    const [x,z]=xy(p),h=5.4+rand()*1.6;
    turned(batch,bark,x,z,[[deck,.27],[h+deck,.085]],9);
    for(let j=0;j<105;j++){
      const a=rand()*Math.PI*2,t=rand(),r=(1-t)*2.4+.16,spread=.15+.46*(1-t);
      const c=Math.cos(a),s=Math.sin(a),y=deck+1.36+(h-1.05)*t;
      const tip=[x+(r+.35)*c,y+.35+rand()*.34,z+(r+.35)*s];
      const left=[x+c*r*.73-s*spread,y-.20,z+s*r*.73+c*spread],right=[x+c*r*.73+s*spread,y-.20,z+s*r*.73-c*spread];
      batch.quad(needles[j%3],[x,y+.53,z],left,tip,right);
    }
  }
}

// The south approach signs share a printed face. Draw the typography once,
// preserving the narrow proportions of the lettering in the Public Works view.
function pierSignFace(banner){
  const canvas=document.createElement('canvas');
  canvas.width=256;canvas.height=banner?640:1024;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle=banner?'#19609d':'#89919d';ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.fillStyle=banner?'#e3eef1':'#2177be';ctx.fillRect(0,0,banner?256:8,banner?155:1024);
  ctx.fillStyle='#104e96';ctx.textAlign='right';
  ctx.save();ctx.translate(banner?18:175,banner?126:302);ctx.rotate(Math.PI/2);
  ctx.font='bold '+(banner?37:67)+'px Arial';ctx.fillText('PIER',0,0,banner?111:149);ctx.restore();
  ctx.font='bold '+(banner?124:177)+'px Arial';ctx.fillText('27',banner?244:242,banner?120:456,banner?176:206);
  ctx.fillStyle='#f4f5f4';ctx.textAlign='center';
  const y=banner?238:705;
  ctx.font='bold 21px Arial';ctx.fillText('JAMES R. HERMAN',128,y,214);
  ctx.fillText('CRUISE TERMINAL',128,y+28,214);
  ctx.fillRect(22,y+44,212,2);
  ctx.font='16px Arial';ctx.fillText('PORT OF SAN FRANCISCO',128,y+67,212);
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;
  return new THREE.MeshStandardMaterial({map,roughness:.72,side:THREE.DoubleSide});
}

// A separate berth bake carries the shadows across the service yard beyond the
// plaza mask. Project the same sunlight onto the axes of the berth.
const maskStart=25,maskInset=46;
const berthAxis=new THREE.Vector2(...xy(plan.apron[0])).sub(new THREE.Vector2(...xy(plan.apron[1]))).normalize();
const outboard=new THREE.Vector2(-berthAxis.y,berthAxis.x);
const sunlight=new THREE.Vector2(...cruisePlazaSun.axisU).multiplyScalar(cruisePlazaSun.throwPerMetre[0])
  .addScaledVector(new THREE.Vector2(...cruisePlazaSun.axisV),cruisePlazaSun.throwPerMetre[1]);
export const berthSun={
  origin:new THREE.Vector2(...xy(plan.apron[1])).addScaledVector(berthAxis,maskStart).addScaledVector(outboard,-maskInset).toArray(),
  axisU:outboard.toArray(),axisV:berthAxis.toArray(),size:[47,316],
  throwPerMetre:[sunlight.dot(outboard),sunlight.dot(berthAxis)],referenceHeight:street-.01,
  casterCutoffs:[.10,.10,.10],shade:[.32,.43,.55],
};

// The terminal water patch crosses the edge of the main bay mesh.
// Clip it there in world space so the two share one moving surface.
function berthWater(batch,sea,waterEdge){
  const [south,north,farNorth,farSouth]=[[-908,6],[-1240,-1],[-1240,650],[-908,650]].map(xy);
  const join=(a,b)=>[waterEdge,THREE.MathUtils.lerp(a[1],b[1],(waterEdge-a[0])/(b[0]-a[0]))];
  batch.floor(sea,[join(south,north),north,farNorth,join(farSouth,farNorth)],-2.2);
}

export function cruiseReflectors(){
  const [tip,foot]=plan.apron;
  const shore=plan.terminal[15],step=plan.terminal[13],end=plan.terminal[12];
  return [
    uprightReflection(xy(foot),xy(tip),-2.2,.05,'#383e40'),
    uprightReflection(xy(shore),xy(step),.05,8.25,'#a0a8a7'),
    uprightReflection(xy(shore),xy(step),8.25,13.96,'#405863'),
    uprightReflection(xy(step),xy(end),5.8,9.9,'#829da3'),
  ];
}

// The raised plaza has one continuous lawn opening. A second full slab
// 14 mm below the grass breaks through it in long views across the bay.
function plazaDeck(batch,ground,pavement,grass,edge,wall){
  const contour=ring=>ring.map(p=>new THREE.Vector2(...xy(p)));
  const rim=contour(upper),lawn=contour(plan.grass);
  const points=[...rim,...lawn].map(p=>[p.x,deck,p.y]);
  for(const [a,b,c] of THREE.ShapeUtils.triangulateShape(rim,[lawn])){
    batch.triangle(pavement,points[c],points[b],points[a]);
  }
  ground.register(upper.map(xy),deck);
  ground.floor(grass,plan.grass.map(xy),deck+.014);
  for(const [i,p] of plan.grass.entries()){
    const side=wall(p,plan.grass[(i+1)%plan.grass.length]);
    side.panel(edge,0,side.length,deck,deck+.014);
  }
}

// Split the working drive out of the apron along the surveyed berth.
// Measure in from the water, so the concrete cap and both edge lines
// follow the same slight skew all the way past the plaza fence.
// Stations, widths and crossfall estimated from the berth photo.
function berthDrive(batch,ground,wall,solid,iron,concrete,channel,asphalt){
  const edge=wall(xy(plan.apron[1]),xy(plan.apron[0]));
  const sun=new GroundSunMask(new URL('./textures/pier-27-berth.webp',import.meta.url).href,berthSun);
  const start=27,end=322,inner=15.2,grade=street-.01;
  const corner=(s,d)=>{
    const [x,,z]=edge.point(s,grade,-d);
    return [x,z];
  };
  // The dark service yard wraps the low outbuilding and continues
  // behind the pickup ramp. Split the original deck on this joint,
  // interpolating its landward endpoint on the surveyed wharf edge.
  const wharf=plan.apron.map(xy);
  const station=([x,z])=>(x-edge.origin[0])*edge.tx+(z-edge.origin[1])*edge.tz;
  const a=wharf.at(-2),b=wharf.at(-1);
  const t=(293-station(a))/(station(b)-station(a));
  const cut=a.map((v,i)=>v+(b[i]-v)*t);
  const seam=[corner(257,inner),corner(257,35),corner(293,35),cut];
  // Pick up the garden corner and sidewalk of Pier 23 at the south tip.
  ground.floor(concrete,[...seam.toReversed(),corner(start,inner),corner(start,0),
    wharf[1],xy([-906.18,21.86]),xy([-908,23.55]),...wharf.slice(2,-1)],grade);
  const yard=sun.apply(pickupAsphalt(asphalt),channel);
  // The service slab turns in from the drive below the last span
  // of the gallery. Stop the asphalt at the concrete throat and
  // taper both ends back into the flat yard, inside the quay edge.
  const sill=16.64;
  // The old annex ends at 322.26 m, just beyond the end of the
  // shutter slab. Leave a level joint before starting the return.
  const finishDrive=364,landingStart=322.6;
  const throat=[[finishDrive,inner],[354,inner],[354,20.59],
    [landingStart,20.59],[landingStart,inner],[end,inner],[end,sill],[309.2,sill],[308,inner]];
  ground.floor(yard,[wharf[0],corner(finishDrive,0),...throat.map(([s,d])=>corner(s,d)),...seam,b],grade);
  // Continue the open structure past both ends of the painted drive.
  // Keep the original bay spacing along the drive so the joints in the
  // fascia still register with the pours and the gallery supports.
  // The berth photograph shows daylight between pile bents below a
  // continuous concrete coping. Keep the entire section inboard of the
  // surveyed edge, including the wide pile heads. Pitch and depth estimated.
  const under=solid('#121a1c'),pile=solid('#515854');
  const cap=concrete.clone(),haunch=solid('#88867b');
  cap.map=new THREE.TextureLoader().load(new URL('./textures/transit-concrete.webp',import.meta.url).href);
  cap.map.colorSpace=THREE.SRGBColorSpace;
  cap.map.wrapS=cap.map.wrapT=THREE.RepeatWrapping;
  cap.map.repeat.set(.22,.42);
  cap.map.anisotropy=4;
  cap.userData={wallTiling:true,wallBasis:[edge.tx,edge.tz]};
  cap.color.set('#d5d2c3');
  cap.emissive.set('#44433e');
  const count=Math.round((end-start)/4.5),pitch=(end-start)/count;
  // The bay plane lies at -2.2 m. Shade the water under the deck
  // without projecting the shadow past the edge of the wharf.
  batch.floor(solid('#253c41'),[corner(0,0),corner(edge.length,0),
    corner(edge.length,3.72),corner(0,3.72)],-2.17);
  edge.panel(under,0,edge.length,-2.45,-.46,-3.7);
  edge.box(under,0,edge.length,-.61,-.22,-3.74,-.53);
  edge.panel(iron,0,edge.length,-.65,grade,-.19);
  for(const [lo,hi] of [[0,start],[start,end],[end,edge.length]]){
    const bays=Math.round((hi-lo)/pitch),span=(hi-lo)/bays;
    for(let i=0;i<bays;i++){
      const a=lo+i*span,u=a+span/2;
      // The face of the cap must sit outside the dark joint backing.
      const l=a+.018,r=a+span-.018;
      edge.panel(cap,l,r,-.54,grade,-.008);
      batch.quad(haunch,edge.point(l,-.54,-.008),edge.point(r,-.54,-.008),
        edge.point(r,-.65,-.12),edge.point(l,-.65,-.12));
      edge.box(pile,l,r,-.76,-.65,-.56,-.12);
      // Flare the bent into the beam instead of leaving a square
      // block over each pile. The wet toe stays below the water line.
      const head=(y,half,face)=>[edge.point(u-half,y,face),edge.point(u+half,y,face),
        edge.point(u+half,y,-3.68),edge.point(u-half,y,-3.68)];
      const upper=head(-.61,.96,-.09),lower=head(-1.08,.46,-.23);
      for(let j=0;j<4;j++){
        const k=(j+1)%4;
        batch.quad(j===0?haunch:pile,upper[j],upper[k],lower[k],lower[j]);
      }
      batch.quad(under,...lower);
      edge.box(under,u-.34,u+.34,-2.43,-.85,-3.46,-2.82);
      const [x,,z]=edge.point(u,0,-.67);
      turned(batch,pile,x,z,[[-2.46,.35],[-1.87,.35],[-1.2,.34],[-1.04,.42]],10);
    }
  }
  edge.box(cap,start,finishDrive,-.04,.12,-.56,0);
  edge.box(iron,start,finishDrive,.12,.17,-.51,-.055);

  const aggregate=new THREE.TextureLoader().load(new URL('./textures/transit-concrete.webp',import.meta.url).href);
  aggregate.wrapS=aggregate.wrapT=THREE.RepeatWrapping;
  aggregate.colorSpace=THREE.SRGBColorSpace;
  aggregate.repeat.setScalar(.21);
  aggregate.anisotropy=4;
  const finish=color=>{
    const mat=concrete.clone();
    mat.map=aggregate;
    mat.color.set(color);
    return sun.apply(mat,channel);
  };
  // The working lane and apron read as adjacent concrete pours, with
  // a lighter margin and a narrow drainage strip inside the coping.
  const apron=finish('#f2efe5'),drive=finish('#ddd9cf'),paint=finish('#ffffff');
  const pan=finish('#b7b6ac');
  // Light from the bay reaches the margin even in the broad shadow
  // of the terminal. Separate the traffic lane from the loading strip.
  apron.emissive.set('#99958c');
  drive.emissive.set('#75736d');
  paint.emissive.set('#cac7bc');
  const crown=8.53;
  drive.defines={...drive.defines,BERTH_LANE:1};
  for(const surface of [apron,drive]){
    const bake=surface.onBeforeCompile;
    surface.customProgramCacheKey=()=>'pier27-berth-slabs';
    surface.onBeforeCompile=shader=>{
      bake(shader);
      // Align transverse joints with the cap. Filter the narrow cuts at
      // distance so the far end of the drive stays quiet in motion.
      shader.uniforms.pourGrid={value:new THREE.Vector2(berthSun.size[1]/pitch,(maskStart-start)/pitch)};
      shader.uniforms.berthSection={value:new THREE.Vector3(maskInset-crown,berthSun.size[0],pitch)};
      shader.fragmentShader='uniform vec2 pourGrid; uniform vec3 berthSection;\n'+shader.fragmentShader.replace(
        '#include <opaque_fragment>',`
          float station = dot(vec2(vSunMaskUV.y,1.),pourGrid);
          float width = max(fwidth(station),.001);
          float gap = abs(fract(station+.5)-.5);
          float joint = 1.-smoothstep(.001,.001+width,gap);
          float tint = fract(sin(floor(station)*17.1)*43.7);
          outgoingLight *= 1.03-.06*tint-.32*joint*min(1.,.006/width);
          #ifdef BERTH_LANE
          // The lane narrows under the moving bridge. Follow its
          // crown in metres instead of stretching the wheel paths
          // with the taper. Filter the centre stripe at grazing angles.
          float lateral = abs(berthSection.x-vSunMaskUV.x*berthSection.y);
          float spread = max(.012,fwidth(lateral));
          float run = station*berthSection.z;
          float track = 1.-smoothstep(.08,.44+spread,abs(lateral-.98));
          float stripe = 1.-smoothstep(.025,.025+spread,lateral);
          float dash = 1.-smoothstep(.8,1.05+width*berthSection.z,abs(mod(run,6.)-3.));
          float lane = smoothstep(5.,10.,run)*(1.-smoothstep(285.,291.,run));
          // Ambient occlusion from the parked tube between berth
          // stations 255 and 303, independent of the baked sun angle.
          float bridge = smoothstep(225.,230.,run)*(1.-smoothstep(274.,279.,run));
          float cover = bridge*(1.-smoothstep(1.36,2.48,lateral));
          outgoingLight *= 1.-.15*lane*track;
          outgoingLight += vec3(.31,.30,.27)*lane*dash*stripe*min(1.,.09/spread);
          outgoingLight *= 1.-.46*cover;
          #endif
          #include <opaque_fragment>
        `);
    };
  }
  // The static mask stops inside this wing. Project the new roof
  // along the same sun vector onto the drive and adjacent yard.
  for(const surface of [yard,apron,drive,pan,paint]){
    const compile=surface.onBeforeCompile;
    const key=surface.customProgramCacheKey();
    surface.customProgramCacheKey=()=>key+'/north-wing';
    surface.onBeforeCompile=(shader,renderer)=>{
      compile.call(surface,shader,renderer);
      shader.uniforms.wingShift={value:new THREE.Vector2(...berthSun.throwPerMetre).multiplyScalar(8.1)};
      shader.fragmentShader='uniform vec2 wingShift;\n'+shader.fragmentShader.replace(
        '#include <opaque_fragment>',`
          vec2 berth=vSunMaskUV*vec2(${berthSun.size[0]}.0,${berthSun.size[1]}.0)+vec2(-${maskInset}.0,${maskStart}.0);
          // Intersect the ray toward the sun with the roof footprint.
          vec2 nearEdge=(berth-vec2(-20.4,350.3))/wingShift;
          vec2 farEdge=(berth-vec2(-35.2,328.))/wingShift;
          float span=min(1.,min(farEdge.x,farEdge.y))-max(0.,max(nearEdge.x,nearEdge.y));
          outgoingLight*=mix(vec3(1.),vec3(.38,.48,.58),smoothstep(-.021,.009,span));
          #include <opaque_fragment>
        `);
    };
  }

  // Bring the two openings up to the 120 mm thresholds. Keep the
  // gutter level outside both flares and register each slope with
  // the same diagonal used for the rendered pavement.
  const loadingRow=(s,t)=>{
    const at=(d,h)=>edge.point(s,grade+t*(h-grade),-d);
    return [at(inner,grade),at(15.44,.065),at(15.81,.12),at(sill,.12)];
  };
  let lastRow=loadingRow(309.2,0);
  for(const [s,t] of [[310.31,1],[316.99,1],[317.62,0],[318.65,1],[321.77,1],[end,0]]){
    const row=loadingRow(s,t);
    for(let j=1;j<row.length;j++)
      ground.quad(j===1?pan:apron,lastRow[j-1],row[j-1],row[j],lastRow[j]);
    lastRow=row;
  }
  ground.floor(apron,[corner(308,inner),corner(309.2,inner),corner(309.2,sill)],grade);

  // Keep the crown on axis through the lift frames. Only the end pours
  // should fan out from the two flat end triangles.
  // Ease the painted shoulders into the narrow bridge section and
  // open them back out alongside the two shutters. Keep the flat
  // wheel tracks on either side of the four-metre through lane.
  const stations=[[start,3.52],[start+4,3.52]];
  for(const [a,b,from,to] of [[229,250,3.52,2],[307,end-4,2,3.52]]){
    for(let i=0;i<=8;i++){
      const t=i/8;
      stations.push([a+(b-a)*t,from+(to-from)*t*t*(3-2*t)]);
    }
  }
  stations.push([end,3.52]);
  function section(s,half){
    const point=(d,h=grade)=>edge.point(s,h,-d);
    // Drainage pan along the wharf and a narrow low channel along the
    // building. Ease both into the existing level apron at the ends.
    const fall=.024*Math.min(1,(s-start)/4,(end-s)/4);
    return [point(.56),point(.76,grade-fall),point(1.04),point(crown-half-.15),point(crown-half),
      edge.point(Math.min(end-4,Math.max(start+4,s)),.075,-crown),
      point(crown+half),point(crown+half+.15),point(inner-.65),
      point(inner-.39,grade-fall),point(inner-.24,grade-fall),point(inner)];
  }
  const finishes=[pan,pan,apron,paint,drive,drive,paint,apron,pan,pan,pan];
  let previous=section(...stations[0]);
  for(const station of stations.slice(1)){
    const next=section(...station);
    // On the flares each half is slightly twisted. Match the renderer's
    // diagonal for ground height queries, including at the two end pours.
    for(const [i,material] of finishes.entries()){
      ground.quad(material,previous[i],next[i],next[i+1],previous[i+1]);
    }
    previous=next;
  }
  for(const [s,sign] of [[start,1],[end,-1]]){
    ground.floor(drive,[corner(s,5.01),corner(s+4*sign,8.53),corner(s,12.05)],(x,z)=>{
      const along=(x-edge.origin[0])*edge.tx+(z-edge.origin[1])*edge.tz;
      return grade+.03*sign*(along-s)/4;
    });
  }
  // Continue the two slab edges past the dark-roofed building in
  // the aerial. Fade the crown and roll the curb down where trucks
  // turn into the open yard. All slopes share their walking geometry.
  const stops=[end,landingStart,324,331.5,332.68,341.18,342.41,345,349,350,352,354,finishDrive];
  const profile=s=>{
    const rise=Math.min(1,(s-end)/4,(finishDrive-s)/6);
    const t=THREE.MathUtils.smoothstep(s,341,354);
    const at=(d,h=0)=>edge.point(s,grade+h*rise,-d);
    return [at(.56),at(.76,-.024),at(1.04),at(4.86-.92*t),at(5.01-.92*t),
      at(crown,.03),at(12.05+1.6*t),at(12.2+1.6*t),at(inner-.65),
      at(inner-.39,-.024),at(inner-.24,-.024),at(inner)];
  };
  const landing=s=>{
    const t=THREE.MathUtils.smoothstep(s,landingStart,324)*(1-THREE.MathUtils.smoothstep(s,350,354));
    const cut=THREE.MathUtils.smoothstep(s,331.5,332.68)*(1-THREE.MathUtils.smoothstep(s,341.18,342.41));
    const at=(d,h)=>edge.point(s,grade+h*t,-d);
    return [at(inner,0),at(15.39,.008),at(15.47,.125-.11*cut),at(15.74,.125-.108*cut),
      at(19.98,.095),at(20.59,.095)];
  };
  for(let i=1;i<stops.length;i++){
    const a=stops[i-1],b=stops[i];
    const from=profile(a),to=profile(b);
    finishes.forEach((mat,j)=>{
      const surface=a>=354 ? apron : a>=349 && mat===paint ? drive : mat;
      ground.quad(surface,from[j],to[j],to[j+1],from[j+1]);
    });
    if(a<landingStart || b>354)continue;
    const l=landing(a),r=landing(b);
    batch.quad(cap,l.at(-1),r.at(-1),edge.point(b,grade,-20.59),edge.point(a,grade,-20.59));
    for(const [j,mat] of [pan,cap,apron,apron,apron].entries())
      ground.quad(mat,l[j],r[j],r[j+1],l[j+1]);
  }
  buildBerthWing(edge,wall,solid,grade,berthSun);
}

export function buildCruisePlaza(batch,ground,wall,solid,parent,instanceFixture,{concrete,roads,paving,sea,waterEdge}){
  const w=(a,b)=>wall(xy(a),xy(b)),fill=(ring,y,mat=concrete)=>ground.floor(mat,ring.map(xy),y);
  const iron=solid('#76817f'),edge=solid('#aaa99c'),blue=solid('#2f6893'),soil=solid('#ffffff');
  const grass=solid('#ffffff');
  const size=256,pixels=new Uint8Array(size*size*4);
  let seed=27005;
  for(let i=0;i<size*size;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const u=i%size*2*Math.PI/size,v=Math.floor(i/size)*2*Math.PI/size;
    const value=(seed/4294967296-.5)*43+4*Math.sin(u*3+Math.cos(v))+3*Math.cos(v*4+Math.sin(u))+3*Math.sin(u+v);
    pixels.set([114+value,137+value,78+value*.75,255],i*4);
  }
  const turf=new THREE.DataTexture(pixels,size,size);
  turf.colorSpace=THREE.SRGBColorSpace;turf.wrapS=turf.wrapT=THREE.RepeatWrapping;
  turf.generateMipmaps=true;turf.minFilter=THREE.LinearMipmapLinearFilter;turf.magFilter=THREE.LinearFilter;
  turf.repeat.setScalar(.11);turf.anisotropy=8;turf.needsUpdate=true;
  grass.map=turf;grass.userData.groundTiling=true;
  // Dark gravel shows between the separated crowns. Use a different
  // scale from the lawn so the aggregate is legible at the player's feet.
  const gravelPixels=new Uint8Array(128*128*4);
  for(let i=0;i<128*128;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const value=55+42*(seed/4294967296)**2;
    gravelPixels.set([value,value-2,value-6,255],i*4);
  }
  const gravel=new THREE.DataTexture(gravelPixels,128,128);
  gravel.colorSpace=THREE.SRGBColorSpace;gravel.wrapS=gravel.wrapT=THREE.RepeatWrapping;
  gravel.generateMipmaps=true;gravel.minFilter=THREE.LinearMipmapLinearFilter;gravel.magFilter=THREE.LinearFilter;
  gravel.repeat.setScalar(1.6);gravel.anisotropy=4;gravel.needsUpdate=true;
  soil.map=gravel;soil.userData.groundTiling=true;
  // Broad cool-grey pavers run with the bayside fence. Keep their joints
  // and fine aggregate in one repeating texture across the upper plaza.
  const pavement=solid('#ffffff'),paverSize=512,paverPixels=new Uint8Array(paverSize*paverSize*4);
  const finishes=[[156,162,173],[161,160,157],[156,159,170],[165,169,174],[154,163,174],[166,163,157]];
  const stones=Array.from({length:32},()=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return finishes[Math.floor(seed/4294967296*finishes.length)];
  });
  for(let y=0;y<paverSize;y++)for(let x=0;x<paverSize;x++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const row=Math.floor(y/64),col=Math.floor(x/128),tint=stones[row*4+col];
    const a=x*2*Math.PI/paverSize,b=y*2*Math.PI/paverSize;
    const mottling=3*Math.sin(5*a+2*b+Math.cos(3*b))+2*Math.cos(3*b+Math.sin(4*a));
    const grain=(seed/4294967296-.5)*15;
    const joint=(x%128===0 || y%64===0) ? .73 : 1;
    const i=(y*paverSize+x)*4;
    for(let k=0;k<3;k++)paverPixels[i+k]=(tint[k]+mottling+grain)*joint;
    paverPixels[i+3]=255;
  }
  const pavers=new THREE.DataTexture(paverPixels,paverSize,paverSize);
  pavers.colorSpace=THREE.SRGBColorSpace;pavers.wrapS=pavers.wrapT=THREE.RepeatWrapping;
  pavers.generateMipmaps=true;pavers.minFilter=THREE.LinearMipmapLinearFilter;pavers.magFilter=THREE.LinearFilter;
  const axis=w(plan.fence[0],plan.fence[1]);
  pavers.rotation=-Math.atan2(axis.tz,axis.tx);
  pavers.repeat.setScalar(1/9.6);pavers.anisotropy=8;pavers.needsUpdate=true;
  pavement.map=pavers;pavement.userData.groundTiling=true;
  const sun=new GroundSunMask(new URL('./textures/pier-27-sunmask.webp',import.meta.url).href,cruisePlazaSun);
  const deckMask=new THREE.Vector3(1,0,0),bedMask=new THREE.Vector3(0,1,0),lowerMask=new THREE.Vector3(0,0,1);
  sun.apply(pavement,deckMask);sun.apply(grass,deckMask);sun.apply(soil,bedMask);
  const lowerConcrete=sun.apply(concrete.clone(),lowerMask);
  const stairConcrete=sun.apply(concrete.clone(),deckMask);
  buildCruiseStreet(batch,ground,fill,w,solid,curb,lower.slice(curb.length),cruiseMedianPalms,
    {roads,paving,concrete,lowerConcrete,grass});
  berthWater(batch,sea,waterEdge);
  // The former diagonal wall cut through the sidewalk. The apron now
  // joins the two Pier 23 sidewalk vertices at the garden railing.
  for(let i=2;i<plan.apron.length;i++){
    const edgeWall=w(plan.apron[i],plan.apron[(i+1)%plan.apron.length]);
    edgeWall.box(iron,0,edgeWall.length,-1.92,street-.01,-.12,.12);
  }
  fill(entry,street,lowerConcrete);
  plazaDeck(batch,ground,pavement,grass,edge,w);
  // Return the raised plaza edge down to the working apron beneath
  // the bay fence and across the recessed terminal entrance.
  for(let i=0;i<=2;i++){
    const face=w(upper[i],upper[i+1]);
    face.panel(lowerConcrete,0,face.length,street-.01,deck);
  }
  for(const ring of [bed,...raisedBeds])fill(ring,deck+.14,soil);
  const planterGrain=new THREE.TextureLoader().load(new URL('./textures/ferry-promenade-concrete.webp',import.meta.url).href);
  planterGrain.colorSpace=THREE.SRGBColorSpace;
  planterGrain.wrapS=planterGrain.wrapT=THREE.RepeatWrapping;
  planterGrain.repeat.setScalar(.55);
  planterGrain.anisotropy=4;
  planterWalls(parent,planterGrain);
  for(let i=0;i<6;i++){
    const ring=strip(...steps,2.7,i/6,(i+1)/6),y=street+(deck-street)*(i+1)/6;
    fill(ring,y,stairConcrete);
    const front=w(ring[3],ring[0]);
    front.panel(edge,0,front.length,street+i*(deck-street)/6,y);
    for(const [a,b] of [[0,1],[2,3]]){
      const side=w(ring[a],ring[b]);
      side.panel(stairConcrete,0,side.length,street,y);
    }
  }
  const cheek=w([-928.68,13.72],[-924.25,13.57]);
  cheek.box(edge,0,cheek.length,street,deck+.31,-.38,.07);
  facadeLettering(parent,cheek,'CRUISE TERMINAL PLAZA',cheek.length/2,.95,.081,4.03,.30,'#414440','Arial');
  facadeLettering(parent,cheek,'PORT OF SAN FRANCISCO',cheek.length/2,.67,.081,2.44,.16,'#4d504d','Arial');
  for(const side of [-2.52,2.52]){
    const f=w(...steps);beam(batch,iron,f.point(-.35,.87,side),f.point(f.length+.35,deck+.81,side),.052);
    for(const t of [0,1])beam(batch,iron,f.point(t*f.length,street+(deck-street)*t,side),f.point(t*f.length,.94+(deck-street)*t,side),.049);
  }
  const f=w(...northRamp);
  fill(ramp,(x,z)=>street+(deck-street)*Math.max(0,Math.min(1,((x-f.origin[0])*f.tx+(z-f.origin[1])*f.tz)/f.length)),stairConcrete);
  for(const i of [0,1]){
    const fence=w(plan.fence[i],plan.fence[i+1]);fence.box(iron,0,fence.length,deck+2.62,deck+2.68,-.035,.035);
    for(let x=0;x<fence.length;x+=.17)fence.box(iron,x,x+.017,deck,deck+2.62,-.018,.018);
    for(let x=0;x<fence.length;x+=2.42)fence.box(edge,x,x+.064,deck,deck+2.72,-.04,.04);
  }
  const sign=w(pylon,[pylon[0]+.68,pylon[1]+.73]);
  sign.box(iron,-.50,.50,deck,deck+.33,-.14,.14);
  sign.box(blue,-.485,.485,deck+.33,deck+4.28,-.12,.12);
  const printedFace=(frame,along,y,depth,width,height)=>{
    const pose=new THREE.Matrix4().makeRotationY(-Math.atan2(frame.tz,frame.tx));
    return pose.scale(new THREE.Vector3(width,height,1)).setPosition(...frame.point(along,y,depth));
  };
  const printPlane=new THREE.PlaneGeometry(1,1);
  const signFace=new THREE.Mesh(printPlane,pierSignFace(false));
  signFace.applyMatrix4(printedFace(sign,0,deck+2.31,.123,.966,3.94));parent.add(signFace);
  const benchM={iron,slats:['#91755a','#9f8061','#b29370'].map(c=>solid(c))};
  const matrices=[];
  for(const {sites,along} of benchGroups)for(const [u,v] of sites){
    const [x,z]=xy([u,v]),f=w([u,v],[u+along[0],v+along[1]]);
    const pose=new THREE.Matrix4().makeRotationY(-Math.atan2(f.tz,f.tx)).setPosition(x,deck,z);
    pose.scale(new THREE.Vector3(1.27,1,1));matrices.push(pose);
  }
  instanceFixture(parent,'Cruise plaza benches',matrices,(b,f)=>parkBench(b,f,benchM));
  const [bx,bz]=xy(litterBin);
  const profile=[[0,.22],[.08,.26],[.10,.30],[.85,.30],[.87,.31]].map(([h,r])=>[deck+h,r]);
  turned(batch,iron,bx,bz,profile,20);
  const cap=[[.85,.305],[.88,.23],[.88,.17],[1.04,.16],[1.06,.32],[1.09,.32],[1.15,.10],[1.15,0]];
  turned(batch,edge,bx,bz,cap.map(([h,r])=>[deck+h,r]),20);
  const banners=[],reverseBanner=solid('#759dc1');
  for(const [u,v] of plan.lamps){
    const f=w([u,v],[u+.68,v+.73]);f.box(edge,-.075,.075,deck,deck+7.3,-.065,.065);
    for(const s of [-1,1]){
      f.box(iron,Math.min(0,s*.87),Math.max(0,s*.87),deck+7.22,deck+7.32,-.16,.16);
    }
    if(v>23){
      banners.push(printedFace(f,-.42,deck+5.66,.03,.64,2.4));
      f.panel(reverseBanner,.10,.74,deck+4.91,deck+6.86,.03);
    }
  }
  const bannerMaterial=pierSignFace(true);
  const flags=new THREE.InstancedMesh(printPlane,bannerMaterial,banners.length);
  banners.forEach((matrix,i)=>flags.setMatrixAt(i,matrix));parent.add(flags);
  const apronAsphalt=buildArrivalPlaza(batch,ground,wall,solid,parent,{
    concrete,soil,buildPlanters:section=>planterWalls(parent,planterGrain,section),
  });
  berthDrive(batch,ground,wall,solid,iron,lowerConcrete,lowerMask,apronAsphalt);
  plazaPlants(batch,solid,parent);
  buildCruiseTerminal(batch,ground,wall,parent,solid,concrete,deck,instanceFixture,bannerMaterial,apronAsphalt,pavement);
}
