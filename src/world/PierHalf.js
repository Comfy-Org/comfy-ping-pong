// Pier 1½, in local metres from the Pier 1 doorway. © OpenStreetMap contributors:
// wharf 281428976, float 224658487, promenade 281255140, passage 1178140751.
// Above-deck heights are estimated from the March 2019 Tideline photograph and
// Cass Calder Smith's La Mar plan and waterside elevations.
import { patioDoor } from './LaMarDining.js';
import { allowLaMar, buildLaMar, laMarEntry, breezewayFront, laMarFront, laMarZone } from './LaMar.js';
import { pierPoint as xy, pierCoordinates } from './PierOne.js';
import { allowFootprint } from './WalkableFootprint.js';
import { beam, turned } from './WaterfrontFixtures.js';
import * as THREE from 'three';

const quay=[[-61.28,54.19],[-50.14,54.89],[-39.30,54.42],[-39.57,48.90],[-36.64,48.99],
  [-36.80,22.18],[-34.53,19.02],[-31.33,15.20],[-68.60,15.38],[-63.43,22.46],
  [-63.62,48.92],[-61.27,48.81]];
const float=[[-40.27,91.90],[-40.22,90.39],[-43.28,90.47],[-43.29,71.70],[-35.07,71.69],
  [-35.15,90.45],[-38.70,90.44],[-38.76,91.96],[-36.84,91.98],[-36.88,128.20],
  [-41.45,128.23],[-41.51,91.99]];
const pavilion=[[-34.71,13.61],[-39.76,20.55],[-39.82,40.33],[-60.71,40.28],
  [-60.68,21.21],[-65.56,14.18]];
const benchCenters=[[-44.85,53.67],[-48.52,53.75],[-52.40,53.89],[-56.59,53.47]];
const lampCenters=[[-63.26,46.85],[-58.16,54.32],[-50.22,54.77],[-42.34,54.41],[-36.99,46.90]];
const binCenters=[[-39.87,53.61],[-63.12,48.39]];
const rect=(a,b,c,d)=>[[a,c],[b,c],[b,d],[a,d]];
const zone={id:'pier-half',name:'Pier 1½ · Bayside promenade'};
export function pierHalfZone(x,z){
  const [u,v]=pierCoordinates(x,z);
  const room=laMarZone(u,v);
  if(room)return room;
  return u< -30.8 && u>=-71 && v>=-7 && v<=55 ? zone:null;
}

export function allowPierHalf(extend,colliders){
  // The terrace occupies the middle of the apron. Follow both sides and the
  // bench walk at its end, then return via the public bulkhead passage.
  const walk=[
    [[-25.2,15.5],[-34.8,15.4],[-39.65,20.8],[-39.70,45.53],[-42.23,45.5],[-42.28,51.07],
     [-58.6,51],[-58.62,44.6],[-60.95,44.61],[-60.71,40.28],[-60.68,21.21],[-65.56,14.18],
     [-65.63,-5.2],[-69.35,-5.2],[-69.12,15.5],[-66.8,16.4],[-63.43,22.46],[-63.62,48.92],
     [-61.27,48.81],[-61.28,54.19],[-50.14,54.89],[-39.30,54.42],[-39.57,48.90],
     [-36.64,48.99],[-36.80,22.18],[-34.53,19.02],[-33.55,17.65],[-25.2,17.65]],
    [[-70.65,-5.95],[-70.65,-1.25],[-49.8,-1.5],[-29,-2.22],[-25.5,-2.3],[-25.5,-6.4],[-49.8,-5.8]]
  ];
  for(const ring of walk)allowFootprint(ring.map(xy),extend,.17);
  function obstacle(u,v,a,b,name){
    const pts=rect(u-a,u+a,v-b,v+b).map(xy);
    const xs=pts.map(p=>p[0]),zs=pts.map(p=>p[1]);
    colliders.push({minX:Math.min(...xs),maxX:Math.max(...xs),minZ:Math.min(...zs),maxZ:Math.max(...zs),name});
  }
  allowLaMar(xy,extend,obstacle);
  for(const [u,v] of benchCenters)obstacle(u,v,.71,.26,'waterfront bench');
  for(const [u,v] of lampCenters)obstacle(u,v,.11,.11,'promenade lamp');
  for(const [u,v] of binCenters)obstacle(u,v,.24,.24,'pier litter bin');
}

// Static faces that players see reflected in the basin from the public walk.
export function pierHalfReflectors(){
  const faces=[];
  const point=(coords,h)=>{const [x,z]=xy(coords);return [x,h,z];};
  function side(a,b,loA,loB,height,color){
    faces.push({origin:point(a,loA),along:point(b,loB),edge:point(a,loA+height),color});
  }
  for(let i=0;i<float.length;i++)side(float[i],float[(i+1)%float.length],-2.38,-2.38,.90,'#35444a');
  for(const u of [-1.12,1.12]){
    const a=[-38.06+u,48.95],b=[-37.72+u,71.74];
    side(a,b,-.13,-1.66,.19,'#51595c');
    side(a,b,1.05,-.48,.15,'#7e8889');
  }
  faces.push({origin:point([-39.18,48.95],-.13),along:point([-38.84,71.74],-1.66),
    edge:point([-36.94,48.95],-.13),color:'#272e30'});
  side([-24.55,22.97],[-24.79,228.91],-2.2,-2.2,2.28,'#233235');
  side([-15.55,24.31],[-16.25,225.82],.08,.08,8.16,'#516168');
  return faces;
}

function dock(batch,wall,m){
  const top=-1.48;
  batch.floor(m.deck,float.map(xy),top);
  for(let i=0;i<float.length;i++){
    const w=wall(xy(float[i]),xy(float[(i+1)%float.length]));
    w.panel(m.pile,0,w.length,-2.38,top-.12);
    w.box(m.wood,0,w.length,top-.22,top+.025,-.06,.095);
    const bolts=Math.ceil(w.length/.9);
    for(let j=0;j<bolts;j++){
      const u=(j+.5)*w.length/bolts;
      w.panel(m.iron,u-.034,u+.034,top-.13,top-.07,.097);
    }
  }
  batch.strip(m.white,[[-37.72,71.74],[-37.93,90.1]].map(xy),.20,top+.01);
  const bridge=wall(xy([-38.06,48.95]),xy([-37.72,71.74]));
  const height=u=>.055+(top-.055)*u/bridge.length;
  const point=(u,h,d)=>bridge.point(u,height(u)+h,d);
  batch.quad(m.deck,point(0,0,-1.08),point(0,0,1.08),point(bridge.length,0,1.08),point(bridge.length,0,-1.08));
  for(const d of [-1.12,1.12]){
    for(const h of [-.09,1.08])beam(batch,m.alloy,point(0,h,d),point(bridge.length,h,d),.13);
    for(const h of [.22,.42,.62,.82])beam(batch,m.alloy,point(0,h,d),point(bridge.length,h,d),.025);
    for(let j=0;j<28;j++){
      const u=j*bridge.length/28,v=(j+1)*bridge.length/28;
      beam(batch,m.white,point(u,j%2?1.05:.02,d),point(v,j%2 ? .02 : 1.05,d),.09);
    }
  }
  // The gantry gate is closed at the public end of the private gangway.
  for(const h of [.08,.58,1.05])beam(batch,m.alloy,point(0,h,-1.09),point(0,h,1.09),.045);
  for(let j=0;j<14;j++)beam(batch,m.alloy,point(0,.08,j*.15-.98),point(0,1.05,j*.15-.98),.021);

  // Red safety cabinet and silver guard at the float end of the ramp.
  const cabinet=wall(xy([-35.63,76.9]),xy([-35.63,77.9]));
  cabinet.box(m.alloy,-.24,-.18,top,top+.60,-.08,.08);
  cabinet.box(m.alloy,.18,.24,top,top+.60,-.08,.08);
  cabinet.box(m.red,-.29,.29,top+.48,top+1.19,-.15,.15);
  cabinet.panel(m.white,-.12,.12,top+.73,top+1.02,.16);
  // Recessed float fittings and the short plate at the gangway hinge.
  const landing=wall(xy([-37.72,71.74]),xy([-37.72,72.74]));
  landing.box(m.alloy,-.13,1.05,top+.015,top+.12,-1.13,1.13);
  for(let i=0;i<12;i++)landing.box(m.iron,i*.08,i*.08+.022,top+.12,top+.132,-1.08,1.08);
  for(const v of [74,80,86,96,105,115,125]){
    const u=v<91 ? -43.02 : -41.12;
    const w=wall(xy([u,v]),xy([u,v+1]));
    for(const a of [-.10,.10])w.box(m.alloy,a-.026,a+.026,top+.015,top+.12,-.036,.036);
    w.box(m.alloy,-.19,.19,top+.12,top+.16,-.043,.043);
  }
  for(const [u,v,marked] of [[-42.73,74.2,true],[-35.76,74.2,false],[-42.75,87.9,true],
    [-35.76,88.1,false],[-40.94,95,false],[-37.32,95,false],[-41,109,false],[-37.39,121,false]]){
    const [x,z]=xy([u,v]),r=.25;
    turned(batch,m.pile,x,z,[[-2.5,r],[1.42,r]],16);
    turned(batch,m.white,x,z,[[1.42,r],[1.48,r],[1.81,.012]],16);
    if(marked){
      const w=wall(xy([u,v]),xy([u+1,v]));
      const base=1.63,head=2.97;
      beam(batch,m.alloy,w.point(.03,base,0),w.point(.03,head,0),.027);
      batch.quad(m.yellow,w.point(.03,head,.01),w.point(.27,head-.14,.05),
        w.point(.33,head-.64,.14),w.point(.03,head-.72,.01));
    }
    if(marked)for(let j=0;j<12;j++)for(let k=0;k<3;k++){
      const pt=(n,h)=>[x+(r+.005)*Math.cos(n*Math.PI/6),h,z+(r+.005)*Math.sin(n*Math.PI/6)];
      const lo=.95+k*.15,hi=lo+.15;
      batch.quad((j+k)%2?m.yellow:m.iron,pt(j,lo),pt(j+1,lo),pt(j+1,hi),pt(j,hi));
    }
  }
}

function terrace(batch,wall,m){
  batch.floor(m.roof,pavilion.map(xy),5.44);
  const clear=m.glass.clone();
  clear.transparent=true;clear.opacity=.135;clear.depthWrite=false;
  clear.color.set('#a9c5cd');clear.forceSinglePass=true;
  function facade(start,finish,inside=false){
    const w=wall(xy(start),xy(finish)),len=w.length;
    w.box(m.stone,0,len,.045,.53,-.13,.08);
    w.panel(inside ? clear : m.glass,0,len,.53,4.25);
    w.box(m.stone,0,len,4.25,5.48,-.18,.1);
    w.box(m.trim,0,len,5.17,5.38,-.16,.25);
    const bays=Math.max(1,Math.round(len/(inside ? 2.85 : 3.5)));
    for(let j=0;j<=bays;j++){
      const a=j*len/bays;
      w.box(m.stone,a-.16,a+.16,.25,5.16,-.15,.16);
      if(j<bays){
        w.panel(m.iron,a+len/bays*.5-.03,a+len/bays*.5+.03,.53,4.25,.04);
        if(inside){
          w.box(m.trim,a+.16,a+len/bays-.16,.51,.63,-.13,.13);
          w.box(m.trim,a+.16,a+len/bays-.16,2.15,2.19,-.03,.06);
        }
      }
    }
    w.box(m.iron,0,len,3.55,3.63,-.04,.06);
  }
  for(let i=0;i<pavilion.length-1;i++){
    if(i!==2){facade(pavilion[i],pavilion[i+1],i===1);continue;}
    // Patio double doors sit in the rear cross aisle of the former waiting room.
    const [a,b]=[pavilion[i],pavilion[i+1]],center=laMarEntry+patioDoor,half=1.1;
    const at=u=>[u,a[1]+(u-a[0])*(b[1]-a[1])/(b[0]-a[0])];
    facade(a,at(center+half),true);facade(at(center-half),b,true);
    const portal=wall(xy(at(center+half)),xy(at(center-half)));
    portal.box(m.stone,0,portal.length,4.25,5.48,-.18,.10);
    portal.panel(clear,0,portal.length,2.72,4.25);
    portal.box(m.trim,0,portal.length,2.61,2.72,-.13,.13);
    for(const u of [.06,portal.length-.06]){
      portal.box(clear,u-.01,u+.01,.10,2.60,-.92,-.03);
      for(const h of [.09,1.0,2.53])portal.box(m.trim,u-.027,u+.027,h,h+.06,-.95,0);
      portal.box(m.trim,u-.029,u+.029,.09,2.60,-.95,-.90);
    }
  }
  // The former open gap between ferry buildings is now the enclosed lounge.
  const a=pavilion.at(-1),b=pavilion[0];
  const at=u=>[u,a[1]+(u-a[0])*(b[1]-a[1])/(b[0]-a[0])];
  facade(a,at(breezewayFront[0]));
  facade(at(breezewayFront[1]),b);

}

// Stepped cap and broad brass handrail in BrokenSphere's Pier 1½ railing photograph.
// Each outline is [half-width, height] in metres, estimated from the handrail.
function overlookRail(batch,wall,iron,brass,sealPoses) {
  const length=wall.length;
  const railProfile=[[-.054,1.047],[.054,1.047],[.064,1.067],[.060,1.09],
    [.036,1.103],[-.036,1.103],[-.060,1.09],[-.064,1.067]];
  for(let i=0;i<railProfile.length;i++){
    const [d,y]=railProfile[i],[nd,ny]=railProfile[(i+1)%railProfile.length];
    batch.quad(brass,wall.point(0,y,d),wall.point(length,y,d),wall.point(length,ny,nd),wall.point(0,ny,nd));
  }
  const pickets=Math.ceil(length/.15);
  for(let j=0;j<pickets;j+=12){
    const u=j*length/pickets;
    wall.box(iron,u-.035,u+.035,.06,1.07,-.035,.035);
    const profile=[[.117,1.067],[.123,1.079],[.120,1.093],[.105,1.101],
      [.100,1.103],[.078,1.123],[.053,1.127],[.046,1.131]];
    let prev;
    for(const [r,y] of profile){
      const edge=r-.006;
      const ring=[[-edge,-r],[edge,-r],[r,-edge],[r,edge],[edge,r],[-edge,r],[-r,edge],[-r,-edge]]
        .map(([x,d])=>wall.point(u+x,y,d));
      if(prev)for(let k=0;k<ring.length;k++){
        const next=(k+1)%ring.length;
        batch.quad(brass,prev[k],ring[k],ring[next],prev[next]);
      }
      prev=ring;
    }
    const center=wall.point(u,1.131,0);
    for(let k=0;k<prev.length;k++)batch.triangle(brass,prev[k],prev[(k+1)%prev.length],center);
    sealPoses.push({position:wall.point(u,1.1316,0),yaw:-Math.atan2(wall.tz,wall.tx)});
  }
}

function addOverlookSeals(parent,poses){
  // Relief adapted from the public-domain Great Seal of California.svg (Wikimedia Commons).
  const map=new THREE.TextureLoader().load(new URL('./textures/pier-seal.webp',import.meta.url).href);
  map.colorSpace=THREE.SRGBColorSpace;
  const material=new THREE.MeshStandardMaterial({map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.28,bumpMap:map,bumpScale:.00035,roughness:.54,metalness:.28});
  const seals=new THREE.InstancedMesh(new THREE.CircleGeometry(.045,32),material,poses.length);
  seals.name='Pier 1½ overlook railing seals';
  const pose=new THREE.Object3D();
  poses.forEach(({position,yaw},i)=>{
    pose.position.fromArray(position);
    pose.rotation.set(-Math.PI/2,yaw,0,'YXZ');
    pose.updateMatrix();
    seals.setMatrixAt(i,pose.matrix);
  });
  parent.add(seals);
}

export function buildPierHalf(batch,ground,wall,solid,parent,reflection,concrete){
  const m={stone:solid('#ded6c4'),trim:solid('#eee6d2'),roof:solid('#817d73'),canvas:solid('#ede6cf'),
    iron:solid('#333c3e',.46),wood:solid('#9b7955'),alloy:solid('#abb3b4',.43),white:solid('#e5e5dc'),
    deck:solid('#b5b1a7'),pile:solid('#56616a'),yellow:solid('#e9b839'),red:solid('#b8392b'),glass:reflection.clone()};
  m.glass.color.set('#46545b');
  m.white.emissive.set('#b5c1ca');m.white.emissiveIntensity=.25;
  m.alloy.emissive.set('#778896');m.alloy.emissiveIntensity=.20;
  ground.floor(concrete,[[-72,-8],[-27,-8],[-27,17.9],[-34.53,19.02],[-68.6,15.38],[-72,15.2]].map(xy),.048);
  ground.floor(concrete,quay.map(xy),.052);
  const brass=solid('#b89564',.40),sealPoses=[];
  brass.metalness=.30;
  // Cast edge, slender black pickets and a continuous warm metal handrail.
  for(let i=0;i<quay.length;i++){
    if(i===7)continue;
    const w=wall(xy(quay[i]),xy(quay[(i+1)%quay.length])),len=w.length;
    w.box(m.stone,0,len,-.62,.052,-.1,.05);
    const piles=Math.ceil(len/3.7);
    for(let j=0;j<piles;j++)w.box(m.pile,j*len/piles,j*len/piles+.24,-2.6,-.58,-.26,.02);
    if(i===3 || i===6 || i===8)continue;
    if(i===0 || i===1)overlookRail(batch,w,m.iron,brass,sealPoses);
    else w.box(m.wood,0,len,1.06,1.125,-.053,.053);
    w.box(m.iron,0,len,.14,.19,-.03,.03);
    const n=Math.ceil(len/.15);
    for(let j=0;j<n;j++)w.panel(m.iron,j*len/n,j*len/n+(j%12===0 ? .055 : .015),.17,1.065);
  }
  addOverlookSeals(parent,sealPoses);
  for(const [u,v] of benchCenters){
    const w=wall(xy([u,v]),xy([u+1,v]));
    for(let j=0;j<5;j++)w.box(m.wood,-.73,.73,.445,.50,-.23+j*.10,-.15+j*.10);
    for(const h of [.57,.69,.81])w.box(m.wood,-.73,.73,h,h+.095,.19,.24);
    for(const u of [-.48,.48])w.box(m.iron,u-.045,u+.045,.055,.81,.13,.20);
  }
  for(const [u,v] of lampCenters){
    const [x,z]=xy([u,v]);
    turned(batch,m.iron,x,z,[[.05,.14],[.32,.14],[.55,.075],[2.94,.05],[3.01,.22]],12);
    turned(batch,m.canvas,x,z,[[3.01,.22],[3.17,.23],[3.25,.08]],12);
  }
  for(const [u,v] of binCenters){
    const [x,z]=xy([u,v]);turned(batch,m.iron,x,z,[[.06,.23],[.88,.26],[.93,.23],[.93,.18],[.76,.18]],12);
  }
  terrace(batch,wall,m);
  dock(batch,wall,m);

  const front=wall(xy([0,.7]),xy([1,.7])),passage=-67.43,half=1.92;
  const [lobbyLeft,barRight]=laMarFront;
  for(const [a,b] of [[-73,passage-half],[passage+half,lobbyLeft],[lobbyLeft,barRight],[barRight,-29.73]]){
    const aboveRestaurant=a===lobbyLeft;
    front.box(m.stone,a,b,5.32,9.20,-12.6,.01);
    if(!aboveRestaurant){
      const meetsLounge=b===lobbyLeft;
      front.box(m.stone,a,b,.05,5.32,meetsLounge ? -8.70 : -12.6,.01);
      if(meetsLounge)front.box(m.stone,a,breezewayFront[0],.05,5.32,-12.6,-8.70);
    }
    for(let u=a+1.3;u<b-.6;u+=2.28){
      front.panel(m.glass,u-.54,u+.54,5.62,7.44,.028);
      front.panel(m.iron,u-.026,u+.026,5.62,7.44,.043);
      front.box(m.trim,u-.65,u+.65,5.50,5.61,.01,.11);
      if(!aboveRestaurant && u+1.8<b)front.panel(m.glass,u-.73,u+.73,.58,3.76,.028);
    }
  }
  buildLaMar(batch,ground,wall,solid,parent,m,xy);
  const rise=.60,spring=3.74;
  for(let i=0;i<20;i++){
    const x=i/10-1,next=(i+1)/10-1;
    const pos=(x,d)=>front.point(passage+half*x,spring+rise*(1-x*x),d);
    batch.quad(m.stone,pos(x,0),pos(next,0),front.point(passage+half*next,9.2,0),front.point(passage+half*x,9.2,0));
    batch.quad(m.trim,pos(x,0),pos(next,0),pos(next,-12.6),pos(x,-12.6));
  }
  front.box(m.trim,-73,-29.73,8.96,9.4,-12.6,.21);
  for(const x of [passage-half,passage+half])front.box(m.stone,x-.035,x+.035,.05,spring,-12.6,0);
  // The National Register plaque is mounted inside the public passage.
  const plaque=wall(xy([passage+half,2.85]),xy([passage+half,1.85]));
  // Estimated 90 × 70 cm casting. The inscription follows Benoît Prieur's July 2022 photo.
  const bronze=solid('#947555',.57);
  plaque.box(bronze,.62,1.52,1.21,1.91,-.02,.050);
  const inscription=new THREE.TextureLoader().load(new URL('./textures/pier-historic-plaque.webp',import.meta.url).href);
  inscription.colorSpace=THREE.SRGBColorSpace;
  inscription.anisotropy=4;
  const plate=new THREE.Mesh(new THREE.PlaneGeometry(.90,.70),
    new THREE.MeshStandardMaterial({map:inscription,emissiveMap:inscription,emissive:0xffffff,emissiveIntensity:.59,
      bumpMap:inscription,bumpScale:.0012,roughness:.67,metalness:.20}));
  plate.name='Central Embarcadero Piers historic district plaque';
  plate.position.fromArray(plaque.point(1.07,1.56,.051));
  plate.rotation.y=-Math.atan2(plaque.tz,plaque.tx);
  parent.add(plate);
  for(const u of [.668,1.472])for(const y of [1.263,1.857]){
    // Revolved into the wall plane so each domed head catches the passage light.
    const rim=(i,r,depth)=>plaque.point(u+r*Math.cos(i*Math.PI/6),y+r*Math.sin(i*Math.PI/6),depth);
    for(let i=0;i<12;i++){
      batch.quad(bronze,rim(i,.016,.052),rim(i+1,.016,.052),rim(i+1,.012,.061),rim(i,.012,.061));
      batch.triangle(bronze,rim(i,.012,.061),rim(i+1,.012,.061),plaque.point(u,y,.066));
    }
  }
}
