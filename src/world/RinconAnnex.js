// OSM way 44106213. The entrances on Mission and Spear are mapped nodes.
// Bay proportions and setbacks follow the 1943 SF Memory and 2008 Hofmann views.
import { masonry } from './EmbarcaderoYMCA.js';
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

// SFMTA Steuart two-way study, looking south from Mission. The Annex
// has deep, dark workroom windows over a stepped stone base. Use the
// existing bay stations. Sill, recess and cornice dimensions are estimates.
function steuartElevation(w,m,solid){
  const L=w.length, sill=1.64, head=10.04;
  const stone=masonry(solid,['#dedbd2','#e0ddd5','#e5e2db','#e1ded6'],'#d2cfc8',1.58,.66);
  stone.emissive.set('#a6a5a4');
  stone.emissiveIntensity=.54;
  const base=masonry(solid,['#797571','#797677','#7f7b76'],'#575453',1.58,.54);
  base.emissiveIntensity=.42;
  const bronze=solid('#322e2c',.48),shadow=solid('#484541');
  const glass=m.glass.clone();
  glass.color.set('#242730');
  glass.reflectivity=.065;
  const upper=glass.clone();
  upper.reflectivity=.12;
  const vent=solid('#6d6a65');
  const ledge=solid('#aaa69e');
  ledge.emissive.set('#444039');
  // Split each opening into three paired lights, with a continuous
  // louvred band and projecting bronze posts between the pairs.
  function lights(a,b,y,top,cols,rows,pane){
    w.panel(pane,a,b,y,top,-.32);
    for(let i=1;i<cols;i++){
      const x=a+(b-a)*i/cols;
      if(i%2===0)w.box(bronze,x-.072,x+.072,y,top,-.33,-.045);
      else w.panel(bronze,x-.021,x+.021,y,top,-.295);
    }
    for(let i=1;i<rows;i++){
      const h=y+(top-y)*i/rows;
      w.panel(bronze,a,b,h-.023,h+.023,-.28);
    }
  }
  function surround(a,b,y,top){
    for(const x of [a,b])w.box(shadow,x-.055,x+.055,y,top,-.36,.015);
    w.box(shadow,a,b,top-.065,top,-.36,.015);
    w.box(ledge,a-.08,b+.08,y-.075,y,-.35,.085);
  }
  // Closed end panels sit below the narrow vertical windows. Neither
  // end changes the entrances on the other two sides of the building.
  w.box(base,0,L,-.11,sill,-.37,.09);
  const start=3.57,end=L-start;
  w.box(base,start,end,-.08,.56,.08,.48);
  w.box(ledge,start,end,.56,.63,.08,.52);
  w.box(shadow,start,end,.63,.71,.085,.18);
  for(const x of [2.5,L-2.5]){
    w.box(base,x-1.04,x+1.04,0,2.69,.07,.26);
    w.panel(bronze,x-.79,x+.79,.015,2.43,.27);
    w.box(ledge,x-1.08,x+1.08,2.69,2.79,-.11,.35);
  }
  let edge=0;
  function bay(x,slit=false){
    const half=slit ? .41 : 1.78, a=x-half,b=x+half;
    const y=slit?2.79:sill;
    w.box(stone,edge,a,sill,cornice,-.37,0);
    if(slit)w.box(stone,a,b,sill,y,-.37,0);
    w.box(stone,a,b,head,cornice,-.37,0);
    surround(a,b,y,head);
    if(slit)lights(a,b,y,head,2,13,upper);
    else{
      lights(a,b,y,3.67,6,4,glass);
      lights(a,b,4.69,head,6,10,upper);
      // Keep both bronze uprights continuous across the louvres.
      for(const u of [x-half/3,x+half/3])
        w.box(bronze,u-.072,u+.072,3.67,4.69,-.33,-.045);
      w.panel(bronze,a,b,3.67,4.69,-.27);
      for(let i=0;i<9;i++){
        const h=3.70+.113*i;
        w.batch.quad(vent,w.point(a,h,-.17),w.point(b,h,-.17),
          w.point(b,h+.055,-.26),w.point(a,h+.055,-.26));
      }
      for(const side of [-1,1]){
        const u=x+side*1.97;
        w.box(stone,u-.16,u+.16,sill,cornice-.22,-.04,.18);
      }
      relief(w,x,m);
    }
    edge=b;
  }
  bay(2.5,true);
  for(let i=0;i<9;i++)bay(6.6+i*9.49);
  bay(L-2.5,true);
  w.box(stone,edge,L,sill,cornice,-.37,0);

  // The cornice stops short of both end slits. Step the upper floor
  // back behind it and close the reveals against the original shell.
  w.box(shadow,start,end,cornice-.34,cornice-.22,-.02,.23);
  w.box(ledge,start,end,cornice-.22,cornice-.04,-.02,.42);
  w.box(m.cap,start,end,cornice-.04,cornice+.12,-.2,.59);
  w.box(stone,0,L,cornice,cornice+.52,-.37,-.10);
  const count=Math.round(L/4.74);
  edge=0;
  for(let i=0;i<count;i++){
    const x=(i+.5)*L/count,a=x-.58,b=x+.58;
    w.box(stone,edge,a,cornice+.52,14.65,-.37,-.10);
    surround(a,b,cornice+.52,14.65);
    lights(a,b,cornice+.52,14.65,2,4,upper);
    edge=b;
  }
  w.box(stone,edge,L,cornice+.52,14.65,-.37,-.10);
  w.box(stone,0,L,14.65,parapet-.15,-.37,-.10);
  w.box(ledge,0,L,parapet-.15,parapet,-.37,.045);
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
  steuartElevation(steuart,m,solid);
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
