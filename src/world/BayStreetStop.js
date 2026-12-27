// Local metres parallel to the Pier 35 facade, with depth increasing towards Bay Street.
// OSM crossing 196831125, platforms 556413477/472, boarding pads 675498905/904.
// The March 2026 street-level photograph fixes the seaward shelter elevation.
import * as THREE from 'three';
import {allowFootprint} from './WalkableFootprint.js';
import {GroundSunMask} from './GroundSunMask.js';
import {beam,turned} from './WaterfrontFixtures.js';
import {facadeLettering} from './FacadeLettering.js';

const stops=[
  {end:34.15,north:11.67,pad:.70,depth:25.15,rear:-1.33,edge:2.22,sign:1,centre:18.1,junction:41.14},
  {end:32.97,north:-.30,pad:-10.86,depth:35.74,rear:-1.98,edge:1.52,sign:-1,centre:24.0,junction:39.72},
];
const crossAt=d=>44.19-(d-3.63)*.1467;
const crossing=[[crossAt(3.6)-1.9,3.6],[crossAt(3.6)+1.9,3.6],
  [crossAt(46.71)+1.9,46.71],[crossAt(46.71)-1.9,46.71]];
const floor=.129,road=-.080,raised=road+.864;
const zone={id:'bay-street-stop',name:'The Embarcadero & Bay · F Market & Wharves'};

export function bayStopZone(s,d){
  if(Math.abs(s-crossAt(d))<2.1 && d>=7 && d<=43)return zone;
  return stops.some(t=>s>=t.pad-2.8 && s<t.junction && (d-depthAt(t,s))*t.sign>t.rear-.12 && (d-depthAt(t,s))*t.sign<t.edge+.12)?zone:null;
}

function depthAt(t,s){return t.depth-(s-t.north)*.015;}
function strip(t,a,b,half){
  return [[a,depthAt(t,a)-half],[b,depthAt(t,b)-half],[b,depthAt(t,b)+half],[a,depthAt(t,a)+half]];
}
// Offsets are relative to the shelter line, positive towards the tracks.
function band(t,a,b,lo,hi){
  const corner=(s,offset)=>[s,depthAt(t,s)+offset*t.sign];
  return [corner(a,lo),corner(b,lo),corner(b,hi),corner(a,hi)];
}
function outlines(t){
  return {
    approach:strip(t,t.end-.4,t.junction+1,.84),
    platform:band(t,t.north,t.end,t.rear,t.edge),
    ramp:strip(t,t.pad-.22,t.north+.42,1.10),
    pad:strip(t,t.pad-2.64,t.pad+.14,1.27),
  };
}
function fixtureLines(t){
  const d=depthAt(t,t.centre)+.14*t.sign,lines=[];
  // Each shelter has an open centre, end screens and a double seat on one side.
  for(const x of [-1.93,1.93])lines.push([[t.centre+x,d-.80],[t.centre+x,d+.80],'Shelter end']);
  lines.push([[t.centre+.38*t.sign,d-.32*t.sign],[t.centre+1.5*t.sign,d+.14*t.sign],'Shelter seats']);
  for(const [a,b,offset,name] of [[t.north+.18,t.end-.35,t.rear+.15,'Island rail'],
    [t.pad-2.48,t.north-.15,-1.03,'Boarding ramp rail']]){
    lines.push([[a,depthAt(t,a)+offset*t.sign],[b,depthAt(t,b)+offset*t.sign],name]);
  }
  return lines;
}
export function allowBayStop(point,extend,colliders){
  const allow=ring=>allowFootprint(ring.map(([s,d])=>point(s,d)),extend,.10,.19);
  allow(crossing);
  for(const stop of stops){
    Object.values(outlines(stop)).forEach(allow);
    for(const [a,b,name] of fixtureLines(stop)){
      const A=point(...a),B=point(...b),n=Math.ceil(Math.hypot(B[0]-A[0],B[1]-A[1])/.62);
      const at=t=>A.map((v,i)=>v+(B[i]-v)*t);
      for(let j=0;j<n;j++){
        const [x,z]=at(j/n),[u,v]=at((j+1)/n),pad=name==='Shelter seats'?.21:.055;
        colliders.push({name,minX:Math.min(x,u)-pad,maxX:Math.max(x,u)+pad,minZ:Math.min(z,v)-pad,maxZ:Math.max(z,v)+pad});
      }
    }
  }
}

// The March 2026 Bay Street photograph fixes the silhouette of the two-seat unit.
// Slat pitch, folded edges and base plates are estimated in metres.
function shelterSeats(batch,w,metal,seat,floor){
  const point=(u,h,d)=>w.point(u,floor+h,d);
  w.box(metal,.39,1.50,floor+.30,floor+.36,-.24,-.14);
  const rail=[[.90,-.402],[.51,-.314],[.463,-.287],[.439,-.23],[.454,.082],[.44,.11],[.408,.112]];
  for(const u of [.66,1.23]){
    w.box(metal,u-.084,u+.084,floor,floor+.019,-.24,-.09);
    w.box(metal,u-.032,u+.032,floor+.019,floor+.34,-.21,-.125);
    w.box(metal,u-.029,u+.029,floor+.34,floor+.42,-.31,.075);
    for(const side of [-1,1]){
      // Each side rail turns under the backrest and over the front lip.
      const edge=u+side*.223;
      for(let i=1;i<rail.length;i++){
        const [h,d]=rail[i-1],[k,e]=rail[i];
        batch.quad(seat,point(edge-.027,h,d),point(edge+.027,h,d),point(edge+.027,k,e),point(edge-.027,k,e));
        batch.quad(seat,point(edge+side*.027,h,d),point(edge+side*.027,k,e),point(edge+side*.027,k-.017,e-.009),point(edge+side*.027,h-.017,d-.009));
      }
    }
    for(let i=0;i<5;i++){
      const h=.534+i*.075,d=-.315-(h-.51)*.23;
      batch.quad(seat,point(u-.20,h,d),point(u+.20,h,d),point(u+.20,h+.064,d-.015),point(u-.20,h+.064,d-.015));
      batch.quad(metal,point(u-.20,h,d),point(u+.20,h,d),point(u+.20,h-.005,d-.013),point(u-.20,h-.005,d-.013));
    }
    for(let i=0;i<4;i++){
      const d=-.256+i*.086,h=.438+(d+.23)*.052;
      batch.quad(seat,point(u-.20,h,d),point(u+.20,h,d),point(u+.20,h+.004,d+.079),point(u-.20,h+.004,d+.079));
    }
  }
  const arm=[[.34,-.245],[.61,-.245],[.64,-.217],[.64,.002],[.61,.034],[.345,.034]];
  for(let i=1;i<arm.length;i++)beam(batch,metal,point(.945,...arm[i-1]),point(.945,...arm[i]),.04);
}

// Shared vaulted streetcar stop. The caller supplies the platform datum
// and any site-specific treatment of the glazing and fascia.
export function islandShelter(batch,w,{metal,roof,seat,glass,frame,display},floor){
  const point=(u,y,d)=>w.point(u,floor+y,d);
  const top=u=>3.18-.071*u*u;
  const ribs=[-3.08,-1.93,-.97,0,.97,1.93,3.08];
  // The glazing projects beyond two deep arched edge beams. Narrow transverse
  // members sit under the sheet, with exposed clips at the leading edge.
  for(let i=1;i<ribs.length;i++){
    const a=ribs[i-1],b=ribs[i];
    batch.quad(roof,point(a,top(a),-1.04),point(b,top(b),-1.04),point(b,top(b),1.04),point(a,top(a),1.04));
    for(const side of [-1,1]){
      const d=.92*side,e=.875*side;
      batch.quad(metal,point(a,top(a)-.016,d),point(b,top(b)-.016,d),point(b,top(b)-.144,d),point(a,top(a)-.144,d));
      batch.quad(frame,point(a,top(a)-.144,d),point(b,top(b)-.144,d),point(b,top(b)-.144,e),point(a,top(a)-.144,e));
      beam(batch,metal,point(a,top(a),1.04*side),point(b,top(b),1.04*side),.024);
    }
  }
  for(const u of ribs){
    const h=top(u);
    beam(batch,frame,point(u,h-.045,-1.04),point(u,h-.045,1.04),.066);
    for(const d of [-1,1])w.box(metal,u-.031,u+.031,floor+h+.002,floor+h+.012,d-.042,d+.042);
  }
  for(const u of [-1.93,1.93]){
    for(const d of [-.8,.8]){
      const [x,,z]=point(u,0,d);
      turned(batch,metal,x,z,[[floor,.087],[floor+.036,.087],[floor+.044,.081],
        [floor+2.11,.081],[floor+2.115,.074],[floor+top(u)-.079,.074]],16);
      w.box(frame,u-.065,u+.065,floor+top(u)-.13,floor+top(u)-.041,d-.113,d+.113);
    }
    batch.quad(glass,point(u,.16,-.76),point(u,.16,.76),point(u,2.1,.76),point(u,2.1,-.76));
    for(const h of [2.12,2.32])beam(batch,metal,point(u,h,-.8),point(u,h,.8),.051);
    // One end carries a full-height display. On the other end the
    // narrow upright leaves the roadway visible through the glazing.
    if(!display)continue;
    if(u<0){
      w.box(metal,u-.045,u+.045,floor+.10,floor+2.115,-.735,.735);
      w.box(frame,u-.049,u+.049,floor+.24,floor+2.04,-.69,.69);
    }else{
      w.box(metal,u-.07,u+.07,floor+.02,floor+1.48,.13,.44);
    }
  }
  w.box(frame,-1.90,1.90,floor+2.13,floor+2.36,-.845,-.69);
  for(const u of [-1.78,0,1.78]){
    beam(batch,metal,point(u,2.36,-.765),point(u,top(u)-.11,-.765),.041);
  }
  for(const side of [-1,1]){
    beam(batch,frame,point(0,2.36,-.765),point(side*.99,top(.99)-.11,-.765),.032);
    beam(batch,frame,point(side*1.06,2.36,-.765),point(side*1.91,top(1.91)-.12,-.765),.032);
    beam(batch,metal,point(side*1.06,2.36,-.765),point(side*1.06,top(1.06)-.11,-.765),.038);
  }
  shelterSeats(batch,w,metal,seat,floor);
}

// Bake the two fixed shelters into one small ground mask. The same triangles
// that form the canopy, seats and screens determine their shadows. Projection
// and glass transmission are estimated from the March street-level photo.
function shelterSun(batch,point,{glass,roof,metal,seat,frame}){
  const origin=point(12,18);
  const axis=(s,d)=>point(s,d).map((v,i)=>v-origin[i]);
  const layers=[[glass,'#353535'],[roof,'#c8c8c8'],[frame,'#ffffff'],[seat,'#fcfcfc'],[metal,'#ffffff']]
    .map(([material,ink])=>[batch.parts.get(material)??[],ink]);
  return GroundSunMask.fromTriangles(layers,{
    origin,axisU:axis(13,18),axisV:axis(12,19),size:[16,22],
    throwPerMetre:[-.33,-1.1],referenceHeight:floor,shade:[.22,.26,.33],
  });
}

function deckFinish(batch,ground,t,point,slabs,joint,yellow,cover){
  const layer=(material,ring,h)=>batch.floor(material,ring.map(p=>point(...p)),h);
  // Anchor one joint between the two photographed stencils. Leave the paint
  // broken at each sawcut and the utility frames flush with the walking deck.
  const pitch=2.12,anchor=t.centre+.02*t.sign,cuts=[t.north];
  for(let s=anchor+Math.ceil((t.north-anchor)/pitch)*pitch;s<t.end;s+=pitch)cuts.push(s);
  cuts.push(t.end);
  for(let i=1;i<cuts.length;i++){
    const a=cuts[i-1],b=cuts[i];
    ground.floor(slabs[(i*7+Math.floor(i/3))%slabs.length],band(t,a,b,t.rear,t.edge).map(p=>point(...p)),floor);
    if(i>1){
      layer(joint,band(t,a-.009,a+.009,t.rear,t.edge),floor+.002);
      const lip=s=>point(s,depthAt(t,s)+(t.edge+.002)*t.sign);
      const [x,z]=lip(a-.008),[u,v]=lip(a+.008);
      batch.quad(joint,[x,road,z],[u,road,v],[u,floor,v],[x,floor,z]);
    }
    if(b-a>.05)layer(yellow,band(t,a+.015,b-.015,t.edge-.245,t.edge-.095),floor+.004);
  }
  for(const [u,offset,w,h] of [[.65,1.17,.48,.34],[.06,.22,.34,.31],[2.95,.89,.57,.37]]){
    const s=t.centre+u*t.sign;
    layer(joint,band(t,s-w/2,s+w/2,offset-h/2,offset+h/2),floor+.003);
    layer(cover,band(t,s-w/2+.016,s+w/2-.016,offset-h/2+.016,offset+h/2-.016),floor+.005);
    for(const side of [-1,1]){
      const latch=s+side*(w/2-.047);
      layer(joint,band(t,latch-.014,latch+.014,offset-.008,offset+.008),floor+.007);
    }
  }
}

export function buildBayStop(batch,ground,wall,point,coordinates,parent,solid,materials){
  const {concrete,roads,trim,paving}=materials;
  const grain=new THREE.TextureLoader().load(new URL('./textures/transit-concrete.webp',import.meta.url).href);
  grain.colorSpace=THREE.SRGBColorSpace;grain.wrapS=grain.wrapT=THREE.RepeatWrapping;
  grain.repeat.setScalar(1/1.6);grain.anisotropy=8;
  const surface=color=>{
    const mat=solid(color,.94);mat.map=grain;mat.userData.groundTiling=true;return mat;
  };
  const slabs=['#e4dacf','#d3c5b8','#e0d4c7','#cbbfb2'].map(surface);
  const curb=solid('#ede9df'),joint=solid('#6b655f'),cover=surface('#d2ccc2');
  const metal=solid('#b9bdba',.48),shelterFrame=solid('#817f71',.57),seat=solid('#c4c2ae',.50),yellow=surface('#ffe37a'),rail=solid('#557779');
  const brushed=new THREE.TextureLoader().load(new URL('./textures/bay-stop-aluminium.webp',import.meta.url).href);
  brushed.colorSpace=THREE.SRGBColorSpace;brushed.wrapS=brushed.wrapT=THREE.RepeatWrapping;
  brushed.repeat.set(.95,1.2);metal.map=brushed;metal.userData.wallTiling=true;
  const print=new THREE.TextureLoader().load(new URL('./textures/bay-stop-display.webp',import.meta.url).href);
  print.colorSpace=THREE.SRGBColorSpace;print.anisotropy=4;
  const display=new THREE.MeshStandardMaterial({map:print,roughness:.65});
  const edgeAxis=point(1,0),origin=point(0,0);
  curb.map=new THREE.TextureLoader().load(new URL('./textures/transit-curb.webp',import.meta.url).href);
  curb.map.colorSpace=THREE.SRGBColorSpace;curb.map.wrapS=THREE.RepeatWrapping;
  curb.map.repeat.set(1/1.5,1/(floor-road));curb.map.offset.y=-road/(floor-road);
  curb.map.anisotropy=8;curb.userData.wallTiling=true;
  curb.userData.wallBasis=edgeAxis.map((v,i)=>v-origin[i]);
  const roof=new THREE.MeshStandardMaterial({color:'#c1d0c5',roughness:.52,emissive:'#b0bfb2',
    emissiveIntensity:.61,transparent:true,opacity:.90,depthWrite:false,side:THREE.DoubleSide});
  roof.name='Bay Street shelter glazing';
  const glass=new THREE.MeshBasicMaterial({color:'#bcc5bb',transparent:true,opacity:.31,depthWrite:false,side:THREE.DoubleSide});
  const draw=(polygon,h,mat)=>ground.floor(mat,polygon.map(p=>point(...p)),h);
  // Share the adjoining asphalt finish and shelter shadow across the stripes.
  const asphalt=roads.clone();
  draw(crossing,road,asphalt);
  // The aprons meet the raised sidewalk at its lip and fall to road level
  // over the first metre of each marked crossing, leaving the gutter continuous.
  for(const [lip,run] of [[7.10,1.18],[42.05,-1.18]]){
    const toe=lip+run;
    const polygon=[[crossAt(lip)-1.88,lip],[crossAt(lip)+1.88,lip],[crossAt(toe)+1.88,toe],[crossAt(toe)-1.88,toe]];
    draw(polygon,(x,z)=>{
      const d=coordinates(x,z)[1];
      return THREE.MathUtils.lerp(.061,road+.003,THREE.MathUtils.clamp((d-lip)/run,0,1));
    },concrete);
  }
  // Keep markings off the two track beds, letting the rails run across the crossing.
  for(const [near,far] of [[7.6,24],[35.3,43.3]]){
    for(let d=near;d<far;d+=1.23){
      const a=crossAt(d),b=crossAt(d+.44);
      draw([[a-1.79,d],[a+1.79,d],[b+1.79,d+.44],[b-1.79,d+.44]],road+.012,trim);
    }
  }
  for(const t of stops){
    const {platform,approach,ramp,pad}=outlines(t);
    const climb=s=>THREE.MathUtils.lerp(floor,raised,THREE.MathUtils.clamp((t.north-s)/(t.north-t.pad),0,1));
    for(const [poly,height] of [[platform,()=>floor],[ramp,climb],[pad,()=>raised],
      [approach,s=>THREE.MathUtils.lerp(floor,road,(THREE.MathUtils.clamp(s,t.end,t.junction)-t.end)/(t.junction-t.end))]]){
      if(poly===platform){
        deckFinish(batch,ground,t,point,slabs,joint,yellow,cover);
      }else draw(poly,(x,z)=>height(coordinates(x,z)[0]),slabs[0]);
      for(let j=0;j<4;j++){
        const a=poly[j],b=poly[(j+1)%4],A=point(...a),B=point(...b);
        batch.quad(poly===platform?curb:concrete,[A[0],road,A[1]],[B[0],road,B[1]],[B[0],height(b[0]),B[1]],[A[0],height(a[0]),A[1]]);
      }
    }
    batch.floor(yellow,band(t,t.pad-2.58,t.pad,1.075,1.185).map(p=>point(...p)),raised+.004);
    const frame=wall(point(t.centre,depthAt(t,t.centre)+.14*t.sign),point(t.centre+t.sign,depthAt(t,t.centre+t.sign)+.14*t.sign));
    islandShelter(batch,frame,{metal,roof,seat,glass,frame:shelterFrame,display},floor);
    const poster=new THREE.Mesh(new THREE.PlaneGeometry(1.32,1.74),display);
    poster.position.fromArray(frame.point(-1.93+.052,floor+1.14,0));
    poster.rotation.y=Math.atan2(frame.tx,frame.tz);
    parent.add(poster);
    facadeLettering(parent,frame,'BAY & THE EMBARCADERO',0,floor+2.245,-.685,1.87,.124,'#d3cbb5','Georgia',{weight:500});
    for(const [x,text] of [[-1.32,'STAY BEHIND YELLOW LINE'],[1.02,'USE X-WALK TO CROSS STREET']]){
      const stopMark=facadeLettering(parent,frame,text,x,floor+.009,t.edge-.31,x<0?1.16:1.42,.13,'#37362c','Arial');
      stopMark.rotateX(-Math.PI/2);stopMark.rotateZ(Math.PI);
    }
    for(const [a,b,name] of fixtureLines(t).filter(line=>line[2].endsWith('rail'))){
      const n=Math.ceil((b[0]-a[0])/2.6);
      const peg=(f,h)=>{
        const s=a[0]+(b[0]-a[0])*f,d=a[1]+(b[1]-a[1])*f,[x,z]=point(s,d);
        return [x,(name==='Island rail'?floor:climb(s))+h,z];
      };
      for(let j=0;j<=n;j++){
        beam(batch,rail,peg(j/n,0),peg(j/n,1.01),.054);
        if(j<n)for(const h of [.54,1.01])beam(batch,rail,peg(j/n,h),peg((j+1)/n,h),.048);
      }
    }
  }
  const mask=shelterSun(batch,point,{glass,roof,metal,seat,frame:shelterFrame});
  const receive=mat=>mask.apply(mat,new THREE.Vector3(1,0,0));
  for(const mat of [...slabs,cover,curb,yellow,joint])receive(mat);
  return {road:receive(asphalt),median:receive(paving.clone())};
}
