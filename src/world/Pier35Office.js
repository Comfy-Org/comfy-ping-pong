// Pier 35 west office. Port of San Francisco historic district survey,
// section 7, pp. 95, 98. Fit the roughly 30 by 40 ft office between
// the street facade and the skewed transit shed. Window spacing, landing
// and stair location are estimates within the 45 ft bulkhead wharf.
import * as THREE from 'three';
import { beam, turned } from './WaterfrontFixtures.js';

export function pier35Office(batch,wall,solid,at,half,west,m){
  const side=wall(at(-half,-10.05),at(-half,-1.4));
  const rear=wall(at(west,-10.05),at(-half,-10.05));
  const siding=new THREE.TextureLoader().load(new URL('./textures/pier-17-lagoon-siding.webp',import.meta.url).href);
  siding.colorSpace=THREE.SRGBColorSpace;
  siding.wrapS=siding.wrapT=THREE.RepeatWrapping;
  siding.repeat.set(.21,.32);
  siding.anisotropy=8;
  const wood=solid('#c7c7bc'), dark=solid('#514b43');
  const paint=solid('#e4e1d6'), rail=solid('#637171');
  const glass=[solid('#42555c',.36),solid('#586b72',.4),solid('#35444e',.37)];
  function elevation(w,stations,back){
    const boards=solid('#dedcd2');
    boards.map=siding;
    boards.userData={wallTiling:true,wallBasis:[w.tx,w.tz]};
    const L=w.length;
    w.box(m.lip,0,L,.05,.94,-.24,0);
    w.box(boards,0,L,8.86,11.12,-.22,0);
    w.box(wood,0,L,4.43,4.69,-.32,.055);
    w.box(paint,0,L,4.69,4.78,-.22,.09);
    for(const upper of [false,true]){
      const lo=upper?4.78:.94, hi=upper?8.86:4.43;
      let last=0;
      for(const [i,x] of stations.entries()){
        const door=back && upper && i===stations.length-1;
        const sill=door?lo:lo+.68, head=lo+3.03;
        const a=x-.69,b=x+.69;
        w.box(boards,last,a,lo,hi,-.24,0);
        if(!door)w.box(boards,a,b,lo,sill,-.24,0);
        w.box(boards,a,b,head,hi,-.24,0);
        for(const u of [a,b])w.box(paint,u-.062,u+.062,sill,head,-.21,.06);
        w.box(paint,a-.12,b+.12,head,head+.14,-.22,.095);
        w.box(wood,a-.12,b+.12,sill-.115,sill,-.23,.15);
        if(door){
          w.panel(rail,a,b,sill,head,-.16);
          w.panel(glass[2],a+.22,b-.22,sill+1.18,head-.22,-.14);
        }else{
          // The upper sash sits nearer the casing. The meeting rail
          // hides the change of plane between the sliding frames.
          const mid=(sill+head)/2;
          w.panel(glass[(i+1)%3],a,b,sill,mid,-.19);
          w.panel(glass[i%3],a,b,mid,head,-.125);
          w.box(paint,a,b,mid-.05,mid+.05,-.2,-.08);
          w.box(wood,x-.023,x+.023,mid,head,-.13,-.095);
        }
        last=b;
      }
      w.box(boards,last,L,lo,hi,-.24,0);
    }
    for(const u of [0,L-.19])w.box(paint,u,u+.19,.94,8.86,0,.045);
    if(back){
      w.box(wood,0,L,8.86,9.07,0,.12);
      w.box(m.lip,0,L,10.74,10.98,0,.32);
      w.box(m.trim,0,L,10.98,11.17,-.15,.36);
    }
  }
  elevation(side,[1.26,3.26,5.38,7.38],false);
  elevation(rear,[2.84,5.02,7.2,9.88],true);

  // The stair runs parallel to the back wall on the service side.
  const foot=2.56, landing=9.04, end=10.92, count=26;
  const level=4.78, rise=(level-.05)/count, run=(landing-foot)/count;
  const point=(i,h,d)=>rear.point(foot+i*run,.05+i*rise+h,d);
  rear.box(dark,landing,end,level-.24,level,0,1.73);
  for(let i=0;i<count;i++)
    rear.box(wood,foot+i*run,foot+(i+1)*run,.05+i*rise,.05+(i+1)*rise,.23,1.65);
  for(const d of [.3,1.58]){
    beam(batch,dark,point(0,.02,d),point(count,-.12,d),.19);
    for(const i of [0,4,8,12,16,20,24,count]){
      beam(batch,rail,point(i,0,d),point(i,1.1,d),.075);
    }
    for(const h of [.59,1.1])beam(batch,rail,point(0,h,d),point(count,h,d),.077);
    for(const u of [landing,end-.08])rear.box(dark,u-.08,u+.08,.05,level,d-.08,d+.08);
  }
  for(const h of [level+.59,level+1.1]){
    rear.box(rail,landing,end,h-.04,h+.04,1.54,1.62);
    rear.box(rail,end-.08,end,h-.04,h+.04,.1,1.62);
  }
  for(const d of [.13,1.58])rear.box(rail,end-.08,end,level,level+1.1,d-.04,d+.04);
}

// The headhouse is carried on capped concrete piles. Return the
// apron beneath both exposed ends and stop where the shed takes over.
export function pier35Wharf(batch,face,half,west,east,m){
  for(const [a,b,depth] of [[-half,west,13.46],[east,half,10.05]]){
    face.box(m.lip,a,b,-.39,.05,-depth,-.62);
    face.box(m.reveal,a,b,-.69,-.39,-depth,-depth+.42);
    const span=b-a-1.08, n=Math.ceil(span/3.85);
    for(let i=0;i<=n;i++){
      const u=a+.54+i*span/n;
      face.box(m.reveal,u-.36,u+.36,-.88,-.39,-depth+.19,-.8);
      for(const d of [depth-.68,depth*.51,1.44]){
        const [x,,z]=face.point(u,0,-d);
        turned(batch,m.lip,x,z,[[-2.54,.32],[-1.09,.32],[-.88,.52]],10);
      }
    }
  }
}
