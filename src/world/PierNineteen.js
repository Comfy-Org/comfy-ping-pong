// Port historic district nomination, section 7, Pier 19. The surveyed arch
// driveway (OSM 443021997) meets Herb Caen Way (659132373) at Union Street.
// Sidewalk limits, frontage and shed follow ways 774711633, 91913152 and
// 43008440. Heights and street fixtures are fitted to Michael Rivera's view.
import * as THREE from 'three';
import { pierPoint as xy, pierCoordinates } from './PierOne.js';
import {promenadePaving} from './PromenadePaving.js';
import { quayCurbSection } from './PierSeventeen.js';
import { allowFootprint } from './WalkableFootprint.js';
import { promenadeLanterns } from './EmbarcaderoLamps.js';
import { buildFreightBulkhead, streetLamp } from './PierBulkhead.js';
import { beam, turned, pierGuardrail, bikeHoop } from './WaterfrontFixtures.js';
import { StreetReflections } from './StreetReflections.js';
import { buildPier19Shed, pier19LinkEdge } from './PierTransitSheds.js';
import { makeCar } from '../vehicles/Cars.js';
import { palmMedianPaving } from './WaterfrontPalms.js';

const center=-745.56,face=12.67,halfWidth=22.51,gateDepth=2.55,north=-780,south=-668;
// The south view shows the portal ahead of the side windows.
// Keep the existing promenade limit under the shallow stone thresholds.
const wingSetback=.54;
const faceAt=u=>face-(u-center)*.004;
export const pier19NorthCorner=[center-halfWidth,faceAt(center-halfWidth)];
const curb=u=>1.22-(u+669.25)*.016;
const atLot=(u,p,q)=>[u,p[1]+(u-p[0])*(q[1]-p[1])/(q[0]-p[0])];
const west=u=>-36.31-(u+698.91)*.0275;
const westStart=-564,westPath=[[westStart,west(westStart)],[-698.91,-36.31],[-739.01,-35.09],[north,west(north)]];
const landSide=[...westPath.map(([u,v])=>[u,v-1.94]),...westPath.toReversed().map(([u,v])=>[u,v+1.94])];
const frontage=[[south,curb(south)],[north,curb(north)],[north,faceAt(north)],
  [center-4.52,faceAt(center-4.52)],[center-4.52,face+gateDepth-.13],[center+4.52,face+gateDepth-.13],
  [center+4.52,faceAt(center+4.52)],[-723.05,12.58],[-717.4,10.22],[south,8.22]];
// January 2025 panorama (16GUOif0Kqcbt_r4pfM1Ww). The two lanterns,
// bin and pay station stand at the curb, leaving an open driveway to the arch.
const atCurb = (u, offset) => [u, curb(u) + offset];
const outerLamp=[-730.8,-19.69];
const lanterns=[atCurb(center-10.8,.8),atCurb(center+11.1,.8)];
const bin=atCurb(center-12.1,.85),meter=atCurb(center+13.1,.82);
const block=[center-9.68,10.82],hydrant=[-761.8,11.35];
const bikeStands=[[center+15.98,11.75],[center+20.82,11.72]];
// Keep the longitudinal tree stations, but take both rows from the
// rail alignment. The old west row straddled the asphalt and the curb.
const rail=u=>-13.43-(u+683.22)*.01733;
const islands=[-5.99,2.84];
const palmStations=[[-778.76,-751.89,-723.94,-695.96,-666.98],
  [-777.31,-751.51,-724.03,-695.36,-667.31]];
export const pierNineteenPalms=islands.flatMap((off,i)=>
  palmStations[i].map(u=>xy([u,rail(u)+off])));
const zone={id:'pier-nineteen',name:'Pier 19 · The Embarcadero'};
export function pierNineteenZone(x,z){
  const [u,v]=pierCoordinates(x,z);
  if(u<north || u>westStart)return null;
  if(Math.abs(v-west(u))<2.1)return zone;
  return u< -669.25 && v>=curb(u) && v<face+4.6 ? zone:null;
}
export function allowPierNineteen(extend,colliders){
  for(const ring of [frontage,landSide])allowFootprint(ring.map(xy),extend,.19,.30);
  const fixtures = [[bin,.35,.35,'litter bin'], [meter,.25,.21,'pay station'],
    [block,1.22,.49,'concrete seat'], [hydrant,.25,.25,'hydrant'],
    ...lanterns.map(site => [site,.27,.27,'curb lantern']),
    ...bikeStands.map(site => [site,.47,.06,'bicycle stand'])];
  for (const [[u,v],halfU,halfV,name] of fixtures) {
    const corners = [[-halfU,-halfV],[-halfU,halfV],[halfU,-halfV],[halfU,halfV]].map(([du,dv]) => xy([u+du,v+dv]));
    const xs = corners.map(([x]) => x), zs = corners.map(([,z]) => z);
    colliders.push({name:'Pier 19 '+name,minX:Math.min(...xs),maxX:Math.max(...xs),minZ:Math.min(...zs),maxZ:Math.max(...zs)});
  }
}
// Follow the roadway and pier face when cutting the coarse skyline terrain.
export const pier19TerrainCuts=[
  // Cut the existing water between the adjacent mapped aprons to the north.
  [p=>pierCoordinates(p[0],p[2])[0]+823.74+.0105*(pierCoordinates(p[0],p[2])[1]-74.9),
    p=>-768.9-pierCoordinates(p[0],p[2])[0],p=>pierCoordinates(p[0],p[2])[1]-74.9,p=>282-pierCoordinates(p[0],p[2])[1]],
  // In the existing slip the coarse land mesh sits above the bay water.
  // Stop at the surveyed wharf, the Pier 17 apron and the adjoining connector.
  [p=>pierCoordinates(p[0],p[2])[0]+769,p=>-657.9-pierCoordinates(p[0],p[2])[0],
    p=>pierCoordinates(p[0],p[2])[1]-23.0,p=>282-pierCoordinates(p[0],p[2])[1]],
  [p=>pierCoordinates(p[0],p[2])[0]-north,p=>-668-pierCoordinates(p[0],p[2])[0],
    p=>pierCoordinates(p[0],p[2])[1]+44,p=>26-pierCoordinates(p[0],p[2])[1]],
  [p=>pierCoordinates(p[0],p[2])[0]+669.25,p=>westStart-pierCoordinates(p[0],p[2])[0],
    p=>{const [u,v]=pierCoordinates(p[0],p[2]);return v-west(u)+2;},
    p=>{const [u,v]=pierCoordinates(p[0],p[2]);return west(u)+2-v;}]
];

function freightShed(batch,wall,m,solid,concrete){
  // The postwar connector turns north at the back of the bulkhead. Follow
  // the south shed to the bay rather than carrying a rectangular block across the slip.
  const shed=[[-723.19,21.15],[-729.98,33.43],[-722.11,264.63],[-757.09,265.14],
    pier19LinkEdge[1],[north,72.75],[center-halfWidth,23.25],[-723.19,23.05]];
  // The stepped connector and triangular landward return meet the main shed at the eaves.
  batch.floor(m.roof,[shed[6],pier19LinkEdge[0],[-730.34,23.05],shed[7]].map(xy),7.55);
  // Trim the diagonal to the back plane of the bulkhead. The old
  // overlapping end panel showed through the parking-side plaster.
  const t=(shed[7][1]-shed[0][1])/(shed[1][1]-shed[0][1]);
  const join=[shed[0][0]+(shed[1][0]-shed[0][0])*t,shed[7][1]];
  // Meet the asphalt at the first seawall segment. The wharf beyond
  // is a continuous concrete deck, including the triangular shoulder.
  const deck=promenadePaving(concrete,wall(xy(shed[1]),xy(shed[2]))).walk;
  deck.color.set('#cbcdd0');
  buildPier19Shed(batch,wall,shed,solid,deck,join);
  batch.floor(m.roof,[join,shed[1],[-730.34,23.05]].map(xy),7.55);
  // The shared link owns both turns of its slip wall. Leave the
  // opening on the axis of the street arch clear behind the bulkhead.
  const back=wall(xy(shed[6]),xy(shed[7]));
  back.box(m.shed,0,halfWidth-5.2,.055,7.55,-.14,0);
  back.box(m.shed,halfWidth+5.2,back.length,.055,7.55,-.14,0);
  back.box(m.roof,0,back.length,7.40,7.65,-.18,.12);
}

// Outside the shadow camera, carry the shade of the arch across the
// scored pavement. Depth is measured into the bay from the survey line.
// The two stepped bases project farther than the recessed window walls.
export function freightFrontageShade(batch,top,{center,halfWidth,gateDepth,wingSetback,faceAt}){
  const width=1024,height=128,reach=2.65;
  const pixels=new Uint8Array(width*height*4);
  const smooth=THREE.MathUtils.smoothstep;
  for(let i=0;i<width;i++){
    const x=Math.abs(2*(i+.5)/width-1)*halfWidth;
    const wing=Math.max(0,10.55-x);
    const jamb=Math.max(0,4.66-x);
    const end=Math.max(0,6.54-x,x-10.55);
    for(let j=0;j<height;j++){
      const d=(gateDepth+reach)*(j+.5)/height-reach;
      const contact=Math.min(
        Math.hypot(jamb,Math.max(0,x-6.54),Math.max(0,-.35-d)),
        Math.hypot(end,Math.max(0,-.437-d)),
        Math.hypot(wing,Math.max(0,wingSetback-.11-d)));
      const vault=(.65*smooth(d,-1.85,1.5)+.19*smooth(d,.5,gateDepth))*
        (1-smooth(x,4.5,5.25));
      const shade=1-(1-vault)*(1-.68*Math.exp(-contact*10))*(1-.38*Math.exp(-contact*2));
      pixels[(j*width+i)*4+3]=Math.round(255*shade*(1-smooth(x,halfWidth-.11,halfWidth)));
    }
  }
  const map=new THREE.DataTexture(pixels,width,height);
  map.magFilter=THREE.LinearFilter;
  map.minFilter=THREE.LinearMipmapLinearFilter;
  map.generateMipmaps=true;
  map.needsUpdate=true;
  const shade=new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false,
    side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  shade.forceSinglePass=true;
  const corner=(u,d)=>{
    const [x,z]=xy([u,faceAt(u)+d]);
    return [x,top+.003,z];
  };
  const a=center-halfWidth,b=center+halfWidth;
  batch.surfaceUVs??=new Map();
  batch.surfaceUVs.set(shade,[0,0,1,0,1,1,0,0,1,1,0,1]);
  batch.quad(shade,corner(a,-reach),corner(b,-reach),corner(b,gateDepth),corner(a,gateDepth));
}

// The arch and parking entrance interrupt the cycle stripe. Use those
// breaks for the crossing widths. Flare and run are estimated from the
// south approach. The curb falls inside the sidewalk, clear of the lane.
function pier19Frontage(batch,ground,wall,fill,strip,concrete,green,m){
  const top=.055,street=-.09,run=1.65,flare=.64;
  const foot=u=>[u,curb(u)],back=u=>[u,curb(u)+run];
  const slope=(x,z)=>{
    const [u,v]=pierCoordinates(x,z);
    return street+(top-street)*(v-curb(u))/run;
  };
  const paving=promenadePaving(concrete,wall(xy(foot(north)),xy(foot(south))));
  // Four 2.26 m pours span the gate. Keep the outer joints parallel
  // to the jambs down to the start of the driveway splay.
  const driveAxis=wall(xy([center,face]),xy([center+1,faceAt(center+1)]));
  const crossing=paving.walk.clone();
  crossing.map=paving.walk.map.clone();
  const {tx,tz,origin:[ox,oz]}=driveAxis;
  const across=1/9.04,along=1/10;
  crossing.map.matrix.set(tx*across,-tz*across,-(tx*ox+tz*oz)*across,
    tz*along,tx*along,(tx*oz-tz*ox)*along,0,0,1);
  crossing.color.set('#cdcac3');
  for(const side of [-1,1]){
    const a=center+side*10.55,b=center+side*halfWidth;
    fill(crossing,[[a,faceAt(a)],[b,faceAt(b)],[b,faceAt(b)+wingSetback+.48],
      [a,faceAt(a)+wingSetback+.48]],top);
  }
  const arch=[center-3.1,center+3.1],parking=[-720.3,-714];
  // Flare the Pier 17 gutter into a sloped concrete pan. Return to
  // the 15 cm lane offset at both joins, keeping the white line fixed.
  const section=quayCurbSection(concrete,m,paving);
  section.splice(-1,1,[.205,-.087,m.joint],[.545,-.076,concrete],
    [.58,-.081,paving.face],[.59,-.086,m.joint]);
  const pan=section.at(-1)[0],laneHeight=-.077;
  function profile(u,lowered=0){
    const width=u===north || u===south ? .15 : pan;
    const point=(d,y)=>{
      const [x,z]=xy([u,curb(u)-d]);
      return [x,y,z];
    };
    // The first vertex meets the walk exactly at the grade break. At
    // the toe only the shallow drainage channel remains above asphalt.
    const ring=section.map(([d,h],i)=>{
      if(!i)return point(0,THREE.MathUtils.lerp(top,street,lowered));
      const offset=d<=.115 ? d : .115+(d-.115)*(width-.115)/(pan-.115);
      return point(offset,THREE.MathUtils.lerp(h,street+.004*offset/pan,lowered));
    });
    return {u,width,ring};
  }
  function connect(a,b,drive=false){
    for(let i=1;i<section.length;i++){
      const material=drive && i<=3 ? crossing : section[i][2];
      ground.quad(material,a.ring[i-1],a.ring[i],b.ring[i],b.ring[i-1]);
    }
    if(drive){
      // Close the lip down to the carriageway. Continue the gutter
      // across the flare without carrying green paint into the gate.
      const p=a.ring.at(-1),q=b.ring.at(-1);
      batch.quad(m.reveal,p,q,[q[0],street,q[2]],[p[0],street,p[2]]);
      return;
    }
    const lane=[[a.u,curb(a.u)-a.width],[b.u,curb(b.u)-b.width],
      [b.u,curb(b.u)-1.93],[a.u,curb(a.u)-1.93]];
    const [p,q]=[a.ring.at(-1),b.ring.at(-1)];
    batch.quad(m.joint,p,q,[q[0],laneHeight,q[2]],[p[0],laneHeight,p[2]]);
    fill(green,lane,laneHeight);
    // Close the exposed ends of the cycle strip at both drives.
    for(const [u,i,j] of [[a.u,0,3],[b.u,1,2]]){
      if(u===north || u===south)continue;
      const edge=wall(xy(lane[i]),xy(lane[j]));
      edge.panel(m.joint,0,edge.length,street,laneHeight);
    }
    strip(m.trim,lane[2],lane[3],.095,laneHeight+.004);
  }
  function raised(a,b){
    const stations=[a];
    if(a===north)stations.push(a+1.65);
    if(b===south)stations.push(b-1.65);
    stations.push(b);
    for(let i=1;i<stations.length;i++)connect(profile(stations[i-1]),profile(stations[i]));
  }
  function ramp([left,right]){
    const a=left+flare,b=right-flare;
    connect(profile(a,1),profile(b,1),true);
    fill(crossing,[foot(a),foot(b),back(b),back(a)],slope);
    for(const [u,outer] of [[a,left],[b,right]]){
      // Roll the curb down at the mouth of each driveway. Fan the
      // grade triangles to one fixed point on the level sidewalk.
      const pivot=xy(back(u));
      let prev=profile(outer);
      for(let i=1;i<=6;i++){
        const next=profile(THREE.MathUtils.lerp(outer,u,i/6),THREE.MathUtils.smoothstep(i,0,6));
        connect(prev,next,true);
        const edge=prev.u,span=next.u-edge;
        const y0=prev.ring[0][1],y1=next.ring[0][1];
        const dz=(top-y0-(y1-y0)*(u-edge)/span)/run;
        ground.floor(paving.walk,[xy(foot(edge)),xy(foot(next.u)),pivot],(x,z)=>{
          const [s,v]=pierCoordinates(x,z);
          return y0+(y1-y0)*(s-edge)/span+dz*(v-curb(s));
        });
        prev=next;
      }
    }
    return [foot(left),back(a),back(b),foot(right)];
  }
  // Match the three-metre dashes and twelve-metre repeat to the south.
  for(let u=-675;u>=north;u-=12){
    strip(m.trim,[u,curb(u)-6.55],[u+3,curb(u+3)-6.55],.12,-.063);
  }
  raised(north,arch[0]);
  raised(arch[1],parking[0]);
  raised(parking[1],south);
  // Divide the slab at the two arch jambs. The concrete drive fans out
  // from the narrower curb cut to the full opening, then darkens inside.
  const [entry,near,far,exit]=ramp(arch);
  const [end,begin,corner,left,innerLeft,innerRight,right,...lot]=frontage;
  // Estimate a short splay behind the curb cut. The long joints at the
  // gate stay parallel to the jambs rather than radiating across the walk.
  const flareEnd=([u])=>[u,curb(u)+run+2.7];
  const flareLeft=flareEnd(left),flareRight=flareEnd(right);
  fill(paving.walk,[begin,entry,near,flareLeft,left,corner],top);
  // The second driveway fans out to the two tangents of the parking
  // edge. Keep the public walk flush through both concrete pours.
  const [start,a,b,finish]=ramp(parking);
  const [corner19,knee,corner17]=lot;
  const first=atLot(-721.2,corner19,knee),last=atLot(-713.1,knee,corner17);
  fill(paving.walk,[far,exit,start,a,first,corner19,right,flareRight],top);
  fill(crossing,[a,b,last,knee,first],top);
  fill(paving.walk,[b,finish,end,corner17,last],top);
  fill(crossing,[near,far,flareRight,flareLeft],top);
  fill(crossing,[flareLeft,flareRight,right,left],top);
  fill(crossing,[left,right,innerRight,innerLeft],top);
  freightFrontageShade(batch,top,{center,halfWidth,gateDepth,wingSetback,faceAt});
}

// The opposite pavement bends at two survey stations. Use the
// actual walk edge for the curb, gutter and cycle strip so the
// asphalt never shows between them. Keep the Pier 17 joint fixed.
function inlandFrontage(batch,ground,wall,fill,strip,concrete,green,m){
  const path=[[south,west(south)],...westPath.slice(1)];
  const axis=wall(xy(path.at(-1)),xy(path[0]));
  const finish=promenadePaving(concrete,axis);
  const walk=(a,b,mat)=>fill(mat,[[a[0],a[1]-1.94],[b[0],b[1]-1.94],
    [b[0],b[1]+1.94],[a[0],a[1]+1.94]],.055);
  // Pier 17 draws the walk south of this joint through to Green Street.

  // Pitch the stone lip into a narrow concrete pan. Taper the
  // section to the adjoining straight curb and painted edge.
  const edge=([u,v])=>{
    const join=u===south;
    const point=(offset,y)=>{
      const [x,z]=xy([u,v+offset]);
      return [x,y,z];
    };
    return [point(1.94,.055),point(join?2.005:2.09,.055),
      point(join?2.01:2.13,.024),point(join?2.01:2.14,-.06),
      point(join?2.01:2.19,-.086),point(join?2.01:2.41,-.077),
      point(3.81,-.077)];
  };
  const stations=[path[0],[south-2,west(south-2)],...path.slice(1)];
  const materials=[finish.cap,finish.cap,finish.face,m.frame,concrete,green];
  for(let i=1;i<stations.length;i++){
    const a=stations[i-1],b=stations[i];
    walk(a,b,finish.walk);
    const from=edge(a),to=edge(b);
    materials.forEach((mat,j)=>ground.quad(mat,from[j],to[j],to[j+1],from[j+1]));
    strip(m.trim,[a[0],a[1]+3.81],[b[0],b[1]+3.81],.095,-.055);
  }
  // Rivera's view across the tracks shows a broken lane divider
  // in the foreground. Match the repeat of the pier-side markings.
  for(let u=-675;u>=north;u-=12){
    const line=x=>[x,west(x)+7.25];
    strip(m.trim,line(u),line(u+3),.12,-.063);
  }
}

// Follow both kerbs in pier metres. Rivera's view shows a paler
// travel surface away from the gutters. Keep the original aggregate
// and ease the wear to zero at the Pier 17 and 23 pavement joints.
function frontageAsphalt(roads){
  const mat=roads.clone();
  const [ox,oz]=xy([center,0]),[x,z]=xy([center+1,0]);
  mat.customProgramCacheKey=()=>'pier19-carriageway';
  mat.onBeforeCompile=shader=>{
    shader.uniforms.pierAxis={value:new THREE.Vector4(ox,oz,x-ox,z-oz)};
    shader.vertexShader='uniform vec4 pierAxis; varying vec2 lanePos;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',`#include <begin_vertex>
        vec2 delta=position.xz-pierAxis.xy;
        lanePos=vec2(dot(delta,pierAxis.zw),dot(delta,vec2(pierAxis.w,-pierAxis.z)));`);
    shader.fragmentShader='varying vec2 lanePos;\n'+shader.fragmentShader.replace(
      '#include <color_fragment>',`#include <color_fragment>
        float u=lanePos.x;
        float d=min(${curb(center)}-.016*u-lanePos.y,lanePos.y-(${west(center)}-.0275*u));
        float fade=smoothstep(${north-center},-22.,u)*(1.-smoothstep(65.,${south-center},u));
        float lane=smoothstep(3.,4.1,d);
        float tracks=cos((d-3.1)*3.64);
        float edge=1.-smoothstep(.0,1.1,d);
        float apron=1.-smoothstep(2.2,4.8,abs(u));
        diffuseColor.rgb*=1.+fade*(lane*(.30+.10*tracks)-.24*edge+.15*apron*exp(-.22*abs(d)));
      `);
  };
  return mat;
}

export function buildPierNineteen(batch,ground,wall,solid,parent,concrete,roads,paving,buildings,project){
  buildFreightBulkhead(batch,wall,solid,parent,buildings,project,{center,face,faceAt,halfWidth,wingSetback,number:19,rollerDoor:true,gateDepth});
  const m={roof:solid('#9b9c97'),shed:solid('#b0afa4'),trim:solid('#d3d0c5'),
    frame:solid('#4a504f'),sash:solid('#788685'),iron:solid('#526062'),lamp:solid('#e8e9d8')};
  freightShed(batch,wall,m,solid,concrete);
  const fill=(material,ring,y)=>ground.floor(material,ring.map(xy),y);
  fill(frontageAsphalt(roads),[[north,-44],[south,-44],[south,curb(south)],[north,curb(north)]],-.09);
  // The asphalt parking aisle between Piers 17 and 19 ends at the seawall.
  const lot=[[-669.25,8.22],[-717.4,10.22],[-723.05,12.58],[-723.19,21.15],
    [-716.58,23.50],[-669.55,22.82]];
  const surface=(url,repeat,tint)=>{
    const mat=roads.clone();
    mat.map=new THREE.TextureLoader().load(url.href);
    mat.map.colorSpace=THREE.SRGBColorSpace;
    mat.map.wrapS=mat.map.wrapT=THREE.RepeatWrapping;
    mat.map.repeat.setScalar(repeat);
    mat.map.anisotropy=8;
    mat.color.set(tint);
    return mat;
  };
  const lotAsphalt=surface(new URL('./textures/herb-caen-asphalt.webp',import.meta.url),.18,'#d6d4d1');
  // A light loading apron turns the corner to the side door before
  // narrowing into the south wharf. Cut its two graded strips out of
  // the lot so the asphalt and concrete share a single edge.
  const [westLot,knee,corner,heel,quayStart,quayEnd]=lot;
  const pad=promenadePaving(concrete,wall(xy(corner),xy(heel))).walk;
  pad.color.set('#ccc9c1');
  const channel=concrete.clone();
  channel.color.set('#979899');
  const apronEdge=[atLot(-721.20,corner,knee),[-721.26,16.84],[-721.02,19.45],
    [-720.46,20.64],atLot(-719.58,heel,quayStart)];
  const outer=[atLot(-720.91,corner,knee),[-720.97,16.84],[-720.74,19.37],
    [-720.22,20.46],atLot(-719.16,heel,quayStart)];
  fill(pad,[corner,...apronEdge,heel],.055);
  const point=([u,v],h)=>{
    const [x,z]=xy([u,v]);
    return [x,h,z];
  };
  const channelPoint=j=>point(apronEdge[j].map((v,k)=>(v+outer[j][k])*.5),
    j===0 || j===outer.length-1 ? .0535 : .032);
  for(let i=1;i<outer.length;i++){
    const a=channelPoint(i-1),b=channelPoint(i);
    ground.quad(channel,point(apronEdge[i-1],.055),point(apronEdge[i],.055),b,a);
    ground.quad(m.frame,a,b,point(outer[i],.052),point(outer[i-1],.052));
  }
  fill(lotAsphalt,[westLot,knee,...outer,quayStart,quayEnd],.052);
  const quay=wall(xy([-716.58,23.50]),xy([-669.55,22.82]));
  pierGuardrail(quay,m.iron);
  for(let s=2.1;s<quay.length-2;s+=2.68){
    quay.box(m.trim,s-.043,s+.043,.052,.058,-.10,4.8);
  }
  const strip=(mat,a,b,width,height)=>batch.strip(mat,[xy(a),xy(b)],width,height);
  // Green curbside cycle lanes and the interrupted markings at driveways
  // are visible in the May 2025 Embarcadero panorama.
  const green=roads.clone();green.color.set('#97e6c2').multiplyScalar(1.55);
  green.emissive.set('#244538');
  green.polygonOffset=true;green.polygonOffsetUnits=-1;
  pier19Frontage(batch,ground,wall,fill,strip,concrete,green,
    {...m,joint:solid('#777574'),reveal:solid('#535257')});
  inlandFrontage(batch,ground,wall,fill,strip,concrete,green,m);
  const trackStart=-666;
  const median=palmMedianPaving(paving,pierNineteenPalms,{left:north,right:trackStart,near:-25,far:-5});
  const roadBand=(from,to)=>[[north,rail(north)+from],[trackStart,rail(trackStart)+from],
    [trackStart,rail(trackStart)+to],[north,rail(north)+to]];
  // Rivera's view across the tracks shows a pale stone bed between
  // two raised planting strips. Match the existing ends of the islands.
  const bed=surface(new URL('./textures/marina-cobbles.webp',import.meta.url),.51,'#fffaf2');
  const axis=wall(xy([north,rail(north)]),xy([trackStart,rail(trackStart)]));
  // Orient the stone courses to the rails instead of the world axes.
  bed.map.matrixAutoUpdate=false;
  const scale=bed.map.repeat.x;
  bed.map.matrix.set(axis.tx*scale,-axis.tz*scale,0,axis.tz*scale,axis.tx*scale,0,0,0,1);
  // Keep both outer margins paved through the staggered end of the
  // road mesh. The tracks continue two metres beyond the asphalt join.
  fill(roads,roadBand(-7.95,-7.34),-.082);
  fill(bed,roadBand(-7.34,4.19),-.082);
  fill(roads,roadBand(4.19,4.3),-.082);
  const granite=promenadePaving(concrete,axis);
  // Turn the cap texture down the vertical face at the same joint phase.
  const uv=granite.cap.map.matrix.elements;
  granite.face.userData.wallTiling=true;
  granite.face.userData.wallBasis=[axis.tx,axis.tz];
  granite.face.map.matrix.set(Math.hypot(uv[0],uv[3]),0,uv[6],0,Math.hypot(uv[1],uv[4]),.5,0,0,1);
  for(const off of islands){
    fill(median,roadBand(off-1.16,off+1.16),.085);
    for(const side of [-1,1]){
      const point=(u,d,h)=>{
        const [x,z]=xy([u,rail(u)+off+side*d]);
        return [x,h,z];
      };
      const edge=[[1.16,.085],[1.315,.085],[1.35,.055],[1.35,-.082]];
      for(let j=1;j<edge.length;j++){
        const a=edge[j-1],b=edge[j];
        ground.quad(j===3 ? granite.face : granite.cap,point(north,...a),
          point(trackStart,...a),point(trackStart,...b),point(north,...b));
      }
    }
  }
  // The west photograph shows a long raised stone border around each
  // palm on the pier side. Clip the ends to the existing strip, well
  // inside the granite curbs. Leave a flat band at both paving joins.
  // Bed width, joint clearance and wall height are estimates.
  const bay=islands[1];
  const border=granite.face.clone();
  border.color.set('#a29c95');
  for(const u of palmStations[1]){
    const v=rail(u)+bay;
    const w=wall(xy([u,v]),xy([u+1,rail(u+1)+bay]));
    const a=Math.max(-2.06,north+.46-u),b=Math.min(2.06,trackStart-.46-u);
    for(const [l,r,back,front] of [[a,b,-1.09,-.88],[a,b,.88,1.09],
      [a,a+.21,-.88,.88],[b-.21,b,-.88,.88]]){
      w.box(border,l,r,.085,.395,back,front);
      ground.slab(w,granite.cap,l,r,.395,.46,back,front);
    }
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
  streetLamp(batch,wall,m,...outerLamp,11.55);
  const frameAt = ([u,v]) => wall(xy([u,v]),xy([u+1,v]));
  const enamel=solid('#435750'),lip=solid('#707873'),dark=solid('#272e30');
  promenadeLanterns(batch,parent,lanterns.map(xy),enamel,m.lamp);
  const [binX,binZ]=xy(bin);
  turned(batch,dark,binX,binZ,[[.06,.31],[.13,.32],[1.03,.32]],20);
  for (let i=0;i<20;i++) {
    const angle=i*Math.PI/10;
    const dx=Math.cos(angle)*.328,dz=Math.sin(angle)*.328;
    beam(batch,enamel,[binX+dx,.12,binZ+dz],[binX+dx,1.01,binZ+dz],.039);
  }
  turned(batch,enamel,binX,binZ,[[.91,.34],[1.02,.37],[1.08,.34],[1.08,.20],[.97,.18]],20);
  const kiosk=frameAt(meter);
  kiosk.box(dark,-.25,.25,.06,1.48,-.20,.20);
  kiosk.box(lip,-.27,.27,1.46,1.54,-.22,.22);
  kiosk.panel(m.sash,-.15,.15,.92,1.27,.21);
  kiosk.panel(m.frame,-.10,.10,.75,.85,.21);
  const parking=frameAt(lanterns[1]);
  parking.box(m.trim,-.20,.20,2.75,3.21,-.02,.15);
  parking.panel(solid('#445d85'),-.18,.18,2.77,3.19,.155);
  const seat=frameAt(block);
  seat.box(concrete,-1.22,1.22,.06,.54,-.49,.49);
  seat.box(m.trim,-1.22,1.22,.54,.58,-.49,.49);
  for (const site of bikeStands) bikeHoop(batch,frameAt(site),lip);
  const tangent=wall(xy([center,curb(center)]),xy([center+1,curb(center+1)]));
  const [bx,bz]=xy([center,curb(center)-1.2]);
  const frontOutline=[pier19NorthCorner,[-723.05,12.58],[-723.19,22.9],[-768.07,23.2],pier19NorthCorner];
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
  const [hx,hz]=xy(hydrant);
  turned(batch,solid('#aa4d48'),hx,hz,[[.06,.20],[.15,.22],[.20,.16],[.57,.17],[.64,.22],[.74,.14],[.85,.04]],12);
}
