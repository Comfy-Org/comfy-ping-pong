// Port historic district nomination, section 7, Pier 19. The surveyed arch
// driveway (OSM 443021997) meets Herb Caen Way (659132373) at Union Street.
// Sidewalk limits, frontage and shed follow ways 774711633, 91913152 and
// 43008440. Heights and street fixtures are fitted to Michael Rivera's view.
import { pierPoint as xy, pierCoordinates } from './PierOne.js';
import { allowFootprint } from './WalkableFootprint.js';
import { buildFreightBulkhead, streetLamp } from './PierBulkhead.js';
import { beam, turned, pierGuardrail } from './WaterfrontFixtures.js';
import { StreetReflections } from './StreetReflections.js';
import { makeCar } from './Cars.js';
import { palmMedianPaving } from './WaterfrontPalms.js';

const center=-745.56,face=12.67,halfWidth=22.51,gateDepth=2.55,north=-780,south=-668;
const faceAt=u=>face-(u-center)*.004;
const curb=u=>1.22-(u+669.25)*.016;
const west=u=>-36.31-(u+698.91)*.0275;
const westStart=-564,westPath=[[westStart,west(westStart)],[-698.91,-36.31],[-739.01,-35.09],[north,west(north)]];
const landSide=[...westPath.map(([u,v])=>[u,v-1.94]),...westPath.toReversed().map(([u,v])=>[u,v+1.94])];
const frontage=[[south,curb(south)],[north,curb(north)],[north,faceAt(north)],
  [center-4.52,faceAt(center-4.52)],[center-4.52,face+gateDepth-.13],[center+4.52,face+gateDepth-.13],
  [center+4.52,faceAt(center+4.52)],[-723.05,12.58],[-717.4,10.22],[south,8.22]];
const lamp=[-735.2,3.05],outerLamp=[-730.8,-19.69],yardLights=[[-756.57,11.5],[-734.78,11.36]],hydrant=[-761.8,11.35],post=[-743.12,2.86];
const palms=[[-777.31,-8.40],[-778.76,-19.14],[-751.51,-9.07],[-751.89,-19.45],
  [-724.03,-9.45],[-723.94,-20.02],[-695.36,-10.58],[-695.96,-20.9],[-667.31,-11.02],[-666.98,-21.78]];
export const pierNineteenPalms=palms.map(xy);
const zone={id:'pier-nineteen',name:'Pier 19 · The Embarcadero'};
export function pierNineteenZone(x,z){
  const [u,v]=pierCoordinates(x,z);
  if(u<north || u>westStart)return null;
  if(Math.abs(v-west(u))<2.1)return zone;
  return u< -669.25 && v>=curb(u) && v<face+4.6 ? zone:null;
}
export function allowPierNineteen(extend,colliders){
  for(const ring of [frontage,landSide])allowFootprint(ring.map(xy),extend,.19,.30);
  for(const [site,r,name] of [[lamp,.32,'streetlight'],[post,.40,'promenade marker'],[hydrant,.25,'hydrant'],...yardLights.map(site=>[site,.15,'entrance lamp'])]){
    const [x,z]=xy(site);
    colliders.push({name:'Pier 19 '+name,minX:x-r,maxX:x+r,minZ:z-r,maxZ:z+r});
  }
}
// Follow the roadway and pier face when cutting the coarse skyline terrain.
export const pier19TerrainCuts=[
  [p=>pierCoordinates(p[0],p[2])[0]-north,p=>-668-pierCoordinates(p[0],p[2])[0],
    p=>pierCoordinates(p[0],p[2])[1]+44,p=>26-pierCoordinates(p[0],p[2])[1]],
  [p=>pierCoordinates(p[0],p[2])[0]+669.25,p=>westStart-pierCoordinates(p[0],p[2])[0],
    p=>{const [u,v]=pierCoordinates(p[0],p[2]);return v-west(u)+2;},
    p=>{const [u,v]=pierCoordinates(p[0],p[2]);return west(u)+2-v;}]
];

function freightShed(batch,wall,m){
  // The postwar connector turns north at the back of the bulkhead. Follow
  // the south shed to the bay rather than carrying a rectangular block across the slip.
  const shed=[[-723.19,21.15],[-729.98,33.43],[-722.11,264.63],[-757.09,265.14],
    [-764.01,72.69],[north,72.75],[north,faceAt(north)],[-768.07,faceAt(-768.07)],
    [-768.07,23.25],[-723.19,23.05]];
  batch.floor(m.roof,shed.map(xy),7.55);
  for(let i=0;i<shed.length;i++){
    const w=wall(xy(shed[i]),xy(shed[(i+1)%shed.length]));
    // The wall between the wings is open on the freight-bay axis.
    if(i===8){
      w.box(m.shed,0,halfWidth-5.2,.055,7.55,-.14,0);
      w.box(m.shed,halfWidth+5.2,w.length,.055,7.55,-.14,0);
    }else w.box(m.shed,0,w.length,.055,7.55,-.14,0);
    w.box(m.roof,0,w.length,7.40,7.65,-.18,.12);
    if(i!==1)continue;
    for(let s=2.4;s<w.length-6;s+=8.7){
      w.box(m.frame,s,s+6.1,.15,4.8,-.06,.09);
      w.panel(m.shutter,s+.12,s+5.98,.19,4.68,.098);
      w.panel(m.frame,s,s+6.10,5.25,6.52,.09);
      for(let j=0;j<6;j++)w.panel(m.sash,s+j+ .08,s+j+.97,5.32,6.44,.10);
    }
  }
  const link=wall(xy([north,faceAt(north)]),xy([north+1,faceAt(north+1)]));
  const width=-768.07-north;
  link.box(m.stucco,0,width,.08,8.22,-10.6,.02);
  link.box(m.trim,0,width,7.95,8.32,-.05,.15);
  for(let x=.4;x<width-1;x+=2.8){
    link.panel(m.frame,x,x+2.55,2.1,5.85,.05);
    for(let j=0;j<3;j++)link.panel(m.sash,x+.06+j*.83,x+.82+j*.83,2.16,5.77,.066);
  }
}

export function buildPierNineteen(batch,ground,wall,solid,parent,concrete,roads,paving,buildings,project){
  buildFreightBulkhead(batch,wall,solid,parent,buildings,project,{center,face,faceAt,halfWidth,number:19,rollerDoor:true,gateDepth});
  const m={roof:solid('#9b9c97'),shed:solid('#b0afa4'),stucco:solid('#c8c6bd'),trim:solid('#d3d0c5'),
    frame:solid('#4a504f'),shutter:solid('#808580'),sash:solid('#788685'),iron:solid('#526062'),lamp:solid('#e8e9d8')};
  freightShed(batch,wall,m);
  const fill=(material,ring,y)=>ground.floor(material,ring.map(xy),y);
  fill(concrete,frontage,.055);fill(concrete,landSide,.055);
  fill(roads,[[north,-44],[south,-44],[south,curb(south)],[north,curb(north)]],-.09);
  // The asphalt parking aisle between Piers 17 and 19 ends at the seawall.
  const lot=[[-669.25,8.12],[-717.4,10.12],[-723.05,12.57],[-723.19,21.15],
    [-729.98,33.43],[-721.67,43.17],[-720.78,36.36],[-719.25,29.77],[-716.58,23.50],[-669.55,22.82]];
  fill(roads,lot,.052);
  const quay=wall(xy([-716.58,23.50]),xy([-669.55,22.82]));
  pierGuardrail(quay,m.iron);
  for(let s=2.1;s<quay.length-2;s+=2.68){
    quay.box(m.trim,s-.043,s+.043,.052,.058,-.10,4.8);
  }
  const strip=(mat,a,b,width,height)=>batch.strip(mat,[xy(a),xy(b)],width,height);
  // Green curbside cycle lanes and the interrupted markings at driveways
  // are visible in the May 2025 Embarcadero panorama.
  const green=roads.clone();green.color.set('#94c9b0');
  for(const [a,b] of [[north,center-3.1],[center+3.1,-720.3],[-714,south]]){
    const lane=[[a,curb(a)-.15],[b,curb(b)-.15],[b,curb(b)-1.93],[a,curb(a)-1.93]];
    fill(green,lane,-.077);
    strip(m.trim,lane[2],lane[3],.093,-.069);
  }
  fill(green,[[north,west(north)+1.99],[south,west(south)+1.99],
    [south,west(south)+3.81],[north,west(north)+3.81]],-.077);
  const rail=u=>-13.43-(u+683.22)*.01733;
  const trackStart=-666;
  const median=palmMedianPaving(paving,pierNineteenPalms,{left:north,right:trackStart,near:-25,far:-5});
  const roadBand=(from,to)=>[[north,rail(north)+from],[trackStart,rail(trackStart)+from],
    [trackStart,rail(trackStart)+to],[north,rail(north)+to]];
  fill(median,roadBand(-7.95,4.3),-.082);
  for(const off of [-5.99,2.84]){
    const island=wall(xy([north,rail(north)+off]),xy([trackStart,rail(trackStart)+off]));
    island.box(m.trim,0,island.length,-.088,.082,-1.35,1.35);
    fill(median,roadBand(off-1.30,off+1.30),.085);
  }
  for(const track of [0,-3.68]){
    const a=[north,rail(north)+track],b=[trackStart,rail(trackStart)+track];
    for(const offset of [-.7175,.7175]){
      const near=[a[0],a[1]+offset],far=[b[0],b[1]+offset];
      strip(m.frame,near,far,.14,-.066);strip(m.iron,near,far,.065,-.059);
    }
    const overhead=wall(xy(a),xy(b));
    beam(batch,m.iron,overhead.point(0,5.77,0),overhead.point(overhead.length,5.77,0),.019);
  }
  // Each mapped driveway cuts the curb and crosses the pedestrian paving.
  let previous=north;
  for(const cut of [center,-717.14,south+1.82]){
    const curbFace=wall(xy([previous,curb(previous)]),xy([cut-1.82,curb(cut-1.82)]));
    curbFace.box(m.trim,0,curbFace.length,-.09,.052,-.08,.08);
    if(cut<south){
      const ramp=wall(xy([cut-1.82,curb(cut-1.82)]),xy([cut+1.82,curb(cut+1.82)]));
      batch.quad(roads,ramp.point(0,.056,0),ramp.point(ramp.length,.056,0),
        ramp.point(ramp.length,-.088,.64),ramp.point(0,-.088,.64));
    }
    previous=cut+1.82;
  }
  streetLamp(batch,wall,m,...lamp,10.75);
  streetLamp(batch,wall,m,...outerLamp,11.55);
  for(const site of yardLights){
    const [x,z]=xy(site);
    turned(batch,m.iron,x,z,[[.055,.23],[.19,.23],[.24,.17],[.88,.095],[4.95,.059],[5.10,.13]],12);
    turned(batch,m.lamp,x,z,[[5.1,.085],[5.26,.163],[5.49,.128],[5.54,.06]],10);
    turned(batch,m.iron,x,z,[[5.48,.14],[5.55,.11],[5.63,.026]],10);
  }
  const [sx,sz]=xy(outerLamp),[ex,ez]=xy(lamp);
  beam(batch,m.iron,[sx,9.47,sz],[ex,7.32,ez],.019);
  const tangent=wall(xy([center,curb(center)]),xy([center+1,curb(center+1)]));
  const [bx,bz]=xy([center,curb(center)-1.2]);
  const frontOutline=[[-768.07,faceAt(-768.07)],[-723.05,12.58],[-723.19,22.9],[-768.07,23.2],[-768.07,faceAt(-768.07)]];
  const nearby=buildings.filter(b=>!b.part && b.p?.some(pt=>{
    const [x,z]=project(pt);return Math.hypot(x-bx,z-bz)<230;
  })).map(b=>({...b,p:b.p.map(project)}));
  nearby.push({p:frontOutline.map(xy),h:10.5});
  const reflections=new StreetReflections({buildings:nearby},p=>p,{traffic:{position:{x:bx,y:.88,z:bz}}});
  for(const [u,color] of [[-710.45,'#811d25'],[-699.75,'#a9b4bd']]){
    const car=makeCar(3,{kind:'sedan',color,parked:true,reflections}).obj;
    const [x,z]=xy([u,19.10]);
    car.rotation.y=-Math.atan2(tangent.tz,tangent.tx);
    car.position.set(x,.054,z);parent.add(car);
  }
  const [x,z]=xy(post);
  turned(batch,m.trim,x,z,[[.06,.45],[.23,.42],[1.10,.23],[1.45,.12],[5.06,.10],[5.13,.19],[5.23,.25],[5.42,.19],[5.5,.04]],16);
  const [hx,hz]=xy(hydrant);
  turned(batch,solid('#aa4d48'),hx,hz,[[.06,.20],[.15,.22],[.20,.16],[.57,.17],[.64,.22],[.74,.14],[.85,.04]],12);
}
