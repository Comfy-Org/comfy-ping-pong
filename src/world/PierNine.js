// © OpenStreetMap contributors: Pier 9 (25478417), Herb Caen Way (659132373),
// west sidewalk (774711632), entrance, bicycle racks and palm survey nodes.
// Bay proportions and vertical dimensions are estimated from Michael Rivera's
// 2012 elevation and the Port's June 2024 retrofit presentation, slide 20.
import * as THREE from 'three';
import { surveyedTracks } from './ChestnutStreetcar.js';
import { palmMedianPaving } from './WaterfrontPalms.js';
import { pierPoint as xy, pierCoordinates } from './PierOne.js';
import { allowFootprint } from './WalkableFootprint.js';
import { beam, bikeHoop, turned } from './WaterfrontFixtures.js';
import { buildFreightBulkhead } from './PierBulkhead.js';

const center=-429.78,face=6.79;
const faceAt=u=>face-(u-center)*.0216;
const curbAt=u=>-3.74-(u+374)*.02;
const westAt=u=>-42.88-(u+358.73)*.0195;
const end=-466;
const racks=[[-414.84,4.89],[-443.27,5.58]];
const lampSite=[-443.37,-2.56];
export const pierNinePalms=[[-403.14,-16.53],[-403.74,-27.8],[-421.3,-17.12],
  [-421.89,-27.88],[-451.43,-14.80],[-451.67,-25.80]].map(xy);
const zone={id:'pier-nine',name:'Pier 9 · The Embarcadero'};
const frontage=[[-372.8,curbAt(-372.8)],[end,curbAt(end)],[end,18.82],
  [-454.55,18.62],[-454.55,faceAt(-454.55)], [center-4.51,faceAt(center-4.51)],
  [center-4.51,faceAt(center-4.51)+4.20],[center+4.51,faceAt(center+4.51)+4.20],
  [center+4.51,faceAt(center+4.51)],[-405.20,faceAt(-405.20)],[-405.52,16.9],
  [-400.20,17.15],[-372.8,16.82]];
const westWalk=[[-371,westAt(-371)-2.15],[end,westAt(end)-2.15],
  [end,westAt(end)+2.15],[-371,westAt(-371)+2.15]];
const platformLink=[[-386.4,-16.15],[-398.36,-15.91],[-400.82,-15.83],[-400.89,-18.99],
  [-398.46,-18.97],[-398.40,-17.53],[-386.4,-17.78]];
export function pierNineZone(x,z){
  const [u,v]=pierCoordinates(x,z);
  if(u>=-389 && v< -6 && v> -40)return null;
  return u>=end && u< -373.7 && v>=-50 && v<=19.4 ? zone:null;
}
export function allowPierNine(extend,colliders){
  for(const ring of [frontage,westWalk,platformLink])allowFootprint(ring.map(xy),extend,.15,.24);
  // Three small boxes follow each flared gate foot along the angled
  // reveal. Leave the original recess and its back stop intact.
  const scale=Math.hypot(1,.0216);
  for(const a of [-4.58,4.58])for(const d of [-.45,-.20,.05]){
    const [x,z]=xy([center+(a-.0216*d)/scale,face-(d+.0216*a)/scale]);
    colliders.push({name:'Pier 9 gate foot',minX:x-.104,maxX:x+.104,minZ:z-.14,maxZ:z+.14});
  }
  for(const [u,v] of racks){
    for(const delta of [-.44,.44]){
      const [x,z]=xy([u+delta,v]);
      colliders.push({name:'Pier 9 bicycle stand',minX:x-.12,maxX:x+.12,minZ:z-.46,maxZ:z+.46});
    }
  }
  const [x,z]=xy(lampSite);
  colliders.push({name:'Pier 9 streetlight',minX:x-.32,maxX:x+.32,minZ:z-.32,maxZ:z+.32});
}

// The curb lamp in the west elevation has a pale skirted foot and pendant
// glass below two swept arms. Heights and cast sections are photo estimates.
function pierNineStreetLamp(batch,wall,solid) {
  const [u,v]=lampSite, [x,z]=xy(lampSite);
  const w=wall([x,z],xy([u+1,v]));
  const shaft=solid('#889593',.62), base=solid('#acb4b0',.74);
  const casting=solid('#566561',.53), lip=solid('#83968e',.51), glass=solid('#dce1dc',.39);
  turned(batch,base,x,z,[[.035,.32],[.09,.34],[.15,.32],[.21,.27],[.80,.235],
    [.84,.28],[.96,.28],[1.00,.24],[1.20,.22],[1.24,.17],[1.30,.14]],12);
  turned(batch,shaft,x,z,[[1.20,.15],[1.34,.137],[11.93,.088],[11.99,.143],
    [12.09,.15],[12.14,.13],[12.30,.125],[12.38,.17],[12.44,.16],[12.44,0]],16);
  for(const side of [-1,1]) {
    const at=(a,h)=>w.point(side*a,h,0);
    const curve=[[.06,12.04],[.32,12.15],[.56,12.36],[.80,12.64],
      [1.04,12.77],[1.18,12.74],[1.23,12.61]];
    for(let j=1;j<curve.length;j++)
      beam(batch,casting,at(...curve[j-1]),at(...curve[j]),.067);
    beam(batch,lip,at(.13,12.38),at(.38,12.38),.052);
    beam(batch,lip,at(.38,12.38),at(.68,12.50),.047);
    const [lx,,lz]=at(1.23,0);
    turned(batch,casting,lx,lz,[[12.11,.235],[12.16,.255],[12.23,.22],
      [12.34,.168],[12.42,.14],[12.44,.17],[12.49,.14],[12.53,.083],[12.66,.049]],20);
    turned(batch,glass,lx,lz,[[11.63,0],[11.64,.035],[11.70,.097],[11.83,.156],
      [12.03,.201],[12.12,.203]],20);
    turned(batch,lip,lx,lz,[[12.075,.203],[12.086,.215],[12.126,.219],[12.139,.207]],20);
  }
}

export function buildPierNine(batch,ground,wall,solid,parent,concrete,roads,buildings,project,paving){
  buildFreightBulkhead(batch,wall,solid,parent,buildings,project,{center,face,faceAt,number:9,halfWidth:24.34,rollerDoor:false});
  const iron=solid('#535f60',.4),edge=solid('#9b9990'),joint=solid('#8a8981');
  const strip=(material,a,b,width,y)=>batch.strip(material,[xy(a),xy(b)],width,y);
  // The driveway lines up with the freight arch. Its flare and 1.85 m
  // slope are estimated from the west elevation. Use the same grade for feet.
  const run=1.85,half=4.6,flare=1.25;
  // Use the same aggregate on the driveway and its flares. Align the
  // poured bays with the curb instead of the rectangular world grid.
  const apron=solid('#eeece6');
  apron.map=new THREE.TextureLoader().load(new URL('./textures/transit-concrete.webp',import.meta.url).href);
  apron.map.colorSpace=THREE.SRGBColorSpace;
  apron.map.wrapS=apron.map.wrapT=THREE.RepeatWrapping;
  apron.map.repeat.setScalar(.28);
  apron.map.anisotropy=8;
  apron.userData.groundTiling=true;
  const ramp=apron.clone();
  ramp.color.set('#d4d1c8');
  const at=(u,d=0)=>[u,curbAt(u)+d];
  const cut=[center+half,center-half],lip=cut.map(u=>at(u));
  const corners=[at(cut[0]+flare),at(cut[1]-flare)];
  const landing=cut.map(u=>at(u,run));
  ground.floor(apron,[at(-389),corners[0],...landing,corners[1],at(end),[end,18.82],[-451.5,18.57],
    [-405.83,16.79],[-400.13,17.27],[-389,17.07]].map(xy),.054);
  const grade=(x,z)=>{
    const [u,v]=pierCoordinates(x,z);
    return -.085+.139*(v-curbAt(u))/run;
  };
  ground.floor(ramp,[lip[0],...landing,lip[1]].map(xy),grade);
  for(const i of [0,1]){
    const sign=i===0?1:-1;
    ground.floor(ramp,[corners[i],landing[i],lip[i]].map(xy),
      (x,z)=>grade(x,z)+.139*sign*(pierCoordinates(x,z)[0]-cut[i])/flare);
  }
  ground.floor(concrete,westWalk.map(xy),.051);
  // Close the exposed edge of the opposite sidewalk and carry the
  // rounded curb down to the asphalt without widening the walking area.
  const west=wall(xy(westWalk[2]),xy(westWalk[3]));
  const curb=[[0,.051],[-.12,.051],[-.16,.022],[-.175,-.067],[-.48,-.085]];
  for(let j=1;j<curb.length;j++){
    const [d,y]=curb[j-1],[e,h]=curb[j];
    batch.quad(j===3?edge:concrete,west.point(0,y,d),west.point(west.length,y,d),
      west.point(west.length,h,e),west.point(0,h,e));
  }
  ground.floor(concrete,platformLink.map(xy),.122);
  for(let i=1;i<platformLink.length;i++){
    const side=wall(xy(platformLink[i-1]),xy(platformLink[i]));
    side.panel(edge,0,side.length,-.09,.122);
  }
  ground.floor(roads,[[-389,-56],[end,-56],[end,curbAt(end)+.1],[-389,curbAt(-389)+.1]].map(xy),-.09);
  // Carry the Green Street alignment to the car's southern limit, then
  // ease across to the existing Broadway rail ends beyond the palms.
  const tracks=surveyedTracks(end,-440);
  const alignment=tracks.map((line,i)=>{
    const points=line.map(p=>pierCoordinates(...p));
    const target=i===0?-26.40:-22.78;
    const start=points.at(-1)[1];
    for(let k=1;k<=8;k++){
      const t=k/8;
      points.push([-440+51*t,start+(target-start)*t*t*(3-2*t)]);
    }
    for(let k=1;k<points.length;k++){
      const a=points[k-1],b=points[k];
      for(const d of [-.7175,.7175]){
        strip(joint,[a[0],a[1]+d],[b[0],b[1]+d],.145,-.067);
        strip(iron,[a[0],a[1]+d],[b[0],b[1]+d],.064,-.06);
      }
      beam(batch,iron,[xy(a)[0],5.75,xy(a)[1]],[xy(b)[0],5.75,xy(b)[1]],.018);
    }
    return points;
  });
  const setts=palmMedianPaving(paving,pierNinePalms,{left:end,right:-389,near:-32,far:-12});
  // Carry the setts through the rail curve. Match the Broadway bed
  // and its two concrete shoulders at the platform end.
  const [inland,bayside]=alignment;
  const offset=(line,d)=>line.map(([u,v])=>[u,v+d]);
  // Fill between both islands. Taper to Broadway's 1.32 m bed
  // and two concrete shoulders after the last palms.
  const nose=-401.75;
  const bedEdge=[[end,-25],[-440,-25],[nose,-27.55]];
  const bayEdge=[[end,-15.25],[-440,-15.60],[nose,-18.05]];
  for(const [line,sign,edgeLine] of [[inland,-1,bedEdge],[bayside,1,bayEdge]]){
    const tail=line.filter(([u])=>u>=nose);
    const border=offset(tail,1.53*sign);
    const inner=offset(tail,1.32*sign);
    ground.floor(edge,[...inner,...border.slice().reverse()].map(xy),-.08);
    ground.floor(concrete,[...border,...offset(tail,1.97*sign).reverse()].map(xy),-.08);
    edgeLine.push(...inner);
  }
  ground.floor(setts,[...bedEdge,...bayEdge.reverse()].map(xy),-.08);
  // The last palms stand beside the platform link. Keep the inland
  // curb clear of the outer rail as it sweeps into Broadway. Ease both
  // noses back from the platform. Widths estimated from the west view.
  const inner=offset(inland,-1.53).filter(([u])=>u>=-427.25 && u<=nose);
  const rims=[
    [[end,-27.80],[-402,-29.88],[-401.52,-29.71],[-401.25,-29.26],
      [-401.25,-27.60],[-401.43,-27.23],...inner.reverse(),[-440,-24.40],[end,-24.40]],
    [[end,-15.77],[-440,-16.05],[-434,-16.23],[-428,-16.84],[-421,-17.78],
      [-401.76,-18.57],[-401.39,-18.43],[-401.25,-18.08],[-401.25,-16.28],
      [-401.39,-15.93],[-401.76,-15.77],[-421,-15.28],[-440,-14.01],[end,-13.73]]
  ];
  for(const rim of rims){
    ground.floor(setts,rim.map(xy),.085);
    for(let i=1;i<rim.length;i++){
      const side=wall(xy(rim[i-1]),xy(rim[i]));
      side.panel(edge,0,side.length,-.09,.048);
      side.panel(concrete,0,side.length,.048,.085);
    }
  }
  // Join the Pier 15 and Broadway sections with one continuous pour.
  // Match the ramp toe exactly, then widen the pan through the driveway.
  // Widths and crossfall between the surveyed curb lines are estimates.
  const section=(u,profile)=>profile.map(([d,h])=>{
    const [x,z]=xy(at(u,-d));
    return [x,h,z];
  });
  const approach=(u,t)=>section(u,[[0,-.085+.139*t],[.106,-.085+.131*t],
    [.14,-.085+.099*t],[.15,-.085+.01*t],[.19,-.085+.009*t],
    [.68-.15*t,-.077],[.72-.15*t,-.089]]);
  const north=section(end,[[0,.058],[.065,.058],[.104,.036],[.115,-.053],
    [.155,-.079],[.53,-.087],[.57,-.084]]);
  const south=section(-374,[[0,.057],[.05,.062],[.086,.038],[.11,-.076],
    [.15,-.076],[.56,-.076],[.59,-.09]]);
  const profiles=[north,approach(end+5,1),approach(corners[1][0],1),
    approach(cut[1],0),approach(cut[0],0),approach(corners[0][0],1),
    approach(-389,1),south];
  const finishes=[edge,edge,joint,joint,ramp,joint];
  for(let i=1;i<profiles.length;i++){
    const a=profiles[i-1],b=profiles[i];
    for(let j=0;j<finishes.length;j++)
      (j<3 ? ground : batch).quad(finishes[j],a[j],b[j],b[j+1],a[j+1]);
  }
  // Tie the two saw cuts at the ramp head into the full-width slabs.
  // End the transverse joints on the slight skew of the facade.
  const jointEnd=u=>[u,faceAt(u)];
  for(const side of [-1,1]){
    const limit=side>0?-389:end;
    for(let i=0;i<=(Math.abs(limit-center)-half)/3.05;i++){
      const u=center+side*(half+i*3.05);
      const start=i===0?run:0;
      strip(joint,at(u,start),jointEnd(u),.023,.057);
    }
    const u=center+side*half/3;
    strip(joint,at(u,run),jointEnd(u),.023,.057);
  }
  for(let u=-376;u>-389;u-=3.05)strip(joint,at(u),[u,faceAt(u)],.018,.059);
  strip(joint,...landing,.036,.057);
  for(const d of [run,run+3.05,run+6.1]){
    for(const [a,b] of d===run?[[end,cut[1]],[cut[0],-389]]:[[end,-389]])
      strip(joint,at(a,d),at(b,d),.022,.057);
  }
  // Continue the neighbouring cycle lane through the mapped road width.
  const green=roads.clone(),paint=solid('#dedfd7');
  green.color.set('#97e6c2').multiplyScalar(1.55);
  green.emissive.set('#244538');
  const lane=(mat,a,b,d,width,h)=>strip(mat,at(a,-d),at(b,-d),width,h);
  lane(green,end,-401,2.86,1.52,-.074);
  for(const d of [2.06,3.66]){
    lane(paint,end,-401,d,.08,-.068);
    for(let u=-401;u<-389;u+=3)lane(paint,u+1.5,u+3,d,.08,-.068);
  }
  for(let u=end+2;u+3<-389;u+=12)lane(paint,u,u+3,7.45,.12,-.074);
  for(const [u,v] of racks){
    for(const delta of [-.44,.44]){
      const w=wall(xy([u+delta,v]),xy([u+delta,v+1]));
      bikeHoop(batch,w,iron);
    }
  }
  pierNineStreetLamp(batch,wall,solid);
  for(const [a,b] of [[[-373.5,16.85],[-400.13,17.27]],[[-454.55,18.62],[end,18.82]]]){
    const w=wall(xy(a),xy(b));w.box(edge,0,w.length,-.68,.055,-.12,.10);
    w.box(iron,0,w.length,.95,1.01,-.03,.03);
    for(let u=0;u<w.length;u+=.18)w.box(iron,u,u+.025,.08,.95,-.02,.02);
  }
}
