// © OpenStreetMap contributors. Buildings 91913151/91913152, beer garden
// 1262788320, Herb Caen Way 659132373 and the Greenwich Street platforms.
// Elevations and furniture positions are estimates from the street photographs.
import * as THREE from 'three';
import {pierPoint as xy, pierCoordinates, reflectionBox} from './PierOne.js';
import {allowFootprint} from './WalkableFootprint.js';
import {buildFreightBulkhead} from './PierBulkhead.js';
import {beam, turned, pierGuardrail} from './WaterfrontFixtures.js';
import {CurtainWallGlazing} from './CurtainWallGlazing.js';
import {facadeLettering} from './FacadeLettering.js';
import {RoomReflectionProbe} from './RoomReflectionProbe.js';
import {addPottedShrubs} from './EntrancePlanters.js';
import {palmMedianPaving} from './WaterfrontPalms.js';

const join=-780, end=-908, arch=-843.87, halfWidth=24.93;
const face=u=>13.07-(u-arch)*.004;
const curb=u=>2.99-(u-join)*.020;
const west=u=>-34.08-(u-join)*.032;
const cafeFace=u=>13.92-(u+873.21)*.02335;
const garden=[[-905.9,26.43],[-906.18,21.86],[-903.68,14.95],[-893.34,14.39],[-893.13,23.76],[-893.09,25.97]];
const cafe=[[-873.21,13.92],[-873.62,29.08],[-877.42,29.05],[-877.43,33.33],
  [-883.33,33.47],[-883.50,27.27],[-884.47,27.20],[-884.78,23.59],[-893.13,23.76],[-893.34,14.39]];
// Overlap existing walking footprints at the joint. Keep the shore, gates
// and the cafe shell as boundaries even where the sidewalk opens out.
const sidewalk=[[join+1,curb(join+1)],[end,curb(end)],[end,23.55],[-906.18,21.86],
  [-903.68,14.95],[-893.34,14.39],[-873.21,13.92],[-868.8,13.17],
  [arch-4.52,face(arch-4.52)],[arch-4.52,15.44],[arch+4.52,15.44],[arch+4.52,face(arch+4.52)],[join+1,face(join+1)]];
const westSide=[[join+1,west(join+1)-1.9],[end,west(end)-1.9],[end,west(end)+1.9],[join+1,west(join+1)+1.9]];
const platformEast=[[-862.54,-8.98],[-885.12,-8.59],[-885.06,-4.93],[-862.48,-5.33]];
const platformWest=[[-856.28,-19.22],[-879.17,-18.81],[-879.1,-15.37],[-856.22,-15.77]];
const crossing=[[-855.48,9.87],[-855.77,-6.47],[-849.78,-6.58],[-849.96,-17.05],[-843.37,-17.16],[-843.68,-31.90]];
const seating=[[-895.4,17.2],[-899.1,17.6],[-895.6,22.0],[-901.9,22.8]];
const shrubs=[[-872.55,13.35],[-877.58,13.36],[-881.81,13.33],[-885.61,13.32],[-888.42,13.36]];
const palmPots=[[-905,21.4],[-894.70,24.78]];
export const cafeGardenPalms=palmPots.map(xy);
const lanterns=[[-794.4,4.01],[-813.2,4.45],[-835.5,4.80],[-899.9,6.17]];
const platformRails=[[platformEast[3],platformEast[2]],[platformWest[0],platformWest[1]]];
// Run along the traffic edge, leaving the ends open to the pedestrian crossings.
function railPosts(a,b){
  const count=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/1.70);
  return Array.from({length:count+1},(_,i)=>[a[0]+(b[0]-a[0])*i/count,a[1]+(b[1]-a[1])*i/count]);
}
const shelters=[[-876.7,-6.4],[-871.9,-17.72]];
const palms=[[-806.46,-8.10],[-806.95,-18.54],[-828.18,-6.09],[-845.76,-5.77],[-839.03,-17.71],[-904.77,-4.75],[-905.46,-16.67]];
export const pier23Palms=palms.map(xy);
const zones=[{id:'pier-23',name:'Pier 23 · Herb Caen Way'},{id:'pier-23-cafe',name:'Pier 23 Café'},
  {id:'greenwich-station',name:'The Embarcadero & Greenwich'}];
export function pier23Zone(x,z) {
  const [u,v]=pierCoordinates(x,z);
  if (u>end-1 && u<join && v>west(u)-2.2 && v<27) return zones[v<curb(u) ? 2 : u < -870 ? 1 : 0];
  return null;
}
export const pier23TerrainCut=[p=>pierCoordinates(p[0],p[2])[0]-end,p=>join-pierCoordinates(p[0],p[2])[0],
  p=>pierCoordinates(p[0],p[2])[1]+43,p=>30-pierCoordinates(p[0],p[2])[1]];

function pathRing(a,b,width) {
  const [u,v]=a,du=b[0]-u,dv=b[1]-v,len=Math.hypot(du,dv);
  const x=width*dv/(2*len),y=-width*du/(2*len),duEnd=.32*du/len,dvEnd=.32*dv/len;
  return [[u+x-duEnd,v+y-dvEnd],[b[0]+x+duEnd,b[1]+y+dvEnd],
    [b[0]-x+duEnd,b[1]-y+dvEnd],[u-x-duEnd,v-y-dvEnd]];
}
export function allowPier23(extend,colliders) {
  const rings=[sidewalk,westSide,platformEast,platformWest,garden,
    pathRing([-901,13.5],[-901,16.2],2.4),pathRing([-855.77,-6.47],[-863.0,-6.40],1.60),
    pathRing([-849.96,-17.05],[-857.0,-17.0],1.60)];
  for (let i=1;i<crossing.length;i++) rings.push(pathRing(crossing[i-1],crossing[i],2.4));
  for (const ring of rings) allowFootprint(ring.map(xy),extend,.16,.30);
  const obstacle=(site,r,s,name)=>{
    const corners=[[-r,-s],[-r,s],[r,-s],[r,s]].map(([a,b])=>xy([site[0]+a,site[1]+b]));
    const xs=corners.map(p=>p[0]),zs=corners.map(p=>p[1]);
    colliders.push({name,minX:Math.min(...xs),maxX:Math.max(...xs),minZ:Math.min(...zs),maxZ:Math.max(...zs)});
  };
  for(const [a,b] of platformRails){
    const posts=railPosts(a,b);
    for(let i=1;i<posts.length;i++){
      const [u,v]=posts[i-1],[x,z]=posts[i];
      obstacle([(u+x)/2,(v+z)/2],Math.abs(x-u)/2,.042,'Greenwich platform railing');
    }
  }
  for (const p of shrubs) obstacle(p,.34,.33,'Café planter');
  for (const p of seating) obstacle(p,.94,.70,'Beer garden table and chairs');
  for (const p of lanterns) obstacle(p,.27,.27,'Embarcadero lantern');
  for (const [u,v] of shelters) obstacle([u,v],2.0,.32,'Greenwich shelter bench');
  for (const p of palmPots) obstacle(p,.60,.60,'Beer garden palm pot');
  obstacle([-905.15,22.4],.045,.045,'Beer garden light post');
  for(let u=-904.7;u<=-894.2;u+=1.0)obstacle([u,26.14-(u+905)*.035],.50,.24,'Waterside counter');
  obstacle([-875.62,13.57],1.56,.22,'Café window bench');
}

function cafeSign(batch,w,parent,metal) {
  // The circular neon cabinet faces along the sidewalk. Its cantilever is
  // open steelwork, so the gap between the sign and fascia shows from below.
  const axis=-878.75,base=3.57,y=4.89,d=2.04,r=.78;
  for (const side of [-.11,.11]) {
    const u=axis+side;
    beam(batch,metal,w.point(u,3.08,.05),w.point(u,y+.06,.05),.070);
    beam(batch,metal,w.point(u,base,.05),w.point(u,base+.42,d),.064);
    beam(batch,metal,w.point(u,base+.42,d),w.point(u,y+.74,d),.052);
    beam(batch,metal,w.point(u,base+.37,.05),w.point(u,y+.74,d),.055);
    beam(batch,metal,w.point(u,y+.06,.05),w.point(u,y+.74,d),.048);
  }
  const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
  const c=canvas.getContext('2d');
  c.fillStyle='#173a32';c.beginPath();c.arc(128,128,127,0,2*Math.PI);c.fill();
  c.strokeStyle='#859489';c.lineWidth=3;c.stroke();
  c.textAlign='center';c.fillStyle='#eee2cf';c.font='bold 46px Georgia';c.fillText('PIER',128,82);
  c.font='600 142px Trebuchet MS, sans-serif';c.lineWidth=5;c.strokeStyle='#262721';
  c.strokeText('23',129,198,193);c.fillText('23',128,196,193);
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;
  const enamel=new THREE.MeshStandardMaterial({map,roughness:.60,emissive:'#52483b',emissiveIntensity:.13});
  for (const sign of [-1,1]) {
    const front=new THREE.Mesh(new THREE.CircleGeometry(r,48),enamel);
    front.position.fromArray(w.point(axis+sign*.135,y,d));
    front.rotation.y=Math.atan2(sign*w.tx,sign*w.tz); parent.add(front);
  }
  for(let i=0;i<48;i++){
    const rim=(j,u)=>w.point(u,y+r*Math.sin(j*Math.PI/24),d+r*Math.cos(j*Math.PI/24));
    batch.quad(metal,rim(i,axis-.133),rim(i,axis+.133),rim(i+1,axis+.133),rim(i+1,axis-.133));
  }
  const cream=new THREE.MeshStandardMaterial({color:'#d6d0bd'});
  for(const h of [-.19,0,.19])w.box(cream,axis-.105,axis+.105,y+h-.045,y+h+.045,d+.62,d+1.11);
}

function buildCafe(batch,ground,wall,solid,parent,m,buildings,project) {
  const wallAt=(a,b)=>wall(xy(a),xy(b));
  const w=wallAt([0,cafeFace(0)],[1,cafeFace(1)]);
  const stucco=solid('#f1ebd6'),blue=solid('#194c77'),red=solid('#87453e'),roof=solid('#4b4a45');
  const frame=solid('#27383b'),cream=solid('#d7cfb7');
  ground.floor(m.concrete,cafe.map(xy),.056);
  // Street facade has six sash windows, the red door and a lower blank annex.
  for(let i=0;i<cafe.length;i++){
    const side=wallAt(cafe[i],cafe[(i+1)%cafe.length]); side.box(stucco,0,side.length,.06,3.09,-.10,.01);
  }
  const frontNorth=-888.94,frontSouth=-873.21;
  batch.floor(roof,cafe.map(xy),3.1);
  for(const [v,h,nextV,nextH] of [[0,3.14,3.60,4.05],[3.60,4.05,8.9,3.08]]) {
    batch.quad(roof,w.point(frontNorth,h,-v),w.point(frontSouth,h,-v),w.point(frontSouth,nextH,-nextV),w.point(frontNorth,nextH,-nextV));
    for(let j=0;j<7;j++){
      const z=v+(nextV-v)*j/7,y=h+(nextH-h)*j/7;
      beam(batch,frame,w.point(frontNorth,y+.014,-z),w.point(frontSouth,y+.014,-z),.023);
    }
  }
  for(const u of [frontNorth,frontSouth]){
    batch.triangle(stucco,w.point(u,3.08,0),w.point(u,4.05,-3.6),w.point(u,3.08,-8.9));
  }
  w.box(blue,frontNorth-.08,frontSouth+.09,3.03,3.18,-.075,.19);
  for(let h=.18;h<3.04;h+=.145)w.panel(cream,-893.30,-873.21,h,h+.009,.024);
  const glass=new CurtainWallGlazing(buildings.filter(b=>!b.part && b.p?.length).filter(b=>{
    const [u,v]=pierCoordinates(...project(b.p[0]));return Math.abs(u+883)<130 && v<0;
  }).map(b=>reflectionBox(b.p.map(project),b.h)),{steelSash:true,waterLevel:-2});
  // Street glass sees the actual opposite tree line, buildings and sky from
  // a baked game panorama. Reproject its ground and distant facades as the eye moves.
  const streetProbe=new RoomReflectionProbe(new URL('./textures/pier-23-street-probe.webp',import.meta.url).href,{
    origin:xy([-880,12.75]),axis:[1,0],min:[-85,.055,-75],max:[85,40,75],capture:[0,1.74,0]
  });
  const streetGlass=streetProbe.apply(solid('#242a2a',.24),{strength:.99,blur:.28});
  for(const u of [-874.47,-876.56,-880.56,-882.76,-885.12,-887.55]){
    w.box(blue,u-.79,u+.79,.88,2.70,.025,.114);
    w.panel(streetGlass,u-.68,u+.68,1.00,2.59,.12);
    w.box(blue,u-.70,u+.70,1.78,1.835,.126,.155);w.box(blue,u-.86,u+.86,.86,.95,.048,.21);
  }
  const patio=wallAt(cafe[8],cafe[9]);
  for(const u of [1.55,4.15]) {
    patio.box(blue,u-.88,u+.88,.91,2.62,.02,.09);
    glass.addPanel(patio,[u-.78,u+.78],[1.03,2.50],{columns:[u,u+1],rows:[0,2],depth:.10});
    patio.box(blue,u-.8,u+.8,1.74,1.80,.09,.128);
    patio.box(blue,u-.95,u+.95,.88,.96,.02,.18);
  }
  patio.box(blue,6.25,7.58,.08,2.58,.01,.09);
  patio.box(red,6.36,7.47,.08,2.49,.09,.12);
  patio.panel(frame,6.48,7.34,1.03,2.31,.134);
  glass.finish(parent,'Pier 23 Café double-hung windows');
  const door=-878.73;
  w.box(blue,door-.68,door+.68,.06,2.61,.02,.16);w.box(red,door-.55,door+.55,.065,2.48,.165,.19);
  w.panel(frame,door-.32,door+.32,1.08,2.19,.198);
  w.box(m.iron,door+.38,door+.41,.97,1.22,.191,.25);
  w.box(blue,door-.86,door+.86,2.65,2.75,-.04,.94);
  for(const s of [-1,1])beam(batch,blue,w.point(door+s*.78,2.30,.10),w.point(door+s*.78,2.65,.88),.046);
  w.box(cream,door-1.04,door+1.04,3.29,3.71,-.07,.08);
  facadeLettering(parent,w,'PIER 23 CAFE',door,3.49,.091,1.92,.29,'#413e37','Georgia, serif');
  w.box(blue,-877.20,-874.07,.46,.55,.08,.52);
  for(const u of [-876.98,-875.65,-874.29])w.box(stucco,u-.05,u+.05,.06,.47,.08,.46);
  cafeSign(batch,w,parent,frame);
  for(const [u,color,lift] of [[-882.2,'#d1a52d',.84],[-885.4,'#9c6554',1.06],[-888.2,'#d1cabb',.64]]) {
    beam(batch,frame,w.point(u,3.13,.04),w.point(u,3.15+lift,.04),.027);
    const cloth=solid(color),h=3.13+lift;
    batch.quad(cloth,w.point(u,h-.02,.04),w.point(u+.33,h-.07,.18),
      w.point(u+.36,h-.43,.18),w.point(u,h-.42,.04));
    batch.quad(cloth,w.point(u+.33,h-.07,.18),w.point(u+.64,h-.15,.10),
      w.point(u+.67,h-.46,.10),w.point(u+.36,h-.43,.18));
  }
  w.box(blue,-892.9,-889.22,2.19,2.99,.02,.12);
  w.panel(cream,-892.83,-889.29,2.25,2.93,.128);
  facadeLettering(parent,w,'PIER 23   CAFE',-891.06,2.65,.14,3.25,.39,'#373b36');
  const terracotta=solid('#995c48'),soil=solid('#4b4134');
  for(const [u,v] of shrubs){
    const [x,z]=xy([u,v]);
    turned(batch,terracotta,x,z,[[.06,.25],[.13,.25],[.61,.365],[.68,.38],[.70,.32]],14);
    turned(batch,soil,x,z,[[.68,.32],[.68,.01]],14);
  }
  addPottedShrubs(parent,shrubs.map(site=>{
    const [x,z]=xy(site); return [x,.69,z];
  }));
}

function beerGarden(batch,ground,wall,solid,m) {
  const teak=solid('#89694e'),light=solid('#bba082'),green=solid('#4a6554'),canvas=solid('#405877');
  const deck=m.concrete.clone();deck.color.set('#a6a7a4');
  ground.floor(deck,garden.map(xy),.080);
  // The venue photos show an outdoor counter parallel to the bay railing
  // and a strand of bulbs slung from the eave over the northern tables.
  const counter=wall(xy(garden[0]),xy(garden[5]));
  counter.box(teak,.85,counter.length-.65,1.04,1.105,.08,.45);
  const cable=solid('#393c3b'),bulb=solid('#fff0c5');
  const span=wall(xy([-893.32,22.8]),xy([-905.15,22.4]));
  const height=t=>3.22-.40*Math.sin(Math.PI*t);
  for(let i=0;i<10;i++){
    const a=span.length*i/10,b=span.length*(i+1)/10,h=height(i/10);
    beam(batch,cable,span.point(a,h,0),span.point(b,height((i+1)/10),0),.012);
    if(i===0)continue;
    const [x,,z]=span.point(a,h,0);
    turned(batch,bulb,x,z,[[h-.12,.014],[h-.09,.043],[h-.055,.036],[h-.036,.012]],8);
    beam(batch,cable,[x,h-.043,z],[x,h,z],.012);
  }
  beam(batch,m.iron,span.point(span.length,.08,0),span.point(span.length,3.23,0),.044);
  for(let i=0;i<garden.length;i++){
    const a=garden[i],b=garden[(i+1)%garden.length],w=wall(xy(a),xy(b));
    if(i===2 || i===3 || i===4)continue;
    pierGuardrail(w,m.iron,true);
  }
  for(const [u,v] of seating) {
    const w=wall(xy([u,v]),xy([u+1,v]));
    w.box(teak,-.78,.78,.82,.89,-.39,.39);
    for(const x of [-.60,.60])w.box(m.iron,x-.041,x+.041,.08,.82,-.31,.31);
    for(const side of [-1,1]) for(const x of [-.42,.42]) {
      const d=side*.57;
      w.box(green,x-.19,x+.19,.46,.52,d-.19,d+.19);
      for(const h of [.65,.79])w.box(green,x-.19,x+.19,h,h+.065,d+side*.18-.023,d+side*.18+.023);
      for(const offset of [-.15,.15])for(const edge of [-1,1]){
        const z=d+edge*.16;
        w.box(m.iron,x+offset-.018,x+offset+.018,.08,edge===side?.86:.46,z-.018,z+.018);
      }
    }
    const [x,z]=xy([u,v]);
    turned(batch,light,x,z,[[.86,.024],[2.47,.024]],8);
    const profile=u===seating[2][0] ? [[2.06,1.13],[2.16,1.13],[2.51,.02]] :
      [[1.42,.08],[1.65,.16],[2.46,.07],[2.51,.01]];
    turned(batch,canvas,x,z,profile,10);
  }
  for(const site of palmPots){
    const [x,z]=xy(site);turned(batch,m.concrete,x,z,[[.08,.48],[.16,.56],[.82,.67],[.87,.58]],16);
  }
}

export function buildPier23(batch,ground,wall,solid,parent,concrete,roads,paving,buildings,project) {
  const m={concrete,iron:solid('#566462'),edge:solid('#b7b7ac'),roof:solid('#96958d'),globe:solid('#e2e4d8')};
  const fill=(mat,ring,y)=>ground.floor(mat,ring.map(xy),y);
  const quad=(a,b,near,far)=>[[a,near(a)],[b,near(b)],[b,far(b)],[a,far(a)]];
  fill(concrete,sidewalk,.055);fill(concrete,westSide,.055);
  const track=u=>-11.72-(u-join)*.0173;
  fill(roads,quad(end,join,()=>-43,curb),-.088);
  const bed=palmMedianPaving(paving,pier23Palms,{left:end,right:join,near:-24,far:-3});
  fill(bed,quad(end,join,u=>track(u)-7.95,u=>track(u)+4.3),-.080);
  const stripe=(mat,a,b,width,y)=>batch.strip(mat,[xy(a),xy(b)],width,y);
  const green=roads.clone();green.color.set('#93c6ac');
  for(const [a,b] of [[end,-857.1],[-854.0,arch-3.1],[arch+3.1,join]]){
    fill(green,quad(a,b,u=>curb(u)-1.87,u=>curb(u)-.18),-.074);
    stripe(m.edge,[a,curb(a)-1.92],[b,curb(b)-1.92],.095,-.065);
  }
  for(const [a,b] of [[end,-857.1],[-854.0,arch-3.1],[arch+3.1,join]]){
    const edge=wall(xy([a,curb(a)]),xy([b,curb(b)]));
    edge.box(m.edge,0,edge.length,-.09,.056,-.14,.01);
  }
  for(const off of [0,-3.68]){
    const a=[end,track(end)+off],b=[join,track(join)+off],w=wall(xy(a),xy(b));
    for(const d of [-.7175,.7175]) w.box(m.iron,0,w.length,-.082,-.056,d-.047,d+.047);
    beam(batch,m.iron,w.point(0,5.78,0),w.point(w.length,5.78,0),.019);
  }
  for(const ring of [platformEast,platformWest]) fill(concrete,ring,.13);
  for(const [a,b] of [[crossing[1],[-863,-6.4]],[crossing[3],[-857,-17.0]]]) fill(concrete,pathRing(a,b,1.73),.09);
  for(let i=1;i<crossing.length;i++) {
    const [a,b]=[crossing[i-1],crossing[i]];
    if(Math.abs(b[1]-a[1])<5)continue;
    const w=wall(xy(a),xy(b));
    for(let j=0;j<w.length;j+=1.30)w.box(m.edge,j,Math.min(j+.49,w.length),-.074,-.058,-1.03,1.03);
  }
  const transitBlue=solid('#3c6972'),windbreak=new THREE.MeshBasicMaterial({
    color:'#b2dad9',transparent:true,opacity:.22,side:THREE.DoubleSide,depthWrite:false});
  for(const [a,b] of platformRails){
    const w=wall(xy(a),xy(b));
    for(const h of [.64,1.10])beam(batch,transitBlue,w.point(0,h,0),w.point(w.length,h,0),.042);
    for(const site of railPosts(a,b)){
      const [x,z]=xy(site);beam(batch,transitBlue,[x,.13,z],[x,1.11,z],.047);
    }
  }
  for(const [u,v] of shelters) {
    const w=wall(xy([u,v]),xy([u+1,v]));
    for(const t of [-1.95,1.95])w.box(m.iron,t-.043,t+.043,.13,2.56,-.35,-.26);
    w.box(m.iron,-2.07,2.07,.47,.55,-.30,.30);
    for(const x of [-1.95,-.65,.65,1.95])w.box(transitBlue,x-.029,x+.029,.19,2.47,-.34,-.28);
    w.panel(windbreak,-1.93,1.93,.30,2.4,-.315);
    w.box(transitBlue,-1.98,1.98,1.04,1.09,-.36,-.27);
    w.box(transitBlue,-1.99,1.99,2.35,2.53,-.36,-.26);
    facadeLettering(parent,w,'F   GREENWICH',0,2.438,-.25,2.5,.115,'#faf5e4');
    for(const side of [-1,1])batch.quad(m.roof,w.point(-2.38,2.47,side*1.02),w.point(2.38,2.47,side*1.02),
      w.point(2.38,2.85,0),w.point(-2.38,2.85,0));
  }
  for(const site of lanterns) {
    const [x,z]=xy(site);
    turned(batch,m.iron,x,z,[[.055,.28],[.18,.25],[.68,.17],[1.17,.12],[6.03,.073],[6.16,.15]],12);
    turned(batch,m.globe,x,z,[[6.16,.13],[6.35,.21],[6.56,.17]],12);
    turned(batch,m.iron,x,z,[[6.56,.23],[6.62,.20],[6.75,.028]],12);
  }
  const w=wall(xy([join,face(join)]),xy([join-1,face(join-1)]));
  // Low connector between the two pavilions, with a recessed loading portal.
  const length=join-(arch+halfWidth);
  w.box(m.edge,0,length,7.60,8.34,-.14,54.2);
  for(const [a,b] of [[0,length-13.4],[length-3.4,length]])w.box(m.edge,a,b,.055,7.62,-.02,54.1);
  w.box(m.iron,length-13.4,length-3.4,6.83,7.62,.13,.22);
  w.box(m.iron,length-13.4,length-3.4,.06,7.6,16.4,16.6);
  for(let s=1.8;s<length-13.4;s+=2.4)w.panel(m.roof,s,s+.025,1.16,7.6,-.027);

  buildFreightBulkhead(batch,wall,solid,parent,buildings,project,{center:arch,face:face(arch),faceAt:face,
    number:23,halfWidth,rollerDoor:true,gateDepth:2.55});
  const shed=[[-780,72.75],[-828.13,72.92],[-830.07,266.01],[-864.99,266.19],[-861.39,67.78],[-861.28,58.35],
    [-858.05,47.22],[-865.45,47.09],[-865.55,23.67],[-868.59,23.68],[-868.8,23.50],[-780,23.15]];
  batch.floor(m.roof,shed.map(xy),7.64);
  for(let i=0;i<9;i++){
    const a=shed[i],b=shed[i+1],edge=wall(xy(a),xy(b));edge.box(m.edge,0,edge.length,.05,7.64,-.12,.02);
    if(i!==3)continue;
    for(let s=3;s<edge.length-4;s+=8.4)edge.panel(m.iron,s,s+5.8,.18,4.85,.033);
  }
  buildCafe(batch,ground,wall,solid,parent,m,buildings,project);
  beerGarden(batch,ground,wall,solid,m);
  const apron=concrete.clone();apron.color.multiplyScalar(.59);
  fill(apron,quad(-893.2,-868.95,u=>cafeFace(u)-3.24,cafeFace),.058);
  for(let u=-906;u<-870;u+=3.05)stripe(m.edge,[u,curb(u)],[u,cafeFace(u)],.019,.059);
  const glassBlocks=solid('#a8c6be');
  stripe(m.iron,[-893,cafeFace(-893)-4.46],[-868.95,cafeFace(-868.95)-4.46],.236,.063);
  for(let u=-893;u<-868.93;u+=.24) {
    const x=cafeFace(u)-4.46;stripe(glassBlocks,[u,x],[u+.214,x],.205,.068);
  }
}
