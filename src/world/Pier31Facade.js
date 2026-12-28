import * as THREE from 'three';
import { archedBay } from './PierOne.js';
import { corniceMoulding, vaultLining } from './PierBulkhead.js';
import { facadeLettering } from './FacadeLettering.js';
import { pier31Entrance } from './Pier31Entrance.js';
import { turned } from './WaterfrontFixtures.js';

// The opening and sidewalk use the existing survey. Relief and profiles are
// estimates from Mjrmtg's 2012 elevation and Mike Peel's 2015 upward view.
const radius=5.83, rise=6.05, spring=4.85, half=12.55;

export function pier31Finishes(shared,solid) {
  const stucco=shared.stucco.clone();
  stucco.color.set('#c4c8c9');stucco.emissive.set('#929a9d');
  stucco.emissiveMap=stucco.map;stucco.emissiveIntensity=.35;
  const stone=solid('#e5e6e3'), edge=solid('#bec0bf'), joint=solid('#858686');
  stone.emissive.set('#b7b4ad');stone.emissiveIntensity=.30;
  const cool=stone.clone(),warm=stone.clone();
  cool.color.set('#dadddd');warm.color.set('#e8e5de');
  return {...shared,stucco,stone,edge,joint,archTones:[stone,cool,stone,warm,stone]};
}

// Radius offset and outward depth in metres. The close view of Pier 31
// shows a rounded outer bead, a recessed joint, then a second shoulder
// running around the vault just in front of the steel infill.
const pier31Lining=[
  [.065,.16],[.034,.175],[-.007,.166],[-.045,.135],[-.076,.083],[-.094,.018],
  [-.094,-.049],[-.073,-.071],[-.073,-.097],[-.103,-.12],[-.15,-.26],
  [-.203,-.59],[-.188,-.61],[-.207,-.632],[-.25,-1.15],[-.25,-1.29],
  [-.30,-1.32],[-.49,-1.40],[-.565,-1.48],[-.60,-1.62],[-.60,-2.56],
];
const pier29Lining=[[.065,.16],[.015,.12],[-.06,.055],[-.11,-.08],[-.14,-.19],[-.18,-.22],[-.26,-.46],[-.60,-2.47]];

// The paired North Point pavilions have the same surveyed opening.
export function northPointArchStones(batch,w,m,{count=31,keyWidth=1,keyHeight=1.87,profile=pier29Lining,liningStops}={}) {
  const at=(a,offset,d)=>w.point((radius+offset)*Math.cos(a),spring+(rise+offset)*Math.sin(a),d);
  const lining=vaultLining(w,2.47,liningStops ?? [[0,'#dfdcd3'],[.15,'#c5c0b6'],[.65,'#a09c94'],[1,'#716e68']]);
  // Continue the bullnose and splayed soffit straight down each jamb.
  for(let j=1;j<profile.length;j++){
    const [a,d]=profile[j-1],[b,e]=profile[j],mat=j<=3?m.edge:lining;
    for(let i=0;i<64;i++){
      const t=i*Math.PI/64,s=(i+1)*Math.PI/64;
      batch.quad(mat,at(t,a,d),at(s,a,d),at(s,b,e),at(t,b,e));
    }
    for(const side of [-1,1]){
      const x=side*(radius+a),u=side*(radius+b);
      batch.quad(mat,w.point(x,.056,d),w.point(x,spring,d),w.point(u,spring,e),w.point(u,.056,e));
    }
  }
  // Each wedge has a bevel and a darker recessed bed. The keystone stands proud.
  const key=Math.floor(count/2), pitch=Math.PI/(count-1+keyWidth);
  for(let i=0;i<count;i++){
    const a=(i+(i>key?keyWidth-1:0))*pitch,b=a+pitch*(i===key?keyWidth:1);
    const top=i===key?keyHeight:1.57, d=i===key ? .27 : .18;
    const ring=(l,r,inner,outer,depth)=>[at(l,inner,depth),at(r,inner,depth),at(r,outer,depth),at(l,outer,depth)];
    batch.quad(m.joint,...ring(a,b,.055,top,.032));
    const base=ring(a+.0018,b-.0018,.055,top,.045);
    const face=ring(a+.0043,b-.0043,.083,top-.032,d);
    batch.quad(m.archTones ? m.archTones[i%m.archTones.length] : m.stone,...face);
    for(let j=0;j<4;j++)batch.quad(m.edge,base[j],base[(j+1)%4],face[(j+1)%4],face[j]);
  }
}

export function northPointEntrancePier(batch,w,m,side,course=.69,plinth=null) {
  const span=(a,b)=>side<0?[-b,-a]:[a,b];
  const box=(mat,a,b,lo,hi,back,face)=>w.box(mat,...span(a,b),lo,hi,back,face);
  const footing=1.96;
  // A continuous plinth reaches the arch jamb. Above it the pier tapers
  // independently of the ring and its narrow light is set back in the plaster.
  if(plinth)plinth(batch,w,m,side,radius,half);
  else for(const [lo,hi,d] of [[.055,.22,.31],[.22,.96,.255],[.96,1.08,.32],[1.08,1.64,.19],[1.64,1.78,.32],[1.78,footing,.37]])
    box(m.stucco,radius,half,lo,hi,-.32,d);
  for(let y=footing;y<spring-.01;y+=course)
    box(m.stone,radius+.06,radius+1.56,y,Math.min(y+course-.035,spring),-.02,.17);
  const light=10.28, left=light-.35, right=light+.35;
  const body=(y,inner,outer,d)=>[inner,outer,outer,inner].map((u,i)=>w.point(side*u,y,i<2?d:-.26));
  function taper(lo,hi,l0,r0,l1,r1,d0,d1){
    const p=body(lo,l0,r0,d0),q=body(hi,l1,r1,d1);
    for(let j=0;j<4;j++)batch.quad(m.stucco,p[j],p[(j+1)%4],q[(j+1)%4],q[j]);
    batch.quad(m.edge,...p);batch.quad(m.stucco,...q);
  }
  taper(footing,2.12,7.94,12.51,7.95,12.50,.30,.30);
  taper(2.12,4.12,7.95,left,7.99,left,.30,.26);
  taper(2.12,4.12,right,12.50,right,12.46,.30,.26);
  box(m.iron,left,right,2.12,4.12,-.27,-.18);
  taper(4.12,10.74,7.99,12.46,8.12,12.33,.26,.14);
  box(m.edge,8.03,12.45,10.74,10.86,-.16,.28);
  box(m.stone,7.96,12.50,10.86,11.04,-.16,.32);
  box(m.stucco,8.07,12.41,11.04,12.74,-.18,.18);
  // The spandrel behind the pier stops at the recessed light.
  box(m.stucco,radius,half,.055,12.90,-.40,-.29);
}

function pediment(batch,w,m) {
  const crest=[[-12.55,14.04],[-8.16,14.04],[-7.92,13.61],[-1.16,16.02],[-1.16,16.47],
    [1.16,16.47],[1.16,16.02],[7.92,13.61],[8.16,14.04],[12.55,14.04]];
  // The raised parapet screens the lower flat roof. Give the coping a narrow
  // return and close its back, visible when walking past the end of the wing.
  for(let i=1;i<crest.length;i++){
    const [a,y]=crest[i-1],[b,h]=crest[i];
    batch.quad(m.stucco,w.point(a,12.88,0),w.point(b,12.88,0),w.point(b,h,0),w.point(a,y,0));
    batch.quad(m.stucco,w.point(b,10.95,-.68),w.point(a,10.95,-.68),w.point(a,y,-.68),w.point(b,h,-.68));
    batch.quad(m.roof,w.point(a,y,0),w.point(b,h,0),w.point(b,h,-.68),w.point(a,y,-.68));
  }
  for(const u of [-half,half])w.box(m.stucco,u-.035,u+.035,10.95,14.04,-.68,0);
  corniceMoulding(batch,w,crest,[[0,-.72],[.08,-.72],[.10,.095],[.015,.095],[-.015,.045],[-.015,-.025]],
    [m.roof,m.edge,m.stone,m.edge,m.joint,m.stucco]);
  const rake=[[-12.60,12.83],[-8.07,12.83],[-7.86,12.63],[0,15.45],[7.86,12.63],[8.07,12.83],[12.60,12.83]];
  // Plain projecting fascia with a drip and a recessed bed below the
  // rake. The surviving street elevation has no row of dentils here.
  corniceMoulding(batch,w,rake,[[.075,-.05],[.09,.55],[.045,.63],[-.245,.63],
    [-.275,.594],[-.275,.51],[-.236,.49],[-.236,.43],[-.32,.25],[-.405,.18],[-.405,-.03]],
    [m.roof,m.edge,m.stone,m.edge,m.stone,m.joint,m.joint,m.edge,m.stone,m.joint,m.stucco]);
}

export function buildPier31Pavilion(batch,w,parent,m) {
  archedBay(batch,w,m,0,radius,rise,spring,12.90,.14,0);
  northPointArchStones(batch,w,m,{profile:pier31Lining});
  // Fine joints divide the round bead into shorter cast sections.
  for(let i=1;i<31;i++){
    const angle=i*Math.PI/31;
    const point=([r,d],side)=>w.point((radius+r-.002)*Math.cos(angle+side*.0008),
      spring+(rise+r-.002)*Math.sin(angle+side*.0008),d+.002);
    for(let j=1;j<=6;j++){
      const a=pier31Lining[j-1],b=pier31Lining[j];
      batch.quad(m.joint,point(a,-1),point(a,1),point(b,1),point(b,-1));
    }
  }
  for(const side of [-1,1]){
    northPointEntrancePier(batch,w,m,side,(spring-1.96)/4);
    const span=(a,b)=>side<0?[-b,-a]:[a,b];
    // Return the plaster behind the arch stones and through the gap to
    // the tapered pier. The two pier lights stay set back in the reveal.
    w.box(m.stucco,...span(radius,8.20),1.96,12.89,-.30,0);
    w.box(m.edge,...span(radius,half),1.74,1.78,.31,.335);
    w.box(m.edge,...span(9.88,10.68),2.10,2.15,-.20,.33);
    w.panel(m.glass,...span(9.98,10.58),2.17,4.07,-.174);
    w.box(m.frame,...span(10.26,10.30),2.17,4.07,-.175,-.145);
    for(const y of [2.78,3.43])w.box(m.frame,...span(9.98,10.58),y,y+.037,-.175,-.14);
  }
  pediment(batch,w,m);
  facadeLettering(parent,w,'· PIER · 31 ·',0,13.56,.055,4.95,1.22,'#474640','Georgia',{archRise:.16,weight:500});
  pier31Entrance(batch,w,m,parent);
  const [x,,z]=w.point(0,0,-1.03);
  turned(batch,m.lip,x,z,[[15.8,.065],[23.55,.035],[23.61,.07],[23.72,.018]],10);
}

function dividedSash(w,m,glass,l,r,hi,upper,door,bay) {
  const mid=(l+r)/2, bottom=upper?6.57:.98;
  w.panel(m.iron,l,r,door ? .055 : bottom,hi,-.43);
  const transom=upper?7.59:3.78;
  // Hopper glazing is consistently darker beneath the head of the lower opening.
  const sections=[[bottom+.06,transom-.052],[transom+.06,hi-.07]];
  for(let row=0;row<sections.length;row++){
    const [lo,top]=sections[row], shade=upper ? .49 : row ? .38 : .85;
    glass.addPanel(w,[l+.055,r-.055],[lo,top],{columns:[bay,bay+1],rows:[row,row+1],
      depth:-.40,filter:[shade,shade*1.02,shade*.98],interiorGlow:row===0 ? .09 : .015});
    const cols=upper?2:4,rows=upper?2:row?2:4;
    for(let k=1;k<cols;k++){
      const x=l+(r-l)*k/cols;
      w.panel(m.frame,x-.025,x+.025,lo,top,-.365);
    }
    for(let k=1;k<rows;k++){
      const y=lo+(top-lo)*k/rows;
      w.panel(m.frame,l+.055,r-.055,y-.025,y+.025,-.365);
    }
  }
  w.box(m.iron,l,r,transom-.055,transom+.055,-.421,-.32);
  if(door){
    // The service leaf occupies only the middle of the tall window.
    const leaf=.47;
    w.box(m.iron,mid-leaf,mid+leaf,.055,2.23,-.385,-.285);
    w.panel(m.frame,mid-leaf+.055,mid+leaf-.055,.12,2.16,-.26);
    for(const [a,b] of [[l,mid-leaf],[mid+leaf,r]]){
      w.box(m.stucco,a,b,.055,bottom,-.40,.08);
      w.box(m.edge,a,b,bottom-.075,bottom+.014,-.38,.105);
    }
  }else w.box(m.edge,l-.075,r+.075,bottom-.085,bottom+.015,-.43,.095);
  if(!upper){
    w.box(m.stucco,l-.14,r+.14,hi,hi+.12,-.44,.065);
    for(const u of [l,r-.065])w.box(m.edge,u,u+.065,door ? .055 : bottom,hi,-.43,-.13);
  }
}

// One narrow door bay abuts either side of the pavilion. Wide bays have two
// hopper-transom windows below and four double-hung windows under the cornice.
export function pier31Wing(w,m,glass,stations,doorBay) {
  const first=stations[0],last=stations.at(-1);
  w.box(m.stucco,first,last,.055,11.12,-10.8,-.45);
  for(let bay=0;bay<stations.length-1;bay++){
    const a=stations[bay],b=stations[bay+1],width=b-a,door=bay===doorBay;
    w.box(m.stucco,a,b,4.88,6.57,-.45,0);
    w.box(m.stucco,a,b,8.64,11.12,-.45,0);
    for(const upper of [false,true]){
      const count=(door?1:2)*(upper?2:1),aperture=upper ? .95 : 1.68;
      const lo=upper ? 6.57 : door ? .055 : .98, hi=upper?8.64:4.88;
      if(!upper && !door)w.box(m.stucco,a,b,.055,lo,-.45,.075);
      let previous=a;
      for(let j=0;j<count;j++){
        const x=a+width*(.12+.76*(j+.5)/count), l=x-aperture/2, r=x+aperture/2;
        w.box(m.stucco,previous,l,lo,hi,-.45,0);
        if(door && !upper)w.box(m.stucco,previous,l,.055,.98,-.45,.075);
        dividedSash(w,m,glass,l,r,hi,upper,door && !upper,bay*4+j);
        previous=r;
      }
      w.box(m.stucco,previous,b,lo,hi,-.45,0);
      if(door && !upper)w.box(m.stucco,previous,b,.055,.98,-.45,.075);
    }
    if(bay>0)for(let y=1.05;y<8.68;y+=.65)
      w.box(m.stone,a-.70,a+.70,y,Math.min(y+.606,8.68),-.02,.15);
  }
  for(const [lo,hi,d] of [[8.65,8.85,.14],[9.52,9.69,.22],[9.69,10.04,.36],[10.96,11.17,.21]])
    w.box(m.stone,first,last,lo,hi,-.14,d);
}

// The landing looks directly at the two-bay end of the Pier 31 bulkhead.
// Port district survey §7 pp. 107–108, August 2024 entrance view and
// September 2026 street view. Rear spacing and parapet depth estimated.
// Use a shell here so the lower roof stays inside the three parapets.
export function landingWing(batch,wall,[a,b,c,d],m,glass){
  const street=wall(a,d),court=wall(b,a),rear=wall(c,b);
  const depth=court.length;
  const plaster=m.stucco.clone();
  plaster.color.set('#deddd6');
  plaster.emissive.set('#bcbbb9');
  plaster.map=plaster.emissiveMap=m.stucco.map.clone();
  plaster.map.repeat.set(1/10.4,1/5.2);
  const shade=m.edge.clone();
  shade.color.set('#898780');
  const frame=m.frame.clone();
  frame.color.set('#68655d');
  const finishes={...m,frame};
  function elevation(w,piers,door=false){
    const L=w.length, skin=plaster.clone();
    skin.userData.wallBasis=[w.tx,w.tz];
    for(let i=1;i<piers.length;i++){
      const left=piers[i-1],right=piers[i];
      const service=door && i===piers.length-1;
      const single=service || w===court;
      const a=left+(i===1?.97:.65), b=right-(right===L?.97:.65);
      w.box(skin,left,right,4.88,6.57,-.47,0);
      w.box(skin,left,right,8.64,11.06,-.47,0);
      if(!service)w.box(skin,left,right,.055,.98,-.47,0);
      for(const upper of [false,true]){
        const lo=upper?6.57:service?.055:.98, hi=upper?8.64:4.88;
        const n=(single?1:2)*(upper?2:1);
        const half=upper?.51:.91;
        let last=left;
        for(let j=0;j<n;j++){
          const x=a+(b-a)*(j+.5)/n, l=x-half, r=x+half;
          w.box(skin,last,l,lo,hi,-.47,0);
          dividedSash(w,finishes,glass,l,r,hi,upper,!upper&&service,j);
          // Recess the wood frames behind the returned stone reveals.
          for(const u of [l,r-.065])w.box(m.stone,u,u+.065,lo,hi,-.35,-.087);
          w.box(shade,l,r,hi-.13,hi,-.41,-.08);
          if(!service||upper)w.box(m.stone,l-.12,r+.12,lo-.13,lo-.045,-.16,.17);
          last=r;
        }
        w.box(skin,last,right,lo,hi,-.47,0);
      }
    }
    for(const x of piers){
      const a=Math.max(0,x-(x===L?.97:.62)),b=Math.min(L,x+(x===0?.97:.62));
      w.box(m.edge,a,b,.055,1.04,-.1,.2);
      for(let j=0;j<12;j++){
        const y=1.04+j*.635;
        w.box(m.stone,a,b,y,y+.598,-.04,.15);
      }
    }
    // A deep fascia and stepped shadow courses wrap the corner. The
    // street and rear runs cover the exposed ends of the short wall.
    for(const [lo,hi,d,mat] of [[.055,.28,.14,m.edge],[.28,.84,.086,m.stone],
      [.84,.97,.145,m.edge],[8.64,8.87,.18,m.stone],[9.36,9.54,.15,m.edge],
      [9.54,9.68,.27,m.stone],[9.68,9.94,.48,m.stone],[9.94,10.06,.53,m.edge],
      [10.06,10.14,.38,m.stone],[10.96,11.17,.23,m.stone]]){
      const over=w===court?0:d;
      const from=w===rear?0:-over, to=w===street?L:L+over;
      if(w===street && hi<1){
        // Leave the narrow service threshold free of plinth courses.
        const mid=(piers.at(-2)+L)/2-.16;
        w.box(mat,from,mid-.48,lo,hi,-.09,d);
        w.box(mat,mid+.48,to,lo,hi,-.09,d);
      }else w.box(mat,from,to,lo,hi,-.09,d);
    }
  }
  elevation(street,[0,11.48,street.length],true);
  elevation(court,[0,court.length/2,court.length]);
  elevation(rear,[0,rear.length/2,rear.length]);

  const membrane=m.roof.clone();
  membrane.map=new THREE.TextureLoader().load(new URL('./textures/pier-17-roof-finish.webp',import.meta.url).href);
  membrane.map.colorSpace=THREE.SRGBColorSpace;
  membrane.map.wrapS=membrane.map.wrapT=THREE.RepeatWrapping;
  membrane.map.repeat.set(.14,.18);
  membrane.map.rotation=Math.atan2(-street.tz,street.tx);
  membrane.userData.groundTiling=true;
  const L=street.length;
  for(const d of [.42,depth-.42]){
    const point=(u,z,h)=>street.point(u,h,-z);
    batch.quad(membrane,point(.42,d,10.21),point(L,d,10.21),
      point(L,depth/2,10.39),point(.42,depth/2,10.39));
    const inner=d<depth/2?d+.21:d-.21;
    batch.quad(m.edge,point(.42,d,10.5),point(L,d,10.5),
      point(L,inner,10.2),point(.42,inner,10.2));
  }
  street.box(m.edge,L-.16,L,10.18,11.1,-depth,-.42);
  // Low rectangular covers lie below the coping in the overhead view.
  // Their heights and spacing are estimated from the parapet width.
  for(const u of [4.1,9.6]){
    street.box(shade,u-1.83,u+1.83,10.24,10.54,-6.52,-4.76);
    street.box(m.edge,u-1.9,u+1.9,10.54,10.63,-6.61,-4.67);
  }
}
