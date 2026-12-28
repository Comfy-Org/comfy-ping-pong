// West frontage of Pier 17. Shed corners: OSM way 25489458. Herb Caen Way
// and the north vehicle crossing: ways 659132373 / 563105574. Elevation and
// door sizes are photo fits to Benoît Prieur's July 2022 street photograph.
import { surveyedTracks } from './ChestnutStreetcar.js';
import * as THREE from 'three';
import {contactPatches} from './CycleGeometry.js';
import {promenadeAsphalt, promenadePaving} from './PromenadePaving.js';
import { pierPoint as xy, pierCoordinates } from './PierOne.js';
import { pier17EndRoof, pier17EndCorners, pier17RoofFinish } from './Pier17BayEnd.js';
import { wingRoof } from './Pier17WingRoof.js';
import { corniceMoulding } from './PierBulkhead.js';
import { allowFootprint } from './WalkableFootprint.js';
import { RoomReflectionProbe } from './RoomReflectionProbe.js';
import { facadeLettering } from './FacadeLettering.js';
import { palmMedianPaving } from './WaterfrontPalms.js';
import { beam, turned } from './WaterfrontFixtures.js';

const left=[-655.22,23.69],right=[-611.97,23.01];
const curb=u=>.21-(u+613)*.018;
// Centre of the opposite walk shared with Pier 19.
const west=u=>-36.31-(u+698.91)*.0275;
// Estimated from the July street view. The white frame straddles the
// loading lane. The timber leaves expose a narrower inset steel door.
const gable=29.74,mid=gable/2,halfLane=3.47,halfRoll=2.29;
const opening=[mid-7.44,mid+7.44],jambDepth=.26;
// The straight lot line passes behind the projecting doors. Bring the
// walk limit in front of the boards and splay it around the two jambs.
// allowFootprint adds 25 cm. Leave another 2 cm for the player radius.
const frontageLength=Math.hypot(right[0]-left[0],right[1]-left[1]);
const along=(right[0]-left[0])/frontageLength,fall=(right[1]-left[1])/frontageLength;
const limit=(u,d)=>[left[0]+along*u+fall*d,left[1]+fall*u-along*d];
const freightEdge=opening.flatMap((u,i)=>{
  const side=i===0?1:-1;
  const path=[limit(u-side*.78,0),limit(u-side*.32,jambDepth+.02),
    limit(u+side*.30,jambDepth+.02),limit(u+side*.58,.16),
    limit(mid-side*(halfLane-.12),.16),limit(mid-side*(halfLane-.44),0)];
  return i===0?path:path.reverse();
});
const walk=[[-572.18,curb(-572.18)],[-669.25,curb(-669.25)],[-669.25,8.22],
  [-655.44,8.1],left,...freightEdge,right,[-611.7,20.75],[-612.1,8],[-572.18,6.15]];
// The patch runs obliquely into the concrete walk in the July street view.
// Both finishes share this edge, including the shallow saw cuts at the turn.
// Break the long straight chords into irregular asphalt patch edges. Keep
// the two joins with the concrete at the surveyed ends and on one grade.
const driveEdge=[[-655.44,8.1],[-654.4,5.62],[-652.3,5.73],[-651.7,5.98],[-649.1,6.28],
  [-648.4,6.23],[-647.48,6.52],[-646.61,6.48],[-646.18,6.73],[-645.05,6.88],
  [-644.41,7.16],[-642.87,7.26],[-641.94,7.56],[-641.47,7.47],[-640.5,7.68],
  [-629.5,7.51],[-626.4,8.03],[-612.1,8]];
const drive=[driveEdge[0]];
for(let i=1;i<driveEdge.length;i++){
  const [a,b]=driveEdge[i-1],[x,z]=driveEdge[i];
  // The patched edge in Prieur's view ends at the loading strip.
  // The cut in front of the glazed wing is straight in the south view.
  const n=a>=-640.5 ? 1 : Math.ceil(Math.hypot(x-a,z-b)/.34);
  for(let j=1;j<n;j++){
    const t=j/n,u=a+(x-a)*t;
    drive.push([u,b+(z-b)*t+.052*Math.sin(8.3*u)+.039*Math.cos(13.51*u)]);
  }
  drive.push(driveEdge[i]);
}
const crossing=[-646.8,-634.1],splay=1.52,rampRun=1.86;
const shoulders=[crossing[0]-splay,crossing[1]+splay].map(u=>[u,curb(u)]);
// Shallow receiving platform under the rack in the July view. Estimated
// height above the apron and extents in the west wall's local frame.
const apronY=.056, deckY=.19;
const landingStart=opening[1]+.29,landingEnd=37.28,landingDepth=3.48;
const boardRack=[-624.25,20.65];
const bins=[[-651.9,9.45],[-651.45,11.47]];
// Galvanized guard in Prieur's July 2022 view. Estimate its setback from
// the front corner of the bin, behind the asphalt edge and off the walk.
const guard=xy([bins[0][0]+.72,bins[0][1]-1.11]);
const zone={id:'pier-seventeen-front',name:'Pier 17 · Embarcadero frontage'};
export const pier17TerrainCut=[
  ([x,,z])=>pierCoordinates(x,z)[0]+669.25,([x,,z])=>-572.18-pierCoordinates(x,z)[0],
  ([x,,z])=>{const [u,v]=pierCoordinates(x,z);return v-west(u);},([x,,z])=>23.8-pierCoordinates(x,z)[1]
];
export function pier17FrontZone(u,v){
  return u>=-669.25 && u<=-610 && v>=curb(u) && v<24 ? zone:null;
}
export function allowPier17Front(extend,colliders){
  allowFootprint(walk.map(xy),extend,.25,.4);
  const [rackX,rackZ]=xy(boardRack);
  colliders.push({name:'Pier 17 paddleboard rack',minX:rackX-1.90,maxX:rackX+1.90,minZ:rackZ-.60,maxZ:rackZ+.60});
  const [gx,gz]=guard;
  colliders.push({name:'Pier 17 apron bollard',minX:gx-.24,maxX:gx+.24,minZ:gz-.24,maxZ:gz+.24});
  for(const pos of bins){
    const [x,z]=xy(pos);
    colliders.push({name:'Pier 17 refuse bin',minX:x-.99,maxX:x+.99,minZ:z-.71,maxZ:z+.71});
  }
}

// Generate repeatable, filtered surface maps once when the district loads.
function surfaceMap(size,paint,height=size) {
  const canvas=document.createElement('canvas');canvas.width=size;canvas.height=height;
  const ctx=canvas.getContext('2d'),image=ctx.createImageData(size,height);
  let seed=1712;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const sample=paint(random);
  for(let y=0;y<height;y++)for(let x=0;x<size;x++){
    const i=(y*size+x)*4,shade=sample(x/size,y/height);
    image.data[i]=image.data[i+1]=image.data[i+2]=shade;image.data[i+3]=255;
  }
  ctx.putImageData(image,0,0);
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;map.wrapS=map.wrapT=THREE.RepeatWrapping;map.anisotropy=8;
  return map;
}

function apronFinish(roads,w){
  const m=roads.clone();m.color.set('#ffffff');
  m.map=surfaceMap(512,random=>{
    const lattice=Float32Array.from({length:256},random);
    const value=(x,y)=>lattice[(x&15)+16*(y&15)];
    function noise(u,v){
      const x=Math.floor(u),y=Math.floor(v),s=u-x,t=v-y;
      return THREE.MathUtils.lerp(THREE.MathUtils.lerp(value(x,y),value(x+1,y),s),
        THREE.MathUtils.lerp(value(x,y+1),value(x+1,y+1),s),t);
    }
    return (u,v)=>{
      const patch=noise(u*16,v*16)+noise(u*32,v*32)*.35;
      return 76+13*(patch-.7)+38*(random()-.5)+(random()>.94?57:0);
    };
  });
  m.map.repeat.setScalar(1/6.2);
  // Long seams in the July photograph lead from the jambs to a patched
  // apron edge. Keep their estimated positions fixed to the loading door.
  const wear=new THREE.TextureLoader().load(new URL('./textures/pier-seventeen-apron-wear.webp',import.meta.url).href);
  const [x,z]=w.origin, {tx,tz}=w;
  wear.matrixAutoUpdate=false;
  wear.matrix.set(tx/44,-tz/44,-(tx*x+tz*z)/44,
    -tz/22,-tx/22,(tz*x-tx*z)/22,0,0,1);
  wear.anisotropy=4;
  m.roughnessMap=wear;
  m.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec3 apronWear=texture2D(roughnessMap,vRoughnessMapUv).rgb;
      // Long repairs and the worn wheel paths are lighter than the resurfaced margins.
      vec2 apron=vRoughnessMapUv*vec2(44.,22.);
      // A pair of old joints run slightly out of square between the
      // shutter returns and the oblique patch at the edge of the walk.
      // Break up the tiled aggregate across the whole apron. The second
      // sample is oblique to the lane so the coarse patches do not repeat
      // in rows across the driveway.
      float coarse=texture2D(map,mat2(.47,.31,-.31,.47)*vMapUv).r;
      float chip=(diffuseColor.r-.09)*.53+(coarse-.08)*1.7;
      const float halfLane=${halfLane};
      float offset=apron.x-${mid}+.029*apron.y+chip;
      vec2 joints=abs(offset-vec2(-halfLane,halfLane));
      float joint=min(joints.x,joints.y);
      float wear=(1.-smoothstep(.06,.42,joint))*smoothstep(.0,.06,joint);
      float wheel=1.-smoothstep(.24,1.7,abs(abs(apron.x-${mid})-1.27));
      float wall=smoothstep(.0,.85,apron.y);
      float daylight=mix(.32,1.,wall);
      // Fade the short contact shadow out with the slope of the ramp.
      vec2 stepEdge=apron-vec2(${landingStart},${landingDepth});
      float along=clamp((${landingEnd}-apron.x)/1.64,0.,1.);
      float outside=max(-stepEdge.x,stepEdge.y);
      if(outside>0.) daylight*=1.-.54*exp(-outside*7.)*along;
      // Darker resurfacing either side of the older loading strip.
      // The worn asphalt fans out beyond the gate and breaks up into
      // older patches towards the concrete. Keep the jamb ends straight.
      float spread=smoothstep(.9,12.,apron.y);
      float loadingStrip=1.-smoothstep(halfLane-.09,halfLane+.10+.31*spread,
        abs(offset)+spread*(chip*3.+(apronWear.r-.5)*1.8));
      float tar=1.-smoothstep(.024,.075,joint);
      // A darker transverse repair crosses the doorway at the sill.
      // The older loading surface fades into the patch at the sidewalk.
      // Faded concrete between the guides flares into the older
      // aggregate at the north end of the drive. Keep the south patch dark.
      float scar=texture2D(map,.21*vMapUv).r-.08;
      float edge=apron.y+offset*.17+chip+scar*6.;
      float patches=texture2D(map,mat2(.086,.12,-.12,.086)*vMapUv).r-.08;
      float lane=loadingStrip*(1.-smoothstep(12.7,16.3,edge+patches*11.));
      float wornApron=smoothstep(1.,5.,apron.y)*(1.-smoothstep(-5.,-2.,offset))
        *(1.-smoothstep(14.,15.1,edge))*smoothstep(-.055,.06,scar+chip*.33);
      float matEdge=apron.y-.84+.035*offset+chip;
      float sill=(1.-smoothstep(-.02,.04,matEdge))*(1.-smoothstep(${halfRoll}-.04,${halfRoll}+.04,abs(offset)));
      float repair=smoothstep(-.02,.04,patches*1.25+scar+chip*.07);
      // Faded cross-patches and feathered lane edges interrupt the
      // old straight pour where it meets the public walk.
      float crossPatch=apron.y+.24*offset+2.1*scar;
      float patchBand=smoothstep(9.3,9.65,crossPatch)*(1.-smoothstep(11.1,11.7,crossPatch));
      repair*=1.-.65*patchBand;
      daylight*=mix(.86,1.34+.82*repair,lane)*(1.+.78*wornApron)*(1.-.68*tar)*(1.-.56*sill);
      diffuseColor.rgb*=daylight*max(.34,1.+2.75*(apronWear.r-.52)+.36*wear+.32*wheel+3.*(coarse-.08));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.43,.42,.39),apronWear.b);
      // Worn pale guides either side of the rolling shutter and along
      // the loading strip in the street photograph.
      float lead=abs(abs(offset)-halfLane+chip*.7);
      float aa=min(.10,fwidth(lead));
      float stripe=(1.-smoothstep(.029-aa,.065+aa,lead))*(1.-smoothstep(10.,15.,apron.y));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.52,.50,.43),stripe*clamp(.72+chip*4.-.39*spread,0.,.92));
    `);
  };
  return m;
}

// July 2022 and the view from the rack show three boarded panels above and
// below the waist rail. The corner boards are diagonal and flush with the
// vertical centre panel. Frame sections and fixing sizes are estimated.
function slidingLeaf(batch,w,a,b,map,half,solid,iron) {
  const lo=.18, hi=4.87, width=b-a;
  const timber=solid('#fff3e8',.91);
  map.colorSpace=THREE.SRGBColorSpace;
  map.anisotropy=8;
  map.repeat.set(.5/width,1/(hi-lo));
  const origin=w.tx*w.origin[0]+w.tz*w.origin[1];
  map.offset.set(half*.5-(origin+a)*map.repeat.x,-lo*map.repeat.y);
  timber.map=timber.bumpMap=map;
  timber.bumpScale=.009;
  timber.userData={wallTiling:true,wallBasis:[w.tx,w.tz]};
  // The July view shows almost equal tiers. Remap the older, unequal
  // fields in the wood atlas to the new rails, including the bump UVs.
  const rise=(hi-lo)/3;
  timber.customProgramCacheKey=()=>'pier17-freight-leaves';
  timber.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`
      #include <uv_vertex>
      float tier=3.*vMapUv.y;
      vMapUv.y=.247*min(1.,tier)+.389*clamp(tier-1.,0.,1.)+.364*max(0.,tier-2.);
      #ifdef USE_BUMPMAP
        vBumpMapUv.y=vMapUv.y;
      #endif
    `);
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      // The two exposed edges bleach first. Keep the inset boards
      // darker under each rail and the full width of the door track.
      float u=fract(vMapUv.x*2.);
      float v=vMapUv.y;
      float rail=min(abs(v-.247),abs(v-.636));
      float stile=abs(fract(3.*u+.5)-.5);
      float sun=smoothstep(.016,.031,rail)*smoothstep(.046,.083,stile);
      // Reconstruct the boarded fields in panel space. The end boards
      // run diagonally on the top and bottom tiers and vertically across
      // the waist. Filter their joints as the facade recedes.
      float row=v<.247 ? v/.247 : (v<.636 ? (v-.247)/.389 : (v-.636)/.364);
      float slope=(v<.247 || v>.636) ? step(.66667,u)-step(u,.33333) : 0.;
      float plank=(3.*u+1.32*slope*row)*(abs(slope)>.5 ? 5. : 7.);
      float joint=abs(fract(plank+.5)-.5);
      float width=min(.5,.5*fwidth(plank));
      float cut=1.-smoothstep(.012-width,.035+width,joint);
      float board=.5+.5*sin(39.*floor(plank)+floor(3.*u)*7.+floor(2.*vMapUv.x));
      // Break up the long diagonal grain with alternating
      // boards. The pale exposed ends stop just inside the dark frame.
      float feather=1.-smoothstep(.16,.45,width);
      float worn=mix(.58,1.21,board)*(1.-.73*cut);
      float wear=mix(.86,worn,feather);
      float grain=diffuseColor.r;
      float faded=smoothstep(.28,.49,abs(u-.5))+.35*(1.-smoothstep(.03,.26,v));
      // Cool silvered boards on the lower leaves, dark end grain
      // beneath the rails and a deeper band below the projecting head.
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.30,.59,.11))),.32);
      diffuseColor.rgb*=mix(vec3(.43),vec3(1.16,.96,.81)*wear,sun);
      // The south door in the July photograph is more silvered.
      faded+=.18*step(.5,vMapUv.x)+.18*(1.-smoothstep(.0,.245,v));
      float silver=smoothstep(.16,.54,grain)*smoothstep(.12,.42,sun);
      float pale=(1.-smoothstep(.0,.08,v))+.45*(1.-smoothstep(.0,.056,min(u,1.-u)));
      diffuseColor.rgb+=vec3(.18,.19,.18)*pale*grain;
      // The south gate is sun-bleached over most of its width.
      // Tie the variation to board coordinates, including both diagonals.
      float weather=mix(.19,.55,step(.5,vMapUv.x))*(.42+.58*board);
      float streaks=sin(17.*plank+row)*sin(28.*plank-2.*row);
      float grey=dot(diffuseColor.rgb,vec3(.31,.56,.13));
      diffuseColor.rgb=mix(diffuseColor.rgb,grey*vec3(1.08,1.04,.97),weather);
      diffuseColor.rgb+=vec3(.30,.34,.36)*(faded+.41*weather)*silver;
      float grainFilter=1.-smoothstep(.04,.17,width);
      diffuseColor.rgb*=1.+.23*streaks*grainFilter*sun;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.14,.107,.077),.49*(1.-sun));
      diffuseColor.rgb*=.25+.75*smoothstep(.0,.105,min(v,1.-v));
      diffuseColor.rgb*=.64+.36*smoothstep(.0,.09,1.-row);
      // A narrow bleached rim on the exposed rails separates the
      // boards from the framing in the view across the tram tracks.
      float rim=max(1.-smoothstep(.011,.027,rail),1.-smoothstep(.035,.065,stile));
      diffuseColor.rgb+=vec3(.074,.071,.062)*rim*(.5+grain);
    `);
  };
  // Split the backing and stiles at the rail stations so the mapping
  // changes pitch exactly at each joint.
  const stiles=[a+.064,a+width/3,a+2*width/3,b-.064];
  for(let row=0;row<3;row++){
    const y=lo+rise*row;
    w.box(timber,a,b,y,y+rise,-.10,.042);
    for(const x of stiles)w.box(timber,x-.063,x+.063,y,y+rise,.039,.084);
  }
  // The lower runners sit between the sill and the timber, in shade.
  w.box(iron,a,b,.073,lo,-.34,.021);
  for(const y of [lo+.087,lo+rise,lo+2*rise,hi-.085]) {
    w.box(timber,a,b,y-.082,y+.082,.081,.127);
    for(const x of stiles) {
      const at=(i,d)=>w.point(x+.027*Math.cos(i*Math.PI/3),y+.027*Math.sin(i*Math.PI/3),d);
      for(let i=0;i<6;i++)
        batch.triangle(iron,at(i,.129),at(i+1,.129),w.point(x,y,.139));
    }
  }
}

// The enamel lamps project from the wall on bent metal stems.
function freightLamp(batch,w,at,iron,enamel,lens) {
  const y=5.83;
  w.box(iron,at-.06,at+.06,y-.018,y+.14,-.16,.064);
  const stem=[[.05,.05],[.18,.135],[.38,.17],[.51,.135],[.55,.06],[.55,-.035]];
  for(let i=1;i<stem.length;i++) {
    const point=([d,h])=>w.point(at,y+h,d);
    beam(batch,iron,point(stem[i-1]),point(stem[i]),.028);
  }
  const [x,,z]=w.point(at,y,.55);
  turned(batch,enamel,x,z,[[y-.205,.205],[y-.17,.209],[y-.15,.157],
    [y-.084,.086],[y-.036,.063],[y+.002,.040],[y+.002,0]],20);
  turned(batch,lens,x,z,[[y-.215,0],[y-.209,.094],[y-.197,.198]],20);
}

// The raised strip starts beyond the freight surround and falls back to
// the asphalt before the low wing's door. Use the exact same sloped end
// panels for drawing and foot placement. No extension of the walk polygon.
function receivingDeck(batch,ground,w,concrete,paving){
  // The receiving strip is dark right up to the glazing in the
  // street photographs. Continue the same aggregate and worn seams
  // over the ramp, with an exposed concrete nose along its drop.
  const nose=promenadePaving(concrete,w).cap;
  nose.color.set('#b2aea8');
  // Sample the aggregate along both exposed faces and up the riser.
  // Ground UVs would stretch one line of pixels over the entire drop.
  const {tx,tz,origin:[x,z]}=w;
  const ux=tx-tz,uz=tz+tx;
  nose.userData={wallTiling:true,wallBasis:[ux,uz]};
  const uv=nose.map.matrix.elements;
  const scale=Math.hypot(uv[0],uv[3]);
  nose.map.matrix.set(scale,0,-(ux*x+uz*z)*scale,0,scale*nose.map.image.width/nose.map.image.height,.03,0,0,1);
  const left=landingStart,depth=landingDepth,bevel=.075,end=landingEnd;
  const p=(x,y,d)=>w.point(x,y,d);
  const lip=h=>Math.max(apronY,h-.024);
  const levels=[[left,deckY],[end-1.64,deckY],[end,apronY]];
  for(let i=1;i<levels.length;i++){
    const [a,h]=levels[i-1],[b,k]=levels[i];
    ground.quad(paving,p(a,h,0),p(b,k,0),p(b,k,depth-bevel),p(a,h,depth-bevel));
    ground.quad(nose,p(a,h,depth-bevel),p(b,k,depth-bevel),p(b,lip(k),depth),p(a,lip(h),depth));
    const l=p(a,apronY,depth),r=p(b,apronY,depth),top=p(a,lip(h),depth);
    batch.triangle(nose,l,r,top);
    if(k>apronY)batch.triangle(nose,top,r,p(b,lip(k),depth));
  }
  const side=(y,d)=>p(left,y,d);
  batch.quad(nose,side(apronY,0),side(deckY,0),side(deckY,depth-bevel),side(apronY,depth-bevel));
  batch.quad(nose,side(apronY,depth-bevel),side(deckY,depth-bevel),
    side(lip(deckY),depth),side(apronY,depth));
}

// The photograph shows a rolling rack of stacked blue, yellow and green
// paddleboards outside the low wing. Each hull narrows and rises at the nose.
function boardStorage(batch,wall,solid,m){
  const [u,v]=boardRack,w=wall(xy([u,v]),xy([u+1,v]));
  const base=deckY;
  const hues=['#59a3a3','#d9bd63','#80aa5b','#448aa9','#55a9bd','#478dbe','#7aaebd'].map(c=>solid(c));
  for(const t of [-1.24,1.24]){
    for(const d of [-.49,.49])w.box(m.sash,t-.030,t+.030,base+.06,base+2.35,d-.03,d+.03);
    w.box(m.sash,t-.1,t+.1,base,base+.15,-.47,.47);
  }
  w.box(m.iron,-1.35,1.35,base+.14,base+.22,-.52,.52);
  for(let k=0;k<hues.length;k++){
    const level=base+.25+k*.255;
    const stations=[[-1.87,.06,.075],[-1.62,.28,.026],[-1.13,.37,0],[.67,.43,0],[1.30,.34,.03],[1.73,.14,.11],[1.84,.025,.145]];
    const section=([a,r,lift])=>[[-r*.80,0],[-r,.055],[-r*.88,.147],[r*.88,.147],[r,.055],[r*.80,0]]
      .map(([d,h])=>w.point(a+(k%3)*.042,level+lift+h,d));
    for(let i=1;i<stations.length;i++){
      const left=section(stations[i-1]),right=section(stations[i]);
      for(let j=0;j<6;j++)batch.quad(hues[k],left[j],right[j],right[(j+1)%6],left[(j+1)%6]);
    }
    for(const t of [-1.24,1.24])w.box(m.iron,t-.035,t+.035,level-.036,level,-.48,.48);
  }
}

// Glazing sits inside real openings in the west wall. The glass, gasket
// and outer frame occupy separate planes, including in the oblique view.
function westWindow(w,frame,pane,a,b,lo,hi,count,depth){
  const rim=.065,glassDepth=depth-.045;
  w.panel(pane,a,b,lo,hi,glassDepth);
  for(let i=0;i<=count;i++){
    const x=a+(b-a)*i/count;
    w.box(frame,Math.max(a,x-rim/2),Math.min(b,x+rim/2),lo,hi,glassDepth-.01,depth+.028);
  }
  for(const y of [lo,hi-rim])w.box(frame,a,b,y,y+rim,glassDepth-.01,depth+.028);
}

// Elevation fitted to Alexandre Ultré's oblique street photograph. The
// transom sill, glazing setback and rise of the parapet are estimates.
function officeWing(batch,w,solid,plaster,pane,frame,gable,setback){
  // Three clear panes occupy the first nine upper lights in the
  // oblique photograph. Align the heavy jambs to that grid.
  const end=w.length,first=gable+1.14,last=end-.77,split=(first+last)/2;
  // Rivera's frontal view puts the coloured surround near the middle
  // of the solid end panel. Widths and setback are estimates in metres.
  const door=(split+end)/2,half=1.14,doorL=door-half,doorR=door+half;
  const surround=.32,doorHead=2.38;
  const wing=plaster.clone();
  wing.emissiveMap=null;
  wing.color.set('#ada9a7');wing.emissive.set('#52535b');
  // The render darkens below the cap and over the long window head.
  // Use one projected wash to carry the shading across the sloped wall.
  wing.map=surfaceMap(512,random=>{
    // Cast render with a darker strip under the coping. Break up the
    // wash at several scales rather than repeating it at each light.
    const field=Float32Array.from({length:64*64},random);
    const value=(x,y)=>field[(x&63)+64*(y&63)];
    const wash=(x,y)=>{
      const i=Math.floor(x),j=Math.floor(y),t=x-i;
      return THREE.MathUtils.lerp(value(i,j)*(1-t)+value(i+1,j)*t,
        value(i,j+1)*(1-t)+value(i+1,j+1)*t,y-j)-.5;
    };
    return (u,v)=>{
      const height=(1-v)*7.88,below=6.75+1.11*u-height;
      const cloud=15*wash(u*8,v*5)+24*wash(u*32,v*19)+28*wash(u*97,v*55);
      const rebate=height<5.12 ? 84*Math.exp((height-5.12)*4) : 0;
      const streak=wash(u*56,v*3);
      const damp=(62+70*streak)*Math.exp(-Math.abs(below)*2.9)+46*Math.exp(-height*2);
      const x=gable+u*(end-gable);
      const side=Math.abs(x-door)-half-surround;
      const cast=height<doorHead+surround ? 50*Math.exp(-Math.max(0,side)*12) : 0;
      const underSill=x>first && x<split && height<.78 ? 65*Math.exp((height-.78)*6) : 0;
      return 229+cloud+35*(random()-.5)-damp-cast-underSill-rebate-58*Math.exp(-Math.abs(height-5.10)*6);
    };
  });
  wing.map.repeat.set(1/(end-gable),1/7.88);
  wing.map.offset.x=-(w.origin[0]*w.tx+w.origin[1]*w.tz+gable)/(end-gable);
  wing.bumpMap=wing.map;
  wing.bumpScale=.007;
  const metal=solid('#797977',.59),flashing=solid('#464748',.68);
  const ribbed=solid('#b6babd',.48);
  const flutes=surfaceMap(128,random=>(x,y)=>229+10*Math.cos(2*Math.PI*x*8)+2*Math.sin(y*2*Math.PI)+4*(random()-.5));
  flutes.repeat.set(1/.65,1);ribbed.bumpMap=flutes;ribbed.bumpScale=.006;
  ribbed.userData={wallTiling:true,wallBasis:[w.tx,w.tz]};
  // Deeper upper rebates shade the tops of the translucent lights. The
  // pressed glass scatters reflected sky differently across its narrow panes.
  const transomWidth=last-first,lights=18,top=4.89,sill=3.52;
  const glassTone=surfaceMap(512,random=>(u,v)=>{
    const cell=u*lights,variation=Math.sin(Math.floor(cell)*4.17);
    const sheen=.5+.5*Math.cos(7.7*u+2.3*v+variation*.62);
    const reflected=THREE.MathUtils.smoothstep(v,.30+.18*u,.84+.12*u);
    const cast=29*Math.exp(-Math.abs(cell%1-.90)*8);
    const flute=5*Math.cos(2*Math.PI*cell*9);
    // Canvas row zero is the head. Shade the upper reveal and the
    // near side of each narrow light in the south approach photograph.
    const shadow=76*(1-v)**9+26*v**10+27*Math.exp(-14*(cell%1));
    const sky=38*THREE.MathUtils.smoothstep(u,.41,.59);
    const cloud=9*Math.sin(43*u+v*4)+6*Math.sin(16*u-5*v);
    return 155+sky+38*sheen+cloud+21*variation+flute-shadow+42*reflected-cast+16*(random()-.5);
  });
  glassTone.repeat.set(1/transomWidth,1/(top-sill));
  glassTone.offset.set(-(w.origin[0]*w.tx+w.origin[1]*w.tz+first)/transomWidth,-sill/(top-sill));
  ribbed.map=glassTone;ribbed.emissiveMap=glassTone;
  ribbed.emissive.set('#abb9c2');ribbed.emissiveIntensity=.35;
  const depth=-.46;
  w.box(wing,gable,first,.05,4.96,depth,0);
  w.box(wing,last,end,.05,4.96,depth,0);
  w.box(wing,first,last,3.31,sill,depth,0);
  w.box(wing,first,split,.05,.78,depth,0);
  // A deep, continuous shadow box behind the three clear panes.
  // The offset inner wall and returns give parallax from the apron.
  // Interior distances are estimates, entirely behind the wall line.
  const rear=-2.48,glass=-.205,pitch=(split-first)/3;
  const lining=solid('#20272c'),post=solid('#515454');
  w.box(lining,first,split,.78,3.31,rear-.05,rear);
  w.box(lining,first,split,2.91,3.31,rear,-.35);
  w.box(post,first,split,.78,.86,rear,glass);
  for(const x of [first,split])w.box(post,x-.025,x+.025,.78,3.31,rear,glass);
  for(const x of [first+.74*pitch,split-.58*pitch]){
    w.box(frame,x-.08,x+.08,.85,2.91,rear,-1.42);
    w.box(post,x-.13,x+.13,.85,2.91,-1.42,-1.33);
  }
  // Recess the steel frame behind a continuous projecting sill.
  // Each T mullion returns into its own channel under the lintel.
  westWindow(w,metal,pane,first,split,.85,3.26,3,glass);
  for(let i=0;i<=3;i++){
    const x=first+i*pitch;
    w.box(post,x-.045,x+.045,.83,3.29,-.43,glass+.047);
    w.box(metal,x-.06,x+.06,.83,3.29,glass+.047,glass+.086);
  }
  w.box(metal,first-.04,split+.05,.69,.83,depth,.09);
  w.box(flashing,first,split,.83,.855,-.4,.07);
  w.box(metal,first,split,3.26,3.31,-.43,.02);
  // A solid wall surrounds the smaller paired doors. Set the doors
  // back under a continuous painted head and turn both jambs inward.
  const oxide=solid('#b95932',.78),shade=solid('#773924',.84);
  w.box(wing,split,doorL,apronY,3.31,depth,0);
  w.box(wing,doorR,last,apronY,3.31,depth,0);
  w.box(wing,doorL,doorR,doorHead,3.31,depth,0);
  for(const [a,b] of [[doorL-surround,doorL],[doorR,doorR+surround]]){
    w.box(oxide,a,b,apronY,doorHead,-.05,.075);
    const x=b===doorL?b:a-.045;
    w.box(shade,x,x+.045,apronY,doorHead,-.57,.076);
  }
  w.box(oxide,doorL-surround,doorR+surround,doorHead,doorHead+surround,-.05,.075);
  w.box(shade,doorL,doorR,doorHead-.05,doorHead,-.59,.075);
  w.box(frame,doorL,doorR,apronY,doorHead,-1.12,-1.09);
  w.box(flashing,doorL,doorR,2.23,doorHead-.05,-1.09,-.48);
  westWindow(w,frame,pane,doorL+.045,doorR-.045,.10,2.23,2,-.51);
  w.box(frame,doorL,doorR,.10,.32,-.55,-.47);
  w.box(metal,door-.037,door+.037,.32,2.23,-.52,-.45);
  for(const [a,b] of [[doorL+.045,door-.04],[door+.04,doorR-.045]]){
    w.box(frame,a,b,1.01,1.10,-.56,-.44);
    w.box(metal,a,b,1.08,1.10,-.44,-.42);
  }
  // Deep channels above and below the continuous row of pressed lights.
  w.box(flashing,first,last,top,4.96,-.39,-.12);
  westWindow(w,metal,ribbed,first,last,sill,top,lights,-.23);
  w.box(metal,first,last,top-.03,top+.02,-.32,-.10);
  w.box(flashing,first,last,sill,sill+.065,-.29,.018);
  // The continuous fascia sits forward of the transoms. Return the
  // underside to the frame, including the two solid shoulders.
  // One folded beam spans the clear and opaque bays. Return its
  // tapered underside to the transom rather than leaving an open slot.
  corniceMoulding(batch,w,[[gable,4.96],[end,4.96]],
    [[-.055,-.31],[-.055,-.09],[0,.12],[.115,.12],[.18,.04]],
    [flashing,flashing,metal,flashing,wing]);
  // The concrete lintel steps forward below the sloping parapet.
  // Turn its underside into the recessed steel sash across the full bay.
  w.box(wing,gable,end,5.075,5.43,depth,.17);
  w.box(flashing,gable,end,5.04,5.075,.04,.17);
  w.box(metal,gable,end,5.43,5.47,depth,.185);
  // Cap the recessed service threshold and fold the street finish
  // over the projecting cut end of the first dock wall.
  w.box(metal,doorL,doorR,.045,.10,-1.12,0);
  w.box(wing,end-.55,end+.034,.05,4.96,-.43,.04);
  w.box(metal,first-.04,last+.045,3.45,3.54,-.17,.09);
  w.box(flashing,first-.04,last+.045,3.52,3.56,-.23,.095);
  const edge=[[gable,6.75],[end,7.86]],back=-.36;
  // Wrap the street finish over the exposed dock end up to the rake.
  const face=.04;
  for(const d of [face,back])batch.quad(wing,w.point(gable,5.47,d),w.point(end,5.47,d),
    w.point(end,edge[1][1],d),w.point(gable,edge[0][1],d));
  batch.quad(wing,w.point(end,5.47,face),w.point(end,7.86,face),w.point(end,7.86,back),w.point(end,5.47,back));
  corniceMoulding(batch,w,edge,[[-.07,.10],[.025,.10],[.025,back-.04],[-.06,back-.04]],
    [flashing,metal,flashing,wing]);
  // Return the same cast finish around the lagoon corner, above the
  // ribbon. The membrane sits below the coping on the inside.
  const cheek=wing.clone();
  cheek.userData.wallBasis=[w.tz,-w.tx];
  const map=wing.map.clone();
  map.offset.x=(w.tx*w.origin[1]-w.tz*w.origin[0])/(end-gable);
  cheek.map=cheek.bumpMap=map;
  const turn=(s,y,d)=>w.point(end+d,y,-s);
  const rake=[[0,7.86],[2.25,7.69],[setback,6.71]];
  for(let i=1;i<rake.length;i++){
    const [a,h]=rake[i-1],[b,k]=rake[i];
    for(const d of [.04,-.23])
      batch.quad(cheek,turn(a,6.65,d),turn(a,h,d),turn(b,k,d),turn(b,6.65,d));
    batch.quad(metal,turn(a,h,.09),turn(b,k,.09),turn(b,k,-.26),turn(a,h,-.26));
    beam(batch,flashing,turn(a,h,.065),turn(b,k,.065),.085);
  }
}

const trackNorth=-666, trackSouth=-572.18;
// Continue the Green Street rolled curb around the cycle-lane flare.
// Lateral distances are positive towards the road, measured in metres.
export const greenStreetCurb=u=>-1.90-(u+466)*.015;
export const quayCurbSection=(concrete,m,paving)=>[[-.10,.058],[.065,.058,paving?.cap??concrete],
  [.104,.036,paving?.cap??m.trim],[.115,-.053,paving?.face??m.joint],[.155,-.079,m.reveal],[.326,-.086,concrete]];
// Match both rails and the flanking islands to the car approaching Green.
const [inbound,outbound]=surveyedTracks(trackNorth,trackSouth).map(line=>{
  const [[a,b],[c,d]]=line.map(p=>pierCoordinates(...p));
  return u=>b+(d-b)*(u-a)/(c-a);
});
const islands=[-5.99,2.84];
export const pier17MedianPalms=islands.map(d=>xy([-638,outbound(-638)+d]));

// The inland walk shares its centreline with Pier 19. Carry its
// stone section into the deeper concrete gutter at Green Street.
// Only the visible paving changes. The surveyed walk stays in place.
function inlandApproach(batch,ground,wall,m,concrete,roads,start,paveLanes){
  const axis=wall(xy([start,west(start)]),xy([trackSouth,west(trackSouth)]));
  const paving=promenadePaving(concrete,axis);
  const cycle=roads.clone();
  cycle.color.set('#97e6c2').multiplyScalar(1.55);
  cycle.emissive.set('#244538');
  const point=(u,v,h)=>{
    const [x,z]=xy([u,v]);
    return [x,h,z];
  };
  // Match the narrow north joint, then open out the concrete pan.
  // The green marking ends at the median nose. The pavement continues
  // on grade to the flared crossing in PierFifteen.inlandLanding.
  const end=-565.3, paintEnd=-589;
  const section=u=>{
    const north=u===start;
    const t=THREE.MathUtils.smoothstep(u,-580,end);
    const mix=(a,b)=>THREE.MathUtils.lerp(a,b,t);
    const edge=west(u)+1.94+t*(-37.4-west(end)-1.94);
    const back=west(u)-1.94+t*(-41.9-west(end)+1.94);
    const at=(d,h)=>point(u,edge+d,h);
    const h=mix(.055,.052);
    return [point(u,back,h),at(0,h),at(north ? .065 : mix(.15,.21),h),
      at(north ? .07 : mix(.19,.245),mix(.024,.025)),
      at(north ? .07 : mix(.20,.255),mix(-.060,-.067)),
      at(north ? .07 : mix(.25,.31),mix(-.086,-.082)),
      at(north ? .07 : mix(.47,.69),mix(-.077,-.076)),
      at(mix(1.87,.74),mix(-.077,-.09)),at(mix(2.18,.74),-.09)];
  };
  const surfaces=[paving.walk,paving.cap,paving.cap,paving.face,m.joint,concrete,cycle,roads];
  let prev=section(start);
  for(const u of [start+2,paintEnd,-580,-576,trackSouth,-569,end]){
    const next=section(u);
    for(let i=0;i<surfaces.length;i++){
      const mat=u>paintEnd && surfaces[i]===cycle ? roads : surfaces[i];
      ground.quad(mat,prev[i],next[i],next[i+1],prev[i+1]);
    }
    prev=next;
  }
  const stripe=(u,d)=>xy([u,west(u)+d]);
  batch.strip(m.white,[stripe(start,3.81),stripe(paintEnd,3.81)],.095,-.069);
  // Fit the landward carriageway crown between the cycle strip
  // and the striped shoulder, flattening into both adjoining streets.
  const stops=new Set([start,trackNorth,-654,-640,-627,-603,paintEnd,-585]);
  const lanes=u=>{
    const gain=THREE.MathUtils.smoothstep(u,trackNorth,-654)*(1-THREE.MathUtils.smoothstep(u,-603,-585));
    const outer=west(u)+4.12,median=outbound(u)-7.95;
    const middle=west(u)+7.25;
    const shoulder=median-THREE.MathUtils.lerp(.46,1.79,THREE.MathUtils.smoothstep(u,-654,-627));
    const at=(v,y)=>point(u,v,-.09+y);
    const lift=gain*.061;
    return [at(outer,0),at(outer+.28,.07*lift),at(middle-.06,lift),
      at(middle+.06,lift),at(shoulder-.055,.21*lift),at(shoulder+.055,.21*lift),
      at(median-.17,0),at(median,u===start?0:.008)];
  };
  paveLanes(stops,lanes,paintEnd,(u,asphalt)=>[u>-627 ? m.white : asphalt,asphalt,paving.cap]);

  // The inland terrain ends at +1 m, leaving the water visible
  // through the open cut. Close just the exposed vertical face and
  // turn the ends into the adjoining grades behind the walk.
  const rear=wall(stripe(start,-2),stripe(trackSouth,-2));
  // Map the concrete in elevation. Projecting the paving texture
  // straight down would stretch one dark texel up the entire face.
  const cast=concrete.clone();
  cast.color.set('#c5bfb4');
  cast.map=surfaceMap(512,random=>(u,v)=>{
    const seam=Math.min(u,1-u);
    const wash=4*Math.sin(25*u+v)+3*Math.sin(107*u+v*2);
    return 196+wash+28*(random()-.5)-65*Math.exp(-seam*310)
      -62*Math.exp(-v*10)-46*Math.exp((v-1)*9);
  },128);
  cast.map.repeat.set(1/4.57,1/.92);
  cast.map.offset.y=-.055/.92;
  cast.userData={wallTiling:true,wallBasis:[rear.tx,rear.tz]};
  rear.panel(cast,0,rear.length,-.10,.975,0);
  rear.box(cast,0,rear.length,.975,1.015,-.05,.04);
  for(const u of [start,trackSouth]){
    const front=west(u)-2;
    if(u===start){
      batch.quad(concrete,point(u,front,1),point(u,front,-.09),
        point(u,-44,-.09),point(u,-44,1));
    }else{
      // Fall to the parking apron where it meets the museum walk.
      batch.triangle(concrete,point(u,front,1),point(u,front,.052),point(u,-54.9,1));
    }
  }
}

// Close the road gap between the Pier 19 palm islands and Green Street.
// Rails meet the existing track ends. Island noses and lane widths are
// estimates from the aerial, with the public walk remaining at full width.
function frontageRoad(batch,ground,wall,m,concrete,roads){
  const north=trackNorth, south=trackSouth;
  const fill=(mat,ring,y)=>ground.floor(mat,ring.map(xy),y);
  const line=(mat,a,b,width,h)=>batch.strip(mat,[xy(a),xy(b)],width,h);
  // A small overlap under the adjacent pavements seals the floating-point
  // seams. Inset the track bed into the asphalt to avoid depth fighting.
  // Carry the track slab all the way to the narrower museum crossing.
  const inland=[[north,outbound(north)-7.95],[-585,outbound(-585)-7.95],
    [-581,inbound(-581)-1.65],[south,inbound(south)-1.65]];
  const quay=[[north,outbound(north)+4.3],[-585,outbound(-585)+4.3],
    [-581,outbound(-581)+1.4],[south,outbound(south)+1.4]];
  // Share the Pier 19 boundary exactly, including the lane and pan.
  const a=-668;
  // Cut the graded inland lanes out of the old flat fill. The last
  // taper opens across the streetcar tracks at Green Street.
  fill(roads,[[a,-41],[-585,-41],[-585,west(-585)+4.12],[a,west(a)+4.12]],-.09);
  fill(roads,[[-585,-41],[south,-42],...inland.slice(1).reverse()],-.09);
  // Ease the bike lane around the apron on a longer tangent. Keep
  // the same full-width landing and leave the crossing at Green clear.
  const flare=[];
  for(let i=0;i<=10;i++){
    const t=i/10,u=-610+10*t;
    flare.push([u,curb(u)-1.91*t*t*(3-2*t)]);
  }
  // Ease back onto the Green Street tangent over the last 14 m.
  // Both the pan and the cycle strip follow the same stations.
  const bend=-586;
  for(let i=0;i<=12;i++){
    const t=i/12,u=THREE.MathUtils.lerp(bend,south,t);
    flare.push([u,THREE.MathUtils.lerp(curb(u)-1.91,greenStreetCurb(u),t*t*(3-2*t))]);
  }
  // The roadway starts at the Pier 19 seam two metres before the
  // track-bed joint. Align both sides to the existing median there.
  // Continue the museum roadway pours to the freight driveway.
  // Split along the cycle strip rather than across the carriageway.
  const {street,lane}=promenadeAsphalt(roads);
  // Crown the two lanes between the cycle shoulder and the palm
  // island. The divider starts shifting ahead of the driveway flare.
  // Use the same stations for paint, pavement and the registered grade.
  const blend=u=>THREE.MathUtils.smoothstep(u,bend,south);
  const divider=u=>THREE.MathUtils.lerp(curb(u)-6.55-.59*THREE.MathUtils.smoothstep(u,-616,-600),
    greenStreetCurb(u)-6.04,blend(u));
  const stations=new Set([a,north,-656,-616,-614,-612,-594,bend,south]);
  for(const [u] of [...flare,...quay])stations.add(u);
  // Match the existing straight chords through the tapered track bed
  // and the cycle lane even when a dash ends between curb stations.
  const sample=(points,u)=>{
    for(let i=1;i<points.length;i++){
      const [x,y]=points[i-1],[z,h]=points[i];
      if(u<=z)return THREE.MathUtils.lerp(y,h,(u-x)/(z-x));
    }
  };
  const bike=[[a,curb(a)],...flare];
  // Keep the aggregate in world space, but stretch the lighter wheel
  // paths with each lane as the road narrows around the cycle strip.
  // Fade them out at the adjoining pours, as on the Pier 19 approach.
  const travel=street.clone(),uv=[];
  batch.surfaceUVs ??=new Map();
  batch.surfaceUVs.set(travel,uv);
  travel.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec2 travelUV;\n'+shader.vertexShader.replace(
      '#include <uv_vertex>',`
        #include <uv_vertex>
        travelUV=uv;
        vMapUv=(mapTransform*vec3(position.x,-position.z,1.)).xy;`);
    shader.fragmentShader='varying vec2 travelUV;\n'+shader.fragmentShader.replace(
      '#include <map_fragment>',`
        #include <map_fragment>
        float width=abs(abs(travelUV.x)-.5);
        float fade=smoothstep(0.,10.,travelUV.y)*(1.-smoothstep(78.,95.,travelUV.y));
        float wheel=1.-smoothstep(.038,.19,abs(width-.217));
        float edge=smoothstep(.34,.5,width);
        diffuseColor.rgb*=1.+fade*(.21+.21*wheel-.31*edge);`);
  };
  const drain=lane.clone();
  drain.color.multiplyScalar(.78);
  const sectionAt=u=>{
    const inner=sample(bike,u)-2.28;
    const outer=u<=-585 ? outbound(u)+4.3 : sample(quay,u);
    const rise=.058*THREE.MathUtils.smoothstep(u,north,-656)*(1-THREE.MathUtils.smoothstep(u,-600,bend));
    const point=(v,dy)=>{
      const [x,z]=xy([u,v]);
      return [x,-.09+dy,z];
    };
    const lip=.008*THREE.MathUtils.smoothstep(u,a,north)*(1-THREE.MathUtils.smoothstep(u,-585,-581));
    return [point(outer,lip),point(outer+.38,lip+.07*rise),
      point(divider(u)-.06,rise),point(divider(u)+.06,rise),point(inner,0)];
  };
  // Split both carriageways at each end of every dash. The first
  // four strips share wheel-path UVs and the divider is flush with
  // the lane crests. Any further strips form the track-side buffer.
  function paveLanes(stops,profile,paintEnd,buffer=()=>[]){
    const marks=[];
    for(let u=a+5;u+3<=paintEnd;u+=12){
      marks.push(u);
      stops.add(u);
      stops.add(u+3);
    }
    const edges=[0,-1,0,0,1];
    let prior,stationStart;
    for(const u of [...stops].sort((x,y)=>x-y)){
      const next=profile(u);
      if(prior){
        const paint=marks.some(start=>u>start && u<=start+3);
        const bands=[drain,travel,paint ? m.white : travel,travel,...buffer(u,street)];
        for(let i=0;i<bands.length;i++){
          ground.quad(bands[i],prior[i],prior[i+1],next[i+1],next[i]);
          if(bands[i]===travel){
            const l=edges[i],r=edges[i+1],s=stationStart-a,t=u-a;
            uv.push(l,s,r,s,r,t,l,s,r,t,l,t);
          }
        }
      }
      prior=next;
      stationStart=u;
    }
  }
  paveLanes(stations,sectionAt,south);

  // The driveway and triangular returns have the same grade for feet and
  // visible paving. Estimated dimensions from the aerial and street views.
  const toe=crossing.map(u=>[u,curb(u)]);
  const top=crossing.map(u=>[u,curb(u)+rampRun]);
  // Separate the broad concrete pours at the freight entrance from
  // the regular sidewalk grid. Align their joints with the curb grade.
  const crossingSlab=concrete.clone();
  crossingSlab.color.set('#f6eee1');
  crossingSlab.map=surfaceMap(512,rand=>(u,v)=>{
    const across=Math.min(u,1-u),along=Math.min(v,1-v);
    const cut=Math.min(across*(crossing[1]-crossing[0])/4,along*rampRun);
    const joint=1-THREE.MathUtils.smoothstep(cut,.007,.023);
    const edge=1-THREE.MathUtils.smoothstep(along,.015,.14);
    const lip=1-THREE.MathUtils.smoothstep(Math.abs(cut-.027),.002,.012);
    return 184+3*Math.sin(12.57*u+6.28*v)+2*Math.sin(31.42*v+6.28*u)
      +31*(rand()-.5)-78*joint+14*lip-9*edge;
  });
  const [ox,oz]=xy(toe[0]);
  const [px,pz]=xy([crossing[0]+1,toe[0][1]]);
  const tx=px-ox,tz=pz-oz,width=(crossing[1]-crossing[0])/4;
  const du=tz+.018*tx,dv=tx-.018*tz;
  crossingSlab.map.matrixAutoUpdate=false;
  crossingSlab.map.matrix.set(tx/width,-tz/width,-(ox*tx+oz*tz)/width,
    du/rampRun,dv/rampRun,(oz*dv-ox*du)/rampRun,0,0,1);
  // Project the curb back to the same grid origin as Piers 19 and 23.
  const paving=promenadePaving(concrete,wall(xy([-780,curb(-780)]),xy([south,curb(south)])));
  fill(paving.walk,[...flare.slice().reverse(),shoulders[1],top[1],top[0],shoulders[0],
    [-669.25,curb(-669.25)],[-669.25,8.22],...drive,[-572.18,6.15]],.056);
  const grade=(x,z)=>{
    const [u,v]=pierCoordinates(x,z);
    const side=Math.max(0,crossing[0]-u,u-crossing[1]);
    return -.077+.133*((v-curb(u))/rampRun+side/splay);
  };
  fill(crossingSlab,[toe[0],toe[1],top[1],top[0]],grade);
  for(const i of [0,1]){
    fill(crossingSlab,[toe[i],top[i],shoulders[i]],grade);
  }
  // Keep a continuous dished pan between the cycle lane and ramp.
  // Ease it down to the flush crossing without pinching the gutter at
  // either shoulder. Pan depth and toe width are visual estimates.
  const section=[...quayCurbSection(concrete,m,paving),[.36,-.077,m.joint]];
  // Match the fall of the apron flare while easing the gutter width
  // into the driveway. The cap shares the ramp edge all the way down.
  const before=[[a,curb(a)],[north,curb(north)],[-650,curb(-650)],shoulders[0]];
  const after=[shoulders[1],[-631,curb(-631)],...flare];
  const rampSamples=i=>[.25,.5,.75].map(t=>{
    const u=THREE.MathUtils.lerp(shoulders[i][0],crossing[i],t);
    return [u,curb(u)];
  });
  const approach=[...before,...rampSamples(0),...toe,...rampSamples(1).reverse(),...after];
  const rise=u=>Math.min(1,Math.max(0,crossing[0]-u,u-crossing[1])/splay);
  const pan=u=>u===a ? .15 : .26+.10*THREE.MathUtils.smoothstep(rise(u),0,1)-.013*blend(u);
  let previous;
  for(const [u,v] of approach){
    const width=pan(u);
    const profile=section.map(([d,h])=>{
      // Start at the actual grade break. Extending a level cap back over
      // the flares produced an overlapping lip at the lowered driveway.
      const offset=d<0 ? 0 : d<=.115 ? d : .115+(d-.115)*(width-.115)/(.36-.115);
      const [x,z]=xy([u,v-offset]);
      const top=d<0 ? apronY : d===.36 ? h-.005*blend(u) : h;
      return [x,THREE.MathUtils.lerp(-.077,top,rise(u)),z];
    });
    if(previous)for(let i=1;i<profile.length;i++){
      const surface=u===crossing[1] && i<section.length-1 ? crossingSlab : section[i][2];
      (i<=3 ? ground : batch).quad(surface,previous[i-1],profile[i-1],profile[i],previous[i]);
    }
    previous=profile;
  }
  inlandApproach(batch,ground,wall,m,concrete,roads,a,paveLanes);
  // Inset the cycle lane into the asphalt. Pitch the whole strip
  // down from Pier 19's driveway grade to the museum's lower pour.
  // All five bands meet the same offsets at the Green Street seam.
  const cycle=lane.clone();
  cycle.color.setRGB(.49,1.59,1.12);
  cycle.emissive.set('#34664f');

  const station=([u,v])=>{
    const t=blend(u),grade=-.077-.013*t;
    const at=(d,y=grade)=>{
      const [x,z]=xy([u,v-d]);
      return [x,y,z];
    };
    const inside=pan(u)+.083*t,outside=1.93+.02*t;
    return [at(pan(u),-.077-.005*t),at(inside-.08*t),at(inside),
      at(outside),at(outside+.08),at(2.28,-.09)];
  };
  let last=station(approach[0]);
  const bands=[lane,m.white,cycle,m.white,lane];
  for(const point of approach.slice(1)){
    const next=station(point);
    for(let j=0;j<bands.length;j++){
      // The inner stripe and shoulder taper to zero at the bend.
      if(j<2 && point[0]<=bend)continue;
      ground.quad(bands[j],last[j],last[j+1],next[j+1],next[j]);
    }
    last=next;
  }
  const brick=palmMedianPaving(concrete,pier17MedianPalms,{left:north,right:south,near:-26,far:-7});
  // Carry the Pier 19 stone track bed through to the Green Street
  // taper. Keep the warmer brick on the raised palm islands only.
  const bed=roads.clone();
  bed.map=new THREE.TextureLoader().load(new URL('./textures/marina-cobbles.webp',import.meta.url).href);
  bed.map.colorSpace=THREE.SRGBColorSpace;
  bed.map.wrapS=bed.map.wrapT=THREE.RepeatWrapping;
  bed.map.anisotropy=8;
  bed.color.set('#fffaf2');
  bed.userData.groundTiling=true;
  const axis=wall(xy(quay[0]),xy(quay[1]));
  const txBed=axis.tx*.51,tzBed=axis.tz*.51;
  bed.map.matrixAutoUpdate=false;
  bed.map.matrix.set(txBed,-tzBed,0,tzBed,txBed,0,0,0,1);
  // The asphalt shoulders finish just inside the island edges.
  for(const [side,margin] of [[inland,.61],[quay,-.11]]){
    const inner=side.slice(0,2).map(([u,v])=>[u,v+margin]);
    fill(street,[side[0],side[1],side[2],...inner.slice().reverse()],-.082);
    side.splice(0,2,...inner);
  }
  fill(bed,[...inland,...quay.reverse()],-.082);
  for(const offset of islands){
    // Leave at least 1.47 m from each car centreline to its island.
    const tip=-588,lo=-1.35,hi=offset<0 ? .82 : 1.35;
    // Parallel granite courses turn around each nose, following the
    // same outline at rail level. Widths match the Pier 19 section.
    const ring=d=>[[north,lo+d],[tip-1.6,lo+d],[tip-.82-.26*d,lo+.09+.96*d],
      [tip-.25-.65*d,lo+.34+.80*d],[tip-d,lo+.78+.24*d],
      [tip-d,hi-.78-.24*d],[tip-.25-.65*d,hi-.34-.80*d],
      [tip-.82-.26*d,hi-.09-.96*d],[tip-1.6,hi-d],[north,hi-d]]
      .map(([u,v])=>[u,outbound(u)+offset+v]);
    fill(brick,ring(.19),.085);
    const course=(d,h)=>ring(d).map(loc=>{
      const [x,z]=xy(loc);
      return [x,h,z];
    });
    let inner=course(.19,.085);
    for(const [d,h,mat] of [[.035,.085,paving.cap],[0,.055,paving.cap],[0,-.082,paving.face]]){
      const outer=course(d,h);
      for(let i=1;i<outer.length;i++)
        ground.quad(mat,inner[i-1],inner[i],outer[i],outer[i-1]);
      inner=outer;
    }
  }
  // Diagonal painted buffer on the landward side at the island end.
  for(let u=-627;u<-589;u+=5.65){
    line(m.white,[u,outbound(u)-7.57],[u+1.60,outbound(u+1.60)-9.64],.13,-.072);
  }
  for(const axis of [inbound,outbound]){
    for(const d of [-.7175,.7175]){
      const a=[north,axis(north)+d],b=[south,axis(south)+d];
      line(m.sash,a,b,.14,-.066);
      line(m.iron,a,b,.065,-.059);
    }
    const wire=wall(xy([north,axis(north)]),xy([south,axis(south)]));
    beam(batch,m.iron,wire.point(0,5.77,0),wire.point(wire.length,5.75,0),.018);
  }
}

// In the 2025 bay aerial the roof monitor has groups of small steel
// lights interrupted by pale opening sashes and infill. Filter the sash
// grid in a single map so it stays readable from across the lagoon.
const monitorBays=72;
// The lagoon-side infill ends beyond the membrane change and before
// the first ladder in the NorCal 0496 oblique. Fit to the truss grid.
const lagoonInfill=46;
function monitorLights(batch,solid,frame) {
  const sheet=document.createElement('canvas');
  const tiles=17;
  sheet.width=tiles*128; sheet.height=96;
  const ctx=sheet.getContext('2d');
  const fill=(colour,x,y,w,h)=>{ctx.fillStyle=colour;ctx.fillRect(x,y,w,h);};
  // The last three bays in the oblique have ribbed storm panels over
  // the lights. Keep the shadow of the steel grid visible behind them.
  const vent=12,blank=13,screen=14,louvre=16;
  const tones=['#32495b','#435969','#364d5b','#586e77','#4b6269','#354956'];
  for(let i=0;i<16;i++){
    const x=i*128;
    const open=i===vent, cols=open?3:6,rows=open?2:3;
    fill('#d1dede',x,0,128,96);
    if(i===blank){
      fill('#c2ced4',x+3,3,122,90);
      continue;
    }
    for(let col=0;col<cols;col++){
      const width=120/cols,u=x+4+col*width;
      for(let row=0;row<rows;row++){
        const height=87/rows,v=5+row*height;
        const pane=ctx.createLinearGradient(u,v,u+3,v+height);
        pane.addColorStop(0,tones[(i+col*5+row)%6]);
        pane.addColorStop(.42,tones[(i+Math.floor(col/2)+row)%6]);
        pane.addColorStop(1,tones[(i*3+col+row*2)%6]);
        fill(pane,u,v,width-2,height-2);
        fill('rgba(201,229,249,.21)',u,v,3,height-2);
        if(col%2===1)fill('#c7d3d4',u-3,v,3,height);
        fill('rgba(15,31,41,.40)',u,v,width-2,3);
        fill('rgba(20,28,28,.31)',u,v,2,height-2);
      }
    }
    if(i>=screen){
      fill(i===screen?'#647679bd':'#566468ae',x,0,128,96);
      for(let u=x;u<x+128;u+=4){
        fill('#2936385c',u,0,1,96);
        fill('#bbc7c944',u+1,0,1,96);
      }
    }
    fill('#46555d',x,0,3,96);
  }
  // Port historic district survey, section 7 p. 127. Along the north
  // side every third monitor bay is a louvred vent. Keep the south
  // sash sequence from the bay photograph and share the same atlas.
  const x=louvre*128;
  fill('#a7b5b6',x,0,128,96);
  fill('#273137',x+4,4,120,88);
  for(let y=6;y<91;y+=8){
    fill('#68757b',x+4,y,120,4);
    fill('#aeb8b5',x+4,y+4,120,1);
  }
  fill('#abb5b5',x+62,4,4,88);
  // Vertical streaks break up the reflected sky across successive panes.
  for(let x=0;x<sheet.width;x++){
    const alpha=.06+.06*Math.sin(x*4.76+Math.sin(x*.24)*12);
    fill('rgba(255,255,255,'+alpha+')',x,0,1,96);
  }
  const shade=ctx.createLinearGradient(0,0,0,96);
  shade.addColorStop(0,'rgba(18,23,24,.65)');
  shade.addColorStop(.23,'rgba(18,23,24,.12)');
  shade.addColorStop(.71,'rgba(18,23,24,0)');
  shade.addColorStop(1,'rgba(210,222,218,.11)');
  fill(shade,0,0,sheet.width,96);
  const mat=solid('#ffffff',.48),map=new THREE.CanvasTexture(sheet);
  map.wrapS=THREE.RepeatWrapping;
  map.colorSpace=THREE.SRGBColorSpace;
  map.anisotropy=8;
  mat.name='Pier 17 monitor sash';
  mat.map=mat.emissiveMap=map;
  mat.emissive.set('#a7b2bc');
  const uv=[];
  batch.surfaceUVs ??= new Map();
  batch.surfaceUVs.set(mat,uv);
  // Count back from the bay gable. The infill and sash sequence near
  // the ladder follows NorCal 0496. Continue the rhythm inland by estimate.
  return (edgeAt,first,trim,iron,south)=>{
    for(let i=first;i<monitorBays;i++){
      const bay=monitorBays-1-i;
      const tile=!south ? (bay%3===2 ? louvre : (bay*7)%12)
        : bay<3 ? screen+bay%2 : bay%16===4 ? blank
        : [7,10,14].includes(bay%16) ? vent : (bay*7)%12;
      const point=(x,h,d)=>edgeAt((i+x)/monitorBays,h,d);
      const panel=(material,l,r,lo,hi,d,e=d)=>batch.quad(material,
        point(l,lo,d),point(r,lo,d),point(r,hi,e),point(l,hi,e));
      // NorCal bay view. Deep fixed lights alternate with propped
      // sashes. Reveal and rail depths estimated from the shadow line.
      const fixed=tile<vent,open=tile===vent;
      const depth=tile===louvre ? -.21 : fixed ? -.14 : -.035;
      const bottom=open ? .19 : depth,top=open ? .065 : depth;
      const lo=.052,hi=.94;
      panel(mat,0,1,lo,hi,bottom,top);
      const l=(tile+.015)/tiles,r=(tile+.985)/tiles;
      uv.push(l,0,r,0,r,1,l,0,r,1,l,1);
      for(const x of [0,1]){
        batch.quad(frame,point(x,lo,0),point(x,lo,bottom),point(x,hi,top),point(x,hi,0));
        if(open)panel(trim,x-.018,x+.018,lo,hi,bottom+.012,top+.012);
      }
      for(const [y,d] of [[lo,bottom],[hi,top]]){
        batch.quad(y===lo?trim:frame,point(0,y,0),point(1,y,0),point(1,y,d),point(0,y,d));
      }
      if(open){
        panel(trim,0,1,lo,.105,bottom+.012,bottom+.006);
        panel(trim,0,1,.87,hi,top+.02,top+.012);
      }
      // The main steel transom catches daylight even across the
      // lagoon. Keep the smaller pane divisions in the filtered map.
      if(fixed || open){
        const v=(open?47.5:33)/96;
        const h=hi-(hi-lo)*v,d=top+(bottom-top)*v;
        const lip=open ? d+.048 : -.026;
        panel(trim,0,1,h-.018,h+.018,lip);
        for(const y of [h-.018,h+.018])
          batch.quad(y<h?frame:iron,point(0,y,d-.009),point(1,y,d-.009),point(1,y,lip),point(0,y,lip));
      }
      const post=i===first || bay%4===3 || tile===blank;
      beam(batch,post?trim:iron,point(0,lo,.015),point(0,hi,.015),post ? .135 : .078);
    }
  };
}

// Rivera's frontal photograph shows a short return canopy and a narrow
// high light in the otherwise plain north bay. Keep the leaf closed.
// The opening, recess and projection are scaled from the gable width.
function northServiceBay(w,plaster,frame,edge,white,metal,limit,eave){
  // Cut the service entrance through the north return. The narrow
  // upper light is behind the canopy, in shadow even at midday.
  const a=.78,b=1.99,head=2.69,depth=-.58;
  w.box(plaster,0,a,apronY,head,depth,0);
  w.box(plaster,b,limit,apronY,head,depth,0);
  w.box(plaster,0,limit,head,eave,depth,0);
  w.box(frame,a,b,apronY,head,depth-.04,depth);
  const door=edge.clone();
  door.color.set('#a5a59b');
  door.map=surfaceMap(128,random=>(u,v)=>{
    const shade=86*Math.exp(-v*6)+48*Math.exp(-Math.min(u,1-u)*12);
    return 233-shade-32*v**9+11*(random()-.5);
  },256);
  door.map.repeat.set(1/(b-a),1/2.18);
  door.map.offset.x=-(w.tx*w.origin[0]+w.tz*w.origin[1]+a)/(b-a);
  door.userData={wallTiling:true,wallBasis:[w.tx,w.tz]};
  w.box(door,a+.06,b-.06,.12,2.18,depth,depth+.045);
  w.box(metal,a+.06,b-.06,.086,.24,depth+.045,depth+.059);
  w.box(metal,a,b,2.18,2.26,depth,depth+.12);
  w.box(metal,a,b,apronY,.086,depth,0);
  for(const x of [a,b-.052])w.box(metal,x,x+.052,.086,head,depth,depth+.115);
  // The street view shows a thin light coping above a much deeper
  // shaded return. Keep the full projection above the public walk.
  w.box(frame,0,3.13,3.10,3.29,-.05,1.24);
  w.box(edge,0,3.16,3.15,3.23,1.24,1.31);
  w.box(white,0,3.18,3.23,3.53,-.06,1.34);
  w.box(edge,0,3.21,3.53,3.59,-.08,1.39);
}

function freightPortal(w,solid,header,frame,jamb,edge,white,plaster){
  const shutter=solid('#838074',.73);
  // In the two street views the boarded leaves are flush with the outer
  // track. The steel door is behind a second, narrower masonry opening.
  // Depths estimated from the exposed return in Ultré's oblique view.
  const deep=-1.08,cheek=-.52;
  const a=mid-halfRoll,b=mid+halfRoll;
  const lining=solid('#363930'), steelLip=solid('#79796c',.74);
  // Mipmapped rolled steel avoids the interference between overlapping
  // strips at walking height. Retain the actual deep head and guides.
  const finish=surfaceMap(256,random=>(u,v)=>{
    const h=(1-v)*4.86;
    const phase=2*Math.PI*h/.092;
    const roll=9*Math.sin(phase)-5*Math.cos(phase*2);
    const lip=4.61-h-.26*(1-u);
    const shadow=141*(1-THREE.MathUtils.smoothstep(lip,0,.47))
      +59*Math.exp(-Math.min(u,1-u)*19);
    const wear=6*Math.cos(15*u+2*v)+3*Math.sin(81*u)+3*Math.cos(31*v+u);
    // Upper slats catch a band of sky below the dark door track.
    const sky=38*Math.exp(-Math.abs(h-4.02+.34*u)*3.9);
    const base=205+sky+wear+roll;
    return base-shadow-35*Math.exp(-h*3)+12*(random()-.5);
  },1024);
  finish.wrapS=finish.wrapT=THREE.ClampToEdgeWrapping;
  finish.repeat.set(1/(b-a),1/4.86);
  finish.offset.x=-(w.tx*w.origin[0]+w.tz*w.origin[1]+a)/(b-a);
  for(const mat of [shutter,steelLip]){
    mat.map=finish;
    mat.userData={wallTiling:true,wallBasis:[w.tx,w.tz]};
  }
  // Continue the head and sill shading across both fixed panels.
  const returns=jamb.clone();
  returns.map=finish.clone();
  returns.map.repeat.x=1/(2*halfLane);
  returns.map.offset.x=-(w.tx*w.origin[0]+w.tz*w.origin[1]+mid-halfLane)/(2*halfLane);
  returns.userData=shutter.userData;
  // Fold the shutter into a continuous set of shallow steel sections.
  // The upper return catches sky at an angle in the south view. Fit the
  // roll pitch and depth by eye, stopping behind both existing guides.
  const folds=[[0,0],[.012,.006],[.072,.006],[.092,0]];
  for(let i=0;i<51;i++){
    const y=.14+i*.092;
    for(let j=1;j<folds.length;j++){
      const [h,d]=folds[j-1],[k,e]=folds[j];
      w.batch.quad(shutter,w.point(a,y+h,deep+d),w.point(b,y+h,deep+d),
        w.point(b,y+k,deep+e),w.point(a,y+k,deep+e));
    }
  }
  // The shadowed survey photo shows a dark steel threshold inside
  // the reveal. Stop at the existing apron grade outside the shed.
  w.box(lining,a,b,.035,.078,deep,.005);
  const inset=solid('#9b998a',.72);
  inset.map=surfaceMap(256,random=>(u,v)=>{
    const edge=Math.min(u,1-u,v,1-v);
    const wash=6*Math.cos(21*u+v)+3*Math.sin(114*u+4*v);
    return 213+wash+23*(random()-.5)-58*Math.exp(-edge*17)-33*v**6;
  });
  inset.map.repeat.set(1/(halfLane-halfRoll),1/1.895);
  inset.map.offset.set(-(w.tx*w.origin[0]+w.tz*w.origin[1]+a)/(halfLane-halfRoll),-.18/1.895);
  inset.userData=shutter.userData;
  for(const side of [-1,1]){
    const guide=mid+side*halfRoll, outer=mid+side*halfLane;
    const l=Math.min(outer,guide),r=Math.max(outer,guide);
    w.box(returns,l,r,.076,4.89,deep-.08,cheek);
    w.box(lining,guide-.045,guide+.045,.076,4.85,deep-.02,cheek+.012);
    w.box(edge,guide-.019,guide+.019,.09,4.79,cheek+.012,cheek+.04);
    // Infill on each side has a flush lower door below the narrow
    // continuation of the corrugated curtain.
    w.panel(returns,l+.055,r-.055,2.20,4.74,cheek+.01);
    w.box(steelLip,l,r,2.12,2.20,cheek,cheek+.052);
    w.box(frame,l+.04,r-.04,.14,2.11,cheek,cheek+.018);
    w.panel(inset,l+.078,r-.078,.18,2.075,cheek+.024);
    w.box(frame,outer-.035,outer+.035,.076,4.88,cheek-.04,.012);
  }
  w.box(frame,a,b,.076,.16,deep-.03,deep+.09);
  // The shadow line above the opening turns into the two deep
  // returns. Keep the reveal clear of the outer timber sliding track.
  w.box(lining,mid-halfLane,mid+halfLane,4.76,4.94,deep-.08,.015);
  w.box(lining,a,b,4.64,4.76,deep-.03,cheek+.025);
  w.box(steelLip,a,b,4.65,4.71,cheek+.025,cheek+.068);
  w.box(frame,...opening,4.85,4.935,-.37,.21);
  for(const [l,r] of [[opening[0],a],[b,opening[1]]]){
    // Return the threshold under the full depth of the timber leaves.
    // Its outer lip finishes flush with the asphalt on the apron.
    w.box(jamb,l,r,.018,.076,deep-.09,0);
    const point=(x,y,d)=>w.point(x,y,d);
    w.batch.quad(jamb,point(l,.076,0),point(r,.076,0),
      point(r,apronY,.19),point(l,apronY,.19));
  }
  // Prieur's north view shows the plaster well behind the white
  // frame. A sloping soffit turns down to the dark steel track,
  // spanning both timber pockets and the rolling shutter.
  const [left,right]=opening;
  const well=-.39;
  w.box(plaster,...opening,5.07,header,-.58,well);
  const enamel=white.clone();
  enamel.color.set('#e3e7e8');
  enamel.emissiveIntensity=.42;
  for(const x of opening)
    w.box(enamel,x-.20,x+.20,apronY,header-.37,well-.06,jambDepth);
  const across=(a,b,y,section,materials)=>
    corniceMoulding(w.batch,w,[[a,y],[b,y]],section,materials);
  across(left-.20,right+.20,header,
    [[0,well-.06],[0,.26],[-.035,.32],[-.33,.32],[-.37,.275],[-.37,well-.06]],
    [edge,white,enamel,edge,jamb,frame]);
  across(left+.20,right-.20,5.27,
    [[0,well-.06],[0,.22],[-.04,.26],[-.34,.26],[-.39,.17],[-.46,well-.06]],
    [edge,white,enamel,edge,lining,frame]);
  w.box(lining,left+.2,right-.2,4.77,4.87,-.33,.037);
  w.box(frame,left+.2,right-.2,4.81,4.89,.037,.148);
}

export function buildPier17Front(batch,ground,wall,solid,parent,m,concrete,roads){
  const w=wall(xy(left),xy(right));
  const asphalt=apronFinish(roads,w);
  // Leave the platform out of the apron triangulation. Its ramp
  // terminates at the asphalt grade without a second coplanar floor.
  ground.floor(asphalt,[...drive,[-611.7,20.75],right,limit(landingEnd,0),
    limit(landingEnd,landingDepth),limit(landingStart,landingDepth),limit(landingStart,0),left].map(xy),apronY);
  // Meet the actual angled edge of the Pier 19 lot at both ends.
  // Its guardrail finishes 30 cm north of the sidewalk joint. The
  // previous square return exposed a wedge of water through the asphalt.
  const site=([u,v],y)=>{const [x,z]=xy([u,v]);return [x,y,z];};
  // Continue the Pier 19 drive to the head of the timber spur. The
  // asphalt ends against a flush concrete header. Return the exposed
  // seawall down to the water instead of leaving a single sheet over it.
  const lot=roads.clone();
  lot.map=new THREE.TextureLoader().load(new URL('./textures/herb-caen-asphalt.webp',import.meta.url).href);
  lot.map.wrapS=lot.map.wrapT=THREE.RepeatWrapping;
  lot.map.repeat.setScalar(.18);
  lot.map.colorSpace=THREE.SRGBColorSpace;
  lot.map.anisotropy=8;
  lot.color.set('#d6d4d1');
  const turn=[-661.78,23],corner=[-661.78,23.80],quay=[-669.55,22.82];
  ground.quad(lot,site([-669.25,8.22],.052),site(drive[0],.056),
    site(turn,.056),site(quay,.052));
  const joint=turn.map((v,i)=>THREE.MathUtils.lerp(v,drive[0][i],.046));
  const sill=left.map((v,i)=>THREE.MathUtils.lerp(v,drive[0][i],.095));
  ground.floor(lot,[drive[0],sill,joint].map(xy),.056);
  ground.floor(concrete,[joint,sill,left,corner,turn].map(xy),.056);
  const face=wall(xy(quay),xy(turn));
  face.box(m.shadow,0,face.length,-2.6,-.16,-.04,.24);
  face.box(concrete,0,face.length,-.16,.048,0,.34);
  const apron=wall(xy(turn),xy(corner));
  apron.box(m.pile,0,apron.length,-.63,.052,-.03,.15);
  frontageRoad(batch,ground,wall,m,concrete,roads);

  // Fit the rise to Rivera's frontal elevation and the freight head to
  // Prieur's closer view. Keep the first truss behind the street gable.
  // Rivera's elevation puts the crest about 0.406 of the white
  // frontage width above the apron. Keep the shed eaves fixed.
  const peak=apronY+gable*.406,eave=6.65;
  const p=(s,y,d)=>w.point(s,y,d);
  const plaster=solid('#eae8df'),edge=solid('#c7c6be'),white=solid('#f2f5f7'),frame=solid('#454742');
  plaster.emissive.set('#acb1b4');plaster.emissiveIntensity=.24;
  // A single wash follows the west elevation across the jambs and above
  // the lintel. Keep the roof drip and the darker wall foot in metre space.
  const header=7.89;
  const officeL=opening[1]+.61,officeR=officeL+5.18;
  const roofAt=x=>peak-Math.abs(mid-x)*(peak-(x<mid?eave:6.75))/mid;
  const render=surfaceMap(768,random=>(u,v)=>{
    const mottling=3.8*Math.cos(6.28*u)+2.2*Math.sin(12.57*v+1.9*Math.cos(6.28*u));
    const x=u*gable,h=(1-v)*peak,below=roofAt(x)-h;
    const runoff=3*Math.sin(79*u+v)+2*Math.sin(157*u)+2*Math.sin(274*u+v);
    const damp=42*Math.exp(-h/.56)+(38+runoff*2)*Math.exp(-Math.abs(below)/.35);
    const inset=Math.min(x-opening[0],opening[1]-x);
    const recess=inset>.2 && h>5 && h<header-.37
      ? 112*Math.exp((h-header+.37)*5)+63*Math.exp((.2-inset)*6)
        +25*Math.exp(-Math.abs(h-5.27)*7) : 0;
    // Cast the existing canopy and freight surround onto the plaster.
    const canopy=x<3.21 && h<3.1 ? 87*Math.exp((h-3.1)*2.4)
      +49*(1-THREE.MathUtils.smoothstep(3.1-h,.62,.71))
        *(1-THREE.MathUtils.smoothstep(x+.54*(3.1-h),3.1,3.24)) : 0;
    const jamb=h<header && inset<-.2 ? 50*Math.exp((.2+inset)*8) : 0;
    // Soft diagonal cast on the north jamb and below the broad fascia
    // in the frontal view. Keep the wall wash continuous over box seams.
    const fall=(d,len)=>1-THREE.MathUtils.smoothstep(d,len-.07,len+.07);
    const cast=inset<-.2 && x<mid && h<header
      ? 57*fall(-inset-.2,.42)*fall(h,header+inset+.2) : 0;
    const head=inset>.2 && h>5.27 && h<header-.37
      ? 64*fall(header-.37-h,.43)+32*fall(opening[1]-x-.2,.28) : 0;
    // The overhang leaves a diagonal shadow under the badge and a
    // wash across the recessed field, visible from the median.
    const badge=Math.max(Math.abs(x-mid+.115)-1.62,Math.abs(h-9.61)-.425);
    const shade=canopy+jamb+cast+head+56*fall(badge,.04)+27*Math.exp(-Math.max(0,badge)*9);
    const plasterTone=4*Math.sin(23*u+9*v)+2*Math.sin(87*u-5*v)
      +2*Math.cos(106*u+3*Math.sin(12*v))+1.5*Math.sin(243*u+5*v);
    const streak=(7+runoff*.7)*(1+Math.cos(53*u+2*v))*Math.exp(-Math.abs(below)*.6);
    // Long vertical variations in the stucco and a narrow shadow
    // below the receiving strip break up the expanse facing the road.
    const lime=4*Math.sin(31*u+2*v)+1.5*Math.sin(147*u+v)+Math.cos(259*u);
    const sill=x>officeL && x<officeR && h<3.12 ? 59*Math.exp((h-3.12)*8) : 0;
    return 240+mottling+plasterTone+lime+runoff*.42-damp-streak-recess-shade-sill+17*(random()-.5);
  });
  render.wrapS=render.wrapT=THREE.ClampToEdgeWrapping;
  render.repeat.set(1/gable,1/peak);
  render.offset.x=-(w.tx*w.origin[0]+w.tz*w.origin[1])/gable;
  plaster.emissiveMap=render;
  plaster.map=render;plaster.userData.wallTiling=true;plaster.userData.wallBasis=[w.tx,w.tz];
  // White paint catches more sky than the buff render behind it.
  white.emissive.set('#606f79');
  const timber=new THREE.TextureLoader().load(new URL('./textures/pier-seventeen-freight-timber.webp',import.meta.url).href);
  const jamb=solid('#77766a',.80);
  // Exposed wood freight leaves frame the later recessed rolling shutter.
  northServiceBay(w,plaster,frame,edge,white,jamb,opening[0],eave);
  // Split the plaster around the receiving windows and doors, including
  // the opening above the freight leaves, so their jambs have real depth.
  // Rivera's frontal view leaves a narrower pier beside the freight
  // surround and nearly a full bay of plaster before the grey wing.
  w.box(plaster,opening[1],gable,2.51,3.17,-.37,0);
  w.box(plaster,opening[1],officeL,3.17,5.22,-.37,0);
  w.box(plaster,officeR,gable,3.17,5.22,-.37,0);
  w.box(plaster,opening[1],gable,5.22,eave,-.37,0);
  // In the July view the recessed counter occupies nearly half the
  // width below the three upper lights. The service door is narrower.
  const entries=[[officeL,officeL+2.28],[officeR-1.52,officeR]];
  let pier=opening[1];
  for(const [a,b] of entries){
    w.box(plaster,pier,a,.05,2.51,-.37,0);pier=b;
  }
  w.box(plaster,pier,gable,.05,2.51,-.37,0);
  const crest=[[0,eave],[mid,peak],[gable,6.75]];
  for(const [a,b,bottom] of [[0,opening[0],eave],[opening[0],mid,header],
    [mid,opening[1],header],[opening[1],gable,eave]]){
    batch.quad(plaster,p(a,bottom,0),p(b,bottom,0),p(b,roofAt(b),0),p(a,roofAt(a),0));
    // Close the parapet above the lower first truss on the bay side.
    batch.quad(plaster,p(a,bottom,-.34),p(a,roofAt(a),-.34),p(b,roofAt(b),-.34),p(b,bottom,-.34));
    batch.quad(edge,p(a,roofAt(a),-.34),p(b,roofAt(b),-.34),p(b,roofAt(b),0),p(a,roofAt(a),0));
  }
  corniceMoulding(batch,w,crest,[[-.115,.009],[-.115,.07],[-.089,.087],
    [.019,.087],[.043,.054],[.043,-.38],[-.055,-.38]],
    [frame,edge,edge,white,edge,edge,edge]);
  const end=wall(xy(pier17EndCorners[3]),xy(pier17EndCorners[2]));
  // The long truss line reads level in the bay oblique. Carry the
  // east section back to the first truss. The setback and drip
  // projection are estimates from the two views.
  const setback=7.2;
  const {halfMonitor,shoulder,monitorEave,ridge}=pier17EndRoof;
  const membrane=pier17RoofFinish(solid,w,gable,setback,monitorBays);
  const dock=wall(xy(right),xy(pier17EndCorners[0]));
  const stepWall=wall(xy(pier17EndCorners[1]),xy(pier17EndCorners[2]));
  const wing=wingRoof(batch,w,dock,stepWall,gable,setback,monitorBays,membrane,m);
  const lights=monitorLights(batch,solid,frame);
  const monitorSkin=solid('#737d82',.72);
  // Nine overlapping galvanized sheets per repeat. Bake the broad
  // shade of the head flashing and sill into the corrugations so they
  // survive minification from the other side of the lagoon.
  const ribs=surfaceMap(1024,random=>(u,v)=>{
    const sheet=u*9,lap=sheet%1;
    const flute=Math.cos(2*Math.PI*8*sheet);
    const tone=213+12*Math.sin(4.7*Math.floor(sheet))+18*flute;
    const shade=72*Math.exp(-v*11)+37*Math.pow(v,12);
    return tone-shade-55*Math.pow(1-lap,18)+9*(random()-.5);
  },128);
  ribs.repeat.set(1/(9*1.21),1/(monitorEave-shoulder));
  ribs.offset.y=-shoulder*ribs.repeat.y;
  ribs.wrapT=THREE.ClampToEdgeWrapping;
  monitorSkin.map=monitorSkin.bumpMap=ribs;monitorSkin.bumpScale=.012;
  monitorSkin.emissiveMap=ribs;monitorSkin.emissive.set('#a5afb0');monitorSkin.emissiveIntensity=.35;
  monitorSkin.userData={wallTiling:true,wallBasis:[-w.tz,w.tx]};
  const westReturn=monitorSkin.clone();
  westReturn.userData.wallBasis=[w.tx,w.tz];
  // The west return climbs higher than the side lights. Carry the
  // ribs up through the triangle instead of stretching the last row.
  const siding=ribs.clone();
  siding.repeat.y=1/(ridge-shoulder);
  siding.offset.y=-shoulder*siding.repeat.y;
  westReturn.map=westReturn.bumpMap=westReturn.emissiveMap=siding;
  const infill=monitorSkin.clone();
  infill.color.set('#bfcfd6');
  infill.emissive.set('#aab7bc');
  infill.name='Pier 17 lagoon monitor cladding';
  const seamMetal=solid('#919da4',.65);
  // The lower street gable conceals the first portion of the monitor.
  // Project the upper sheet past the sash on a continuous folded eave.
  const drip=.43,drop=(ridge-monitorEave)*drip/halfMonitor;
  // In Ultré’s oblique view the galvanized monitor rises just behind
  // the plaster, above the low wing. Bring its full section forward of
  // the first sash truss, leaving a short saddle behind the parapet.
  const recess=4.82;
  const span=halfMonitor+drip+.035;
  const tip=ridge-(ridge-monitorEave)*span/halfMonitor;
  corniceMoulding(batch,w,[[mid-span,tip],[mid,ridge],[mid+span,tip]],
    [[.042,-recess-.10],[.042,-recess+.29],[-.055,-recess+.29],
      [-.185,-recess+.23],[-.185,-recess-.035]],
    [seamMetal,frame,seamMetal,m.shadow,frame]);
  beam(batch,edge,p(mid,ridge+.04,-recess),p(mid,ridge+.04,-setback),.17);
  for(const hand of [-1,1]) {
    const outer=mid+hand*mid, inner=mid+hand*halfMonitor;
    const farOuter=end.length*(1+hand)/2, farInner=end.length/2+hand*halfMonitor;
    // From the south approach a ribbed monitor rises behind the white gable.
    // Its setback and eave are fitted to the street photo, with the end gable setting the opposite roof section.
    const south=hand>0;
    const edgeStart=south?wing.west:p(outer,6.62,0);
    const edgeBack=south?wing.valley(0):p(outer,6.62,-setback);
    const front=(x,y)=>p(x,y,-recess),truss=(x,y)=>p(x,y,-setback);
    const foot=front(inner,shoulder),crown=front(inner,monitorEave);
    const roofEdge=inner+hand*drip;
    const lip=front(roofEdge,monitorEave-drop);
    // Split the skew lower pitch at the monitor foot so the valley
    // meets the annex without stretching a quad across the change of slope.
    const sheet=south ? wing.asphalt : membrane;
    const seat=p(inner,shoulder,-.34);
    batch.triangle(sheet,edgeStart,seat,foot);
    batch.triangle(sheet,edgeStart,foot,edgeBack);
    batch.triangle(sheet,edgeBack,foot,truss(inner,shoulder));
    batch.quad(membrane,seat,p(mid,11.54,-.34),front(mid,11.54),foot);
    batch.quad(westReturn,foot,crown,front(mid,ridge),front(mid,11.54));
    batch.quad(monitorSkin,foot,crown,truss(inner,monitorEave),truss(inner,shoulder));
    batch.quad(membrane,lip,front(mid,ridge),truss(mid,ridge),truss(roofEdge,monitorEave-drop));
    batch.quad(seamMetal,lip,truss(roofEdge,monitorEave-drop),
      truss(roofEdge,monitorEave-drop-.14),front(roofEdge,monitorEave-drop-.14));
    batch.quad(frame,front(roofEdge,monitorEave-drop-.14),truss(roofEdge,monitorEave-drop-.14),
      truss(inner,monitorEave-.14),front(inner,monitorEave-.14));
    beam(batch,seamMetal,foot,crown,.15);
    beam(batch,seamMetal,foot,front(mid,11.54),.15);
    beam(batch,frame,foot,truss(inner,shoulder),.14);
    // Each roof section spans one truss bay between the two gables.
    const lerp=(a,b,t)=>a.map((v,i)=>THREE.MathUtils.lerp(v,b[i],t));
    const feet=p(inner,shoulder,-setback), farFeet=end.point(farInner,shoulder,.04);
    const eaves=p(inner,monitorEave,-setback), farEaves=end.point(farInner,monitorEave,.04);
    const light=(t,h)=>lerp(lerp(feet,farFeet,t),lerp(eaves,farEaves,t),h);
    const lower=south ? wing.valley : t=>lerp(edgeBack,end.point(farOuter,pier17EndRoof.eave,.04),t);
    const upper=t=>lerp(p(mid,ridge,-setback),end.point(end.length/2,ridge,.04),t);
    const edgeAt=(t,h,d)=>{
      const [x,y,z]=light(t,h);
      return [x+hand*d*w.tx,y,z+hand*d*w.tz];
    };
    const eaveAt=(t,d,h=0)=>{
      const [x,y,z]=edgeAt(t,1,d);
      return [x,y+h,z];
    };
    // Fold the ridge over the two long pitches.
    const cap=(t,width,height)=>{
      const [x,y,z]=upper(t);
      return [x+w.tx*hand*width,y+height,z+w.tz*hand*width];
    };
    batch.quad(edge,cap(0,0,.12),cap(1,0,.12),cap(1,.31,0),cap(0,.31,0));
    batch.quad(seamMetal,cap(0,.31,0),cap(1,.31,0),cap(1,.31,-.11),cap(0,.31,-.11));
    for(const t of [0,1])batch.quad(seamMetal,cap(t,0,.12),cap(t,.31,0),cap(t,.31,-.11),cap(t,0,-.04));
    const bays=monitorBays;
    const run=Math.hypot(farFeet[0]-feet[0],farFeet[2]-feet[2]);
    const closed=south ? lagoonInfill : 4;
    for(let i=0;i<closed;i++){
      const t=i/bays;
      beam(batch,i<4?frame:seamMetal,edgeAt(t,0,.02),edgeAt(t,1,.02),.064);
    }
    batch.quad(monitorSkin,light(0,0),light(4/bays,0),light(4/bays,1),light(0,1));
    if(south){
      const a=4/bays,b=closed/bays;
      batch.quad(infill,light(a,0),light(b,0),light(b,1),light(a,1));
    }
    lights(edgeAt,closed,m.trim,seamMetal,south);
    // A continuous head channel ties the recessed openings back to
    // the folded soffit, including over the alternating louvres.
    const head=closed/bays;
    batch.quad(frame,edgeAt(head,.93,.024),edgeAt(1,.93,.024),
      edgeAt(1,.968,.024),edgeAt(head,.968,.024));
    // Cut the service strips into the sheets. The last bays twist as
    // the valley steps in, so a flat overlay would dip below the roof.
    const bands=south ? [[wing.patch,.30,m.trim],[51/bays,.105,m.iron],
      [70.5/bays,.39,seamMetal]] : [];
    for(let i=0;i<bays;i++){
      const a=i/bays,b=(i+1)/bays;
      const dark=south && a<wing.patch;
      const sheet=dark?wing.asphalt:membrane;
      const pitch=(mat,l,r)=>batch.quad(mat,lower(l),light(l,0),light(r,0),lower(r));
      const band=bands.find(([t,r])=>a<t+r/run && b>t-r/run);
      if(band){
        const [t,r,mat]=band;
        const l=Math.max(a,t-r/run),h=Math.min(b,t+r/run);
        if(a<l)pitch(sheet,a,l);
        pitch(mat,l,h);
        if(h<b)pitch(sheet,h,b);
      }else pitch(sheet,a,b);
      batch.quad(membrane,eaveAt(a,drip,-drop),upper(a),upper(b),eaveAt(b,drip,-drop));
      if(i===0)continue;
      const width=(!south && i===bays-1 ? .50 : .047)/run;
      const seam=t=>lerp(lower(t),light(t,0),.01);
      const lifted=([x,y,z])=>[x,y+.026,z];
      if(!band)batch.quad(i===bays-1 || dark ? m.shadow : edge,lifted(seam(a)),lifted(light(a,0)),
        lifted(light(a+width,0)),lifted(seam(a+width)));
      // Continue the seams over the upper pitch on the same truss centres.
      batch.quad(edge,lifted(eaveAt(a,drip,-drop)),lifted(upper(a)),
        lifted(upper(a+.036/run)),lifted(eaveAt(a+.036/run,drip,-drop)));
    }
    if(south){
      // Extract hoods and a standing seam interrupt the bay-facing pitch.
      // Seat them on the pitched sheets, following the varying truss depth.
      for(const station of [29,34,39,47,54,63]){
        const t=station/bays;
        const [x,h,z]=lerp(lower(t),light(t,0),.16);
        turned(batch,frame,x,z,[[h-.15,.40],[h+.10,.40],[h+.15,.27],[h+.40,.27]],12);
        turned(batch,m.iron,x,z,[[h+.38,.42],[h+.51,.43],[h+.57,.19],[h+.57,0]],12);
      }
      // Seat each access ladder across its strip, extending the two
      // rails past the drip to form the upper handholds.
      for(const [t] of bands.slice(1)){
        const rail=(side,h)=>{
          const u=t+side*.37/run;
          const foot=lerp(light(u,0),lower(u),.105);
          return lerp(foot,edgeAt(u,1,drip+.19),h);
        };
        for(const side of [-1,1])beam(batch,frame,rail(side,-.02),rail(side,1.38),.078);
        for(let j=1;j<=8;j++)beam(batch,frame,rail(-1,j/8),rail(1,j/8),.052);
      }
    }
    // A deep sill closes the joint at the sloped sheet. Fold it out
    // over the membrane to catch light along the full lagoon elevation.
    const skirt=t=>lerp(light(t,0),lower(t),.035);
    for(let i=0;i<bays;i++){
      const a=i/bays,b=(i+1)/bays;
      batch.quad(seamMetal,edgeAt(a,.032,.04),skirt(a),skirt(b),edgeAt(b,.032,.04));
    }
    // Return the roof skin under the drip, across the dark soffit and
    // up against the window heads. Close the profile at both gables.
    const fold=[[drip,-drop],[drip+.035,-drop-.06],[drip+.035,-drop-.135],
      [drip-.075,-drop-.135],[0,-.145],[0,0]];
    const finishes=[edge,seamMetal,frame,m.shadow,frame];
    for(let j=0;j<finishes.length;j++){
      const a=fold[j],b=fold[j+1];
      batch.quad(finishes[j],eaveAt(0,...a),eaveAt(1,...a),eaveAt(1,...b),eaveAt(0,...b));
      for(const t of [0,1])
        batch.triangle(seamMetal,eaveAt(t,.18,-.13),eaveAt(t,...a),eaveAt(t,...b));
    }
    for(const t of [0,1])
      batch.triangle(seamMetal,eaveAt(t,.18,-.13),eaveAt(t,0),eaveAt(t,drip,-drop));
    batch.quad(m.trim,edgeAt(0,0,.04),edgeAt(1,0,.04),edgeAt(1,.052,.04),edgeAt(0,.052,.04));
    batch.quad(m.trim,edgeAt(0,.052,0),edgeAt(1,.052,0),edgeAt(1,.052,.04),edgeAt(0,.052,.04));
  }
  w.box(frame,opening[0],mid-halfLane,.07,5.09,-.43,-.32);
  w.box(frame,mid+halfLane,opening[1],.07,5.09,-.43,-.32);
  slidingLeaf(batch,w,opening[0]+.13,mid-halfLane,timber,0,solid,frame);
  slidingLeaf(batch,w,mid+halfLane,opening[1]-.13,timber.clone(),1,solid,frame);

  freightPortal(w,solid,header,frame,jamb,edge,white,plaster);
  const lens=solid('#dddccf',.49);
  for(const at of [3.16,mid-3.2,mid+3.35,gable-1.2])
    freightLamp(batch,w,at,frame,white,lens);
  w.box(frame,mid-1.63,mid+1.63,9.34,10.17,-.02,.095);
  w.panel(white,mid-1.55,mid+1.55,9.42,10.09,.104);
  facadeLettering(parent,w,'✦ PIER 17 ✦',mid,9.75,.12,3.07,.77,'#242624');
  beam(batch,m.trim,p(mid,peak,.0),p(mid,peak+4.05,0),.062);
  const flag=solid('#ae493f'),cross=solid('#eee8d6');
  const flagPoint=(s,h)=>p(mid-s*.69,peak+3.82-h*1.14-s*.53,.02+.12*Math.sin(5*s)-.20*s);
  for(let i=0;i<8;i++){
    const a=i/8,b=(i+1)/8;batch.quad(flag,flagPoint(a,0),flagPoint(b,0),flagPoint(b,1),flagPoint(a,1));
  }
  function crossPanel(a,b,lo,hi){
    for(let start=a;start<b;){
      const end=Math.min(b,(Math.floor(start*8+.00001)+1)/8);
      const lifted=(s,h)=>{
        const q=flagPoint(s,h);q[0]-=.025*w.tz;q[2]+=.025*w.tx;return q;
      };
      batch.quad(cross,lifted(start,lo),lifted(end,lo),lifted(end,hi),lifted(start,hi));
      start=end;
    }
  }
  crossPanel(.41,.56,.23,.76);crossPanel(.23,.74,.41,.58);

  // Smaller office lights and doors to the right of the freight opening.
  // Reflect the actual median palms and street elevation. The panorama was
  // baked in the game at station 30, 2.8 m high, facing across the apron.
  // Project from behind the recessed glass so steep downward rays sample
  // the pavement, never the back of the probe beside the board rack.
  const [px,,pz]=p(30,0,0);
  const probe=new RoomReflectionProbe(new URL('./textures/pier-17-apron-probe.webp',import.meta.url).href,{
    origin:[px,pz],axis:[w.tx,w.tz],min:[-63,.05,-1],max:[63,29,34],capture:[0,2.8,-.56],
  });
  const pane=probe.apply(new THREE.MeshStandardMaterial({
    color:'#141a21',roughness:.23,transparent:true,opacity:.82,side:THREE.DoubleSide,depthWrite:false,
  }),{strength:.38,normalWeight:.48,blur:.49});
  // Deep shade under the window heads and cooler sky at the sill.
  // The low wing has a darker backing than the receiving windows.
  const reflect=pane.onBeforeCompile;
  pane.customProgramCacheKey=()=>'pier17-receiving-glass';
  pane.onBeforeCompile=shader=>{
    reflect(shader);
    shader.fragmentShader=shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
        // The reflection probe is centred at station 30.
        float station=roomPos.x+30.;
        float h=vRoomWorld.y;
        float head=station<29.74 ? (h>3. ? 5.22 : 2.51) : (station<36.7 ? 3.31 : 2.23);
        float sky=smoothstep(.0,.56,head-h);
        float wing=smoothstep(29.,30.,station);
        // The high receiving lights reflect sky. The lower plate glass
        // also shows the recessed structure, especially when face on.
        float transmittance=sky*(1.-smoothstep(.12,.74,grazing));
        outgoingLight*=mix(vec3(.76,.82,.83),vec3(.58,.71,.86),wing)*(.28+.72*sky);
        outgoingLight+=vec3(.006,.011,.019)*sky*wing;
        if(h>3. && station<29.74){
          float outside=step(${(officeR-officeL)/6},abs(station-${(officeL+officeR)/2}));
          outgoingLight+=mix(vec3(.009,.014,.019),vec3(.042,.045,.043),outside)*sky;
          diffuseColor.a=mix(.96,.65,transmittance);
        }else if(station>29.74) diffuseColor.a=mix(.93,.48,transmittance);
        else if(h<3.) diffuseColor.a=mix(.91,.36,transmittance);
        #include <opaque_fragment>
      `);
  };
  pane.forceSinglePass=true;
  const interior=solid('#1e252d');
  w.box(interior,officeL,officeR,3.17,5.22,-1.26,-1.22);
  for(const x of [officeL,officeR-.04])w.box(frame,x,x+.04,3.17,5.22,-1.23,-.25);
  w.box(frame,officeL,officeR,3.17,3.19,-1.23,-.25);
  w.box(interior,officeL,officeR,5.17,5.22,-1.23,-.25);
  // Three steel bays return into the full thickness of the plaster.
  // In the oblique photo the middle light projects between the two
  // recessed ventilators. Split the high lights at the actual rails
  // so the open slots between louvres look into shadow, not glass.
  const bay=(officeR-officeL)/3;
  const steel=solid('#75766e',.58);
  for(let i=0;i<3;i++){
    const a=officeL+i*bay,b=a+bay;
    if(i)w.box(jamb,a-.052,a+.052,3.17,5.22,-1.13,-.073);
    if(i===1){
      westWindow(w,steel,pane,a,b,3.17,5.22,1,-.14);
      continue;
    }
    const divider=(a+b)/2;
    const [ventL,ventR]=i===0?[a,divider]:[divider,b];
    const [lightL,lightR]=i===0?[divider,b]:[a,divider];
    westWindow(w,steel,pane,a,b,3.17,4.48,1,-.34);
    westWindow(w,steel,pane,lightL,lightR,4.48,5.22,1,-.34);
    w.box(frame,a,b,4.42,4.49,-.43,-.16);
    w.box(steel,divider-.029,divider+.029,4.48,5.22,-.43,-.17);
    w.panel(interior,ventL,ventR,4.48,5.22,-.58);
    for(let j=0;j<4;j++){
      const y=4.51+.17*j;
      batch.quad(steel,p(ventL,y,-.135),p(ventR,y,-.135),
        p(ventR,y+.118,-.34),p(ventL,y+.118,-.34));
    }
  }
  w.box(frame,officeL,officeR,5.15,5.22,-.48,-.028);
  w.box(edge,officeL-.05,officeR+.05,3.12,3.19,-.42,.055);
  // In the street elevation the pale opening has a deep reveal on each
  // side of the receiving pier. Keep the left counter and right door shut.
  const reveal=solid('#aea99e');
  for(const [a,b] of entries){
    const counter=a===officeL;
    const sill=counter ? .91 : .10;
    w.box(edge,a,b,.03,deckY,-.96,.03);
    w.box(interior,a,b,.09,2.51,-.98,-.95);
    for(const x of [a,b-.085])w.box(reveal,x,x+.085,.10,2.51,-.96,-.02);
    w.box(frame,a,b,2.42,2.51,-.96,-.02);
    westWindow(w,edge,pane,a+.085,b-.085,sill,2.42,1,counter ? -.69 : -.49);
    if(counter){
      // The north side of the opening catches the warm light reflected
      // in Prieur's view. Keep the frame and counter behind the return.
      w.panel(jamb,a+.13,a+.68,.94,2.31,-.88);
      w.box(frame,a+.64,a+.70,.94,2.31,-.91,-.74);
      w.box(frame,a+.085,b-.085,.10,.86,-.93,-.43);
      w.panel(jamb,a+.13,b-.13,.23,.70,-.42);
      w.box(edge,a+.085,b-.085,2.27,2.42,-.95,-.18);
      w.box(edge,a+.035,b-.035,.84,.93,-.82,.08);
    }else{
      w.box(edge,a+.085,b-.085,2.01,2.07,-.54,-.43);
      w.box(frame,a+.085,b-.085,deckY,.36,-.55,-.47);
      w.box(edge,a+.14,a+.185,.88,1.23,-.51,-.40);
    }
  }
  facadeLettering(parent,w,'RECEIVING',(entries[0][0]+entries[0][1])/2,2.83,.02,1.53,.24,'#363e38','Arial, sans-serif');
  officeWing(batch,w,solid,plaster,pane,frame,gable,setback);
  receivingDeck(batch,ground,w,concrete,asphalt);
  boardStorage(batch,wall,solid,m);
  const binBody=solid('#848982'),lid=solid('#42624d');
  const [gx,gz]=guard;
  const foot=wall(guard,[gx+w.tx,gz+w.tz]);
  foot.box(frame,-.20,.20,.056,.066,-.20,.20);
  foot.box(edge,-.183,.183,.066,.124,-.183,.183);
  const zinc=solid('#a6afae',.53);
  turned(batch,zinc,gx,gz,[[.124,.127],[.158,.127],[.168,.094],[.912,.094],
    [.918,.101],[.939,.101],[.955,.083],[.955,0]],16);
  turned(batch,solid('#e8bb46'),gx,gz,[[.821,.096],[.898,.096]],16);
  const [rackX,rackZ]=xy(boardRack);
  const rackShade=contactPatches([[rackX,rackZ,2.03,.83]]);
  rackShade.position.y=deckY;
  parent.add(rackShade);
  const shade=contactPatches([[gx,gz,.43,.43],...bins.map(site=>[...xy(site),1.49,1.03])]);
  shade.position.y=apronY;
  parent.add(shade);
  for(const [u,v] of bins){
    const side=wall(xy([u,v]),xy([u+1,v]));
    for(const t of [-.78,.78])for(const d of [-.43,.43]){
      const [x,,z]=side.point(t,0,d);turned(batch,frame,x,z,[[.065,.079],[.22,.095]],8);
    }
    side.box(binBody,-.99,.99,.23,1.28,-.64,.64);
    side.box(lid,-1.03,1.03,1.28,1.38,-.67,.67);
    side.box(m.green,-1.035,1.035,1.32,1.36,.667,.68);
    for(const at of [-.87,-.53,-.19,.15,.49,.83])side.box(lid,at-.035,at+.035,1.375,1.41,-.57,.58);
    for(const [at,y,length,mat] of [[-.63,.74,.24,m.white],[.72,1.08,.20,m.white],[.56,.65,.17,m.navy],[-.32,.93,.10,m.red]]){
      side.panel(mat,at,at+length,y,y+.070,.672);
    }
    for(const t of [-.90,-.40,.40,.90])side.box(edge,t-.027,t+.027,.28,1.19,.641,.662);
    side.box(frame,-.62,.62,1.18,1.22,.646,.675);
    for(const t of [-.61,-.12,.35,.81])side.box(frame,t-.07,t+.07,1.35,1.391,-.62,-.52);
    for(const t of [-.63,.63])side.box(edge,t-.15,t+.15,.62,.72,.65,.67);
  }
}
