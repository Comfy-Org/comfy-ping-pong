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

// The Steuart photograph resolves the loading-zone cap. The sloping LCD,
// card slot and four keys follow SFMTA's 2014 single-space meter photograph.
function meterControls(batch,face,m) {
  const point=(u,y,relief)=>face.point(u,y,.116-(y-1.31)*.21+relief);
  function panel(mat,a,b,lo,hi,relief=0) {
    batch.quad(mat,point(a,lo,relief),point(b,lo,relief),point(b,hi,relief),point(a,hi,relief));
  }
  const lip=[[-.079,1.273],[.079,1.273],[.091,1.286],[.086,1.448],
    [.071,1.464],[-.071,1.464],[-.086,1.448],[-.091,1.286]];
  const center=point(0,1.37,0);
  for(let i=0;i<lip.length;i++){
    const a=lip[i],b=lip[(i+1)%lip.length],frontA=point(...a,0),frontB=point(...b,0);
    batch.triangle(m.steel,center,frontA,frontB);
    batch.quad(m.steel,frontA,frontB,point(b[0]*1.055,b[1],-.045),point(a[0]*1.055,a[1],-.045));
  }
  panel(m.dark,-.073,.073,1.351,1.449,.0015);
  panel(m.lcd,-.064,.064,1.362,1.438,.003);
  // Three seven-segment digits printed at the scale of the actual display.
  function digit(x,nine) {
    const y=1.385,w=.020,h=.031,t=.0028,ink=m.ink;
    panel(ink,x,x+w,y+h-t,y+h,.004);
    panel(ink,x,x+w,y,y+t,.004);
    panel(ink,x+w-t,x+w,y+t,y+h-t,.004);
    panel(ink,x,x+t,nine?y+h*.50:y+t,y+h-t,.004);
    if(nine)panel(ink,x,x+w,y+h*.46,y+h*.46+t,.004);
  }
  digit(-.045,false);digit(-.009,false);digit(.018,true);
  for(const y of [1.394,1.405])panel(m.ink,-.017,-.014,y,y+.003,.004);
  panel(m.dark,-.074,-.013,1.292,1.326,.004);
  panel(m.ink,-.065,-.020,1.298,1.306,.005);
  for(const [x,y,mat] of [[.005,1.313,m.blue],[.037,1.313,m.green],[.005,1.290,m.blue],[.037,1.290,m.red]]){
    panel(mat,x,x+.026,y,y+.017,.005);
    panel(m.key,x+.006,x+.020,y+.008,y+.0095,.006);
    if(mat===m.blue && y>1.30)panel(m.key,x+.012,x+.014,y+.004,y+.013,.006);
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
  // Across the shaded street the white enamel still picks up blue skylight.
  white.emissive.set('#a8b8bd');
  white.emissiveIntensity=.70;
  const band=solid('#8e805c');
  const controls={steel,dark,lcd:solid('#788b80'),ink:solid('#303c39'),
    key:solid('#ddddcb'),blue:solid('#416696'),green:solid('#34785c'),red:solid('#9f4c42')};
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
    meterControls(batch,wall([x,z],[x+1,z+.02]),controls);
  }

  const h=hydrant, nozzle=wall([h.x,h.z],[h.x-1,h.z-.02]);
  // From the bocce courts the bonnet reads blue above a dark projecting
  // lip. The cylindrical white barrel continues almost to the pavement.
  // Dimensions are estimated from its silhouette beside the parking meter.
  const bonnet=solid('#245497',.54),rim=solid('#203e65',.62);
  bonnet.emissive.set('#174573');bonnet.emissiveIntensity=.46;
  turned(batch,white,h.x,h.z,[[.012,.150],[.024,.153],[.040,.145],[.079,.138],
    [.430,.137],[.484,.142],[.504,.158],[.516,.164],[.532,.163]],32);
  turned(batch,rim,h.x,h.z,[[.528,.162],[.533,.179],[.542,.183],[.551,.183]],32);
  turned(batch,bonnet,h.x,h.z,[[.551,.183],[.561,.178],[.566,.159],
    [.584,.154],[.603,.148],[.622,.140],[.640,.131],[.655,.121],
    [.670,.108],[.679,.095],[.686,.077],[.691,.058],[.694,.041],[.695,.025]],32);
  turned(batch,bonnet,h.x,h.z,[[.692,.029],[.704,.027],[.708,.022],[.708,0]],6);
  const neck=[[.117,.060],[.150,.067],[.161,.074],[.175,.074],[.183,.061],
    [.193,.057],[.201,.043],[.209,.033]];
  for(const side of [-1,1]){
    const ring=(u,r,i)=>nozzle.point(side*u,.335+r*Math.cos(i*Math.PI/8),r*Math.sin(i*Math.PI/8));
    for(let j=1;j<neck.length;j++)for(let i=0;i<16;i++){
      batch.quad(white,ring(...neck[j-1],i),ring(...neck[j],i),ring(...neck[j],i+1),ring(...neck[j-1],i+1));
    }
    for(let i=0;i<16;i++)batch.triangle(white,ring(.209,0,0),ring(.209,.033,i),ring(.209,.033,i+1));
  }
  // Small grey boss facing the courts, between the pale side outlets.
  const boss=[[.127,.045],[.141,.048],[.155,.044],[.165,.031],[.172,.025],[.172,0]];
  const ring=(d,r,i)=>nozzle.point(r*Math.cos(i*Math.PI/8),.326+r*Math.sin(i*Math.PI/8),d);
  for(let j=1;j<boss.length;j++)for(let i=0;i<16;i++){
    batch.quad(j<3?white:steel,ring(...boss[j-1],i),ring(...boss[j-1],i+1),
      ring(...boss[j],i+1),ring(...boss[j],i));
  }
}
