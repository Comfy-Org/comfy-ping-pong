// EHDD first-floor plan and sections B/C (Architect, June 2013, pp. 286–289),
// registered to the Pier 15 slip and east corners on OSM way 1390720125.
// Heights, window spacing and gallery furnishings are estimated from Bruce
// Damonte's lagoon and upper-gallery photographs on the architect's project page.
import * as THREE from 'three';
import { pavilionDepth as depth, pavilionWidth as width, pavilionSite as site, bayDoor, patioDoor, buildSeaglass } from './Seaglass.js';
import { buildTerraceLamps } from './Pier15Terrace.js';
import { buildObservatoryExterior, buildBayTerrace } from './BayObservatoryExterior.js';
import { dockBayCount } from './Pier17WingRoof.js';
import { buildPier17North, buildPier17BayEnd, pier17EndCorners, wingCap, wingSiding } from './Pier17BayEnd.js';
import { MarchingCubes } from 'three/addons/objects/MarchingCubes.js';
import { StreetReflections } from './StreetReflections.js';
import { CurtainWallGlazing } from './CurtainWallGlazing.js';
import { pierPoint as xy, pierCoordinates, reflectionBox } from './PierOne.js';
import { uprightReflection } from './WaterfrontReflections.js';
import { beam, turned, pierGuardrail } from './WaterfrontFixtures.js';

export const bayEndEdge=[[-597.79,264.82],[-597.91,256.08],[-595.69,256.15],
  [-595.85,237.05],[-595.76,231.79],[-592.56,207.89],[-588.04,174.57],
  [-579.08,174.39],[-578.96,186.69],[-575.61,186.65]];
// One continuous ring from the south walkway, around the pavilion and onto
// the western overlook. The two concave corners bound the enclosed rooms.
const terraceCorner=[-561.28,218.76];
const terraceEdge=[[-571.12,207.56],[-570.73,218.92]];
export const bayEndReturn=[...bayEndEdge,[-575.24,207.64],...terraceEdge,terraceCorner,[-561.03,231.12],[-582.56,231.44],
  [-582.20,256.22],[-552.33,255.78],[-552.29,258.65],[-514.87,258.20]];

const northShed=[[-655.22,23.69],[-611.97,23.01],...pier17EndCorners];
// Only remove the coarse land cells east of the pier bulkheads. The water
// surface and the individual pile-supported aprons render at their own grades.
const u=([x,,z])=>pierCoordinates(x,z)[0], v=([x,,z])=>pierCoordinates(x,z)[1];
// Include both slips around Pier 9. Stopping under the transit shed
// leaves triangular pieces of hillside across the water beside the shed.
export const lagoonTerrainCut=[p=>u(p)+659,p=>-365-u(p),p=>v(p)-21,p=>282-v(p)];
export const northHead=[[-597.79,264.82],[-604.52,264.99],[-657.87,266.05],
  [-657.96,261.59],[-651.40,261.48],[-621.69,261.01],[-621.73,255.33],
  [-608.20,255.12],[-604.73,256.22],[-597.91,256.08]];
// Photo-fit the inset at the paired service gates to the concrete edge in the
// September 2025 bay views. The metre of setback and the end returns are estimates.
export const pier17RailStart=[-593.6,264.74];
const insetStart=[-593.62,263.67], insetSeam=[-597.81,263.75];
const insetCorner=[-612.48,264.05], outerCorner=[-612.46,265.12];
const freightEdge=[-621.62,265.30];
export const bayEndWalkReturn=[pier17RailStart,insetStart,insetSeam,...bayEndReturn.slice(1)];
export const northHeadWalk=[insetSeam,insetCorner,outerCorner,...northHead.slice(2)];
export const harpBase=[-600.9,263.30];
export function lagoonReflectors(){
  const face=(a,b,bottom,top,colour)=>uprightReflection(xy(a),xy(b),bottom,top,colour);
  return [face(site(0,0),site(width,0),.09,4.4,'#a29b87'),
    face(site(0,0),site(width,0),4.4,8.87,'#afc2be'),
    face(site(0,0),site(width,0),8.87,10.2,'#545b59'),
    face([-561.48,207.4],[-564.30,37],-.65,6.8,'#8b8880'),
    face([-608.20,255.12],[-611.97,23.01],.05,4.1,'#6c6a62'),
    face([-604.92,235.72],[-608.37,22.95],3.99,4.39,'#b8a783'),
    face([-608.52,235.78],[-611.97,23.01],4.59,5.99,'#71766d')];
}

const gyroidBase=[-582.6,181.8];
const terraceTables=[[-578.8,225.4],[-573.2,225.3],[-567.2,225.2]];
const highLamp=[-565.4,220.4];
export const lagoonFixtures=[[...gyroidBase,1.55],...terraceTables.map(([u,v])=>[u,v,1.23]),[...highLamp,.15]];

// The Exploratorium's Geometry Playground exhibit is a thick gyroid clipped
// to a cube. Sampling the periodic surface leaves genuine sightlines through it.
function buildGyroid(parent,wood){
  const resolution=28;
  const field=new MarchingCubes(resolution,wood,false,false,7500);
  field.isolation=0;
  const coordinate=i=>i*2/resolution-1;
  for(let k=0;k<resolution;k++)for(let j=0;j<resolution;j++)for(let i=0;i<resolution;i++){
    const x=coordinate(i),y=coordinate(j),z=coordinate(k);
    const a=x*3.80+.45,b=y*3.80+.90,c=z*3.80+.16;
    const sheet=Math.sin(a)*Math.cos(b)+Math.sin(b)*Math.cos(c)+Math.sin(c)*Math.cos(a);
    const shell=.25-Math.abs(sheet),boundary=.84-Math.max(Math.abs(x),Math.abs(y),Math.abs(z));
    field.setCell(i,j,k,Math.min(shell,boundary*4));
  }
  field.update();
  const shape=new THREE.BufferGeometry();
  for(const name of ['position','normal']){
    const buffer=field.geometry.getAttribute(name);
    shape.setAttribute(name,new THREE.BufferAttribute(buffer.array.slice(0,3*field.count),3));
  }
  const model=new THREE.Mesh(shape,wood),[x,z]=xy(gyroidBase);
  model.name='Geometry Playground gyroid';model.scale.setScalar(1.55);
  model.position.set(x,1.38,z);model.rotation.y=.36;parent.add(model);
  field.geometry.dispose();
}

let apronConcreteMap;
function finishApron(material){
  if(!apronConcreteMap){
    apronConcreteMap=new THREE.TextureLoader().load(new URL('./textures/ferry-promenade-concrete.webp',import.meta.url).href);
    apronConcreteMap.wrapS=apronConcreteMap.wrapT=THREE.RepeatWrapping;
    apronConcreteMap.colorSpace=THREE.SRGBColorSpace;
    apronConcreteMap.repeat.setScalar(.20);
    apronConcreteMap.anisotropy=8;
  }
  material.map=apronConcreteMap;
  material.userData.groundTiling=true;
  return material;
}

// Shade the loading apron in dock metres. Ambient occlusion alone
// left the full sun contribution under the suspended roof. The shed
// ends 60 cm beyond the slab at the terrace and 9 m before it at entry.
function galleryShade(deck,w){
  deck.customProgramCacheKey=()=>'pier15-loading-apron';
  deck.onBeforeCompile=shader=>{
    shader.uniforms.apronBasis={value:new THREE.Vector4(...w.origin,w.tx,w.tz)};
    shader.uniforms.apronEnd={value:w.length-9};
    shader.vertexShader='uniform vec4 apronBasis; varying vec2 apronPos;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',`#include <begin_vertex>
        vec2 offset=position.xz-apronBasis.xy;
        apronPos=vec2(dot(offset,apronBasis.zw),dot(offset,vec2(-apronBasis.w,apronBasis.z)));`);
    shader.fragmentShader='varying vec2 apronPos; uniform float apronEnd;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
        float x=apronPos.x,d=apronPos.y;
        float ends=smoothstep(-.6,2.6,x)*(1.-smoothstep(apronEnd-1.,apronEnd+2.,x));
        float sun=smoothstep(4.67,5.54,d);
        float falloff=mix(.37,.55,smoothstep(.18,4.8,d));
        float contact=.58+.42*smoothstep(.03,.44,d);
        outgoingLight*=mix(1.,mix(falloff,1.,sun)*contact,ends);
        #include <opaque_fragment>`);
  };
}

export function buildBayObservatory(batch,ground,wall,solid,m,parent){
  const frame=solid('#434844'), cap=solid('#626562'), slab=solid('#c3c1b7');
  const [gx,gz]=xy(site(width/2,depth/2));
  const sheds=[{id:25489458,h:6.65,p:[...northShed,northShed[0]]},
    {id:25478444,h:7.47,p:[[-564.3,37],[-561.28,219.36],[-518,219],[-521,37],[-564.3,37]]}];
  const reflections=new StreetReflections({buildings:sheds},xy,{observatory:{position:{x:gx,y:4.9,z:gz}}});
  const glass=reflections.clearGlass('observatory',{color:'#b7cacc',opacity:.21,reflectivity:.46});
  const bayGlass=reflections.clearGlass('observatory',{color:'#d3dfdd',opacity:.09,reflectivity:.36});
  buildGyroid(parent,solid('#ab784f'));
  const warm=solid('#f0dfba'),ceiling=solid('#dcd8c8');
  ceiling.emissive.set('#f3e2b7');ceiling.emissiveIntensity=.31;
  warm.emissive.set('#ffebc1');warm.emissiveIntensity=.28;
  const floor=(mat,x1,x2,d1,d2,y)=>batch.floor(mat,[[x1,d1],[x2,d1],[x2,d2],[x1,d2]].map(([x,d])=>xy(site(x,d))),y);
  const face=(x,d,endX,endD)=>wall(xy(site(x,d)),xy(site(endX,endD)));
  const front=face(0,0,width,0);
  // EHDD sections B and C cut different parts of the same building.
  // The restaurant extends under the open terraces on both sides of
  // the narrower upper gallery. Keep its door grid independent.
  const tower=width/2, shedFace=29.89;
  floor(finishApron(solid('#dddcd3')),0,shedFace,0,depth,4.46);
  floor(ceiling,.04,tower-.04,.04,depth-.04,9.85);
  floor(ceiling,.04,shedFace-.04,.04,depth-.04,4.17);
  buildSeaglass(batch,ground,wall,solid,glass);
  function glazed(w,upper,bays,door=null,panes=glass){
    const base=upper?4.46:.08;
    const h=upper?10.17:4.46,pitch=w.length/bays;
    const spans=door?[[0,door[0]],[door[1],w.length]]:[[0,w.length]];
    const paneTop=h-.15;
    for(const [a,b] of spans)w.panel(panes,a,b,upper?base:.11,paneTop,-.05);
    if(door){
      w.panel(panes,...door,2.40,paneTop,-.05);
      w.box(frame,...door,2.34,2.40,-.10,.035);
      for(const [i,jamb] of door.entries()){
        w.box(frame,jamb-.035,jamb+.035,.08,2.40,-.10,.035);
        // The two leaves are held open along their jambs.
        const side=i?-1:1,leaf=jamb+side*.07;
        w.box(panes,leaf-.009,leaf+.009,.12,2.32,-1.01,-.075);
        w.box(frame,leaf-.022,leaf+.022,.10,.18,-1.03,-.06);
        w.box(cap,leaf+side*.075-.017,leaf+side*.075+.017,.84,1.53,-.87,-.82);
      }
    }
    for(const [lo,hi] of (upper?[[4.70,4.76],[7.96,8.02],[8.80,8.85],[9.89,10.18]]:[[.08,.18],[3.42,3.48],[4.19,4.48]])){
      for(const [a,b] of (door && lo<2.4?spans:[[0,w.length]]))w.box(frame,a,b,lo,hi,-.15,.033);
    }
    for(let i=0;i<=bays;i++){
      const x=i*pitch,lo=door && x>door[0] && x<door[1]?2.40:base;
      w.box(frame,x-.028,x+.028,lo,h-.13,-.10,.035);
      if(i%4===0)w.box(cap,x-.075,x+.075,lo,h-.13,-.37,-.17);
    }
    if(upper&&panes===glass)w.panel(cap,0,w.length,8.88,9.87,-.065);
  }
  const cornerGlass=buildObservatoryExterior(batch,face(0,depth,0,0),tower,solid);
  glazed(front,false,16,patioDoor);
  glazed(face(width,depth,0,depth),false,16,[width-bayDoor[1],width-bayDoor[0]],bayGlass);
  glazed(face(width,0,shedFace,0),false,6);
  glazed(face(shedFace,depth,width,depth),false,6);
  const eastRoom=face(shedFace,depth,shedFace,0);
  eastRoom.box(slab,0,depth,.07,4.45,-.16,0);
  glazed(face(0,0,tower,0),true,8);
  glazed(face(tower,depth,0,depth),true,8,null,cornerGlass);
  const [near,far]=buildBayTerrace(batch,front,tower,shedFace,depth,{frame,cap,ceiling,glass,cornerGlass,slab});
  glazed(face(tower,0,tower,near),true,6);
  glazed(face(tower,far,tower,depth),true,2);
  // Visible structure and furniture give the viewer actual parallax through
  // the near pane and the opposite bay-facing windows.
  for(let x=1.15;x<width;x+=5.15){
    const line=face(x,0,x,depth);
    if(x<tower)line.box(slab,.20,depth-.20,9.62,10.12,-.085,.085);
    for(const d of [.75,depth-.75]){
      const [a,b]=xy(site(x,d));
      if(d>20 && x>bayDoor[0] && x<bayDoor[1])continue;
      turned(batch,cap,a,b,[[.09,.11],[x<tower ? 9.88 : 4.32,.11]],8);
    }
    if(x<tower)for(const d of [5,11,18])line.box(warm,d,d+2.4,9.49,9.53,-.09,.09);
  }
  // Shallow exhibit tables on the upper level as seen through the glass.
  for(const [x,d] of [[3.6,5.7],[8.8,12.3],[16,15.4],[5.8,19]]){
    const w=face(x,d,x+1,d);
    w.box(m.pile,-1.02,1.02,5.41,5.50,-.49,.49);
    for(const u of [-.79,.79])w.box(frame,u-.04,u+.04,4.46,5.41,-.34,.34);
  }
  const patioSeat=solid('#b5ad45'),wood=solid('#a88053');
  for(const [u,v] of terraceTables){
    const [x,z]=xy([u,v]);
    turned(batch,m.iron,x,z,[[.06,.31],[.12,.31],[.15,.06],[.77,.06]],12);
    turned(batch,wood,x,z,[[.76,.64],[.81,.64],[.813,.001]],24);
    for(let k=0;k<4;k++){
      const t=Math.PI*k/2,dx=Math.cos(t),dz=Math.sin(t);
      const pos=(offset,side)=>xy([u+dx*offset-dz*side,v+dz*offset+dx*side]);
      const chair=wall(pos(.91,0),pos(.91,1));
      chair.box(patioSeat,-.2,.2,.44,.48,-.19,.20);
      chair.box(patioSeat,-.2,.2,.48,.79,-.20,-.16);
      for(const j of [-.16,.16])for(const k of [-.14,.14])chair.box(cap,j-.015,j+.015,.06,.44,k-.015,k+.015);
    }
  }
  buildTerraceLamps(batch,wall,parent,solid);
  const [lampX,lampZ]=xy(highLamp), highArm=wall(xy(highLamp),xy([highLamp[0]+1,highLamp[1]]));
  turned(batch,cap,lampX,lampZ,[[.055,.15],[.13,.15],[.21,.085],[8.55,.069]],10);
  highArm.box(cap,-.45,2.83,8.43,8.55,-.075,.075);
  highArm.box(warm,1.55,2.8,8.38,8.43,-.09,.09);
  // Instrument buoy seen in the lagoon photograph.
  const [bx,bz]=xy([-590.72,164.4]);
  turned(batch,m.roof,bx,bz,[[-2.47,.42],[-2.21,.59],[-2.01,.56],[-1.91,.43],[-1.90,.01]],18);
  turned(batch,m.red,bx,bz,[[-2.20,.60],[-2.10,.60]],18);
  turned(batch,cap,bx,bz,[[-1.90,.12],[-1.38,.12],[-1.37,.095],[-.57,.04]],10);
  // Rows of cut-off piles remain visible in the open slip west of the plaza.
  for(let u=-593.6;u<=-577;u+=4.6)for(let v=119;v<189;v+=5.3){
    if(v>174 && u> -588)continue;
    const [x,z]=xy([u+(v-120)*.014,v]);
    const top=-1.63+.09*Math.sin(u*2.1+v*.62);
    turned(batch,m.pile,x,z,[[-3.1,.20],[top,.205],[top+.003,.001]],10);
  }
  // The original dock slab and fenders stand below the north loading gallery.
  // The apron carries the last loading bay as far as the terrace, beyond
  // the end of the parallel public path. Meet its skew edge at the wall.
  const shed=wall(xy(terraceCorner),xy([-564.30,37]));
  const pierConcrete=solid('#989d96'), substructure=solid('#858a85');
  const deck=finishApron(solid('#cbc8be'));
  galleryShade(deck,shed);
  ground.slab(shed,deck,0,shed.length,-.32,.051,-.15,8.46);
  shed.box(pierConcrete,0,shed.length,-.68,-.26,7.66,8.41);
  for(let s=1.2;s<shed.length;s+=3.25){
    const [x,,z]=shed.point(s,0,8.02);
    turned(batch,pierConcrete,x,z,[[-3.3,.275],[-1.02,.275],[-.84,.37],[-.65,.37]],10);
    shed.box(substructure,s-.43,s+.43,-.87,-.65,7.54,8.45);
  }
  // The two surveyed edges diverge at the terrace. Close the wedge
  // with the stepped concrete divider seen in the Pier 17 aerial.
  // Keep the solid entirely on the loading side of the walking boundary.
  const edge=wall(xy(terraceEdge[0]),xy(terraceEdge[1]));
  const joint=edge.point(0,0,0);
  const run=(joint[0]-shed.origin[0])*shed.tx+(joint[2]-shed.origin[1])*shed.tz;
  shed.box(pierConcrete,run,shed.length,.05,.47,8.32,8.43);
  shed.box(cap,run,shed.length,.47,.57,8.30,8.45);
  const corner=(s,h)=>edge.point(s,h,0);
  const top=(s,h)=>shed.point(s,h,8.4);
  const step=(s,h)=>edge.point(s,h,.43);
  for(const s of [0,edge.length]){
    const x=s===0?run:0;
    batch.quad(substructure,corner(s,-.34),step(s,-.34),step(s,.26),corner(s,.26));
    batch.quad(substructure,step(s,-.34),top(x,-.34),top(x,.47),step(s,.47));
  }
  const end=edge.length;
  batch.quad(pierConcrete,corner(0,-.34),corner(end,-.34),corner(end,.26),corner(0,.26));
  batch.quad(slab,corner(0,.26),corner(end,.26),step(end,.26),step(0,.26));
  batch.quad(substructure,step(0,.26),step(end,.26),step(end,.47),step(0,.47));
  batch.quad(slab,step(0,.47),step(end,.47),top(0,.47),top(run,.47));
  shed.box(pierConcrete,0,run,.05,.47,8.32,8.4);
}

// The postwar freight doors sit in deep, shaded reveals. Bake the
// corrugations and the light falloff into the steel, leaving the concrete
// threshold and returns in relief. This avoids subpixel strips at a distance.
const freightHalf=2.04, convertedHalf=2.48;
function dockShutter(solid,w) {
  const canvas=document.createElement('canvas');
  canvas.width=256; canvas.height=512;
  const ctx=canvas.getContext('2d');
  for(let j=0;j<32;j++){
    const y=j*16;
    ctx.fillStyle=j%2 ? '#817466' : '#7e7267';
    ctx.fillRect(0,y,256,16);
    ctx.fillStyle='#362f2b';ctx.fillRect(0,y,256,2);
    ctx.fillStyle='#88796b';ctx.fillRect(0,y+2,256,1);
  }
  const shade=(gradient,stops)=>{
    for(const [v,a] of stops)gradient.addColorStop(v,'rgba(16,16,18,'+a+')');
    ctx.fillStyle=gradient;ctx.fillRect(0,0,256,512);
  };
  shade(ctx.createLinearGradient(0,0,0,512),[[0,.89],[.27,.58],[.68,.14],[.89,.09],[1,.59]]);
  shade(ctx.createLinearGradient(0,0,256,0),[[0,.82],[.14,.15],[.42,.04],[.63,.09],[.83,.03],[1,.78]]);
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;
  const steel=solid('#ffffff',.69);
  steel.name='Pier 17 recessed freight shutters';
  steel.map=steel.emissiveMap=map;
  steel.emissive.set('#786e67');
  const uv=[];
  w.batch.surfaceUVs ??= new Map();
  w.batch.surfaceUVs.set(steel,uv);
  return (a,b,back)=>{
    // Four folded steel sections under the roll hood. Map the entire
    // sheet once, preserving the shadow gradient over the folds.
    const point=(t,d)=>[w.point(a,.09+t*3.60,back+d),w.point(b,.09+t*3.60,back+d)];
    let l=0,prev=point(0,.04);
    for(let i=1;i<=4;i++){
      for(const [h,d] of [[i/4-.014,.04],[i/4-.006,.017],[i/4,.04]]){
        const next=point(h,d);
        w.batch.quad(steel,prev[0],prev[1],next[1],next[0]);
        uv.push(0,l,1,l,1,h,0,l,1,h,0,h);
        l=h;
        prev=next;
      }
    }
  };
}

// A translucent olive backing mutes the reflection of Pier 15 in the
// continuous clerestory. The converted loading doors below stay clear.
function wiredGlass() {
  const image=document.createElement('canvas');
  image.width=512;image.height=64;
  const ctx=image.getContext('2d');
  ctx.globalAlpha=.73;
  for(let i=0;i<16;i++){
    const x=i*32;
    // The suspended brow masks the sky at the head. The lower
    // pressed glass picks up the pale concrete across the lagoon.
    const fade=ctx.createLinearGradient(x,0,x+13,64);
    fade.addColorStop(0,'#464a44');
    fade.addColorStop(.57,['#777c74','#495454','#65706b','#898c81','#5b635c'][i*7%5]);
    fade.addColorStop(.91,'#a5a597');
    fade.addColorStop(1,'#666960');
    ctx.fillStyle=fade;
    ctx.fillRect(x,0,32,64);
    ctx.fillStyle='#b9b7a4';ctx.fillRect(x+1,0,1,64);
  }
  const shade=ctx.createLinearGradient(0,0,0,64);
  for(const [y,a] of [[0,.65],[.32,.04],[.81,0],[1,.42]])
    shade.addColorStop(y,'rgba(38,35,27,'+a+')');
  ctx.fillStyle=shade;
  ctx.fillRect(0,0,512,64);
  const map=new THREE.CanvasTexture(image);
  map.colorSpace=THREE.SRGBColorSpace;
  map.anisotropy=8;
  return map;
}

// Light drops off towards the suspended canopy. Work in dock metres
// so the broad shadow and the darker reveals stay aligned at any LOD.
function dockShade(mat,w,pitch,freightBays) {
  mat.onBeforeCompile=shader=>{
    shader.uniforms.dockAxis={value:new THREE.Vector4(...w.origin,w.tx,w.tz)};
    shader.uniforms.dockPitch={value:new THREE.Vector2(pitch,freightBays*pitch)};
    shader.vertexShader='uniform vec4 dockAxis; varying vec2 dockUV;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',`
        #include <begin_vertex>
        dockUV=vec2(dot(position.xz-dockAxis.xy,dockAxis.zw),position.y);
      `);
    shader.fragmentShader='uniform vec2 dockPitch; varying vec2 dockUV;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
        float bay=abs(mod(dockUV.x,dockPitch.x)-dockPitch.x*.5);
        float jamb=bay-(dockUV.x<dockPitch.y?${freightHalf}:${convertedHalf});
        float bounce=smoothstep(.05,.37,dockUV.y);
        float cover=smoothstep(1.32,4.23,dockUV.y);
        float ends=smoothstep(0.,2.,min(dockUV.x,dockPitch.y+4.*dockPitch.x-dockUV.x));
        // Board laps and the concrete wall foot share the same deep
        // canopy shadow. Fade the laps as they approach pixel width.
        float lap=(dockUV.y-.76)/.152;
        float detail=1.-smoothstep(.18,.55,fwidth(lap));
        float course=fract(lap);
        float shade=mix(.94,.23,cover)*mix(.39,1.,bounce);
        if(dockUV.y>.76){
          shade*=1.+detail*(.09*exp(-course*9.)-.34*exp((course-1.)*18.));
        }else{
          shade*=1.-.30*exp((dockUV.y-.76)*12.);
        }
        shade*=mix(.45,1.,smoothstep(0.,.62,jamb));
        outgoingLight*=mix(1.,shade,ends);
        #include <opaque_fragment>
      `);
  };
}

// South elevation of Pier 17, seen across the lagoon in Bruce Damonte's EHDD
// photographs. The historic district survey (section 7, p.128) identifies
// the steel sash and suspended wood-and-steel canopy of the 1950s addition.
// Bay spacing, canopy projection and tie heights are photographic estimates.
function pier17LoadingDock(batch, w, solid, m, parent) {
  const frame = solid('#4a514e'), flashing = solid('#777966');
  const soffit = solid('#625649'), fascia = solid('#d8c399');
  const shutter = dockShutter(solid,w), rail = solid('#393932');
  const jamb = solid('#292622',.91);
  const siding = solid('#c1c2be'), base = solid('#b4a99c');
  const boards = new THREE.TextureLoader().load(new URL('./textures/pier-17-lagoon-siding.webp',import.meta.url).href);
  boards.wrapS = boards.wrapT = THREE.RepeatWrapping;
  boards.colorSpace = THREE.SRGBColorSpace;
  boards.repeat.set(.20,.50);
  boards.anisotropy = 8;
  siding.map = boards;
  siding.userData = {wallTiling:true, wallBasis:[w.tx,w.tz]};
  // Diffuse bounce from the open lagoon lifts the painted wood in the deep eave.
  soffit.emissive.set('#504b3d'); soffit.emissiveIntensity=.45;
  siding.emissiveMap=boards; siding.emissive.set('#939289'); siding.emissiveIntensity=.34;
  soffit.map=boards;
  soffit.userData.groundTiling=true;
  const opposite = [[-564.3,37],[-561.28,219.36],[-518,219],[-521,37]];
  const glass = new CurtainWallGlazing([reflectionBox(opposite.map(xy),7.5)], {
    waterLevel:-2.2, steelSash:true, backingMap:wiredGlass(),
  });

  // Dividing the painted wall at the openings exposes the jambs under the
  // canopy. Its windows and freight bays share a single batch of glazing.
  const length = w.length, bays = dockBayCount(length), pitch = length/bays;
  // The shed and lean-to share a single roof valley in Pier17WingRoof.
  const coveredBays=bays-2, coveredEnd=coveredBays*pitch;
  const ribbonSill = 4.59, ribbonHead = 5.99;
  const foot=base.clone();
  foot.color.set('#cabfb0');
  foot.emissive.set('#37322b');
  foot.map=new THREE.TextureLoader().load(new URL('./textures/pier-29-cast-concrete.webp',import.meta.url).href);
  foot.map.wrapS=foot.map.wrapT=THREE.RepeatWrapping;
  foot.map.colorSpace=THREE.SRGBColorSpace;
  foot.map.repeat.set(.29,.77);
  foot.userData={wallTiling:true,wallBasis:[w.tx,w.tz]};
  const clapboard=siding.clone();
  const convertedStart=coveredBays-4;
  for(const mat of [clapboard,foot])dockShade(mat,w,pitch,convertedStart);
  w.box(siding,0,coveredEnd,ribbonHead,6.71,-.22,0);
  w.box(siding,0,coveredEnd,3.72,ribbonSill,-.22,0);
  // Fold the sloping brow back to the lean-to at the 6.71 m roof datum.
  // Leave a shadow line above the recessed sash along its full length.
  const zinc=solid('#bfb59b'), brow=solid('#aa997f');
  zinc.emissive.set('#615849');
  fascia.emissive.set('#968564');
  brow.emissive.set('#746247');
  const at=(x,y,d)=>w.point(x,y,d);
  const fold=(mat,y1,d1,y2,d2)=>batch.quad(mat,at(0,y1,d1),at(coveredEnd,y1,d1),
    at(coveredEnd,y2,d2),at(0,y2,d2));
  fold(rail,6.045,0,6.045,.39);
  fold(brow,6.045,.39,6.62,.48);
  fold(zinc,6.62,.48,6.71,0);
  for(const x of [0,coveredEnd]){
    batch.quad(brow,at(x,6.045,0),at(x,6.045,.39),at(x,6.62,.48),at(x,6.71,0));
  }
  w.box(zinc,0,coveredEnd,6.60,6.68,.44,.505);
  w.box(frame,0,coveredEnd,3.72,3.94,-.23,.022);
  w.box(frame,0,coveredEnd,ribbonSill-.07,ribbonSill,-.19,.055);
  w.box(frame,0,coveredEnd,ribbonHead,ribbonHead+.055,-.19,.055);
  for (let i=0; i<coveredBays; i++) {
    const l=i*pitch, r=(i+1)*pitch, center=(l+r)/2;
    const converted=i>=convertedStart;
    const half=converted ? convertedHalf : freightHalf;
    const left=center-half, right=center+half;
    const back=converted ? -.30 : -.70;
    for (const [a,b] of [[l,left],[right,r]]) {
      w.box(foot,a,b,.045,.76,back,.028);
      w.box(clapboard,a,b,.76,3.72,back,0);
      w.box(frame,a,b,.755,.802,0,.036);
    }
    // One tall light per sash. Keep the steel, glass and backing on the
    // same pitch so their contours stay together in oblique views.
    w.box(frame,l,l+.08,ribbonSill,ribbonHead,-.2,.035);
    glass.addPanel(w,[l+.08,r],[ribbonSill,ribbonHead], {
      columns:[i*16,(i+1)*16],rows:[0,1],depth:-.15,filter:[.70,.73,.63],backingRect:[0,0,1,1],
    });
    for (let k=1; k<16; k++) {
      const x=l+.08+k*(pitch-.08)/16;
      w.panel(frame,x-.016,x+.016,ribbonSill,ribbonHead,-.118);
      if(k%4===0)w.box(flashing,x-.019,x+.019,ribbonSill,ribbonHead,-.135,-.045);
    }

    w.box(rail,left,right,-.03,.054,back-.04,0);
    w.box(rail,left,right,.055,3.72,back-.03,back);
    if (converted) {
      // TEF's Swissnex conversion at the bay end glazed former freight bays.
      glass.addPanel(w,[left+.07,right-.07],[.18,3.62], {
        columns:[0,4],rows:[0,2],depth:-.25,filter:[.64,.79,.77],
      });
      for (let k=1; k<4; k++) {
        const x=left+(right-left)*k/4;
        w.box(frame,x-.032,x+.032,.16,3.65,-.255,-.18);
      }
      w.box(frame,left,right,2.57,2.64,-.255,-.18);
    } else {
      // Broad concrete cheeks return to the shutter guides. A deep
      // suspended head, visible from the street corner, connects the
      // steel opening to the canopy ledger above the public walk.
      for(const [a,b] of [[left+.065,left+.20],[right-.20,right-.065]]){
        w.box(foot,a,b,.055,.76,back,-.075);
        w.box(rail,a,b,.76,3.54,back,-.075);
      }
      w.box(soffit,left+.20,right-.20,3.36,3.54,back,-.075);
      w.box(flashing,left+.18,right-.18,3.32,3.39,-.18,-.055);
      shutter(left+.20,right-.20,back);
      for(const x of [left,right]){
        w.box(rail,x-.115,x+.115,.055,.89,-.15,.08);
        w.box(frame,x-.083,x+.083,.89,3.60,-.12,.055);
      }
      w.box(rail,left-.09,right+.09,3.54,3.78,back,.035);
      // Fold the shutter hood back under the canopy at each opening.
      w.box(flashing,left-.11,right+.11,3.71,3.86,.035,.24);
      w.box(frame,left-.09,right+.09,3.54,3.71,.035,.21);
    }
    w.box(jamb,left-.05,left+.065,.055,3.72,back,.025);
    w.box(jamb,right-.065,right+.05,.055,3.72,back,.025);
  }

  // In the 2025 bay view the canopy ends before the broad, uncovered
  // Swissnex corner window. The parapet rises to meet the folding-door wall.
  const corner=wingSiding(w,solid);
  const winLeft=length-11.38, winRight=length-2.62, winTop=4.59;
  const reveal=-.31;
  const plinth=foot.clone();
  plinth.emissive.set('#888f92');
  for(const [a,b] of [[coveredEnd,winLeft],[winRight,length]]){
    corner(a,b,.79,wingCap);
    w.box(plinth,a,b,.045,.79,-.18,.015);
    w.box(flashing,a,b,.775,.82,0,.045);
  }
  corner(winLeft,winRight,winTop,wingCap);
  // A straight parapet screens the rise in the roof membrane. Close
  // the tapered inner face and return it at the break above the canopy.
  const atRoof=(u,h)=>w.point(u,h,-.17);
  batch.quad(flashing,atRoof(coveredEnd,6.66),atRoof(length,7.98),
    atRoof(length,wingCap),atRoof(coveredEnd,wingCap));
  w.box(flashing,coveredEnd,length,wingCap-.12,wingCap,-.21,.076);
  w.box(m.trim,coveredEnd,length,wingCap,wingCap+.05,-.22,.085);
  w.box(flashing,coveredEnd-.06,coveredEnd+.06,6.59,wingCap,-.19,.066);
  // Full-height jambs turn into the dark recessed assembly. The first
  // pair of leaves has a lower door head under the continuous transom.
  for(const x of [winLeft,winRight])w.box(frame,x-.065,x+.065,.05,winTop,reveal-.09,.055);
  w.box(flashing,winLeft-.08,winRight+.08,winTop-.065,winTop+.09,reveal-.08,.064);
  w.box(frame,winLeft,winRight,.045,winTop,reveal-.15,reveal-.075);
  glass.addPanel(w,[winLeft+.065,winRight-.065],[.16,winTop-.065],{
    columns:[0,6],rows:[0,2],depth:reveal,filter:[.53,.69,.65],
  });
  const leaf=(winRight-winLeft)/6;
  for(let i=1;i<6;i++){
    const x=winLeft+leaf*i;
    w.box(frame,x-.035,x+.035,.12,winTop,reveal-.02,reveal+.085);
  }
  w.box(frame,winLeft,winRight,2.94,3.03,reveal-.04,reveal+.09);
  w.box(frame,winLeft,winLeft+2*leaf,2.18,2.27,reveal-.04,reveal+.09);
  w.box(base,winLeft,winRight,.035,.125,reveal-.16,.035);

  // The canopy is hung from the wall. Its outer beam runs over the dock
  // with enough headroom for the Fog Bridge landing and the whole bay walk.
  const projection=3.62, wallHeight=4.54, edgeHeight=4.30;
  // The aerial shows a darker roof over the loading platform, with
  // a pale outer fold. Repeat the finish at the hanger spacing.
  const cover=solid('#828a8c');
  const skin=new THREE.TextureLoader().load(new URL('./textures/pier-17-roof-finish.webp',import.meta.url).href);
  skin.wrapS=skin.wrapT=THREE.RepeatWrapping;
  skin.colorSpace=THREE.SRGBColorSpace;
  skin.rotation=Math.atan2(-w.tz,w.tx);
  skin.repeat.set(2/pitch,1/projection);
  skin.anisotropy=8;
  cover.map=skin;
  cover.userData.groundTiling=true;
  const heightAt=d=>wallHeight+(edgeHeight-wallHeight)*d/projection;
  const slope=(x,d,h=0)=>at(x,heightAt(d)+h,d);
  const course=(mat,a,b,h=0)=>batch.quad(mat,slope(0,a,h),slope(coveredEnd,a,h),
    slope(coveredEnd,b,h),slope(0,b,h));
  course(frame,0,.22);
  course(cover,.22,projection-.16);
  course(zinc,projection-.16,projection);
  course(soffit,0,projection,-.14);
  for(const x of [0,coveredEnd]){
    batch.quad(fascia,slope(x,0),slope(x,projection),slope(x,projection,-.17),slope(x,0,-.17));
  }
  // The outer girder is recessed behind a deep, stepped gutter.
  w.box(rail,0,coveredEnd,3.91,4.16,projection-.33,projection-.045);
  w.box(fascia,0,coveredEnd,3.99,4.29,projection-.055,projection+.055);
  w.box(brow,0,coveredEnd,4.29,4.39,projection-.16,projection+.095);
  w.box(zinc,0,coveredEnd,4.26,4.30,projection+.055,projection+.102);
  w.box(zinc,0,coveredEnd,3.96,3.99,projection-.09,projection+.072);
  for (const d of [1.18,2.43]) {
    const y=heightAt(d)-.14;
    w.box(soffit,0,coveredEnd,y-.09,y,d-.045,d+.045);
  }
  // The suspended deck reads as dark transverse beams under pale
  // boards. Carry the roof pitch through the girder seats without posts.
  const joist=solid('#534e43');
  const girder=(x,width,drop)=>{
    const at=(u,d,h)=>slope(u,d,-.14-h);
    const a=x-width/2,b=x+width/2,end=projection-.33;
    for(const u of [a,b])
      batch.quad(joist,at(u,0,0),at(u,end,0),at(u,end,drop),at(u,0,drop));
    batch.quad(soffit,at(a,0,drop),at(a,end,drop),at(b,end,drop),at(b,0,drop));
    batch.quad(rail,at(a,end,0),at(b,end,0),at(b,end,drop),at(a,end,drop));
  };
  // Each full bay gets a tie from the brow to the gutter. Intermediate
  // rafters stop under the deck, leaving the public walk column-free.
  for (let i=0; i<=coveredBays*2; i++) {
    const x=Math.min(coveredEnd-.12,Math.max(.12,i*pitch/2));
    girder(x,i%2 ? .14 : .24,i%2 ? .18 : .32);
    if(i%2)continue;
    w.box(rail,x-.11,x+.11,6.09,6.39,.36,.48);
    w.box(rail,x-.10,x+.10,4.29,4.44,projection-.21,projection+.045);
    beam(batch,rail,at(x,6.24,.455),at(x,4.39,projection-.07),.064);
  }
  glass.finish(parent,'Pier 17 lagoon ribbon and Swissnex glazing');
}

// The apron's pale galvanized panels have a broad flat cap and square pickets.
// Both sides of the cross-pier deck have a pair of narrower, framed gate leaves.
function buildApronRails(wall,solid) {
  const galvanized=solid('#bcc3bf'), cap=solid('#e1e3da'), hardware=solid('#616e70');
  galvanized.roughness=.59; galvanized.metalness=.35;
  cap.roughness=.44; cap.metalness=.32;
  function panel(w,a,b,gate=false) {
    const bottom=gate ? .18 : .135, top=gate ? 1.055 : 1.085;
    w.box(galvanized,a,b,bottom,bottom+.045,-.023,.023);
    w.box(cap,a,b,top,top+.051,-.047,.047);
    const spaces=Math.max(2,Math.round((b-a)/.123));
    for(let i=1;i<spaces;i++) {
      const x=a+(b-a)*i/spaces;
      w.box(galvanized,x-.010,x+.010,bottom+.044,top,-.015,.015);
    }
    if(gate) {
      for(const x of [a+.021,b-.021])w.box(galvanized,x-.021,x+.021,bottom,top,-.026,.026);
    }
  }
  function post(w,x) {
    w.box(galvanized,x-.028,x+.028,.056,1.146,-.034,.034);
    w.box(cap,x-.044,x+.044,.056,.076,-.052,.052);
  }
  function run(a,b,{gateAt,startPost=false}={}) {
    const w=wall(xy(a),xy(b));
    function fixed(start,end) {
      const bays=Math.ceil((end-start)/1.88);
      const pitch=(end-start)/bays;
      for(let i=1;i<=bays;i++) {
        const x=start+i*pitch;
        panel(w,x-pitch+.028,x-.028);
        post(w,x);
      }
    }
    // Consecutive runs share the preceding panel's end post at each return.
    if(startPost)post(w,0);
    if(gateAt===undefined) { fixed(0,w.length); return; }
    const half=1.05, left=gateAt-half, right=gateAt+half;
    fixed(0,left);
    post(w,right);
    fixed(right,w.length);
    panel(w,left+.057,gateAt-.012,true);
    panel(w,gateAt+.012,right-.057,true);
    for(const x of [left+.042,right-.042]) {
      for(const y of [.32,.86])w.box(hardware,x-.026,x+.026,y,y+.076,-.037,.037);
    }
    w.box(hardware,gateAt-.09,gateAt+.065,.86,.896,-.039,.039);
  }
  run(pier17RailStart,insetStart,{startPost:true});
  run(insetStart,insetCorner,{gateAt:7.50});
  run(insetCorner,outerCorner);
  run(outerCorner,freightEdge);
  run(northHead[8],northHead[9],{gateAt:3.55,startPost:true});
}

// The bay-end working apron in NorCal 0496 has broad cool-grey pours,
// pale reinstatements and a darker strip along the folding door. Fit the
// joints to the east wall in metres, independent of the pavement UV repeat.
function freightApron(concrete,axis){
  const mat=finishApron(concrete.clone());
  mat.color.set('#c0c8cf');
  mat.onBeforeCompile=shader=>{
    shader.uniforms.apronAxis={value:new THREE.Vector4(...axis.origin,axis.tx,axis.tz)};
    shader.vertexShader='uniform vec4 apronAxis; varying vec2 apronPoint;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',`
        #include <begin_vertex>
        vec2 delta=position.xz-apronAxis.xy;
        apronPoint=vec2(dot(delta,apronAxis.zw),dot(delta,vec2(-apronAxis.w,apronAxis.z)));
      `);
    shader.fragmentShader='varying vec2 apronPoint;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
        vec2 p=apronPoint;
        vec2 pourSize=vec2(3.42,3.24);
        vec2 grid=(p+vec2(.15,.04))/pourSize;
        vec2 cell=floor(grid);
        vec2 edge=abs(fract(grid+.5)-.5)*pourSize;
        float joint=min(edge.x,edge.y);
        float pour=fract(sin(dot(cell,vec2(73.2,95.7)))*346.21);
        // The 0496 oblique shows a pale strip at the freight gate and
        // a separate run of patched concrete around the glass bay. Keep
        // the pour lines and traffic wear fixed to the door axes.
        float aggregate=texture2D(map,vMapUv*.41).r;
        float cloud=texture2D(map,vMapUv*.73+.31).r;
        float chip=.18*(cloud-aggregate);
        float seam=1.-smoothstep(.004,.018+min(.025,fwidth(joint)),joint);
        vec2 corner=p-vec2(13.53,5.68);
        float toe=p.x<0. ? length(p) : p.y;
        if(corner.x>0.)toe=corner.y;
        else toe=min(toe,length(vec2(corner.x,max(corner.y,0.))));
        float contact=smoothstep(.0,.54,toe);
        float glassBay=1.-smoothstep(13.38,13.57,p.x);
        // Two recast slabs outside the sectional door. Their dimensions
        // and the feathered edges of the old wearing course are estimates.
        vec2 repairA=abs(p-vec2(5.65,2.72))-vec2(.78,.61);
        vec2 repairB=abs(p-vec2(1.70,5.24))-vec2(.66,.45);
        float dist=min(max(repairA.x,repairA.y),max(repairB.x,repairB.y))+chip;
        float repair=1.-smoothstep(-.04,.02,dist);
        float track=abs(abs(p.x-7.06+p.y*.11+chip)-1.34);
        float lane=(1.-smoothstep(.05,.85,track))*smoothstep(.2,1.8,p.y);
        float strip=1.-smoothstep(.0,.14,abs(corner.x-14.86)-4.6+chip);
        float patched=1.-smoothstep(.0,.095,abs(dist));
        float shade=mix(.48,1.,contact)*(1.-.24*seam-.44*patched);
        float tone=.11+.23*pour+1.18*aggregate+.43*cloud;
        tone+=.18*repair-.19*lane*glassBay*smoothstep(.08,.47,cloud);
        outgoingLight*=mix(vec3(1.14,1.09,.98),vec3(.94,.98,1.03),glassBay)
                      *max(.28,tone)*shade*(1.+.12*strip);
        #include <opaque_fragment>
      `);
  };
  return mat;
}

// Only the lagoon-facing shed and bay head are visible on this approach.
// OSM 25489458 and 1390720126 locate the step in the Pier 17 roof and apron.
export function buildNorthHead(batch,ground,wall,solid,m,concrete,parent){
  const apronFinish=finishApron(concrete.clone());
  apronFinish.color.set('#c4c3bc');
  const east=wall(xy(pier17EndCorners[0]),xy(pier17EndCorners[1]));
  ground.floor(freightApron(concrete,east),northHead.map(xy),.055);
  // The street-facing end is built around the freight doors in PierSeventeen.
  buildPier17BayEnd(batch,ground,wall,solid,parent);
  const northFlank=wall(xy(northShed[5]),xy(northShed[0]));
  const apronWidth=Math.hypot(northHead[3][0]-northHead[4][0],northHead[3][1]-northHead[4][1]);
  buildPier17North(batch,ground,northFlank,solid,m,apronFinish,apronWidth);
  // The level closure is behind the recessed plaster at the street
  // gable. Set its two west corners back along the existing long walls.
  const apron=wall(xy(northShed[1]),xy(northShed[2]));
  const inset=.72;
  const at=(w,u)=>{
    const [x,,z]=w.point(u,0,0);
    return [x,z];
  };
  batch.floor(m.roof,[at(northFlank,northFlank.length-inset),at(apron,inset),
    ...northShed.slice(2).map(xy)],6.65);
  pier17LoadingDock(batch,apron,solid,m,parent);
  // FogBridge builds the apron slab and piles from the walking outline.
  for(const [a,b] of [[northHead[0],northHead[2]],[northHead[2],northHead[3]],
    [northHead[8],northHead[9]]]){
    const edge=wall(xy(a),xy(b));
    edge.box(m.shadow,0,edge.length,-.67,.055,-.10,.10);
  }
  buildApronRails(wall,solid);
  // The quay in front of the historic freight doors is an open working edge.
  // Preserve the older return beyond the photographed face.
  for(const [a,b] of [[[-651.40,265.92],northHead[2]],[northHead[2],northHead[3]]]){
    pierGuardrail(wall(xy(a),xy(b)),m.iron);
  }
  const [u,v]=harpBase,w=wall(xy([u,v]),xy([u+1,v]));
  // Douglas Hollis's wind harp, 27 ft and seven strings per the museum.
  const steel=solid('#a3a8a3');
  w.box(m.iron,-.76,.76,.055,.15,-.43,.43);
  for(const side of [-1,1]){
    beam(batch,steel,w.point(side*.46,.14,0),w.point(side*.33,3.52,0),.095);
    beam(batch,steel,w.point(side*.33,3.52,0),w.point(side*1.94,8.23,0),.079);
  }
  beam(batch,steel,w.point(-1.94,8.23,0),w.point(1.94,8.23,0),.086);
  for(let i=-3;i<=3;i++)beam(batch,m.iron,w.point(i*.085,3.4,0),w.point(i*.53,8.19,0),.016);
}
