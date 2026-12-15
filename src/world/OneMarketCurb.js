import { turned } from './WaterfrontFixtures.js';

// Dead.rabbit's court photograph, April 2021. The white hydrant sits between
// two yellow-capped meters along the service bay and the adjoining storefront.
// Positions and heights are estimates relative to the existing sidewalk edge.
const meters = [
  {x:-326.50,z:-84.32,r:.12,name:'Steuart parking meter'},
  {x:-317.15,z:-84.13,r:.12,name:'Steuart storefront meter'},
];
const hydrant = {x:-324.94,z:-84.27,r:.21,name:'Steuart white hydrant'};

export function addOneMarketCurbCollisions(colliders) {
  for (const {x,z,r,name} of [...meters,hydrant]) {
    colliders.push({name,minX:x-r,maxX:x+r,minZ:z-r,maxZ:z+r});
  }
}

export function buildOneMarketCurb(batch,wall,solid,paving,buildingWalk) {
  // Only the photographed stretch under the service windows and clay planter.
  // Follow the existing sidewalk centreline and keep its original walking grade.
  const [[ax,az],[bx,bz]]=buildingWalk;
  const slope=(bz-az)/(bx-ax);
  const edge=(x,offset)=>[x,az+(x-ax)*slope+offset*Math.hypot(1,slope)];
  const length=[-338.55,-313.85];
  const sidewalk=paving.clone();
  sidewalk.map=paving.map.clone();
  sidewalk.map.repeat.setScalar(2.1);
  sidewalk.map.rotation=Math.atan(slope);
  sidewalk.color.set('#a17675');
  sidewalk.polygonOffset=true;
  sidewalk.polygonOffsetFactor=-1;
  sidewalk.polygonOffsetUnits=-1;
  batch.strip(sidewalk,length.map(x=>edge(x,.07)),4.15,.013);
  const concrete=solid('#aba69a'), paint=solid('#cbbb72');
  batch.strip(concrete,length.map(x=>edge(x,-2.065)),.165,.014);
  const curb=wall(edge(length[1],-2.148),edge(length[0],-2.148));
  curb.panel(concrete,0,curb.length,-.079,.014,0);
  // Small interruptions expose concrete between adjoining lengths of paint.
  for(const [from,to] of [[-338.55,-333.46],[-333.43,-327.62],[-327.57,-320.95],[-320.92,-313.85]]) {
    batch.strip(paint,[edge(from,-2.10),edge(to,-2.10)],.086,.017);
  }
  const steel=solid('#939a99',.54), dark=solid('#30383e',.42);
  const cap=solid('#dcce59',.48), white=solid('#e1e3db',.63);
  white.emissive.set('#595a53');
  white.emissiveIntensity=.40;
  const band=solid('#8e805c');
  for(const {x,z} of meters){
    const facing=wall([x,z],[x-1,z-.02]);
    turned(batch,steel,x,z,[[.012,.067],[.043,.064],[.058,.042],[1.09,.038]],10);
    turned(batch,band,x,z,[[.51,.041],[.68,.041]],10);
    // Oval housing and arched cap; the inset visor stays dark below the yellow edge.
    const shell=(material,sections)=>{
      const point=(section,i)=>{
        const [y,rx,rz]=section, angle=i*Math.PI/8;
        return facing.point(rx*Math.cos(angle),y,rz*Math.sin(angle));
      };
      for (let j=1;j<sections.length;j++) for(let i=0;i<16;i++)
        batch.quad(material,point(sections[j-1],i),point(sections[j],i),point(sections[j],i+1),point(sections[j-1],i+1));
    };
    shell(dark,[[.99,.056,.051],[1.045,.088,.078],[1.18,.097,.081],[1.31,.128,.090],[1.41,.123,.084]]);
    shell(cap,[[1.386,.126,.089],[1.468,.119,.086],[1.493,.086,.061],[1.508,.038,.033],[1.51,0,0]]);
    facing.panel(dark,-.060,.060,1.402,1.457,.087);
    facing.panel(steel,-.047,.047,1.265,1.304,.091);
    facing.box(dark,-.053,.053,1.198,1.214,.078,.097);
  }

  const h=hydrant, nozzle=wall([h.x,h.z],[h.x-1,h.z-.02]);
  turned(batch,white,h.x,h.z,[[.012,.146],[.041,.153],[.066,.123],[.12,.105],
    [.38,.095],[.52,.112],[.55,.138],[.585,.138],[.60,.118],[.65,.083],[.67,.034]],14);
  turned(batch,white,h.x,h.z,[[.665,.043],[.71,.037],[.71,0]],6);
  for(const side of [-1,1]){
    const ring=(u,r,i)=>nozzle.point(side*u,.405+r*Math.cos(i*Math.PI/5),r*Math.sin(i*Math.PI/5));
    const neck=[[.076,.069],[.138,.074],[.142,.087],[.17,.087],[.185,.062],[.207,.043]];
    for(let j=1;j<neck.length;j++)for(let i=0;i<10;i++){
      batch.quad(white,ring(...neck[j-1],i),ring(...neck[j],i),ring(...neck[j],i+1),ring(...neck[j-1],i+1));
    }
    for(let i=0;i<10;i++)batch.triangle(white,ring(.207,0,0),ring(.207,.043,i),ring(.207,.043,i+1));
  }
}
