// The OSM footprint (25489458) steps back at the postwar addition. The Swiss
// building office's east elevation sets the proportions of both end walls.
// Door recesses, trim depths and paint tones are fitted to TEF's exterior views.
import * as THREE from 'three';
import { pierPoint as xy } from './PierOne.js';
import { corniceMoulding } from './PierBulkhead.js';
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
  roof.emissiveMap=roof.map; roof.emissive.set('#c4d4e4'); roof.emissiveIntensity=.34;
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
  // Keep the low wing's rolled courses in the filtered roof map.
  // Separate coplanar strips broke into dashes across the lagoon.
  const valley=gable/w.length*sheet.width;
  const width=sheet.width-valley;
  ctx.fillStyle='rgba(36,46,54,.65)';
  for(let j=1;j<4;j++)ctx.fillRect(valley+j*width/4,0,1,sheet.height);
  const [u,v]=xy(pier17EndCorners[3]);
  const length=w.tz*(u-w.origin[0])-w.tx*(v-w.origin[1]);
  const pitch=(length-setback)/bays;
  for(let i=0;i<bays;i++){
    const y=(setback+i*pitch)*sheet.height/length;
    const tone=.025+.019*Math.cos(i*4.7);
    ctx.fillStyle='rgba(35,40,45,'+tone+')';
    ctx.fillRect(0,y,sheet.width,pitch*sheet.height/length);
    ctx.fillStyle='rgba(44,48,52,.16)';
    ctx.fillRect(0,y,valley,1);
    if(i%3===0){
      ctx.fillStyle='rgba(36,46,54,.52)';
      ctx.fillRect(valley,y,width,1);
    }
  }
  // The valley on the long lower pitch reads as a broad, cool
  // streak in the aerial. Taper the wash with the fall of the sheet.
  const runoff=ctx.createLinearGradient(valley-26,0,valley+18,0);
  runoff.addColorStop(0,'rgba(49,63,76,0)');
  runoff.addColorStop(.53,'rgba(49,63,76,.12)');
  runoff.addColorStop(.59,'rgba(49,63,76,.48)');
  runoff.addColorStop(1,'rgba(49,63,76,0)');
  ctx.fillStyle=runoff;
  ctx.fillRect(valley-26,0,44,sheet.height);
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

// The Port describes a timber deck with a flush rail spur (section 7,
// p. 127). The rail seats, framing dimensions and spacing are estimates.
// Keep the two concrete returns and the surveyed deck height at both ends.
function northApron(batch,ground,w,m,concrete,width,pitch,bays){
  const length=w.length, top=.055;
  const wood=surfaceMap(new URL('./textures/pier-seven-weathered-deck.webp',import.meta.url).href);
  const {tx,tz,origin:[x,z]}=w;
  // Ground UVs are (x,-z). Run the planks across the spur, with
  // heads of the fasteners following the longitudinal stringers.
  wood.matrixAutoUpdate=false;
  wood.matrix.set(-tz/7.68,-tx/7.68,(tz*x-tx*z)/7.68,
    tx/4.8,-tz/4.8,-(tx*x+tz*z)/4.8,0,0,1);
  const deck=new THREE.MeshStandardMaterial({map:wood,roughness:.93,side:THREE.DoubleSide});
  deck.userData.groundTiling=true;
  deck.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      float grey=dot(diffuseColor.rgb,vec3(.27,.62,.11));
      float d=vMapUv.x*7.68;
      float groove=abs(abs(d-3.2775)-.7175);
      // Project the loading headers onto the planks. Fade their ends
      // across the open wall bays and leave the rail grooves continuous.
      float u=vMapUv.y*4.8;
      float bay=abs(mod(u,${pitch})-${pitch/2});
      float hood=(1.-smoothstep(5.15,5.72,bay))*(1.-step(${pitch*bays},u));
      float edge=smoothstep(.13,1.12+.76*hood,d)*smoothstep(.12,.48,${width}-d);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(grey),.68)
        *mix(.38,1.,edge)*mix(.48,1.,smoothstep(.06,.31,groove));
    `);
  };
  // Cut the rail seats out of the wearing surface. No raised track
  // boxes over the planks or the concrete headers at either end.
  const strip=(mat,a,b,l,r)=>ground.slab(w,mat,a,b,-.17,top,l,r);
  let from=-.05;
  for(const d of [2.56,3.995,width]){
    const to=d===width ? width : d-.13;
    strip(concrete,0,1.10,from,to);
    strip(deck,1.10,length-1.45,from,to);
    strip(concrete,length-1.45,length,from,to);
    if(d===width)break;
    strip(m.sash,0,length,d-.13,d-.047);
    strip(m.shadow,0,length,d-.047,d+.047);
    strip(m.sash,0,length,d+.047,d+.13);
    from=d+.13;
  }
  // A continuous edge timber bears on transverse caps. The old
  // floating edge concealed the pile heads and the gaps between bents.
  w.box(m.pile,0,length,-.49,.11,width-.17,width+.04);
  w.box(m.sash,0,length,-.56,-.46,width-.44,width-.09);
  w.box(m.pile,0,length,-.58,-.17,.12,.46);
  for(let i=0;i<72;i++){
    const s=(i+.5)*length/72;
    w.box(m.pile,s-.17,s+.17,-.84,-.56,.09,width-.03);
    for(const d of [.37,width-.55]){
      const [x,,z]=w.point(s,0,d);
      turned(batch,m.pile,x,z,[[-3,.24],[-.83,.26]],8);
    }
    if(i%2===0){
      const [fx,,fz]=w.point(s,0,width+.21), h=i%6===0 ? 1.05 : .18;
      turned(batch,m.pile,fx,fz,[[-3,.22],[h,.19],[h,0]],8);
    }
  }
}

// Port historic district nomination, section 7, pp. 127–128. The north wall
// shares the bay gable's timber construction. Door locations and openings
// are estimates on the monitor's four-light grid, measured from the bay.
export function buildPier17North(batch,ground,w,solid,m,concrete,width) {
  const length=w.length, bays=18, pitch=(length-7.2)/bays;
  const head=5.15, half=3.32, course=.173;
  // Use the exposed gable as the material reference, with less paint
  // loss along the sheltered long wall. Offset the wear across the bays.
  const boards=paintedBoards(w,solid,'#eff5f7',true);
  boards.map.repeat.x=1/34.2;
  boards.map.offset.x=-(w.tx*w.origin[0]+w.tz*w.origin[1])/34.2;
  boards.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      float y=vMapUv.y*13.9;
      float u=vMapUv.x*34.2;
      float along=abs(mod(u,${pitch})-${pitch*.5});
      float drip=(1.-smoothstep(5.3,5.8,along))*(1.-step(${pitch*bays},u));
      float under=smoothstep(4.12,5.12,y)*(1.-smoothstep(5.34,5.80,y));
      float post=1.-smoothstep(.12,.42,${pitch*.5}-along);
      float eave=smoothstep(5.47,6.38,y);
      float course=y/${course};
      float lap=smoothstep(.0,.12,fract(course));
      float relief=1.-smoothstep(.18,.97,fwidth(course));
      float wash=.21+.08*cos(u*.29+y*.37)+.12*(1.-smoothstep(.3,1.6,y));
      diffuseColor.rgb=mix(vec3(.76,.81,.82),diffuseColor.rgb,wash);
      diffuseColor.rgb*=mix(1.,.54+.46*lap,relief)
        *mix(.49,1.,smoothstep(.23,1.08,y)*smoothstep(0.,.9,6.36-y))
        *(1.-.68*drip*under)*(1.-.42*post)*(1.-.59*eave);
    `);
  };
  const panels=paintedBoards(w,solid,'#748896',true);
  // Use metres from the bay corner for both the vertical boards
  // and their shadows. A rotated texture alone loses the door origin.
  const origin=w.tx*w.origin[0]+w.tz*w.origin[1];
  panels.map.matrixAutoUpdate=false;
  panels.map.matrix.set(0,.20,0,-.28,0,.28*origin,0,0,1);
  panels.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float y=vMapUv.x/.2;
      float u=-vMapUv.y/.28;
      float board=fract(sin(floor(u*5.6)*29.65)*537.49);
      float bay=floor(u/${pitch});
      float stain=fract(sin(bay*31.18)*741.67);
      // Pale, salt-bleached paint above the sheet metal foot. Filter
      // the flutes but retain larger differences between the doors.
      outgoingLight=mix(outgoingLight,vec3(.18,.24,.29),.34+.18*stain);
      float grooves=1.-smoothstep(.0,.075,abs(fract(u*5.6+.5)-.5));
      float fade=1.-smoothstep(.22,.93,fwidth(u*5.6));
      float rail=min(abs(y-1.49),abs(y-3.29));
      outgoingLight*=mix(.45,1.,smoothstep(.075,.23,rail))*(1.-.47*fade*grooves);
      float cover=1.-smoothstep(3.85,5.09,y);
      outgoingLight*=mix(.43,1.,cover)*(.78+.32*board);
      #include <opaque_fragment>
    `);
  };
  const kick=solid('#91a3b2',.67);
  kick.map=surfaceMap(new URL('./textures/pier-19-steel-plates.webp',import.meta.url).href);
  kick.map.repeat.set(.24,.67);
  kick.userData={wallTiling:true,wallBasis:[w.tx,w.tz]};
  kick.emissive.set('#38475a');
  const stile=solid('#c3ced0'), recess=solid('#232f35');
  // V-groove boards turn into a narrow bevel at each joint. Keep
  // the course height in sync with the timber gable at the bay end.
  const siding=(a,b,lo,hi)=>{
    for(let y=lo;y<hi-.0001;){
      const next=Math.min(hi,(Math.floor(y/course+.0001)+1)*course);
      const bevel=Math.min(.014,(next-y)*.45);
      w.panel(boards,a,b,y,next-bevel,.018);
      batch.quad(boards,w.point(a,next-bevel,.018),w.point(b,next-bevel,.018),
        w.point(b,next,0),w.point(a,next,0));
      batch.quad(recess,w.point(a,next,0),w.point(b,next,0),
        w.point(b,next,.018),w.point(a,next,.018));
      y=next;
    }
  };
  const pier=(a,b)=>{
    siding(a,b,.26,head);
    w.box(m.shadow,a,b,.045,.26,-.04,.065);
  };

  // The parked pairs reveal a second line behind the outer track.
  // Estimate the screen height from the east opening, with a deep
  // shadowed header and timber returns visible through the gap.
  const screen=solid('#384850'),sill=solid('#707b81');
  const truss=solid('#655749'),iron=solid('#485258');
  // The open bays expose paired diagonal planks and a deep timber
  // chord behind the sliding track (Port survey, section 7, p. 127).
  // Fit the structure to the visible gap above the closed inner screen.
  const freightRecess=(a,b,center)=>{
    const back=-1.15,top=2.55;
    w.panel(recess,a,b,.055,head,-3.4);
    w.box(m.shadow,a,b,head-.16,head,-3.41,back);
    for(const u of [a,b-.12])w.box(m.door,u,u+.12,.06,head,-3.42,back);
    w.box(sill,a,b,.01,.064,-3.4,-1.16);
    w.panel(screen,a,b,.065,top,back);
    for(const u of [center-1.68,center,center+1.68])
      w.box(m.sash,u-.046,u+.046,.065,top,back-.04,back+.022);
    for(const y of [.16,1.13,top])
      w.box(m.sash,a,b,y-.042,y+.042,back-.07,back+.09);
    for(const depth of [-2.86,-1.62]){
      w.box(truss,a,b,4.62,4.94,depth-.15,depth+.15);
      for(const side of [-1,1]){
        const x=center+side*2.44;
        w.box(truss,x-.17,x+.17,.06,4.62,depth-.17,depth+.17);
        for(const z of [depth-.13,depth+.13])
          beam(batch,truss,w.point(x,2.49,z),w.point(center+side*.44,4.66,z),.19);
      }
      for(const u of [center-.79,center+.79])
        w.box(iron,u-.024,u+.024,top,4.62,depth-.024,depth+.024);
    }
  };
  // The bay-end photograph shows deep timber rails around vertical
  // recessed boards. Leave the metal kicking plates down in their
  // rebates and slope the lower rails away from the panels.
  function slidingDoor(l,r){
    w.box(panels,l,r,.09,head-.05,.032,.078);
    for(const x of [l+.096,l+half/3,r-half/3,r-.096]){
      const radius=x<l+.2||x>r-.2 ? .096 : .074;
      w.box(stile,x-radius,x+radius,1.45,head-.05,.078,.206);
    }
    for(const y of [.21,1.49,3.29,head-.14]){
      corniceMoulding(batch,w,[[l,y],[r,y]],
        [[-.114,.076],[-.114,.19],[-.085,.222],[.063,.222],[.12,.078]],
        [iron,m.door,stile,m.trim,iron]);
    }
    w.panel(kick,l+.12,r-.12,.27,1.39,.104);
    for(const x of [l,r-.12])w.box(iron,x,x+.12,.27,1.39,.078,.19);
  }
  // Pitch the continuous track cover back to the siding. The lower
  // beam and the sloping cap have distinct end faces at each post.
  function hood(center,span){
    const a=center-span,b=center+span;
    w.box(recess,a,b,head-.07,head+.18,.23,.54);
    w.box(iron,a,b,head+.07,head+.29,0,.46);
    corniceMoulding(batch,w,[[a-.06,head],[b+.06,head]],
      [[.05,.01],[.05,.58],[-.03,.61],[-.03,.77],[.15,.77],[.54,.02]],
      [recess,iron,iron,stile,m.door,m.shadow]);
    for(const x of [a+.16,b-.16])
      beam(batch,iron,w.point(x,head+.15,.60),w.point(x,head+.66,.05),.12);
  }
  // Continue the four-truss rhythm to the last full bay before
  // the short street roof. The final pair is shown closed.
  let start=0;
  for(let i=0;i<bays;i++){
    const center=(i+.5)*pitch,a=center-half,b=center+half;
    pier(start,a);
    start=b;
    const slide=[2,7,12,16].includes(i) ? 1.34 : .032;
    if(slide>1)freightRecess(a,b,center);
    else w.panel(recess,a,b,.055,head,-1.15);
    for(const u of [a,b-.12])w.box(m.door,u,u+.12,.06,head,-1.16,.02);
    w.box(m.door,a,b,head-.09,head,-1.16,.02);
    w.box(m.shadow,a,b,0,.065,-1.16,.01);
    if(i===15){
      // One steel replacement shutter. Splay the jambs to the
      // deeper curtain, returning the folds to a raised motor case.
      const curtain=solid('#919d9f',.55);
      const step=(head-.16)/36;
      for(let j=0;j<36;j++){
        const y=.08+j*step;
        batch.quad(curtain,w.point(a,y,-.39),w.point(b,y,-.39),
          w.point(b,y+step-.016,-.37),w.point(a,y+step-.016,-.37));
        batch.quad(recess,w.point(a,y+step-.016,-.37),w.point(b,y+step-.016,-.37),
          w.point(b,y+step,-.39),w.point(a,y+step,-.39));
      }
      for(const sign of [-1,1]){
        const x=center+sign*half;
        const at=(y,d)=>w.point(x-sign*d,y,.12-2*d);
        batch.quad(stile,at(.09,0),at(.09,.21),at(head,.21),at(head,0));
        w.box(iron,x-sign*.22-.074,x-sign*.22+.074,.06,head,-.37,-.17);
      }
      w.box(m.sash,a,b,.06,.18,-.43,-.19);
      hood(center,half+.21);
      continue;
    }
    slidingDoor(a-slide,center-slide);
    slidingDoor(center+slide,b+slide);
    hood(center,5.48);
  }
  pier(start,length);
  siding(0,length,head,6.64);
  for(let i=1;i<=bays;i++){
    const x=i*pitch;
    w.box(stile,x-.14,x+.14,.25,6.55,-.02,.135);
    w.box(m.door,x-.095,x+.095,.26,6.32,.135,.17);
  }
  // Follow the lower roof from the east gable to the first truss.
  // The eave falls ten centimetres before the short street roof.
  // Project the sheet at its actual pitch over the paired end beams.
  const street=length-7.2;
  const overhang=.78;
  const slope=(pier17EndRoof.shoulder-pier17EndRoof.eave)/(29.71/2-pier17EndRoof.halfMonitor);
  const edge=s=>THREE.MathUtils.lerp(pier17EndRoof.eave,6.62,Math.min(s/street,1));
  const section=[[0,.06],[overhang,.06-slope*overhang],[overhang,-.41],
    [.65,-.41],[.65,-.34],[.13,-.17],[.13,-.52],[0,-.52],[0,.06]];
  const materials=[m.trim,stile,iron,iron,recess,iron,recess,m.trim];
  const lip=(s,i)=>w.point(s,edge(s)+section[i][1],section[i][0]);
  for(let i=0;i<materials.length;i++){
    for(const [a,b] of [[0,street],[street,length]])
      batch.quad(materials[i],lip(a,i),lip(b,i),lip(b,i+1),lip(a,i+1));
  }
  for(let i=0;i<=bays;i++){
    const u=i*pitch;
    for(const x of [u-.13,u+.13]){
      if(x<0)continue;
      beam(batch,iron,w.point(x,edge(u)-.75,.06),w.point(x,edge(u)-.35,.61),.15);
    }
  }
  for(const s of [0,length]){
    const at=(d,h)=>w.point(s,edge(s)+h,d);
    batch.quad(stile,lip(s,0),lip(s,1),lip(s,2),at(0,-.41));
    batch.quad(iron,at(0,-.41),at(.13,-.41),lip(s,6),lip(s,7));
  }
  northApron(batch,ground,w,m,concrete,width,pitch,bays);
}

// The September 2025 NorCal Aerial Vision view shows a pair of dark
// screens between the parked timber leaves. Wire pitch, hardware and the
// thickness of the two landing plates are estimates.
const plateEnd=side=>side<0 ? 1.16 : 1.34;

// SurfaceBatch bakes world positions. Recover dimensions in metres from
// the centre of the opening so the tread and contact shading turn with it.
function gateFinish(material,w,gap,fragment){
  const [cx,,cz]=w.point(w.length/2,0,0);
  material.customProgramCacheKey=()=>fragment;
  material.onBeforeCompile=shader=>{
    shader.uniforms.gateAxis={value:new THREE.Vector4(cx,cz,w.tx,w.tz)};
    shader.uniforms.gateHalf={value:gap};
    shader.vertexShader='uniform vec4 gateAxis; varying vec3 gatePos;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',`#include <begin_vertex>
        vec2 delta=position.xz-gateAxis.xy;
        gatePos=vec3(dot(delta,gateAxis.zw),position.y,dot(delta,vec2(-gateAxis.w,gateAxis.z)));`);
    shader.fragmentShader='uniform float gateHalf; varying vec3 gatePos;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',fragment+'\n#include <opaque_fragment>');
  };
}

function landingPlates(w,ground,solid,x,gap,trim,iron,dark){
  const plate=solid('#935d4d',.75);
  plate.map=surfaceMap(new URL('./textures/pier-19-steel-plates.webp',import.meta.url).href);
  plate.map.repeat.set(.61,1.36);
  plate.userData.groundTiling=true;
  // The two oxidised landing plates catch small pale marks in the
  // oblique view. Estimate the raised tread at 45 mm centres and
  // fade the relief below a pixel rather than drawing individual bars.
  gateFinish(plate,w,gap,`
    vec2 cell=gatePos.xz/.045;
    vec2 id=floor(cell), p=fract(cell)-.5;
    p.x*=mod(id.x+id.y,2.)*2.-1.;
    vec2 local=vec2(p.x+p.y,p.y-p.x)*.7071;
    float dist=abs(local.y)+.25*abs(local.x);
    float aa=length(fwidth(cell));
    float bar=1.-smoothstep(.10,.12+aa,dist);
    float wear=fract(sin(dot(id,vec2(17.81,41.27)))*858.3);
    float ridge=step(.0679,gatePos.y)*bar*(1.-smoothstep(.10,.50,aa));
    outgoingLight*=1.-.43*ridge;
    outgoingLight+=vec3(.19,.15,.12)*ridge*smoothstep(-.02,.06,local.y)*(.28+.72*wear);
  `);
  for(const side of [-1,1]){
    // Separate flush-edged plates with a shallow bevel down to the walk.
    const end=plateEnd(side), mid=x+side*gap/2;
    const a=mid-gap/2+.006, b=mid+gap/2-.006;
    ground.slab(w,plate,a,b,.055,.068,.10,end-.025);
    const toe=u=>w.point(u,.055,end), lip=u=>w.point(u,.068,end-.025);
    ground.quad(plate,lip(a),lip(b),toe(b),toe(a));
    for(const u of [a,b])w.batch.triangle(plate,lip(u),toe(u),w.point(u,.055,end-.025));
    for(const offset of [-.69,0,.69]){
      const [u,,v]=w.point(mid+offset,.068,end-.09);
      turned(w.batch,iron,u,v,[[.068,.028],[.071,.024],[.071,.013]],10);
      turned(w.batch,trim,u,v,[[.068,.014],[.074,.012],[.074,0]],6);
    }
  }
  w.box(dark,x-.006,x+.006,.055,.060,.10,plateEnd(-1));
}

function gateStud(w,finish,u,y,d,r=.012){
  const p=i=>w.point(u+r*Math.cos(i*Math.PI/3),y+r*Math.sin(i*Math.PI/3),d);
  for(let i=0;i<6;i++)w.batch.triangle(finish,p(i),p(i+1),w.point(u,y,d+.007));
}

// A draw rod from the bottom meeting corner to the upper hinge carries
// the free end of each leaf. Work in metres along and across the rod so
// the open turnbuckle stays the same size on either hand.
function gateBrace(w,x,side,gap,trim,iron,zinc) {
  const rise=2.02-.258, run=gap-.15-.08, length=Math.hypot(run,rise);
  const axis={point:(d,offset,depth)=>w.point(x+side*(.08+(run*d-rise*offset)/length),
    .258+(rise*d+run*offset)/length,depth-.121)};
  const hex=(a,b,r,finish)=>{
    const section=Array.from({length:6},(_,i)=>[r*Math.cos(i*Math.PI/3),r*Math.sin(i*Math.PI/3)]);
    corniceMoulding(w.batch,axis,[[a,0],[b,0]],section,Array(6).fill(finish));
  };
  const mid=.30*length;
  hex(0,mid-.054,.0065,trim);
  hex(mid+.054,length,.0065,trim);
  for(const dir of [-1,1]){
    const end=mid+dir*.078;
    hex(end-dir*.012,end+dir*.012,.021,iron);
    hex(end+dir*.012,end+dir*.032,.012,zinc);
    beam(w.batch,trim,axis.point(mid-.078,dir*.016,0),axis.point(mid+.078,dir*.016,0),.009);
  }
  const u=x+side*.08;
  w.box(iron,u-.033,u+.033,.233,.283,-.158,-.108);
  gateStud(w,zinc,u,.258,-.108,.013);
}

function freightGate(w,solid,x,gap,trim,iron,dark) {
  const zinc=solid('#c7d3da',.48);
  zinc.emissive.set('#424e59');
  // Round stock catches a narrow line of sky on the top of each rail.
  // The ties wrap around the tube instead of ending in square tabs.
  function tube(a,b,y,d,r,finish){
    const section=Array.from({length:8},(_,i)=>{
      const angle=(i+.5)*Math.PI/4;
      return [r*Math.sin(angle),d+r*Math.cos(angle)];
    });
    corniceMoulding(w.batch,w,[[a,y],[b,y]],section,finish);
  }
  const rail=[trim,zinc,trim,iron,iron,iron,dark,iron];
  const band=Array(8).fill(zinc);
  // Filter the fine weave into a dark screen as it recedes down the apron.
  const tile=document.createElement('canvas');
  tile.width=tile.height=128;
  const ctx=tile.getContext('2d');
  ctx.fillStyle='rgba(38,57,78,.76)';
  ctx.fillRect(0,0,128,128);
  // A link bends around its neighbour at each knuckle. Draw the
  // second strand over the first at the bend, including the edge
  // copies, so the weave survives the repeat and mip filtering.
  ctx.lineCap='round';
  for(const side of [-1,1]){
    const turn=row=>side*(row%2 ? -1 : 1);
    for(const [width,color,dy] of [[11,'#101d29',2],[7,'#728799',0],[3,'#d0dfe5',-1.6]]){
      ctx.lineWidth=width;
      ctx.strokeStyle=color;
      ctx.beginPath();
      for(const center of (side<0 ? [-32,96] : [32,160])){
        const x=row=>center+turn(row)*40;
        ctx.moveTo(x(-1),-64+dy);
        for(let i=0;i<=3;i++){
          const y=i*64+dy;
          ctx.lineTo(x(i)-turn(i)*12,y-12);
          ctx.bezierCurveTo(x(i),y-3,x(i),y+3,x(i)-turn(i)*12,y+12);
        }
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
  // Raking light across the foot of the screens in the bay view. Keep
  // the weave darker under the tension strips and behind the meeting bars.
  gateFinish(screen,w,gap,`
    float u=gatePos.x,y=gatePos.y;
    float edge=min(min(abs(u)-.054,gateHalf-.115-abs(u)),min(y-.167,2.21-y));
    float light=1.-smoothstep(.18,.55,.21*u+y);
    float stripe=1.-smoothstep(.012,.085,abs(u+.19*y+.91));
    outgoingLight+=vec3(.049,.078,.102)*light*(1.-stripe);
    float hinges=min(abs(y-.37),min(abs(y-1.06),abs(y-2.02)));
    float strap=max(hinges-.03,gateHalf-.19-abs(u));
    float latch=max(abs(y-1.064)-.078,abs(u)-.134);
    float brace=abs(abs(u)-.08-(gateHalf-.23)*(y-.258)/1.762);
    float rod=1.-smoothstep(.004,.037,brace);
    float bolt=max(abs(u+.034)-.016,abs(y-.288)-.206);
    outgoingLight*=mix(.45,1.,smoothstep(0.,.052,bolt))*(1.-.38*rod);
    float clip=abs(mod(y-.258+.1545,.309)-.1545);
    float tie=max(clip-.01,min(abs(abs(u)-.052),abs(abs(u)-gateHalf+.113))-.034);
    outgoingLight*=mix(.34,1.,smoothstep(0.,.032,tie));
    outgoingLight*=mix(.29,1.,smoothstep(.0,.125,edge))
                  *mix(.36,1.,smoothstep(.0,.048,min(strap,latch)));
  `);

  for(const side of [-1,1]){
    const post=x+side*gap,hinge=post-side*.073;
    const l=side<0?hinge:x+.012, r=side<0?x-.012:hinge;
    w.box(iron,post-.045,post+.045,.063,2.33,-.224,-.105);
    w.box(trim,post-.051,post+.051,2.33,2.35,-.229,-.10);
    w.box(trim,post-.08,post+.08,.065,.092,-.26,-.036);
    w.box(iron,post-.058,post+.058,.092,.127,-.235,-.093);
    for(const du of [-.054,.054]){
      const [px,,pz]=w.point(post+du,0,-.062);
      turned(w.batch,zinc,px,pz,[[.092,.017],[.105,.017],[.108,.012],[.108,0]],6);
    }
    w.panel(screen,l+.028,r-.028,.158,2.215,-.175);
    for(const edge of [l+.021,r-.021]){
      // Rolled uprights with collars where the horizontal tubes join.
      const [u,,v]=w.point(edge,0,-.17);
      turned(w.batch,trim,u,v,[[.112,0],[.112,.022],[2.26,.022],[2.26,0]],10);
      for(const y of [.19,2.188])
        turned(w.batch,zinc,u,v,[[y-.014,.022],[y-.011,.027],[y+.011,.027],[y+.014,.022]],10);
    }
    for(const y of [.14,2.236]){
      tube(l,r,y,-.17,.032,rail);
      for(const u of [l+.064,r-.064])tube(u-.02,u+.02,y,-.17,.037,band);
      for(let i=1;i<=7;i++){
        const u=l+(r-l)*i/8;
        tube(u-.007,u+.007,y,-.17,.035,band);
      }
    }
    // Tension strips and folded clips capture the mesh inside the frame.
    for(const [edge,dir] of [[l,1],[r,-1]]){
      const bar=edge+dir*.058;
      w.box(trim,bar-.006,bar+.006,.166,2.21,-.178,-.153);
      for(let i=0;i<7;i++){
        const y=.258+i*.309, center=edge+dir*.04;
        // A bent band wraps the round stile and folds back against
        // the tension bar. The small return keeps the mesh captive.
        const clip=(offset,d)=>w.point(center+dir*offset,y-.009,d);
        const up=([x,h,z])=>[x,h+.018,z];
        const path=[clip(-.037,-.17),clip(-.034,-.146),clip(-.019,-.141),
          clip(.008,-.146),clip(.028,-.15),clip(.028,-.176)];
        for(let j=1;j<path.length;j++){
          const a=path[j-1],b=path[j];
          w.batch.quad(j===1?iron:zinc,a,b,up(b),up(a));
        }
        gateStud(w,iron,center+dir*.017,y,-.147,.006);
      }
    }
    gateBrace(w,x,side,gap,trim,iron,zinc);
    for(const y of [.37,1.06,2.02]){
      const [u,,v]=w.point(hinge,y,-.102);
      // Separate the fixed ears from the moving strap. The barrel
      // projects into the reveal, behind the existing post foot.
      for(const h of [y-.052,y+.052]){
        const mid=(post+hinge)/2;
        w.box(iron,mid-.047,mid+.047,h-.013,h+.013,-.131,-.084);
        turned(w.batch,zinc,u,v,[[h-.014,.017],[h-.014,.032],[h+.014,.032],[h+.014,.017]],10);
        gateStud(w,zinc,post,h,-.084,.009);
      }
      const end=hinge-side*.118;
      w.box(trim,Math.min(hinge,end),Math.max(hinge,end),y-.03,y+.03,-.155,-.103);
      gateStud(w,zinc,end+side*.019,y,-.103);
      turned(w.batch,trim,u,v,[[y-.038,.021],[y-.032,.029],[y+.032,.029],[y+.038,.021]],10);
      turned(w.batch,iron,u,v,[[y-.078,0],[y-.078,.015],[y+.066,.015],
        [y+.066,.023],[y+.078,.023],[y+.083,.016],[y+.083,0]],8);
    }
  }

  // A round slide runs through two strap keepers. Leave daylight under
  // the handle and take the socket down to the sill between the leaves.
  for(const side of [-1,1]){
    const u=x+side*.069;
    w.box(iron,u-.058,u+.058,.987,1.146,-.162,-.117);
    const strap=[[-.052,-.117],[-.052,-.104],[-.024,-.063],[-.016,-.055],
      [.016,-.055],[.024,-.063],[.052,-.104],[.052,-.117]];
    corniceMoulding(w.batch,w,[[u-.019,1.064],[u+.019,1.064]],strap,
      [iron,trim,iron,trim,zinc,trim,iron,iron]);
    for(const du of [-.037,.037])for(const y of [1.008,1.124])gateStud(w,zinc,u+du,y,-.117,.009);
  }
  tube(x-.15,x+.166,1.064,-.086,.017,band);
  tube(x-.15,x-.137,1.064,-.086,.021,rail);
  const [u,,v]=w.point(x+.149,0,-.086);
  turned(w.batch,zinc,u,v,[[.889,.018],[1.063,.018],[1.079,.011],[1.079,0]],10);
  turned(w.batch,iron,u,v,[[.879,0],[.879,.022],[.89,.026],[.991,.023],[.998,.018]],10);
  for(const h of [.898,.969])turned(w.batch,trim,u,v,[[h,.026],[h+.007,.026]],10);
  w.box(dark,x-.075,x+.075,.065,.084,-.215,-.054);
  // Flared receiver seated on the plate under the drop bolt.
  const [bx,,bz]=w.point(x-.034,0,-.10);
  turned(w.batch,iron,bx,bz,[[.084,.034],[.094,.027],[.112,.027],[.112,.018]],10);
  for(const dx of [-.052,.052]){
    const [px,,pz]=w.point(x+dx,0,-.19);
    turned(w.batch,zinc,px,pz,[[.084,.013],[.093,.013],[.095,0]],6);
  }
  turned(w.batch,trim,bx,bz,[[.084,.016],[.497,.016],[.497,0]],10);
  // Open sleeves around the cane bolt, with a rolled lip on each end.
  for(const y of [.153,.395]){
    w.box(iron,x-.058,x-.010,y,y+.035,-.162,-.118);
    turned(w.batch,zinc,bx,bz,[[y,.018],[y,.025],[y+.005,.025],[y+.009,.022],
      [y+.026,.022],[y+.030,.025],[y+.035,.025],[y+.035,.018]],10);
  }
  tube(x-.125,x-.018,.48,-.10,.015,band);
}

// Sweep a bent pull through two quarter circles in plan. Both feet
// fasten to one slat so the curtain can still roll up.
function shutterPull(w,x,y,trim,metal,dark) {
  const path=[];
  for(const side of [-1,1]){
    const leg=[[.125,-.324,0],[.125,-.28,0]];
    for(let i=1;i<=4;i++){
      const a=i*Math.PI/8;
      leg.push([.095+.03*Math.cos(a),-.28+.03*Math.sin(a),a]);
    }
    for(const [u,d,a] of side<0 ? leg : leg.reverse()){
      path.push(i=>{
        const t=i*Math.PI/4,r=.014*Math.cos(t);
        return w.point(x+side*(u+r*Math.cos(a)),y+.014*Math.sin(t),d+r*Math.sin(a));
      });
    }
    const u=x+side*.125;
    w.box(dark,u-.035,u+.035,y-.046,y+.046,-.348,-.329);
    w.box(metal,u-.029,u+.029,y-.042,y+.042,-.33,-.319);
    for(const h of [y-.03,y+.03])gateStud(w,trim,u,h,-.319,.009);
  }
  for(let j=1;j<path.length;j++){
    const a=path[j-1],b=path[j];
    for(let i=0;i<8;i++)
      w.batch.quad(i<4 ? trim : metal,a(i),a(i+1),b(i+1),b(i));
  }
}

// Return gate on the short wall facing the lower wing. Close the exposed
// strip under the shutter with a recessed sill at the apron elevation.
function returnShutter(w,solid,l,r,metal,trim,dark) {
  w.box(metal,l,r,.02,.056,-.51,.012);
  w.box(dark,l,r,.055,3.60,-.51,-.47);
  w.box(dark,l,r,3.35,3.6,-.48,.012);
  const curtain=solid('#93967e',.61);
  curtain.emissive.set('#494937');
  // The olive curtain sits behind the bright siding. Let the head
  // and the return nearest the glass wing shade the slat faces.
  const count=26,pitch=(3.36-.19)/count;
  const pullHeight=.19+3.5*pitch, pullOffset=(r-l)/4;
  for(const side of [-1,1])
    shutterPull(w,(l+r)/2+side*pullOffset,pullHeight,trim,metal,dark);
  gateFinish(curtain,w,(r-l)/2,`
    float light=smoothstep(0.,.62,gateHalf+gatePos.x)*smoothstep(0.,.20,gateHalf-gatePos.x);
    light*=smoothstep(.07,.47,gatePos.y)*(1.-smoothstep(2.75,3.36,gatePos.y));
    // Rolled faces pick up the sky towards the crown and darken
    // towards the seam. Let the fine lines fade at grazing angles.
    float row=(gatePos.y-.19)/${pitch};
    float phase=fract(row);
    float relief=1.-smoothstep(.08,.55,fwidth(row));
    float sheen=smoothstep(.16,.82,phase)*(1.-smoothstep(.82,.96,phase));
    float tint=fract(sin(floor(row)*13.72)*193.1);
    // Broad cast beneath the grip, tight contact at the two feet.
    vec2 p=vec2(abs(abs(gatePos.x)-${pullOffset}),gatePos.y-${pullHeight});
    float foot=max(abs(p.x-.125)-.033,abs(p.y)-.046);
    float grip=length(vec2(max(0.,p.x-.12),p.y+.048));
    float shade=min(smoothstep(0.,.041,foot),smoothstep(0.,.094,grip));
    outgoingLight*=mix(.33,1.,shade);
    outgoingLight+=vec3(.044,.052,.059)*sheen*relief;
    outgoingLight*=mix(1.,.94+.12*tint,relief)*mix(vec3(.29,.35,.43),vec3(1.12),light);
  `);
  // Crown the slats and roll the interlocks back into the reveal.
  // Share the joint between rows and close the bottom against the hem.
  const section=[[0,-.35],[.008,-.343],[.045,-.334],
    [pitch-.023,-.337],[pitch-.011,-.343],[pitch-.006,-.353],[pitch,-.35]];
  const finishes=[metal,curtain,curtain,curtain,metal,dark];
  for(let i=0;i<count;i++){
    const point=(x,[h,d])=>w.point(x,.19+i*pitch+h,d);
    for(let j=0;j<finishes.length;j++){
      const a=section[j],b=section[j+1];
      w.batch.quad(finishes[j],point(l,a),point(r,a),point(r,b),point(l,b));
    }
  }
  // Folded channels return all the way to the curtain. Repeating
  // mounting tabs and foot shoes stay inside the old guide footprint.
  for(const [x,side] of [[l,1],[r,-1]]){
    // Leave the inside of the channel exposed between the return
    // at the curtain and the lip on the street face. All offsets are
    // measured into the opening from the guide centre.
    const channel=(mat,a,b,lo,hi,back,front)=>{
      const u=x+a*side,v=x+b*side;
      w.box(mat,Math.min(u,v),Math.max(u,v),lo,hi,back,front);
    };
    channel(dark,-.072,.036,.056,3.60,-.48,.057);
    channel(metal,.036,.045,.094,3.46,-.317,.054);
    channel(trim,.036,.071,.094,3.46,-.322,-.297);
    channel(metal,.036,.069,.094,3.46,.029,.068);
    channel(metal,-.048,.048,.068,3.59,.056,.079);
    channel(trim,-.055,.055,.094,.28,.078,.097);
    channel(metal,-.072,.072,.056,.094,-.325,.098);
    for(const y of [.14,.23])gateStud(w,dark,x,y,.097,.014);
    for(let j=0;j<6;j++){
      const y=.38+j*.565;
      w.box(trim,x-.051,x+.051,y-.038,y+.038,.078,.090);
      gateStud(w,metal,x,y,.09,.022);
      gateStud(w,trim,x,y,.092,.013);
      channel(trim,.045,.057,y-.025,y+.025,-.24,-.18);
    }
  }
  // Compression seal and hemmed lower rail across the recessed opening.
  corniceMoulding(w.batch,w,[[l,.056],[r,.056]],
    [[0,-.388],[0,-.316],[.019,-.308],[.043,-.324],[.043,-.30],
      [.065,-.30],[.101,-.319],[.117,-.295],[.142,-.303],[.142,-.395]],
    [dark,dark,dark,dark,metal,metal,trim,trim,metal,metal]);
  // Through bolts hold the two bottom angles together above the seal.
  const spacing=(r-l-.32)/10;
  for(let i=0;i<=10;i++){
    const u=l+.16+i*spacing;
    gateStud(w,dark,u,.136,-.307,.017);
    gateStud(w,trim,u,.136,-.304,.011);
  }
  corniceMoulding(w.batch,w,[[l-.09,3.54],[r+.09,3.54]],
    [[0,-.045],[0,.21],[.25,.21],[.31,.24],[.39,-.045]],
    [dark,metal,trim,trim,metal]);
}

// One soft contact pass for the two sills and the parked leaves. The
// gradient sits above the existing apron and never participates in picking.
function gateShadows(parent,front,gate,gap,step,radius) {
  const positions=[],colors=[];
  function grid(cols,rows,vertex){
    for(let i=1;i<cols;i++)for(let j=1;j<rows;j++){
      vertex(i-1,j-1);vertex(i,j-1);vertex(i,j);
      vertex(i,j);vertex(i-1,j);vertex(i-1,j-1);
    }
  }
  function strip(w,l,r,d,reach,y,strength=1,alongDepth=false) {
    const fade=Math.min(.13,(r-l)*.25);
    const xs=[l-fade,l,l+fade,r-fade,r,r+fade];
    const rows=[[0,.83],[.12,.59],[.38,.25],[1,0]];
    function vertex(i,j){
      const [t,alpha]=rows[j];
      const at=d+reach*t;
      positions.push(...(alongDepth ? w.point(at,y,xs[i]) : w.point(xs[i],y,at)));
      colors.push(.009,.012,.018,i===0||i===xs.length-1 ? 0 : alpha*strength);
    }
    grid(xs.length,rows.length,vertex);
  }
  // Fade around all four edges of each shoe in its own sill frame.
  function footprint(w,u,back,frontEdge,half,y){
    const axis=[-1.8,-1,1,1.8];
    const vertex=(i,j)=>{
      const d=axis[j];
      const z=(back+frontEdge)/2+d*(frontEdge-back)/2;
      positions.push(...w.point(u+axis[i]*half,y,z));
      colors.push(.009,.012,.018,Math.max(Math.abs(axis[i]),Math.abs(d))>1 ? 0 : .78);
    };
    grid(axis.length,axis.length,vertex);
  }
  const x=front.length/2,s=step.length/2;
  // Split the shade at the step from the recessed concrete to the
  // tread plates. The narrow band under each rail fades before the jamb.
  strip(gate,x-gap,x+gap,-.17,.86,.067);
  for(const side of [-1,1]){
    const u=x+side*gap/2;
    strip(gate,u-gap/2+.06,u+gap/2-.06,-.196,.16,.067,.70);
  }
  footprint(gate,x,-.215,-.054,.075,.067);
  strip(gate,x-.071,x+.071,-.054,.19,.067,.64);
  strip(front,x-gap,x+gap,.10,.44,.070,.23);
  for(const side of [-1,1]){
    const center=x+side*(gap+1.5);
    const post=x+side*gap;
    footprint(gate,post,-.26,-.036,.08,.067);
    strip(gate,post-.08,post+.08,-.036,.23,.067,.74);
    strip(front,post-.063,post+.063,.10,.47,.070,.56);
    strip(front,center-1.5,center+1.5,.10,.50,.058);
    strip(front,center-1.5,center+1.5,.14,.115,.059,.68);
    // Wrap each bevel separately. The longer plate also has an exposed
    // edge where it continues past the centre seam.
    strip(front,Math.min(x,post),Math.max(x,post),plateEnd(side),.083,.057,.76);
    strip(front,.10,plateEnd(side),post-side*.006,side*.086,.057,.74,true);
    strip(front,.10,plateEnd(side)-.026,x+side*.006,side*.039,.070,.62,true);
  }
  strip(front,plateEnd(-1),plateEnd(1),x+.006,-.07,.057,.7,true);
  // Start both lobes at the rubber seal. Starting the broad shadow
  // halfway out on the sill leaves an artificial dark stripe there.
  strip(step,s-radius,s+radius,-.314,.135,.059,.84);
  strip(step,s-radius,s+radius,-.314,.83,.059);
  for(const side of [-1,1]){
    const jamb=s+side*radius;
    footprint(step,jamb,-.325,.098,.072,.059);
    strip(step,jamb-.072,jamb+.072,.098,.21,.059,.54);
    strip(step,-.32,.087,jamb-side*.072,-side*.23,.059,.84,true);
  }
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

// Lay horizontal boards between two jambs or two sloping roof edges.
// Breaks inside a course (e.g. the end of a rake) share the same plane.
function lapCourses(w,paint,lip,pitch,depth){
  const point=(x,y,d)=>w.point(typeof x==='number'?x:x(y),y,d);
  return (lo,hi,left,right)=>{
    for(let i=Math.floor(lo/pitch);i<Math.ceil(hi/pitch);i++){
      const h=Math.max(lo,i*pitch),t=Math.min(hi,(i+1)*pitch);
      if(t-h<.0001)continue;
      const offset=y=>depth-(depth-.006)*(y/pitch-i);
      const a=point(left,h,offset(h)),b=point(right,h,offset(h));
      const c=point(right,t,offset(t)),d=point(left,t,offset(t));
      if(Math.hypot(c[0]-d[0],c[2]-d[2])<.0001)w.batch.triangle(paint,a,b,c);
      else w.batch.quad(paint,a,b,c,d);
      if(h===i*pitch || (h===lo && typeof left==='number' && typeof right==='number'))
        w.batch.quad(lip,point(left,h,0),point(right,h,0),b,a);
    }
  };
}

const endRun=1.08;
function freightGable(batch,ground,w,gate,solid,parent,gap,endHeight){
  const half=w.length/2;
  const {eave,shoulder,monitorEave,ridge,halfMonitor}=pier17EndRoof;
  const boards=paintedBoards(w,solid,'#e7eff2',true), trim=solid('#aeb8b7'), shadow=solid('#515856');
  // NorCal 0496 shows the painted lap siding continuing through the
  // shoulders to the monitor. Cut each course at the roof slope instead
  // of overlapping a flat triangle with the rectangular wall below.
  const a=half-3, b=half+3, head=5.25;
  const pitch=.173;
  const span=lapCourses(w,boards,shadow,pitch,.023);
  const run=half-halfMonitor;
  const lower=y=>run*(y-eave)/(shoulder-eave);
  const upper=y=>half-halfMonitor*(ridge-y)/(ridge-monitorEave);
  span(.045,head,0,a);
  span(.045,head,b,w.length);
  span(head,endHeight,0,w.length);
  span(endHeight,shoulder,lower,y=>w.length-lower(y));
  span(shoulder,monitorEave,half-halfMonitor,half+halfMonitor);
  span(monitorEave,ridge,upper,y=>w.length-upper(y));

  // Preserve the bleached patches in the photograph. Shade the laps
  // under the rakes and against the projecting freight-door head.
  boards.emissive.set('#aebfcd');boards.emissiveIntensity=.57;
  boards.onBeforeCompile=shader=>{
    shader.uniforms.gableSize={value:new THREE.Vector4(half,halfMonitor,eave,shoulder)};
    shader.fragmentShader='uniform vec4 gableSize;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
        float y=vMapUv.y*13.9;
        float x=abs(vMapUv.x*2.-1.)*gableSize.x;
        float slope=(gableSize.x-x)/(gableSize.x-gableSize.y);
        float limit=x>gableSize.y ? max(${endHeight},mix(gableSize.z,gableSize.w,slope))
          : mix(${ridge},${monitorEave},x/gableSize.y);
        float course=y/${pitch};
        float fade=1.-smoothstep(.12,1.,fwidth(course));
        float lap=smoothstep(.0,.16,fract(course));
        float plank=fract(sin(floor(course)*31.7)*157.43);
        float edge=smoothstep(.28,.86,limit-y)*smoothstep(.04,.68,y);
        float hood=(1.-smoothstep(4.85,5.21,x))*smoothstep(4.21,5.26,y)
                  *(1.-smoothstep(5.26,5.88,y));
        outgoingLight=mix(outgoingLight,vec3(.19,.31,.46),.19);
        outgoingLight*=mix(1.,.51+.40*lap+.19*plank,fade)
                      *mix(.48,1.,edge)*(1.-.68*hood);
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
  // Recess the metal visually under the projecting stiles and waist rail.
  gateFinish(kick,w,gap,`
    vec2 skin=vec2(abs(gatePos.x)-gateHalf,gatePos.y);
    float margin=min(min(skin.x-.118,2.882-skin.x),min(skin.y-.244,1.431-skin.y));
    // Two lapped courses in the bay-end photograph. Pick up the sky
    // across the face and shade under the folded edge of the upper sheet.
    float lap=1.-smoothstep(.0,.068,abs(skin.y-1.062));
    float fleck=texture2D(map,vMapUv*3.7).r;
    outgoingLight+=vec3(.065,.088,.12)*fleck*smoothstep(.15,1.42,skin.y);
    outgoingLight*=mix(.36,1.,smoothstep(.0,.103,margin))*(1.-.58*lap);
  `);
  // The hood shades the upper part of both parked leaves in the bay
  // photograph. Match its bottom edge across the rails and vertical boards.
  for(const wood of [leaf,inset])gateFinish(wood,w,gap,`
    float u=abs(gatePos.x)-gateHalf;
    float h=gatePos.y;
    float bay=min(min(u,3.-u),min(abs(u-1.),abs(u-2.)));
    float rim=min(bay-.06,min(abs(h-3.31),abs(h-1.55))-.075);
    float inset=1.-smoothstep(.105,.15,gatePos.z);
    float shade=mix(1.,smoothstep(-.01,.105,rim),inset);
    outgoingLight+=vec3(.052,.086,.127)*smoothstep(.11,1.84,h);
    outgoingLight*=mix(.46,1.,shade)*mix(.51,1.,smoothstep(.055,.28,h));
    outgoingLight*=mix(vec3(.32,.39,.51),vec3(1.),1.-smoothstep(4.30,4.66,h));
  `);
  const rust=solid('#9b6950'), iron=solid('#414a4b'), dark=solid('#212928');
  w.box(dark,a,b,.055,head,-1.25,-1.20);
  w.box(shadow,a-.02,a+.05,.06,head,-1.22,.02);
  w.box(shadow,b-.05,b+.02,.06,head,-1.22,.02);
  w.box(shadow,a,b,head-.09,head,-1.22,.02);
  // Put the sill joint under the bottom tube and the recessed posts.
  w.box(dark,a,b,-.015,.065,-1.23,-.32);
  w.box(shadow,a,b,-.015,.065,-.32,.10);
  // The bay photograph shows the historic leaves drawn apart. A paired
  // metal gate closes the lower part of the dark opening between them.
  freightGate(gate,solid,half,gap,trim,iron,dark);
  landingPlates(w,ground,solid,half,gap,trim,iron,dark);
  for(const [l,r] of [[a-gap,half-gap],[half+gap,b+gap]]) {
    w.box(inset,l,r,.09,head-.055,.025,.105);
    for(const x of [l+.065,l+(r-l)/3,l+(r-l)*2/3,r-.065])
      w.box(leaf,x-.060,x+.060,1.53,head-.055,.106,.162);
    for(const y of [.13,1.55,3.31,head-.14])
      w.box(leaf,l,r,y-.075,y+.075,.106,.17);
    // Broad lower kick panels with a narrow steel perimeter. Keep the
    // straps within the existing thickness of the timber waist rail.
    w.box(kick,l+.05,r-.05,.20,1.48,.105,.13);
    // Fold the overlap out and back over the lower sheet, remaining
    // inside the original rails. Pitch and seam height estimated by eye.
    corniceMoulding(batch,w,[[l+.119,1.07],[r-.119,1.07]],
      [[0,.128],[0,.144],[.009,.151],[.043,.151],[.054,.14],[.054,.128]],
      [iron,shadow,trim,leaf,trim,iron]);
    for(const y of [.225,1.45])w.box(trim,l+.119,r-.119,y-.019,y+.019,.13,.149);
    for(let i=0;i<8;i++){
      const u=l+.22+i*(r-l-.44)/7;
      for(const y of [.225,1.096,1.45])gateStud(w,iron,u,y,y===1.096 ? .151 : .149);
    }
    for(const x of [l+.07,r-.07]){
      w.box(trim,x-.048,x+.048,.21,1.48,.13,.161);
      for(const y of [.34,.75,1.16,1.55,3.31]){
        const depth=y<1.48 ? .161 : .17;
        gateStud(w,iron,x,y,depth,.021);
      }
    }
  }
  // A sloping sheet and recessed runner tie the sliding leaves to
  // the wall. Projection and the rake section are estimated in metres.
  const hoodL=a-gap-.31,hoodR=b+gap+.31;
  const blue=solid('#445e77'),cap=solid('#c4c9c7');
  // The folded lip is wider than the wall thickness at the two
  // level returns. Close the back and end of each short upstand.
  for(const [x,dx] of [[0,endRun],[w.length,-endRun]]){
    batch.triangle(trim,w.point(x,eave,-.22),w.point(x,endHeight,-.22),w.point(x+dx,endHeight,-.22));
    batch.quad(blue,w.point(x,eave,-.22),w.point(x,endHeight,-.22),
      w.point(x,endHeight,.02),w.point(x,eave,.02));
  }
  blue.emissive.set('#293e50');
  corniceMoulding(batch,w,[[hoodL,head],[hoodR,head]],
    [[0,-.04],[0,.49],[-.06,.49],[-.06,.72],[.13,.72],[.18,.76],[.49,.02],[.49,-.04]],
    [iron,iron,shadow,rust,trim,cap,trim,iron]);
  w.box(trim,0,.17,.06,eave,-.20,.09);
  w.box(trim,w.length-.17,w.length,.06,eave,-.20,.09);
  // Wrap the four pitches with the broad blue fascia and standing
  // cap. The vertical cheeks connect the lower roof to the lantern.
  const rake=path=>corniceMoulding(batch,w,path,
    [[-.37,-.05],[-.37,.15],[-.11,.15],[-.11,.22],[.014,.22],
      [.014,.25],[.106,.25],[.106,-.31],[-.045,-.31],[-.045,-.05]],
    [shadow,blue,iron,blue,iron,rust,cap,trim,shadow,shadow]);
  const lMonitor=half-halfMonitor,rMonitor=half+halfMonitor;
  rake([[0,endHeight],[endRun,endHeight],[lMonitor,shoulder]]);
  rake([[lMonitor,monitorEave],[half,ridge],[rMonitor,monitorEave]]);
  rake([[rMonitor,shoulder],[w.length-endRun,endHeight],[w.length,endHeight]]);
  for(const x of [lMonitor,rMonitor]){
    w.box(blue,x-.135,x+.135,shoulder-.34,monitorEave+.03,-.13,.15);
    w.box(iron,x-.08,x+.08,shoulder+.04,monitorEave+.08,.15,.21);
  }
  const signWidth=11.55, lo=6.02, hi=8.20;
  const l=half-signWidth/2, r=half+signWidth/2;
  w.box(blue,l,r,lo,hi,.016,.17);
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

// NorCal Aerial Vision 0496/0500. The lagoon parapet hides the falling
// membrane. Lap pitch, reveal depths and opening sizes are photo estimates.
export const wingCap=8.22;
// East elevation and 0496 show a shallow fall across the glass bay.
// The coping stays above the membrane (8.02 to 7.12 m) at both ends.
const linkCap=7.46;

// Wrap the same painted laps around the corner. Model the lower lip and
// underside so the relief holds up looking along the wall at walking height.
export function wingSiding(w,solid,{start=wingCap,end=start,shaded=false}={}) {
  const pitch=.17,fall=(start-end)/w.length;
  const paint=paintedBoards(w,solid,shaded?'#83a6b8':'#edf2f3');
  paint.emissive.set(shaded?'#658da4':'#c1cbd1');
  paint.emissiveIntensity=shaded ? .53 : .65;
  paint.map.offset.x=-(w.tx*w.origin[0]+w.tz*w.origin[1])*paint.map.repeat.x;
  paint.onBeforeCompile=shader=>{
    shader.uniforms.roofLine={value:new THREE.Vector4(start,fall,w.length,shaded?1:0)};
    shader.fragmentShader='uniform vec4 roofLine;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 p=vMapUv/vec2(${paint.map.repeat.x},${paint.map.repeat.y});
      float wash=texture2D(map,vMapUv*vec2(2.7,.19)).r;
      float board=p.y/${pitch};
      float tone=fract(sin(floor(board)*41.3)*347.1);
      float lap=1.-smoothstep(.01,.20,fract(board));
      float resolved=1.-smoothstep(.16,1.,fwidth(board));
      // Break up the long laps without projecting a second set
      // of board joints down the wall. Soften at distance.
      float grain=texture2D(map,vMapUv*vec2(1.13,1.47)+vec2(tone,.0)).g;
      float top=roofLine.x-p.x*roofLine.y;
      float edge=smoothstep(.08,.60,top-p.y)*smoothstep(.05,.56,p.y);
      float corner=roofLine.w*(1.-smoothstep(0.,1.05,roofLine.z-p.x));
      float weather=mix(.75,1.13,smoothstep(.46,.93,wash));
      float base=mix(.66,1.,smoothstep(.68,2.65,p.y));
      outgoingLight*=mix(.48,1.,edge)*weather*base
        *(1.-.45*corner)*(1.+resolved*(.21*(tone-.5)+.31*(grain-.78)-.36*lap));
      #include <opaque_fragment>
    `);
  };
  const span=lapCourses(w,paint,paint,pitch,.029);
  return (l,r,lo,hi)=>{
    const knee=start-fall*r;
    span(lo,Math.min(hi,knee),l,r);
    if(fall>0 && hi>knee)
      span(Math.max(lo,knee),Math.min(hi,start-fall*l),l,y=>(start-y)/fall);
  };
}

function glassBay(batch,w,solid) {
  const siding=wingSiding(w,solid,{end:linkCap,shaded:true}), cement=solid('#929a9d');
  const flashing=solid('#89918c'),frame=solid('#434b48'),jamb=solid('#8e938a');
  const left=3.04,right=10.86,sill=.08,head=4.59;
  // The parapet returns at the lower end above the rolling shutter.
  const cap=wingCap;
  const roof=x=>8.02-.90*x/w.length;
  const door=11.43, stop=12.49;
  // The darker concrete stem wraps below the painted laps at the
  // apron. Its exposed height and colour are estimated from 0496.
  cement.map=surfaceMap(new URL('./textures/ferry-promenade-concrete.webp',import.meta.url).href);
  cement.map.repeat.set(.31,.42);
  cement.userData={wallTiling:true,wallBasis:[w.tx,w.tz]};
  siding(0,left,.79,cap);
  siding(left,right,head,cap);
  siding(right,door,.79,cap);
  siding(door,stop,2.24,cap);
  siding(stop,w.length,.79,cap);
  cement.emissive.set('#35434e');
  for(const [a,b] of [[0,left],[right,door],[stop,w.length]]){
    w.box(cement,a,b,.045,.79,-.22,.01);
    w.box(flashing,a,b,.78,.825,-.01,.048);
  }
  for(const [a,b] of [[left-.056,left+.035],[right-.035,right+.056]])
    w.box(jamb,a,b,.065,head+.04,-.40,.048);
  w.box(flashing,left-.07,right+.07,head-.03,head+.08,-.40,.055);
  w.box(cement,left,right,.035,.08,-.39,.02);
  batch.quad(flashing,w.point(0,roof(0)-.05,-.15),w.point(w.length,roof(w.length)-.05,-.15),
    w.point(w.length,linkCap,-.15),w.point(0,cap,-.15));
  corniceMoulding(batch,w,[[0,cap],[w.length,linkCap]],
    [[-.19,-.03],[-.19,.09],[-.04,.09],[-.04,.14],[.05,.14],[.05,-.22],[-.19,-.22]],
    [frame,jamb,frame,flashing,jamb,flashing,frame]);
  for(const [x,h] of [[.07,cap],[w.length-.07,linkCap]])
    w.box(jamb,x-.068,x+.068,.06,h,-.12,.055);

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
  // The upper lights in the oblique pick up the bright lagoon on
  // the right and the darker interior structure on the left. Set the
  // borrowed light behind the door so it moves in parallax on foot.
  const bounce=solid('#315154');
  bounce.emissive.set('#387577');
  w.box(bounce,left+2.16,right-.15,1.16,head-.38,-3.65,-3.61);
  for(const y of [1.56,2.65,3.63])w.box(lining,left,right,y,y+.11,-3.60,-3.48);
  for(const x of [left+2.18,left+4.46,right-.81]){
    w.box(lining,x-.09,x+.09,sill,head,-3.58,-3.32);
    w.box(lining,x-.07,x+.07,head-.42,head,-3.4,-.57);
  }
  w.box(lining,left,right,head-.28,head,-1.08,-.74);
  const probe=new RoomReflectionProbe(new URL('./textures/pier-17-bay-door-reflection.webp',import.meta.url).href,{
    origin:xy([-614.97,255.85]),axis:[1,0],min:[-70,-2.2,-70],max:[70,32,70],capture:[0,2.35,0],
  });
  const pane=solid('#092f36',.21);
  pane.emissive.set('#10302c');
  pane.transparent=true; pane.opacity=.66; pane.depthWrite=false;
  probe.apply(pane,{strength:.43,blur:.11,normalWeight:.16});
  // Six separately framed bands across the opening in the east elevation.
  // Recess the glass in the rails. Slight changes of tilt break the single
  // broad reflection into the sky and water bands visible from the apron.
  const rowHeight=(head-sill)/6;
  // The top two lights are recessed in shade beneath the folded head.
  const reflection=pane.onBeforeCompile;
  pane.customProgramCacheKey=()=>'pier17-sectional-glass';
  pane.onBeforeCompile=shader=>{
    reflection(shader);
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float h=(vRoomWorld.y-${sill})/${rowHeight};
      float shade=smoothstep(.0,.085,fract(h))*(1.-smoothstep(.79,1.,fract(h)));
      float sky=smoothstep(0.,.7,h)*(1.-smoothstep(4.4,6.,h));
      outgoingLight*=vec3(.41,.86,.75)*(.40+.60*shade)*(.40+.60*sky);
      #include <opaque_fragment>
    `);
  };
  for(let i=0;i<6;i++){
    const y=sill+i*rowHeight,d=i%2?-.338:-.356;
    batch.quad(pane,w.point(left+.03,y,d),w.point(right-.03,y,d),
      w.point(right-.03,y+rowHeight,-.354),w.point(left+.03,y+rowHeight,-.354));
  }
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

export function buildPier17BayEnd(batch,ground,wall,solid,parent) {
  const [a,b,c,d]=pier17EndCorners.map(xy);
  glassBay(batch,wall(a,b),solid);
  // The inset return has a separate olive rolling shutter facing south.
  const step=wall(b,c), mid=step.length/2, radius=1.90;
  // Both parapets meet above the membrane at the level foot of the rake.
  const front=wall(c,d),gap=1.57;
  const {eave,shoulder,halfMonitor}=pier17EndRoof;
  const endHeight=eave+endRun*(shoulder-eave)/(front.length/2-halfMonitor);
  const side=wingSiding(step,solid,{start:linkCap,end:endHeight});
  const metal=solid('#535a53'),trim=solid('#97a09c');
  side(0,mid-radius,.045,linkCap);
  side(mid+radius,step.length,.045,linkCap);
  side(mid-radius,mid+radius,3.60,linkCap);
  batch.quad(metal,step.point(0,7.07,-.14),step.point(step.length,6.70,-.14),
    step.point(step.length,endHeight,-.14),step.point(0,linkCap,-.14));
  corniceMoulding(batch,step,[[0,linkCap],[step.length,endHeight]],
    [[-.16,-.03],[-.16,.08],[-.03,.08],[-.03,.13],[.05,.13],[.05,-.20],[-.16,-.20]],
    [metal,trim,metal,metal,metal,metal,metal]);
  returnShutter(step,solid,mid-radius,mid+radius,metal,trim,solid('#212928'));
  pier17RidgeFrame(batch,front,solid('#3d464f'),metal);
  // The walking boundary follows the surveyed wall, not the recess.
  // Set the entire gate back another 15 cm to clear a 26 cm walker
  // at the bolt. The plates stay on the apron in the front wall frame.
  const gatePoint=u=>{
    const [x,,z]=front.point(u,0,-.15);
    return [x,z];
  };
  const gate=wall(gatePoint(0),gatePoint(front.length));
  freightGable(batch,ground,front,gate,solid,parent,gap,endHeight);
  gateShadows(parent,front,gate,gap,step,radius);
}
