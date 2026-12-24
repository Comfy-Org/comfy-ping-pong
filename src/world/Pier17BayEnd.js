// The OSM footprint (25489458) steps back at the postwar addition. The Swiss
// building office's east elevation sets the proportions of both end walls.
// Door recesses, trim depths and paint tones are fitted to TEF's exterior views.
import * as THREE from 'three';
import { pierPoint as xy } from './PierOne.js';
import { beam, turned } from './WaterfrontFixtures.js';
import { RoomReflectionProbe } from './RoomReflectionProbe.js';

export const pier17EndCorners = [[-608.20,255.12],[-621.73,255.33],[-621.69,261.01],[-651.40,261.48]];

export const pier17EndRoof = { eave:6.72, shoulder:10.49, monitorEave:12.47, ridge:13.72, halfMonitor:3.47 };

function surfaceMap(url) {
  const map=new THREE.TextureLoader().load(url);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.colorSpace=THREE.SRGBColorSpace;
  map.anisotropy=8;
  return map;
}

// NorCal Aerial Vision 0496 shows an open gabled steel frame on the
// ridge just behind the east wall. Fit its feet to both roof slopes.
// Width, depth and height above the ridge are photographic estimates.
function pier17RidgeFrame(batch,end,iron,trim) {
  const {ridge,monitorEave,halfMonitor}=pier17EndRoof;
  const mid=end.length/2, half=1.12, near=1.38, far=4.08;
  // The ridge falls inland. Drop the shoes into the pitched sheets,
  // then carry the side louvres back from the bay-facing screen.
  const base=ridge-half*(ridge-monitorEave)/(halfMonitor+.24)-.075;
  const plate=ridge+1.65, peak=plate+.52;
  const p=(x,y,d)=>end.point(mid+x,y,-d);
  const bar=(a,b,width,mat=iron)=>beam(batch,mat,p(...a),p(...b),width);
  for(const d of [near,far]){
    for(const x of [-half,half]){
      bar([x,base,d],[x,plate,d],.16);
      bar([x,plate,d],[0,peak,d],.14);
      bar([x,plate-.62,d],[x*.53,plate,d],.075);
    }
    bar([-half,plate,d],[half,plate,d],.13);
    bar([0,plate,d],[0,peak,d],.08);
  }
  bar([0,peak,near],[0,peak,far],.13);
  for(const x of [-half,half]){
    for(const y of [base+.12,plate])bar([x,y,near],[x,y,far],.14);
    bar([x,base+.12,near],[x,plate,far],.085);
    // A bank of inclined blades returns around the rear corner.
    for(let y=base+.36;y<plate;y+=.275){
      const tip=x+Math.sign(x)*.12;
      batch.quad(trim,p(x,y,far-1.04),p(x,y,far),p(tip,y-.23,far),p(tip,y-.23,far-1.04));
    }
    bar([x,base,far-1.04],[x,plate,far-1.04],.11);
    // Open steel grille below the gable. The centre follows the ridge.
    for(let i=1;i<7;i++){
      const u=x*i/7;
      bar([u,ridge+.14-Math.abs(u)*.33,near],[u,plate,near],.035,trim);
    }
    bar([x,base+.1,near],[0,ridge+.14,near],.10);
    bar([x,plate-.79,near],[0,plate-.79,near],.06,trim);
  }
}

export function pier17RoofFinish(solid,w,gable,setback,bays) {
  const roof=solid('#eff4f6');
  roof.map=surfaceMap(new URL('./textures/pier-17-roof-finish.webp',import.meta.url).href);
  roof.emissiveMap=roof.map; roof.emissive.set('#97a7b7'); roof.emissiveIntensity=.25;
  roof.map.repeat.set(.135,.14);
  roof.map.rotation=Math.atan2(-w.tz,w.tx);
  // Weathering across the actual roof width. Project from the street
  // gable in the same (x,-z) UVs as the membrane. The bleached fields
  // darken at the valley, monitor feet and the two outside eaves.
  const sheet=document.createElement('canvas');
  sheet.width=256;sheet.height=1024;
  const ctx=sheet.getContext('2d');
  const wash=ctx.createLinearGradient(0,0,256,0);
  const {halfMonitor}=pier17EndRoof;
  for(const x of [0,gable/2-halfMonitor,gable/2+halfMonitor,gable,w.length]){
    const t=x/w.length;
    if(x>0)wash.addColorStop(t-.024,'#fff');
    wash.addColorStop(t,'#929292');
    if(x<w.length)wash.addColorStop(t+.024,'#fff');
  }
  ctx.fillStyle=wash;ctx.fillRect(0,0,256,1024);
  const [u,v]=xy(pier17EndCorners[3]);
  const length=w.tz*(u-w.origin[0])-w.tx*(v-w.origin[1]);
  const pitch=(length-setback)/bays;
  for(let i=0;i<bays;i++){
    const y=(setback+i*pitch)*sheet.height/length;
    const tone=.025+.019*Math.cos(i*4.7);
    ctx.fillStyle='rgba(35,40,45,'+tone+')';
    ctx.fillRect(0,y,sheet.width,pitch*sheet.height/length);
    ctx.fillStyle='rgba(44,48,52,.16)';
    ctx.fillRect(0,y,256,1);
  }
  const ao=new THREE.CanvasTexture(sheet);
  const [x,z]=w.origin;
  ao.matrixAutoUpdate=false;
  ao.matrix.set(w.tx/w.length,-w.tz/w.length,-(w.tx*x+w.tz*z)/w.length,
    -w.tz/length,-w.tx/length,1+(w.tz*x-w.tx*z)/length,0,0,1);
  roof.aoMap=ao;
  roof.userData.groundTiling=true;
  return roof;
}

function paintedBoards(w,solid,colour,weathered=false) {
  const material=solid(colour);
  const url=weathered ? new URL('./textures/pier-17-east-weatherboards.webp',import.meta.url)
    : new URL('./textures/pier-17-lagoon-siding.webp',import.meta.url);
  const map=surfaceMap(url.href);
  if(weathered) {
    map.repeat.set(1/w.length,1/13.9);
    map.offset.x=-(w.tx*w.origin[0]+w.tz*w.origin[1])/w.length;
  } else {
    map.repeat.set(.2,.28);
  }
  material.map=material.emissiveMap=map;
  material.emissive.set('#7c8890'); material.emissiveIntensity=weathered ? .42 : .27;
  material.userData={wallTiling:true,wallBasis:[w.tx,w.tz]};
  return material;
}

// Port historic district nomination, section 7, pp. 127–128. The north wall
// shares the bay gable's timber construction. Door locations and openings
// are estimates on the monitor's four-light grid, measured from the bay.
export function buildPier17North(batch,ground,w,solid,m,concrete,width) {
  const length=w.length, pitch=(length-7.2)/18;
  const boards=paintedBoards(w,solid,'#e4ecec'), panels=paintedBoards(w,solid,'#81949b');
  // Continue the bay gable's painted courses along the slip. Fade
  // the lap relief in the distance and carry the eave shade across
  // the uninterrupted wall at the Embarcadero end of the shed.
  boards.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float height=vMapUv.y/${boards.map.repeat.y};
      float course=height/.173;
      float relief=1.-smoothstep(.14,.92,fwidth(course));
      float grain=fract(sin(floor(course)*31.7)*157.43);
      float lap=smoothstep(.0,.115,fract(course));
      float shade=smoothstep(.26,1.16,height)*smoothstep(0.,.9,6.36-height);
      outgoingLight*=mix(.59,1.,shade)*mix(1.,.57+.37*lap+.14*grain,relief);
      #include <opaque_fragment>
    `);
  };
  panels.map.rotation=Math.PI/2;
  const stile=solid('#aab9bb'), recess=solid('#232f35');
  const head=5.15;
  const siding=(a,b)=>{
    w.panel(boards,a,b,.26,head);
    w.box(m.shadow,a,b,.045,.26,-.04,.065);
  };
  // Leave the last truss group solid where the west gable returns.
  let start=0;
  for(let i=0;i<17;i++){
    const center=(i+.5)*pitch, half=3.32, a=center-half, b=center+half;
    siding(start,a);
    start=b;
    w.panel(recess,a,b,.055,head,-.55);
    w.box(m.door,a,a+.12,.06,head,-.56,.02);
    w.box(m.door,b-.12,b,.06,head,-.56,.02);
    w.box(m.door,a,b,head-.09,head,-.56,.02);
    w.box(m.shadow,a,b,0,.065,-.56,.01);
    if(i===15){
      // Single recessed replacement shutter.
      w.panel(m.industrial,a,b,.07,head,-.25);
      for(let h=.37;h<head;h+=.32)w.panel(m.door,a,b,h,h+.036,-.24);
      w.box(m.sash,a-.12,b+.12,head-.08,head+.34,-.05,.35);
      continue;
    }
    const slide=[2,7,12,16].includes(i) ? 1.34 : .032;
    for(const l of [a-slide,center+slide]){
      const r=l+half;
      w.box(panels,l,r,.09,head,.03,.115);
      for(const x of [l+.08,l+half/3,r-half/3,r-.08])
        w.box(stile,x-.075,x+.075,.12,head,.115,.185);
      for(const h of [.18,1.52,3.29,head-.1])
        w.box(stile,l,r,h-.085,h+.085,.115,.20);
    }
    w.box(m.door,center-5.5,center+5.5,head,head+.19,.01,.39);
    w.box(stile,center-5.54,center+5.54,head+.19,head+.27,0,.45);
  }
  siding(start,length);
  w.panel(boards,0,length,head,6.64);
  for(let i=1;i<=17;i++)w.box(stile,i*pitch-.10,i*pitch+.10,.25,6.55,-.02,.12);
  // Deep soffit shadow under the sloping white roof and a folded drip edge.
  // Return the fascia over a sloped soffit. Close the end of the
  // eave at each gable, keeping its outside edge over the apron.
  const eave=[[0,6.32],[.37,6.45],[.37,6.60],[.44,6.60],
    [.44,6.73],[.39,6.78],[-.18,6.78],[-.18,6.52],[0,6.32]];
  const finish=[recess,m.door,recess,stile,m.trim,m.trim,stile,stile];
  for(let i=0;i<finish.length;i++){
    const at=(s,j)=>w.point(s,eave[j][1],eave[j][0]);
    batch.quad(finish[i],at(0,i),at(length,i),at(length,i+1),at(0,i+1));
    for(const s of [0,length])
      batch.triangle(stile,w.point(s,6.59,.13),at(s,i),at(s,i+1));
  }

  // The freight apron is scenery only. Tie its outer edge to the surveyed
  // northeast corner and carry the flush rail spur back to the seawall.
  ground.slab(w,concrete,0,length,-.63,.055,-.05,width);
  for(const d of [2.56,3.995])w.box(m.iron,.45,length-.15,.052,.061,d-.055,d+.055);
  w.box(m.pile,0,length,-.48,.11,width-.17,width+.04);
  for(let i=0;i<72;i++){
    const s=(i+.5)*length/72;
    const [x,,z]=w.point(s,0,width-.55);
    turned(batch,m.pile,x,z,[[-3,.24],[-.62,.26]],8);
    if(i%2===0){
      const [fx,,fz]=w.point(s,0,width+.21), top=i%6===0 ? 1.05 : .18;
      turned(batch,m.pile,fx,fz,[[-3,.22],[top,.19],[top,0]],8);
    }
  }
}

// The September 2025 NorCal Aerial Vision view shows a pair of dark
// screens between the parked timber leaves. Wire pitch, hardware and the
// thickness of the two landing plates are estimates.
const plateEnd=side=>side<0 ? 1.16 : 1.34;

function freightGate(w,solid,x,gap,trim,iron,dark) {
  const zinc=solid('#c7d3da',.48);
  zinc.emissive.set('#424e59');
  function stud(u,y,d,r=.012){
    const p=i=>w.point(u+r*Math.cos(i*Math.PI/3),y+r*Math.sin(i*Math.PI/3),d);
    for(let i=0;i<6;i++)w.batch.triangle(zinc,p(i),p(i+1),w.point(u,y,d+.007));
  }
  // Filter the fine weave into a dark screen as it recedes down the apron.
  const tile=document.createElement('canvas');
  tile.width=tile.height=128;
  const ctx=tile.getContext('2d');
  ctx.fillStyle='rgba(38,57,78,.76)';
  ctx.fillRect(0,0,128,128);
  // Each wire hooks around its neighbour at the points of the diamond.
  // Offset highlights separate the bends without a mesh per link.
  ctx.lineJoin='round';
  for(const [width,color,dy] of [[13,'#101d29',3],[8,'#667989',0],[3,'#bed0db',-2]]){
    ctx.strokeStyle=color;
    ctx.lineWidth=width;
    for(const origin of [0,64,128]){
      ctx.beginPath();
      for(let i=-2;i<=3;i++){
        const y=i*64+dy, k=origin+((i+origin/64)%2 ? 30 : -30);
        ctx.lineTo(k,y-5);ctx.lineTo(k,y+5);
      }
      ctx.stroke();
    }
  }
  const screen=solid('#dfebf5');
  screen.map=new THREE.CanvasTexture(tile);
  screen.map.wrapS=screen.map.wrapT=THREE.RepeatWrapping;
  screen.map.repeat.set(13,12);
  screen.map.anisotropy=4;
  screen.map.colorSpace=THREE.SRGBColorSpace;
  screen.userData={wallTiling:true,wallBasis:[w.tx,w.tz]};
  screen.transparent=true;
  screen.depthWrite=false;
  screen.forceSinglePass=true;

  const plate=solid('#935d4d',.75);
  plate.map=surfaceMap(new URL('./textures/pier-19-steel-plates.webp',import.meta.url).href);
  plate.map.repeat.set(.61,1.36);
  plate.userData.groundTiling=true;
  for(const side of [-1,1]){
    const post=x+side*gap,hinge=post-side*.073;
    const l=side<0?hinge:x+.012, r=side<0?x-.012:hinge;
    w.box(iron,post-.045,post+.045,.063,2.33,-.224,-.105);
    w.box(trim,post-.051,post+.051,2.33,2.35,-.229,-.10);
    w.box(trim,post-.08,post+.08,.066,.102,-.26,-.036);
    w.panel(screen,l+.028,r-.028,.158,2.215,-.175);
    for(const edge of [l+.021,r-.021]){
      w.box(trim,edge-.021,edge+.021,.115,2.26,-.202,-.141);
      w.box(iron,edge-.011,edge+.011,.16,2.21,-.141,-.133);
    }
    for(const y of [.115,2.21]){
      w.box(trim,l,r,y,y+.052,-.205,-.135);
      w.box(iron,l,r,y+.006,y+.029,-.135,-.129);
    }
    // Tension strips and folded clips capture the mesh inside the frame.
    for(const [edge,dir] of [[l,1],[r,-1]]){
      const bar=edge+dir*.058;
      w.box(trim,bar-.006,bar+.006,.166,2.21,-.178,-.153);
      for(let i=0;i<7;i++){
        const y=.258+i*.309, center=edge+dir*.04;
        w.box(zinc,center-.027,center+.027,y-.009,y+.009,-.154,-.128);
      }
    }
    for(const y of [.37,1.06,2.02]){
      const [u,,v]=w.point(hinge,y,-.102);
      w.box(iron,hinge-.095,hinge+.095,y-.032,y+.032,-.16,-.108);
      turned(w.batch,trim,u,v,[[y-.066,.026],[y+.066,.026],[y+.066,0]],10);
      for(const h of [y-.05,y+.032])
        turned(w.batch,zinc,u,v,[[h,.031],[h+.018,.031],[h+.018,.025]],10);
      stud(post,y,-.105);
    }
    const center=(l+r)/2;
    for(let i=-3;i<=3;i++){
      const u=center+i*.186;
      w.box(zinc,u-.008,u+.008,2.206,2.267,-.18,-.124);
    }

    // Separate flush-edged plates with a shallow bevel down to the walk.
    const end=plateEnd(side), mid=x+side*gap/2;
    const a=mid-gap/2+.006, b=mid+gap/2-.006;
    w.box(plate,a,b,.055,.068,.10,end-.025);
    const toe=u=>w.point(u,.055,end), lip=u=>w.point(u,.068,end-.025);
    w.batch.quad(plate,lip(a),lip(b),toe(b),toe(a));
    for(const u of [a,b])w.batch.triangle(plate,lip(u),toe(u),w.point(u,.055,end-.025));
    for(const offset of [-.69,0,.69]){
      const [u,,v]=w.point(mid+offset,.068,end-.09);
      turned(w.batch,iron,u,v,[[.068,.028],[.071,.024],[.071,.013]],10);
      turned(w.batch,trim,u,v,[[.068,.014],[.074,.012],[.074,0]],6);
    }
  }
  w.box(dark,x-.006,x+.006,.055,.060,.10,plateEnd(-1));

  // Sliding bolt, keeper and dropped handle on the meeting stiles.
  for(const side of [-1,1]){
    const u=x+side*.069;
    w.box(iron,u-.058,u+.058,.987,1.146,-.162,-.117);
    w.box(trim,u-.027,u+.027,1.033,1.094,-.117,-.061);
    for(const y of [1.008,1.124])stud(u,y,-.117);
  }
  w.box(zinc,x-.144,x+.168,1.048,1.08,-.108,-.076);
  const [u,,v]=w.point(x+.148,0,-.081);
  turned(w.batch,zinc,u,v,[[.927,.018],[.942,.021],[1.05,.016]],10);
  turned(w.batch,iron,u,v,[[.917,.025],[.97,.025],[.974,.018]],10);
  w.box(dark,x-.075,x+.075,.065,.084,-.215,-.054);
  const [bx,,bz]=w.point(x-.034,0,-.10);
  turned(w.batch,trim,bx,bz,[[.084,.016],[.497,.016],[.497,0]],10);
  for(const y of [.153,.395])w.box(iron,x-.061,x-.007,y,y+.035,-.142,-.075);
  w.box(zinc,x-.112,x-.02,.466,.49,-.116,-.086);
}

// Return gate on the short wall facing the lower wing. Close the exposed
// strip under the shutter with a recessed sill at the apron elevation.
function returnShutter(w,solid,l,r,metal,trim,dark) {
  w.box(metal,l,r,.02,.056,-.27,.012);
  w.box(dark,l,r,.055,3.60,-.26,-.195);
  w.box(dark,l,r,3.35,3.6,-.24,.012);
  const curtain=solid('#93967e',.61);
  curtain.emissive.set('#454535');
  const pitch=(3.36-.19)/26;
  for(let i=0;i<26;i++){
    const y=.19+i*pitch;
    const point=(x,h,d)=>w.point(x,y+h,d);
    w.batch.quad(curtain,point(l,.004,-.16),point(r,.004,-.16),
      point(r,pitch-.014,-.155),point(l,pitch-.014,-.155));
    w.batch.quad(metal,point(l,pitch-.014,-.155),point(r,pitch-.014,-.155),
      point(r,pitch,-.19),point(l,pitch,-.19));
  }
  for(const x of [l,r]){
    w.box(dark,x-.06,x+.06,.056,3.6,-.24,.012);
    w.box(metal,x-.048,x+.048,.068,3.59,-.11,.028);
    w.box(trim,x-.055,x+.055,.058,.28,-.15,.048);
  }
  w.box(dark,l,r,.056,.103,-.19,-.124);
  w.box(metal,l,r,.094,.20,-.2,-.118);
  w.box(trim,l,r,.164,.19,-.118,-.095);
  w.box(metal,l-.08,r+.08,3.54,3.76,-.04,.14);
}

// One soft contact pass for the two sills and the parked leaves. The
// gradient sits above the existing apron and never participates in picking.
function gateShadows(parent,front,gap,step,radius) {
  const positions=[],colors=[];
  function strip(w,l,r,d,reach,y,strength=1) {
    const fade=Math.min(.13,(r-l)*.25);
    const xs=[l-fade,l,l+fade,r-fade,r,r+fade];
    const rows=[[0,.83],[.12,.59],[.38,.25],[1,0]];
    function vertex(i,j){
      const [t,alpha]=rows[j];
      positions.push(...w.point(xs[i],y,d+reach*t));
      colors.push(.009,.012,.018,i===0||i===xs.length-1 ? 0 : alpha*strength);
    }
    for(let i=1;i<xs.length;i++)for(let j=1;j<rows.length;j++){
      vertex(i-1,j-1);vertex(i,j-1);vertex(i,j);
      vertex(i,j);vertex(i-1,j);vertex(i-1,j-1);
    }
  }
  const x=front.length/2,s=step.length/2;
  strip(front,x-gap,x+gap,-.17,.86,.071);
  strip(front,x-.075,x+.075,-.055,.18,.071);
  strip(front,x-gap,x+gap,.10,.29,.070,.32);
  for(const side of [-1,1]){
    const center=x+side*(gap+1.5);
    const post=x+side*gap;
    strip(front,post-.09,post+.09,-.04,.34,.071);
    strip(front,post-.063,post+.063,.10,.47,.070,.56);
    strip(front,center-1.5,center+1.5,.10,.50,.058);
    strip(front,center-1.5,center+1.5,.14,.115,.059,.68);
    strip(front,Math.min(x,post),Math.max(x,post),plateEnd(side),.083,.057,.76);
  }
  strip(step,s-radius,s+radius,-.15,.64,.059);
  for(const jamb of [s-radius,s+radius])
    strip(step,jamb-.063,jamb+.063,.043,.22,.059);
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,4));
  const shade=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,
    depthWrite:false,side:THREE.DoubleSide});
  shade.forceSinglePass=true;
  const mesh=new THREE.Mesh(geo,shade);
  mesh.name='Pier 17 gate contact';
  mesh.raycast=()=>{};
  parent.add(mesh);
}

function freightGable(batch,w,solid,parent,gap) {
  const half=w.length/2;
  const {eave,shoulder,monitorEave,ridge,halfMonitor}=pier17EndRoof;
  const boards=paintedBoards(w,solid,'#e7eff2',true), trim=solid('#aeb8b7'), shadow=solid('#515856');
  // The exposed courses catch light along their lower edges even
  // where much of the original paint has worn away.
  boards.emissive.set('#aebfcd');boards.emissiveIntensity=.57;
  // Break the broad mottling into sun-bleached horizontal planks.
  // The darker blue shadow sits under each overlapping lower edge.
  boards.onBeforeCompile=shader=>{
    shader.vertexShader='varying float boardY;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nboardY=position.y;');
    shader.fragmentShader='varying float boardY;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
        float course=boardY/.173;
        float v=fract(course);
        float fade=1.-smoothstep(.12,1.2,fwidth(course));
        float plank=fract(sin(floor(course)*31.7)*157.43);
        float lap=smoothstep(.0,.10,v)*(1.-smoothstep(.87,1.,v));
        outgoingLight=mix(outgoingLight,vec3(.29,.42,.55),.30);
        outgoingLight*=mix(1.,.47+.52*lap+.12*plank,fade);
        outgoingLight+=vec3(.044,.053,.058)*fade*smoothstep(.72,.84,v)*lap;
        #include <opaque_fragment>
      `);
  };
  const inset=paintedBoards(w,solid,'#a3b3b7');
  inset.map.rotation=Math.PI*.5;
  const leaf=solid('#b8c4c4');
  // Galvanized kick sheets across the lower part of each parked door.
  const kick=solid('#8294b8',.65);
  kick.map=surfaceMap(new URL('./textures/pier-19-steel-plates.webp',import.meta.url).href);
  kick.map.repeat.set(.37,.76);
  kick.userData={wallTiling:true,wallBasis:[w.tx,w.tz]};
  kick.emissive.set('#41495a');
  const rust=solid('#9b6950'), iron=solid('#414a4b'), dark=solid('#212928');
  const a=half-3.00, b=half+3.00, head=5.25;
  w.box(boards,0,a,.045,eave,-.24,0);
  w.box(boards,b,w.length,.045,eave,-.24,0);
  w.box(boards,a,b,head,eave,-.24,0);
  w.box(dark,a,b,.055,head,-1.25,-1.20);
  w.box(shadow,a-.02,a+.05,.06,head,-1.22,.02);
  w.box(shadow,b-.05,b+.02,.06,head,-1.22,.02);
  w.box(shadow,a,b,head-.09,head,-1.22,.02);
  w.box(dark,a,b,-.015,.065,-1.23,-.172);
  w.box(shadow,a,b,-.015,.065,-.172,.10);
  // The bay photograph shows the historic leaves drawn apart. A paired
  // metal gate closes the lower part of the dark opening between them.
  freightGate(w,solid,half,gap,trim,iron,dark);
  for(const [l,r] of [[a-gap,half-gap],[half+gap,b+gap]]) {
    w.box(inset,l,r,.09,head-.055,.025,.105);
    for(const x of [l+.065,l+(r-l)/3,l+(r-l)*2/3,r-.065])
      w.box(leaf,x-.060,x+.060,1.53,head-.055,.106,.162);
    for(const y of [.13,1.55,3.31,head-.14])
      w.box(leaf,l,r,y-.075,y+.075,.106,.17);
    // Broad lower kick panels with a narrow steel perimeter. Keep the
    // straps within the existing thickness of the timber waist rail.
    w.box(kick,l+.05,r-.05,.20,1.48,.105,.13);
    for(const y of [.225,1.45]){
      w.box(trim,l+.119,r-.119,y-.019,y+.019,.13,.149);
      for(let i=0;i<8;i++){
        const u=l+.22+i*(r-l-.44)/7;
        w.box(iron,u-.009,u+.009,y-.009,y+.009,.149,.155);
      }
    }
    for(const x of [l+.07,r-.07]){
      w.box(trim,x-.048,x+.048,.21,1.48,.13,.161);
      for(const y of [.34,.75,1.16,1.55,3.31]){
        const depth=y<1.48 ? .161 : .17;
        const bolt=i=>w.point(x+.021*Math.cos(i*Math.PI/3),y+.021*Math.sin(i*Math.PI/3),depth);
        for(let j=0;j<6;j++)batch.triangle(iron,bolt(j),bolt(j+1),w.point(x,y,depth+.008));
      }
    }
  }
  w.box(rust,a-gap-.20,b+gap+.20,head-.02,head+.17,.015,.46);
  w.box(trim,a-gap-.23,b+gap+.23,head+.17,head+.26,.005,.51);
  w.box(trim,0,.17,.06,eave,-.20,.09);
  w.box(trim,w.length-.17,w.length,.06,eave,-.20,.09);
  const profile=[[0,eave],[half-halfMonitor,shoulder],[half-halfMonitor,monitorEave],
    [half,ridge],[half+halfMonitor,monitorEave],[half+halfMonitor,shoulder],[w.length,eave]];
  for(let i=1;i<profile.length;i++){
    const [x,h]=profile[i-1], [y,k]=profile[i];
    if(y>x)batch.quad(boards,w.point(x,eave,-.01),w.point(y,eave,-.01),w.point(y,k,-.01),w.point(x,h,-.01));
    if(x===y) {
      w.box(trim,x-.075,x+.075,Math.min(h,k),Math.max(h,k)+.06,-.13,.105);
    } else {
      // A blue rake board and the rolled edge of the cap trace all
      // four pitches, including the two sides of the raised monitor.
      beam(batch,iron,w.point(x,h-.21,.065),w.point(y,k-.21,.065),.21);
      beam(batch,rust,w.point(x,h+.076,.127),w.point(y,k+.076,.127),.065);
      batch.quad(trim,w.point(x,h-.105,.105),w.point(y,k-.105,.105),w.point(y,k+.08,.105),w.point(x,h+.08,.105));
      batch.quad(trim,w.point(x,h+.08,.105),w.point(y,k+.08,.105),w.point(y,k+.08,-.23),w.point(x,h+.08,-.23));
    }
  }
  const signWidth=11.55, lo=6.02, hi=8.20;
  const l=half-signWidth/2, r=half+signWidth/2;
  w.box(shadow,l,r,lo,lo+.085,-.02,.21);
  w.box(shadow,l,r,hi-.085,hi,-.02,.21);
  w.box(shadow,l,l+.085,lo+.085,hi-.085,-.02,.21);
  w.box(shadow,r-.085,r,lo+.085,hi-.085,-.02,.21);
  const signMap=surfaceMap(new URL('./textures/pier-17-east-sign.webp',import.meta.url).href);
  const paint=solid('#e2e8e4');
  paint.map=paint.emissiveMap=signMap; paint.emissive.set('#81919a'); paint.emissiveIntensity=.42;
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(signWidth-.14,hi-lo-.14),paint);
  sign.name='Pier No. 17 painted bay-end sign';
  sign.position.fromArray(w.point(half,(lo+hi)/2,.19));
  sign.rotation.y=-Math.atan2(w.tz,w.tx);
  parent.add(sign);

}

// NorCal Aerial Vision 0496/0500. The level cap hides the falling
// membrane. Lap pitch, reveal depths and opening sizes are photo estimates.
export const wingCap=8.22;

// Wrap the same painted laps around the corner. Model the lower lip and
// underside so the relief holds up looking along the wall at walking height.
export function wingSiding(w,solid,shaded=false) {
  const pitch=.17;
  const paint=paintedBoards(w,solid,shaded?'#83a6b8':'#edf2f3');
  paint.emissive.set(shaded?'#658da4':'#c1cbd1');
  paint.emissiveIntensity=shaded ? .53 : .65;
  paint.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float height=vMapUv.y/${paint.map.repeat.y};
      float wash=texture2D(map,vMapUv*vec2(2.7,.19)).r;
      float course=floor(height/${pitch});
      float tone=fract(sin(course*41.3)*347.1);
      float shade=smoothstep(0.,.37,${wingCap}-height);
      outgoingLight*=mix(.61,1.,shade)*(.50+.60*wash+.105*tone);
      #include <opaque_fragment>
    `);
  };
  return (l,r,lo,hi)=>{
    const at=(u,h,d)=>w.point(u,h,d);
    for(let i=Math.floor(lo/pitch);i<Math.ceil(hi/pitch);i++){
      const a=Math.max(lo,i*pitch), b=Math.min(hi,(i+1)*pitch);
      if(b-a<.0001)continue;
      const near=.029-.021*(a/pitch-i),far=.029-.021*(b/pitch-i);
      w.batch.quad(paint,at(l,a,near),at(r,a,near),at(r,b,far),at(l,b,far));
      w.batch.quad(paint,at(l,a,0),at(r,a,0),at(r,a,near),at(l,a,near));
    }
  };
}

function glassBay(batch,w,solid) {
  const siding=wingSiding(w,solid,true), cement=solid('#929a9d');
  const flashing=solid('#89918c'),frame=solid('#434b48'),jamb=solid('#8e938a');
  const left=3.04,right=10.86,sill=.08,head=4.59;
  // Fold a level metal parapet across the falling lean-to. The
  // inside face tapers to meet the membrane at the freight return.
  const cap=wingCap;
  const roof=x=>8.02-.90*x/w.length;
  const door=11.43, stop=12.49;
  siding(0,left,.79,cap);
  siding(left,right,head,cap);
  siding(right,door,.79,cap);
  siding(door,stop,2.24,cap);
  siding(stop,w.length,.79,cap);
  cement.emissive.set('#545d65');
  for(const [a,b] of [[0,left],[right,door],[stop,w.length]]){
    w.box(cement,a,b,.045,.79,-.22,.01);
    w.box(flashing,a,b,.78,.825,-.01,.048);
  }
  for(const [a,b] of [[left-.056,left+.035],[right-.035,right+.056]])
    w.box(jamb,a,b,.065,head+.04,-.40,.048);
  w.box(flashing,left-.07,right+.07,head-.03,head+.08,-.40,.055);
  w.box(cement,left,right,.035,.08,-.39,.02);
  batch.quad(flashing,w.point(0,roof(0)-.05,-.15),w.point(w.length,roof(w.length)-.05,-.15),
    w.point(w.length,cap,-.15),w.point(0,cap,-.15));
  w.box(flashing,0,w.length,cap-.11,cap,-.21,.078);
  w.box(jamb,0,w.length,cap,cap+.05,-.22,.085);
  for(const x of [.07,w.length-.07])w.box(jamb,x-.068,x+.068,.06,cap,-.12,.055);

  // In the architect's views the folded door opens as one broad aperture.
  // Show its closed daytime elevation with a shallow, daylit reveal behind it.
  const lining=solid('#24393b'), oak=solid('#877453');
  lining.emissive.set('#173432');
  w.box(lining,left,right,.035,.08,-3.68,-.39);
  w.box(lining,left,right,.08,head,-3.72,-3.67);
  w.box(lining,left,left+.05,.08,head,-3.68,-.26);
  w.box(lining,right-.05,right,.08,head,-3.68,-.26);
  w.box(lining,left,right,head,head+.05,-3.68,-.24);
  w.box(oak,left+.12,right-.12,.12,.27,-3.65,-3.55);
  for(const y of [2.65,3.63])w.box(lining,left,right,y,y+.08,-3.64,-3.53);
  const probe=new RoomReflectionProbe(new URL('./textures/pier-17-bay-door-reflection.webp',import.meta.url).href,{
    origin:xy([-614.97,255.85]),axis:[1,0],min:[-70,-2.2,-70],max:[70,32,70],capture:[0,2.35,0],
  });
  const pane=solid('#123737',.21);
  pane.emissive.set('#10302c');
  pane.transparent=true; pane.opacity=.72; pane.depthWrite=false;
  probe.apply(pane,{strength:.34,blur:.19,normalWeight:.16});
  w.panel(pane,left+.03,right-.03,sill,head-.025,-.355);
  for(let i=0;i<=4;i++){
    const x=left+(right-left)*i/4;
    w.box(frame,x-.038,x+.038,sill,head,-.38,-.29);
  }
  for(let i=0;i<=6;i++){
    const y=sill+(head-sill)*i/6;
    w.box(frame,left,right,y-.033,y+.033,-.38,-.28);
  }
  // Recess the pale steel service leaf separately from the sectional door.
  const steel=solid('#a9bfc5');
  steel.emissive.set('#5b717b');
  w.box(steel,door,stop,.06,2.24,-.22,-.14);
  for(const x of [door,stop])w.box(jamb,x-.06,x+.06,.06,2.24,-.16,.064);
  w.box(jamb,door-.06,stop+.06,2.19,2.28,-.16,.064);
  w.box(cement,door,stop,.04,.075,-.16,.025);
}

export function buildPier17BayEnd(batch,wall,solid,parent) {
  const [a,b,c,d]=pier17EndCorners.map(xy);
  glassBay(batch,wall(a,b),solid);
  // The inset return has a separate olive rolling shutter facing south.
  const step=wall(b,c), mid=step.length/2, radius=1.90;
  const side=paintedBoards(step,solid,'#edf2ef'), metal=solid('#535a53');
  side.emissive.set('#bcc8cd'); side.emissiveIntensity=.56;
  step.box(side,0,mid-radius,.045,6.73,-.20,.01);
  step.box(side,mid+radius,step.length,.045,6.73,-.20,.01);
  step.box(side,mid-radius,mid+radius,3.60,6.73,-.20,.01);
  // Close the exposed step between the lower wing and freight gable.
  // Return the high parapet as far as the drop to the original gable.
  const end=step.length;
  batch.triangle(side,step.point(0,6.73,.01),step.point(end,6.73,.01),step.point(0,wingCap,.01));
  batch.quad(metal,step.point(0,7.07,-.14),step.point(end,6.70,-.14),
    step.point(end,6.73,-.14),step.point(0,wingCap,-.14));
  beam(batch,metal,step.point(0,wingCap-.01,-.06),step.point(end,6.76,-.06),.18);
  returnShutter(step,solid,mid-radius,mid+radius,metal,solid('#97a09c'),solid('#212928'));
  const front=wall(c,d),gap=1.57;
  pier17RidgeFrame(batch,front,solid('#3d464f'),metal);
  freightGable(batch,front,solid,parent,gap);
  gateShadows(parent,front,gap,step,radius);
}
