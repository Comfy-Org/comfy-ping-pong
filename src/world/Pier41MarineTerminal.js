// OSM 288472568 and adjacent kiosk footprints. Massing and facade bays
// fitted to the landward photograph by Pi.1415926535, March 2026.
import * as THREE from 'three';
import {facadeLettering} from './FacadeLettering.js';
import {turned} from './WaterfrontFixtures.js';

const footprint=[[-28.3,-158.22],[-35.64,-163.61],[-30.42,-171.07],[-27.05,-171.57],[-30.56,-191.92],
    [-21,-193.46],[-21.22,-194.88],[-18.49,-195.32],[-15,-200.48],[-10.58,-197.53],
    [-12.95,-194],[-8.99,-171.76],[-7.59,-171.99],[-7.04,-168.58],[-5.85,-168.76],[-1.87,-143],
    [-17.9,-140.58],[-19.09,-148.16],[-22.9,-147.55],[-24.48,-156.74],[-25.95,-156.52],[-26.29,-158.53]];
const kiosks=[
    [[-39.81,-149.83],[-40.62,-154.90],[-30.86,-156.45],[-30.05,-151.38]],
    [[-43.99,-144.99],[-41.26,-143.05],[-44.78,-138.05],[-47.53,-140.0]]];

// The promenade widens into the lawn and plaza at the intersection of
// footways 196831105, 337415978/79 and 425516684. Follow the building
// line back to the previous quayside path so the public routes connect.
export const terminalPlazaEdge=[[-74,-137],[-92,-150],[-58,-201],[-43,-209],
  [-28,-204],...footprint.slice(0,5).reverse(),...footprint.slice(15).reverse()];

const lawn=[[-54.14, -201.57], [-48.29, -199.14], [-44.57, -194.86], [-44.57, -191.29], [-68.14, -153.71], [-72.86, -150.43], [-77.14, -151.57], [-81.14, -156.0], [-81.57, -159.57], [-57.71, -197.29]];
const eastLawn=[[-57.59,-156.8],[-67.46,-142.8],[-58.66,-136.6],[-54.75,-142.15],
  [-60.43,-146.16],[-56.54,-151.66],[-54.64,-150.31],[-52.54,-153.26]];
// Each long seat runs along the diagonal public path beside the lawn.
const seats=[[-45.0,-189.2],[-48.7,-183.9],[-52.4,-178.6],[-56.1,-173.3],[-59.8,-168.0],
  [-40.2,-182.5],[-44.3,-171.4],[-47.8,-160.4]];
const lamps=[[-53.3,-177.5],[-39.7,-173.2],[-50.6,-160.7]];
const bins=[[-52.9,-175.6],[-43.2,-162.3]];
const benchAxis=[-.57,.822];
function seatPoint(u,d,x,z){
  return [u+benchAxis[0]*x-benchAxis[1]*z,d+benchAxis[1]*x+benchAxis[0]*z];
}
function ticketPostSites(){
  const [u,d]=footprint[4],[u1,d1]=footprint[3],w=Math.hypot(u1-u,d1-d);
  const du=(u1-u)/w,dd=(d1-d)/w;
  return [.68,w-.83].map(x=>[u+du*x-dd*1.105,d+dd*x+du*1.105]);
}
export function addTerminalObstacles(blockPolygon){
  for(const [u,d] of ticketPostSites()){
    blockPolygon('Fare window canopy post',[[u-.06,d-.06],[u+.06,d-.06],[u+.06,d+.06],[u-.06,d+.06]],.045);
  }
  for(const ring of kiosks)blockPolygon('Terminal kiosk',ring);
  for(const [u,d] of seats){
    blockPolygon('Terminal concrete bench',[[-1.2,-.31],[1.2,-.31],[1.2,.31],[-1.2,.31]].map(([x,z])=>seatPoint(u,d,x,z)),.09);
  }
  for(const [u,d] of [...lamps,...bins]){
    blockPolygon('Terminal plaza fixture',[[u-.21,d-.21],[u+.21,d-.21],[u+.21,d+.21],[u-.21,d+.21]],.10);
  }
}

function texturedSurface(material,url,repeat){
  const map=new THREE.TextureLoader().load(url);
  map.colorSpace=THREE.SRGBColorSpace;
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.repeat.setScalar(repeat);map.anisotropy=4;
  material.map=map;material.userData.groundTiling=true;
  return material;
}

function plazaGround(batch,point,solid){
  const turf=texturedSurface(solid('#ededd4'),new URL('./textures/pier41-lawn.webp',import.meta.url).href,.30);
  const paving=texturedSurface(solid('#858281'),new URL('./textures/transit-concrete.webp',import.meta.url).href,.30);
  const ring=[[-65,-129.5],...terminalPlazaEdge,[-20.3,-136.9],[-58.34,-131.3]];
  batch.floor(paving,ring.map(q=>point(...q)),.097);
  for(const grass of [lawn,eastLawn])batch.floor(turf,grass.map(q=>point(...q)),.11);
}

export function buildMarineTerminal(batch,parent,point,wall,solid,glass){
  const ivory=solid('#ece9da'),masonry=solid('#b7b7ac'),navy=solid('#283f57');
  ivory.emissive.set('#464742');
  const slate=texturedSurface(solid('#dededb'),new URL('./textures/pier41-roof.webp',import.meta.url).href,.46);
  const silver=solid('#b8bbb9'),blue=solid('#356686');
  const steel=solid('#575550'),black=solid('#303539'),lens=solid('#eee1ba');
  const upperGlass=glass.clone();
  upperGlass.color.set('#222a2c');upperGlass.reflectivity=.19;
  const base=footprint.map(q=>point(...q));
  batch.floor(slate,base,3.72);
  for(let i=0;i<base.length;i++){
    const face=wall(base[i],base[(i+1)%base.length]),w=face.length;
    // A black tenant fascia wraps the projecting corner of the lower storey.
    if(i===0 || i===1){
      const exterior=wall(base[(i+1)%base.length],base[i]);
      exterior.box(black,-.05,w+.05,2.48,4.70,-.13,.13);
      exterior.box(steel,-.09,w+.09,4.68,4.77,-.16,.16);
      facadeLettering(parent,exterior,'Cousins Maine Lobster',w/2,3.82,.15,w-.56,.70,'#f6ecdf','Georgia, serif');
    }
    face.box(ivory,0,w,.07,3.71,-.052,.052);
    if(w<3.2)continue;
    const count=Math.max(1,Math.round(w/2.25));
    for(let j=0;j<count;j++){
      const a=w*j/count+.16,b=w*(j+1)/count-.16;
      face.box(glass,a,b,.66,2.93,-.071,.071);
      face.box(silver,a,b,2.55,2.59,-.075,.075);
    }
  }
  const face=wall(point(-30.56,-191.92),point(-21.49,-140.08)),span=face.length;
  // The continuous upper ribbon is set back from the hipped roof overhang.
  slate.map.rotation=Math.atan2(-face.tz,face.tx);
  const depth=17.55,eave=7.82,peak=11.16;
  face.box(ivory,-.10,span+.10,3.56,4.96,-depth,0);
  face.box(navy,-.10,span+.10,4.76,4.98,-depth-.02,.02);
  face.box(upperGlass,0,span,4.98,7.08,-depth,-.03);
  face.box(ivory,-.10,span+.10,7.04,eave,-depth,.04);
  for(const z of [-depth,-.015]){
    for(let i=0;i<=24;i++){
      const x=span*i/24;
      face.box(ivory,x-.072,x+.072,4.98,7.07,z-.08,z+.08);
    }
  }
  for(const x of [0,span]){
    for(let i=0;i<=7;i++){
      const z=-depth*i/7;
      face.box(ivory,x-.08,x+.08,4.98,7.07,z-.065,z+.065);
    }
  }
  const blind=solid('#87877f');
  for(const [bay,fraction] of [[1,.28],[4,.19],[6,.61],[9,.22],[13,.46],[16,.23],[21,.58],[23,.36]]){
    const left=span*bay/24+.09,right=span*(bay+1)/24-.09;
    face.panel(blind,left,right,7.03-2.04*fraction,7.03,-.019);
    face.box(silver,left,right,7.00-2.04*fraction,7.035-2.04*fraction,-.022,-.013);
  }
  const front=1.1,rear=-depth-.95;
  const corners=[[-1,front],[span+1,front],[span+1,rear],[-1,rear]].map(([x,z])=>face.point(x,eave,z));
  const ends=[face.point(5.35,peak,-depth/2),face.point(span-5.35,peak,-depth/2)];
  batch.quad(slate,corners[0],corners[1],ends[1],ends[0]);
  batch.quad(slate,corners[2],corners[3],ends[0],ends[1]);
  batch.triangle(slate,corners[1],corners[2],ends[1]);
  batch.triangle(slate,corners[3],corners[0],ends[0]);
  face.box(ivory,-1,span+1,eave-.17,eave,rear,front);
  const tower=span*.738;
  face.box(ivory,tower-2.65,tower+2.65,3.57,8.84,-.48,.62);
  face.box(slate,tower-2.78,tower+2.78,8.84,9.00,-.56,.73);
  for(let y=3.77;y<8.78;y+=.23){
    face.box(masonry,tower-2.63,tower+2.63,y,y+.013,.622,.625);
  }
  for(const [label,y,w,h] of [['MARINE',7.97,3.23,.49],['TERMINAL',7.48,3.43,.46],['BLUE & GOLD',5.64,1.84,.32]]){
    facadeLettering(parent,face,label,tower,y,.626,w,h,'#293642','Georgia, serif',{weight:700});
  }
  face.box(navy,1.25,span*.38,3.28,3.57,.13,1.51);
  face.box(ivory,1.25,span*.38,3.57,3.68,.13,1.51);
  facadeLettering(parent,face,'BAY CRUISES & FERRIES',7.0,4.31,.036,10.80,.51,'#653841','Georgia, serif');
  // Projecting ticket canopy and windows at the left end of the front.
  const ticket=wall(point(...footprint[4]),point(...footprint[3]));
  const storefront=ticket.length;
  ticket.box(navy,.48,storefront-.65,2.76,2.95,-.13,1.24);
  ticket.box(silver,.48,storefront-.65,2.95,3.02,-.14,1.25);
  for(const [u,d] of ticketPostSites()){
    const [x,z]=point(u,d);
    turned(batch,silver,x,z,[[.10,.055],[2.76,.055]],8);
  }
  for(let i=0;i<3;i++){
    const u=1.12+1.46*i;
    ticket.box(ivory,u,u+1.38,.08,2.75,.078,.12);
    ticket.box(upperGlass,u+.19,u+1.12,1.05,2.13,.12,.15);
    ticket.box(silver,u+.09,u+1.22,.99,1.06,.13,.36);
  }
  facadeLettering(parent,ticket,'BLUE & GOLD FLEET',3.55,2.855,1.255,5.19,.18,'#f1ebdf','Arial, sans-serif');
  const claret=solid('#85334e');
  face.box(claret,2.14,9.92,3.63,4.06,.022,.056);
  facadeLettering(parent,face,'BIG BUS   •   HOP-ON HOP-OFF',6.03,3.85,.065,7.27,.33,'#fff2e1','Arial, sans-serif');
  plazaGround(batch,point,solid);
  for(const [u,d] of seats){
    const f=wall(point(u,d),point(...seatPoint(u,d,1,0)));
    for(const x of [-.8,.8])f.box(masonry,x-.15,x+.15,.10,.47,-.25,.25);
    f.box(ivory,-1.2,1.2,.465,.63,-.31,.31);
  }
  for(const [u,d] of lamps){
    const [x,z]=point(u,d);
    turned(batch,blue,x,z,[[.10,.23],[.24,.23],[.42,.15],[1.05,.12],[1.10,.063],[3.87,.056]],16);
    turned(batch,steel,x,z,[[3.82,.08],[3.93,.21],[4.00,.23]],8);
    turned(batch,lens,x,z,[[3.98,.19],[4.34,.28],[4.43,.23]],8);
    turned(batch,steel,x,z,[[4.33,.285],[4.39,.29],[4.46,.16],[4.58,.035],[4.62,0]],8);
  }
  for(const [u,d] of bins){
    const [x,z]=point(u,d);
    turned(batch,black,x,z,[[.10,.25],[.17,.30],[.90,.30],[.96,.31],[.97,.23]],16);
    turned(batch,blue,x,z,[[.87,.306],[.96,.315],[.99,.24]],16);
  }
  for(const outline of kiosks){
    const corners=outline.map(p=>point(...p));
    batch.floor(silver,corners,3.24);
    for(let i=0;i<4;i++){
      const side=wall(corners[i],corners[(i+1)%4]),w=side.length;
      side.box(ivory,0,w,.06,3.18,-.07,.07);
      side.box(glass,.43,w-.43,1.08,2.53,-.08,.08);
      side.box(blue,-.17,w+.17,2.64,3.24,-.28,.28);
    }
  }
}
