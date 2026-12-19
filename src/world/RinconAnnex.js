// OSM way 44106213. The entrances on Mission and Spear are mapped nodes.
// Bay proportions and setbacks follow the 1943 SF Memory and 2008 Hofmann views.
import { facadeLettering } from './FacadeLettering.js';

import { allowPostalLobby, buildPostalLobby, missionEnds, spearEnds, postalFloor } from './RinconPostalLobby.js';

export const ANNEX_ID = 44106213;
const missionBays=Array.from({length:8},(_,i)=>6.24+i*9.49);
const missionDoors=[2,6];
const cornice = 11.7;
const parapet = 16.8;

function sash(w,center,width,bottom,top,columns,rows,m) {
  const a=center-width/2, b=center+width/2;
  w.box(m.dark,a-.085,b+.085,bottom-.08,top+.08,-.08,.055);
  w.panel(m.glass,a,b,bottom,top,.06);
  for(let i=1;i<columns;i++) {
    const u=a+width*i/columns;
    const thick=i%2===0 ? .057 : .018;
    w.box(m.frame,u-thick,u+thick,bottom,top,.06,.12);
  }
  for(let i=1;i<rows;i++){
    const y=bottom+(top-bottom)*i/rows;
    w.panel(m.frame,a,b,y-.027,y+.027,.125);
  }
}

function relief(w,center,m) {
  // Three leaping dolphins over the blue wave band, modelled in shallow relief.
  const y=10.28;
  w.panel(m.wave,center-1.53,center+1.53,y,y+.12,.19);
  const outline=[[-.43,.28],[-.30,.36],[-.08,.62],[.04,.82],[.11,.66],
    [.26,.63],[.42,.49],[.48,.45],[.42,.41],[.19,.49],[-.02,.45],
    [-.21,.28],[-.29,.22],[-.45,.16],[-.37,.26]];
  for(const du of [-.93,0,.93]){
    const pivot=w.point(center+du,y+.48,.20);
    for(let i=0;i<outline.length;i++){
      const [a,b]=outline[i], [c,d]=outline[(i+1)%outline.length];
      w.batch.triangle(m.frame,pivot,w.point(center+du+a,y+b,.20),w.point(center+du+c,y+d,.20));
    }
  }
}

function elevation(w,centers,doors,m,parent,stepped=true) {
  w.panel(m.stone,0,w.length,0,parapet,-.09);
  w.box(m.base,0,w.length,0,1.15,-.10,.13);
  const first=centers[0]-3.25, last=centers.at(-1)+3.25;
  w.box(m.cap,first,last,cornice-.14,cornice+.14,-.1,.48);
  for(let i=0;i<centers.length;i++){
    const u=centers[i],door=doors.includes(i);
    for(const side of [-1,1]){
      const a=u+side*1.68;
      w.box(m.shade,a-.12,a+.12,1.15,cornice-.15,-.07,.24);
    }
    sash(w,u,3.02,door?3.38:1.22,9.97,6,door?8:10,m);
    relief(w,u,m);
    if(door){
      w.box(m.dark,u-1.74,u+1.74,.13,3.46,.10,.31);
      w.box(m.frame,u-1.21,u+1.21,.20,2.55,.30,.313);
      w.panel(m.glass,u-1.13,u+1.13,.25,2.48,.315);
      w.box(m.frame,u-.04,u+.04,.25,2.48,.316,.36);
      for(const dx of [-.18,.18])w.box(m.frame,u+dx-.025,u+dx+.025,.90,1.36,.32,.405);
      facadeLettering(parent,w,'UNITED STATES POST OFFICE',u,3.04,.323,3.15,.19);
      facadeLettering(parent,w,'RINCON ANNEX',u,2.80,.323,1.88,.15);
      if(stepped)for(let j=0;j<3;j++)w.box(m.base,u-1.58,u+1.58,.012,.09*(j+1),.31,.99-j*.22);
    }
  }
  for(const u of [2.5,w.length-2.5])sash(w,u,.75,1.2,9.97,2,14,m);
  const upperCount=Math.round(w.length/4.74);
  for(let i=0;i<upperCount;i++)sash(w,(i+.5)*w.length/upperCount,1.15,cornice+.43,14.65,2,3,m);
  w.box(m.stone,0,w.length,parapet-.13,parapet,-.1,.09);
}

export function buildRinconAnnex(parent,batch,wall,ring,solid,glass) {
  const m={stone:solid('#f1f0ed'),shade:solid('#e3dfd4'),base:solid('#65797d'),
    cap:solid('#4b595a'),dark:solid('#313632'),frame:solid('#454941'),wave:solid('#517988'),glass};
  for(let i=0;i<ring.length;i++){
    const w=wall(ring[(i+1)%ring.length],ring[i]);
    w.panel(m.stone,0,w.length,0,parapet,-.42);
  }
  batch.floor(m.stone,ring,parapet);
  const mission=wall(...missionEnds);
  elevation(mission,missionBays,missionDoors,m,parent);
  const spear=wall(...spearEnds);
  elevation(spear,Array.from({length:9},(_,i)=>10.43+i*9.49),[1],m,parent,false);
  const steuart=wall([-111.4,-74.3],[-201.2,-78.3]);
  elevation(steuart,Array.from({length:9},(_,i)=>6.6+i*9.49),[],m,parent);
  // The visible upper addition stands back from all three historic elevations.
  const setback=[[-194,-69],[-122,-66],[-123,-4],[-196,-6]];
  for(let i=0;i<4;i++){
    const w=wall(setback[(i+1)%4],setback[i]);
    w.panel(m.stone,0,w.length,parapet,22.8,-.17);
    const count=Math.floor(w.length/4.6);
    for(let j=0;j<count;j++)sash(w,(j+.5)*w.length/count,2.85,19.1,21.55,2,2,m);
  }
  batch.floor(m.stone,setback,22.8);
  buildPostalLobby(mission,spear,wall,parent,solid);
  batch.finish(parent,'Rincon Annex');
}

// The public sidewalk branches to two mapped entrance stairways (1589887161/63).
// Share tread locations with the visual steps and the lobby floor.
export function buildAnnexLandings(ground,wall,concrete) {
  postalFloor(ground,concrete);
  const w=wall(...missionEnds);
  for(const i of missionDoors){
    const u=missionBays[i];
    const ring=(a,b)=>[[u-1.58,a],[u+1.58,a],[u+1.58,b],[u-1.58,b]].map(([v,d])=>{
      const [x,,z]=w.point(v,0,d);
      return [x,z];
    });
    ground.floor(concrete,ring(.31,4.5),.014);
    for(let j=0;j<3;j++)ground.floor(concrete,ring(.31,.99-j*.22),.09*(j+1)+.001);
  }
}

export function allowAnnexLandings(extend,colliders){
  allowPostalLobby(extend,colliders);
  const [[x0,z0],[x1,z1]]=missionEnds;
  const length=Math.hypot(x1-x0,z1-z0);
  for(const i of missionDoors){
    const t=missionBays[i]/length;
    const x=x0+(x1-x0)*t, z=z0+(z1-z0)*t;
    extend(x-4.7,x-.62,z-1.19,z+1.19);
  }
}
