// OSM covered sidewalk 1217947939, terminal footprint 262476981 and the
// April 2022 Street View at the passenger pickup (joR_Yvbv9fABakBXpQiwZw).
// The footprint follows the outer columns. The wall setback, canopy height,
// post spacing and cladding modules are estimates from the curbside view.
import * as THREE from 'three';
import {turned} from './WaterfrontFixtures.js';
import {allowFootprint} from './WalkableFootprint.js';
import {parkingEdge,parkingEdgeHeight} from './CruiseParkingWalk.js';
import {facadeLettering} from './FacadeLettering.js';

const curb=-2.15,wallX=6.9;
export const passengerEnd=117.55;
// Common apron, door and footprint stations for the upper loading court.
export const serviceFace=9.32,serviceEnd=161.5,loadingGrade=1.064;
// Three cisterns are visible in the SF Public Works pickup photograph
// (SFPUC Non-potable Project Profiles, p. 9). Leave the through route
// at x=3.52 clear and keep the wall recess inside the building.
const tanks={x:6.18,first:98.8,pitch:6,radius:1.62,recess:1.18};
// Rectified aerial, roughly stations 58–95 m. The SF Public Works view
// across the steps shows a low projecting wing below the reflective band.
// Estimate the upper wall on the same line as the recessed service bays.
export const passengerSlot={outer:3.85,inner:wallX+tanks.recess,start:58,end:95};
// The Public Works lawn and pickup views show a shallow crest at the
// glass return. Estimate its lift above the existing south roof plane,
// feathering back into the fixed plant spine and the north service bays.
export const canopyCrest=29.22;
export const westFront=2.05;
const toe=.23,lift=1.28,frontPitch=.76/(canopyCrest+westFront);
// Keep the soffit, reflected ceiling and steel seats parallel to the cap
// through the transition from the plaza to the passenger drive.
const frontLift=d=>frontPitch*Math.max(0,canopyCrest-Math.max(-westFront,d));
export function canopyLift(x,d){
  const {outer,inner,end}=passengerSlot;
  const pitch=Math.min((d-toe)/(canopyCrest-toe),(end-d)/(end-canopyCrest));
  return frontLift(d)+lift*Math.max(0,pitch)*THREE.MathUtils.clamp((inner-x)/(inner-outer),0,1);
}

// Use the same planes for the reflected eave and the daylight slot.
export const canopyGLSL=`
  float canopyLift(vec2 p){
    float pitch=min((p.y-${toe})/${canopyCrest-toe},(${passengerSlot.end.toFixed(1)}-p.y)/${passengerSlot.end-canopyCrest});
    return ${frontPitch}*max(0.,${canopyCrest}-max(-${westFront},p.y))+${lift}*max(0.,pitch)*clamp((${passengerSlot.inner}-p.x)/${passengerSlot.inner-passengerSlot.outer},0.,1.);
  }
`;

export function pitchedCanopy(frame){
  const roof=Object.create(frame);
  roof.point=(x,h,z)=>frame.point(x,h+canopyLift(x,-z),z);
  return roof;
}

// Split deck and liner at identical folds. Only the transition between
// the moving eave and fixed spine twists, so sample it in short bays.
export function canopyPanels(a,b,near,far,draw){
  const {outer,inner,end}=passengerSlot;
  let left=a;
  for(const right of [outer,inner,b]){
    if(right<=left || right>b)continue;
    let start=near;
    for(const stop of [toe,canopyCrest,end,far]){
      if(stop<=start || stop>far)continue;
      const twist=left>=outer && right<=inner && start>=toe && stop<=end;
      const bays=twist?Math.ceil((stop-start)/3):1;
      const step=(stop-start)/bays;
      for(let i=0;i<bays;i++)draw(left,right,start+i*step,start+(i+1)*step);
      start=stop;
    }
    left=right;
  }
}

// Public Works pickup and glass-corner photographs. The soffit changes
// span at the lobby return and again at the open slot. Project seams across
// the full width and shade each bay into its two supporting steel webs.
function canopyLining(batch,solid){
  const size=128,pixels=new Uint8Array(size*size*4);
  for(let j=0;j<size;j++){
    const edge=Math.min(j,size-1-j)/size;
    const shade=1-.62*Math.exp(-edge*12);
    for(let i=0;i<size;i++){
      const seam=i===0 ? .42 : i===1 ? 1.12 : i===size-1 ? .78 : 1;
      const value=Math.round(224*shade*seam*(j===64 ? .70 : 1));
      pixels.set([value,value,value,255],4*(j*size+i));
    }
  }
  const map=new THREE.DataTexture(pixels,size,size);
  map.wrapS=THREE.RepeatWrapping;
  map.colorSpace=THREE.SRGBColorSpace;
  map.generateMipmaps=true;
  map.minFilter=THREE.LinearMipmapLinearFilter;
  map.magFilter=THREE.LinearFilter;
  map.anisotropy=4;
  map.needsUpdate=true;
  const liner=solid('#89939e',.62);
  liner.map=liner.emissiveMap=map;
  liner.emissive.set('#313943');
  batch.surfaceUVs??=new Map();
  batch.surfaceUVs.set(liner,[]);
  return liner;
}

function canopyDeck(roof,liner,height){
  const uv=roof.batch.surfaceUVs.get(liner);
  const {outer,inner,start,end}=passengerSlot;
  const p=(x,d)=>roof.point(x,height,-d);
  return (near,far)=>{
    const span=(left,right,a,b)=>{
      if(a>=b)return;
      canopyPanels(left,right,a,b,(x,y,d,e)=>{
        const u=x/.52,v=y/.52,t=(d-near)/(far-near),w=(e-near)/(far-near);
        roof.batch.quad(liner,p(x,d),p(x,e),p(y,e),p(y,d));
        uv.push(u,t,u,w,v,w,u,t,v,w,v,t);
      });
    };
    span(-1.08,3.04,near,Math.min(far,canopyCrest));
    span(-1.08,outer,Math.max(near,canopyCrest),far);
    span(outer,inner,Math.max(near,canopyCrest),Math.min(far,start));
    span(outer,inner,Math.max(near,end),far);
  };
}

const tankBays=[tanks.first,tanks.first+tanks.pitch,tanks.first+2*tanks.pitch];
const posts=Array.from({length:15},(_,i)=>28.8+6*i);
const northCrossing=[114,117.1];
const bollards=Array.from({length:49},(_,i)=>29.55+1.78*i)
  .filter(d=>(d<43 || d>46.3) && d<northCrossing[0]);
const zone={id:'pier-27-passenger-walk',name:'Pier 27 · Passenger pick-up and drop-off'};
const apron=[[-8.6,22],[-6.5,22],[1.3,27.9],[1.3,29.9],[curb,30.6],[-4.6,27.2],[-8.6,24.5]];
// Public Works' pickup view shows the tall wall continuing behind a
// projecting low wing. Estimate the turn just before the wide doors.
// The new recess is entirely inside the existing covered pavement.
const wingStart=43.8;
const pickupEdge=d=>d<29.26?3.05:d<wingStart?passengerSlot.inner:wallX;
const walk=[[curb,27.6],[3.05,27.6],[3.05,29.26],[passengerSlot.inner,29.26],
  [passengerSlot.inner,wingStart],[wallX,wingStart],[wallX,passengerEnd],[curb,passengerEnd]];
export function passengerZone(x,d){
  return x>=curb && x<=pickupEdge(d) && d>=27.6 && d<=passengerEnd ? zone : null;
}
export function allowPassengerWalk(extend,point,obstacle){
  for(const ring of [apron,walk])allowFootprint(ring.map(([x,d])=>point(x,d)),extend,.18,.31);
  for(const d of tankBays)obstacle(tanks.x,d,tanks.radius,'Pier 27 rainwater cistern');
  for(const d of posts)obstacle(.15,d,.16,'Passenger canopy column');
  for(const d of bollards)obstacle(curb+.25,d,.12,'Passenger curb bollard');
}

// A flush throat at each side of the zebra crossing. The 46 mm rise
// follows the existing road and sidewalk grades. Flare lengths and the
// 0.9 m transition are estimated. Share the slope with the ground sampler.
export function curbCut(ground,frame,point,mat,tile,x,sign,deck,near=43,far=46.3){
  const top=deck+.05,low=deck+.004,back=x+sign*.90;
  const along=(wx,wz)=>(wx-frame.origin[0])*frame.tx+(wz-frame.origin[1])*frame.tz;
  const y=(wx,wz)=>low+(top-low)*(along(wx,wz)-x)/(back-x);
  const strip=(a,b,c,d)=>[point(a,c),point(b,c),point(b,d),point(a,d)];
  ground.floor(mat,strip(x,back,near,far),y);
  frame.batch.floor(tile,strip(x+sign*.10,x+sign*.8,near+.12,far-.22),(wx,wz)=>y(wx,wz)+.006);
  for(const [end,outer] of [[near,near-.45],[far,far+.45]]){
    const a=point(x,end),b=point(x,outer),c=point(back,end);
    const length2=(b[0]-a[0])**2+(b[1]-a[1])**2;
    ground.floor(mat,[a,b,c],(wx,wz)=>y(wx,wz)+(top-low)*
      ((wx-a[0])*(b[0]-a[0])+(wz-a[1])*(b[1]-a[1]))/length2);
  }
  // Trace the adjoining sidewalk edge from south to north.
  return [[x,near-.45],[back,near],[back,far],[x,far+.45]];
}

function warningTile(solid){
  const n=32,data=new Uint8Array(n*n*4);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const dx=x%16-8,dy=y%16-8,r=Math.hypot(dx,dy);
    const lift=r<4 ? (4-r)*3-dx*2-dy*2 : 0;
    data.set([198+lift,163+lift,84+lift,255],4*(y*n+x));
  }
  const map=new THREE.DataTexture(data,n,n);
  map.colorSpace=THREE.SRGBColorSpace;map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.repeat.setScalar(10);map.generateMipmaps=true;map.minFilter=THREE.LinearMipmapLinearFilter;
  map.magFilter=THREE.LinearFilter;map.anisotropy=4;map.needsUpdate=true;
  const mat=solid('#ffffff');mat.map=map;mat.userData.groundTiling=true;return mat;
}

// SF Public Works' pickup view and the April 2022 curbside panorama
// show groups of deep aluminum flutes separated by smooth courses.
// Project one height tile in metres so the folds continue around the
// door reveals. Shade the lower plinth and the band under the canopy.
export function passengerMetal(solid,base,top,folded=false){
  const height=2048, pixels=new Uint8Array(4*height);
  for(let i=0;i<height;i++){
    const y=(i+.5)/height*(top-base), t=y%.81;
    const rib=t<.56?Math.cos(t/.07*Math.PI*2):0;
    const shade=1-.36*Math.exp(-y*5)-.45*Math.exp((y+base-top)*.74);
    // The pickup elevation catches a narrow highlight on the upper
    // fold and a deeper shadow under each lip. Bake both into the
    // mip chain to keep the grooves stable from across the drive.
    const phase=(t%.07)/.07;
    const fold=phase<.15?136:phase<.34?181:phase<.76?228:253;
    const face=folded ? (t<.56?fold:222) : 218+27*rib;
    const v=Math.round((t<.016?130:face)*shade);
    pixels.set([v,v,v,255],i*4);
  }
  const map=new THREE.DataTexture(pixels,1,height);
  map.colorSpace=THREE.SRGBColorSpace;
  map.repeat.y=1/(top-base);map.offset.y=-base/(top-base);
  map.generateMipmaps=true;map.minFilter=THREE.LinearMipmapLinearFilter;
  map.magFilter=THREE.LinearFilter;map.anisotropy=4;map.needsUpdate=true;
  const mat=solid('#ecf0f2',.46);
  mat.map=map;mat.userData.wallTiling=true;
  return mat;
}

// Project the canopy edge, slot and column line onto the siding and walk.
// The sun angle is estimated from the Public Works view across the steps.
// Match the shorter arcade's column line south of the glass return.
function canopyShade(mat,frame,canopy,sill,walkStart){
  mat.onBeforeCompile=shader=>{
    const {outer,start,end}=passengerSlot;
    shader.uniforms.cisterns={value:new THREE.Vector4(tanks.x,tanks.first,tanks.pitch,tanks.radius)};
    shader.uniforms.wingSill={value:sill};
    shader.uniforms.walkStart={value:walkStart};
    shader.uniforms.pickupWall={value:new THREE.Vector4(wallX,canopy,passengerSlot.inner,wingStart)};
    shader.uniforms.pickupFrame={value:new THREE.Vector4(...frame.origin,frame.tx,frame.tz)};
    shader.uniforms.pickupSlot={value:new THREE.Vector4(outer,start,end,passengerEnd)};
    shader.vertexShader='uniform vec4 pickupFrame; varying vec3 pickup;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',`
        #include <begin_vertex>
        vec2 delta=position.xz-pickupFrame.xy;
        pickup=vec3(dot(delta,pickupFrame.zw),dot(delta,vec2(pickupFrame.w,-pickupFrame.z)),position.y);
      `);
    shader.fragmentShader=canopyGLSL+'uniform float wingSill,walkStart; uniform vec4 cisterns; uniform vec4 pickupWall; uniform vec4 pickupSlot; varying vec3 pickup;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
        float approach=smoothstep(27.3,28.8,pickup.y);
        float openEnd=smoothstep(pickupSlot.w-5.,pickupSlot.w,pickup.y);
        float under=smoothstep(-1.6,5.7,pickup.x)*(1.-openEnd)*smoothstep(-1.5,3.,pickup.y);
        // Low side light reaches the flutes above the door heads. The
        // taller return screens the recessed siding near the step.
        float run=max(0.,pickupWall.y-pickup.z)/.60;
        vec2 roof=pickup.xy-run*vec2(1.,.31);
        roof-=vec2(1.,.31)*canopyLift(roof)/.60;
        float slot=smoothstep(pickupSlot.y-.12,pickupSlot.y+.12,roof.y)
                  *(1.-smoothstep(pickupSlot.z-.12,pickupSlot.z+.12,roof.y))
                  *smoothstep(pickupSlot.x-.09,pickupSlot.x+.09,roof.x);
        float web=1.-smoothstep(.07,.15,abs(mod(roof.y-28.8+3.,6.)-3.));
        float sun=1.-smoothstep(-1.22,-.90,roof.x)*(1.-slot*(1.-web));
        float along=pickup.y-.31*(pickup.x-.15);
        float post=1.-smoothstep(.14,.23,abs(mod(along-28.8+3.,6.)-3.));
        post*=step(28.5,along)*step(along,113.1)*smoothstep(.12,.3,pickup.x)*(1.-slot);
        // The arcade columns have a wider pitch and a short end bay.
        // Carry their shade from the outer walk to the glazing line.
        float arcade=abs(mod(along-.7+3.6,7.2)-3.6);
        arcade=min(arcade,abs(along-27.3));
        float columnShade=(1.-smoothstep(.16,.25,arcade))*smoothstep(.09,.35,pickup.x);
        vec3 ambient=mix(vec3(1.),vec3(.42,.49,.61),under);
        ambient*=mix(vec3(1.),vec3(.36,.44,.54),columnShade);
        ambient*=.68+.32*smoothstep(0.,.6,abs(3.05-pickup.x));
        // Skylight falls off into the deep return by the registration doors.
        float sky=smoothstep(4.6,11.6,pickup.z);
        float corner=1.-smoothstep(29.2,35.,pickup.y);
        float facade=pickup.y<pickupWall.w ? pickupWall.z : pickupWall.x;
        float reveal=smoothstep(facade+.04,facade+.28,pickup.x);
        vec3 indirect=mix(vec3(.38,.45,.54),vec3(.14,.19,.24),sky);
        // The wide, bright concrete apron returns light onto the
        // silver wall. Column shadows remain stronger on the pavement.
        float bounce=smoothstep(1.22,2.1,pickup.z)*(1.-sky);
        vec3 lit=mix(indirect,vec3(1.17,1.18,1.21),sun*(1.-post*(1.-.58*bounce)));
        // Glazed return cuts a softer vertical band than the steel
        // columns. The deeper shadow falls onto the recessed jamb.
        float glass=smoothstep(-.12,.12,29.22+.31*max(0.,pickup.x-3.05)-pickup.y);
        lit*=mix(vec3(1.),vec3(.32,.45,.51),glass*corner);
        lit*=(1.-.35*corner*smoothstep(3.,pickupWall.z,pickup.x))*(1.-.25*reveal);
        float contact=smoothstep(1.08,1.42,pickup.z)+smoothstep(0.,.46,abs(facade-pickup.x));
        lit*=mix(.58,1.,min(1.,contact));
        // The low wing shades the return down to the paving. Keep the
        // blue bounce from the glass corner at the other end of the wall.
        float pocket=smoothstep(pickupWall.w-1.65,pickupWall.w,pickup.y)
                    *(1.-smoothstep(pickupWall.w,pickupWall.w+.12,pickup.y));
        float behind=smoothstep(pickupWall.x,pickupWall.z,pickup.x);
        lit*=1.-.53*behind*pocket*(1.-smoothstep(wingSill-.36,wingSill+.57,pickup.z));
        lit*=mix(vec3(1.),vec3(.47,.76,.81),corner*behind);
        // Filter the broad rolled joints separately from the fine
        // flutes so the silver courses survive across the drive.
        float course=mod(pickup.z-1.11+.405,.81)-.405;
        float aa=clamp(fwidth(pickup.z),.004,.18);
        float seam=1.-smoothstep(.018,.018+aa,abs(course));
        float ridge=1.-smoothstep(.025,.025+aa,abs(course-.055));
        lit*=1.+(.24*ridge-.45*seam)*(.04/(.04+aa));
        // Cool reflected daylight on the fluted aluminum below the
        // projecting sill. Leave the sidewalk material unchanged.
        float wing=step(pickupWall.w,pickup.y)*step(pickup.y,pickupSlot.z)
                   *smoothstep(1.15,1.24,pickup.z)*(1.-smoothstep(wingSill-.17,wingSill+.01,pickup.z));
        float lip=smoothstep(wingSill-.56,wingSill-.13,pickup.z);
        lit*=mix(vec3(1.),vec3(.72,.80,.94)*(1.-.52*lip),wing);
        outgoingLight*=mix(vec3(1.83,1.60,1.34)*ambient,mix(lit,vec3(1.),openEnd),approach);
        // The curb photograph shows separate darker pavement bays
        // between the light threshold course and the tactile strip.
        float paved=approach*(1.-openEnd)*(1.-smoothstep(1.12,1.16,pickup.z));
        float edgeCourse=smoothstep(1.45,1.55,facade-pickup.x);
        float slab=mod(floor((pickup.y-walkStart)/1.82)+2.*floor((pickup.x+2.15)/2.25),5.);
        outgoingLight*=mix(1.,(1.45-.39*edgeCourse)*(.91+.043*slab),paved);
        // Ground the tank pads and carry the curve of the shadow up
        // the recessed wall. Reuse the same centres as the colliders.
        if(pickup.y>pickupSlot.z && pickup.z<6.){
          vec2 q=pickup.xy-cisterns.xy;
          q.y-=cisterns.z*clamp(floor(q.y/cisterns.z+.5),0.,2.);
          float foot=1.-smoothstep(cisterns.w-.05,cisterns.w+.44,length(q));
          float back=smoothstep(7.8,8.,pickup.x)*(1.-smoothstep(.6,2.,abs(q.y)));
          outgoingLight*=1.-.65*foot*(1.-smoothstep(1.12,1.27,pickup.z))-.54*back*(1.-smoothstep(4.6,6.,pickup.z));
        }
        #include <opaque_fragment>
      `);
  };
}

// The plaza probe has sky where the pickup roof should be. Intersect the
// reflected sightline with the underside of the roof in terminal coordinates.
// This moves the shadow across the glass as the viewer approaches the wall
// and leaves sky visible through the long opening above the window bank.
function pickupRibbon(probe,solid,frame,canopy,sill){
  const glass=probe.apply(solid('#103f58',.26),{strength:.51,blur:.24,normalWeight:.46});
  const reflectPlaza=glass.onBeforeCompile;
  glass.customProgramCacheKey=()=>'pier27-pickup-glass';
  glass.onBeforeCompile=shader=>{
    reflectPlaza(shader);
    const {outer,start,end}=passengerSlot;
    shader.uniforms.pickupAxis={value:new THREE.Vector4(...frame.origin,frame.tx,frame.tz)};
    shader.uniforms.pickupRoof={value:new THREE.Vector4(outer,start,end,canopy)};
    shader.uniforms.pickupSill={value:new THREE.Vector2(passengerSlot.inner-wallX+.165,sill+.225)};
    shader.fragmentShader=canopyGLSL+'uniform vec2 pickupSill; uniform vec4 pickupAxis, pickupRoof;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
        vec3 bounce=reflect(eyeRay,surfaceNormal);
        float rise=pickupRoof.w-vRoomWorld.y;
        vec2 hit=vRoomWorld.xz-pickupAxis.xy+bounce.xz*rise/max(bounce.y,.001);
        float x=dot(hit,pickupAxis.zw);
        float d=dot(hit,vec2(pickupAxis.w,-pickupAxis.z));
        hit+=bounce.xz*canopyLift(vec2(x,d))/max(bounce.y,.001);
        x=dot(hit,pickupAxis.zw);
        d=dot(hit,vec2(pickupAxis.w,-pickupAxis.z));
        float gap=smoothstep(pickupRoof.y-.1,pickupRoof.y+.1,d)
          *(1.-smoothstep(pickupRoof.z-.1,pickupRoof.z+.1,d));
        float cover=smoothstep(-1.24,-.94,x)*(1.-gap*smoothstep(pickupRoof.x-.1,pickupRoof.x+.1,x));
        float web=abs(mod(d-28.8+3.,6.)-3.);
        // Intermediate rafters stop at the opening. Keep the sky
        // between the six-metre beams visible in the upper glass.
        float secondary=(1.-gap*step(pickupRoof.x,x))*step(30.,d)*step(d,112.);
        float beam=1.-smoothstep(.10,.18,min(web,3.-web*secondary));
        float edge=1.-smoothstep(.04,.16,abs(x-pickupRoof.x));
        // The plaza probe was captured south of the pickup drive. Put the
        // nearby canopy columns back into the reflection at their real depth.
        float west=max(.001,-dot(bounce.xz,pickupAxis.zw));
        float travelToPost=(dot(vRoomWorld.xz-pickupAxis.xy,pickupAxis.zw)-.15)/west;
        vec2 postHit=vRoomWorld.xz-pickupAxis.xy+bounce.xz*travelToPost;
        float station=dot(postHit,vec2(pickupAxis.w,-pickupAxis.z));
        float distanceToPost=abs(mod(station-28.8+3.,6.)-3.);
        float post=(1.-smoothstep(.13,.18,distanceToPost))*step(28.5,station)*step(station,113.1)
          *step(bounce.y*travelToPost,rise+canopyLift(vec2(.15,station)))*step(1.11,vRoomWorld.y+bounce.y*travelToPost);
        // The Public Works view shows the skyline across the lower panes
        // and cool sky through the roof opening. Use the distant part of
        // the plaza panorama here: the nearby walls at its capture point
        // aren't present opposite this part of the terminal.
        float horizon=smoothstep(.07,.42,bounce.y);
        vec3 sky=mix(vec3(.28,.39,.54),vec3(.058,.18,.58),smoothstep(.22,.84,bounce.y));
        vec3 vista=mix(reflected*vec3(.63,.83,.96),sky,horizon);
        vec3 daylight=mix(outgoingLight,vista,.70);
        // The reflected outer beam shades the glazing below the
        // canopy itself. Its lower flange and posts read against the
        // blue sky from the waiting court.
        float above=1.-smoothstep(1.72,2.36,rise);
        daylight*=mix(vec3(.74,.87,.94),vec3(.60,.78,1.16),above);
        // The sill projects in front of the window. Only hide rays
        // actually intercepted by the sill, leaving the sky below the
        // reflected canopy visible as the viewer moves down the court.
        float capHeight=vRoomWorld.y+bounce.y*pickupSill.x/west;
        daylight=mix(daylight,vec3(.15,.19,.21),1.-smoothstep(pickupSill.y-.03,pickupSill.y+.03,capHeight));
        vec3 steel=mix(vec3(.006,.012,.025),vec3(.065,.106,.15),max(beam,edge));
        // The deep channel at the slot has a vertical face. It hides
        // the sky between the roof plane and the lower flange.
        float channelTravel=travelToPost+(.15-pickupRoof.x)/west;
        float channelD=station+dot(bounce.xz,vec2(pickupAxis.w,-pickupAxis.z))*(.15-pickupRoof.x)/west;
        float channelH=bounce.y*channelTravel-rise-canopyLift(vec2(pickupRoof.x,channelD));
        float channel=smoothstep(-.36,-.31,channelH)*(1.-smoothstep(.46,.54,channelH))
                     *step(pickupRoof.y,channelD)*step(channelD,pickupRoof.z);
        float soffit=max(cover,beam)*step(-1.24,x)*smoothstep(0.,.015,bounce.y);
        // Reflected face of the folded outer fascia below the soffit.
        float rimTravel=travelToPost+1.23/west;
        float along=dot(bounce.xz,vec2(pickupAxis.w,-pickupAxis.z));
        float rim=vRoomWorld.y+bounce.y*rimTravel-canopyLift(vec2(-1.08,station+along*1.23/west));
        soffit=max(soffit,smoothstep(pickupRoof.w-.28,pickupRoof.w-.22,rim)*step(0.,pickupRoof.w-rim));
        float rimShadow=smoothstep(pickupRoof.w-.90,pickupRoof.w-.40,rim)
                       *(1.-smoothstep(pickupRoof.w-.28,pickupRoof.w,rim));
        daylight*=vec3(.63,.71,.84)*(1.-.67*rimShadow);
        outgoingLight=mix(daylight,steel,soffit);
        outgoingLight=mix(outgoingLight,vec3(.025,.042,.079),channel);
        outgoingLight=mix(outgoingLight,vec3(.012,.027,.043),post*.92);
        outgoingLight*=.46+.54*smoothstep(.36,.76,rise);
        outgoingLight*=.56+.44*smoothstep(0.,.38,vRoomWorld.y-pickupSill.y);
        #include <opaque_fragment>
      `);
  };
  return glass;
}

// Share the wearing course on both sides of the garden tangent.
export function pickupAsphalt(road,frame){
  const asphalt=road.clone();
  asphalt.color.set('#b4c3d9');
  // Retain the apron aggregate at close range. Broader patches of wear
  // remain visible across the pickup lanes when the grain mipmaps out.
  asphalt.onBeforeCompile=shader=>{
    if(frame)shader.uniforms.laneAxis={value:new THREE.Vector4(...frame.origin,frame.tx,frame.tz)};
    shader.vertexShader='varying vec2 driveXZ;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\ndriveXZ=position.xz;');
    shader.fragmentShader='uniform vec4 laneAxis; varying vec2 driveXZ;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
        vec2 p=driveXZ*.008;
        float wear=texture2D(map,p).r+texture2D(map,p*2.7).r;
        outgoingLight*=.76+.48*wear;
        ${frame ? `
        // The wheel paths are slightly darker than the swept concrete
        // edge. Follow the outer curb through the quarter turn and fade
        // the wear into the adjoining straight at the garden tangent.
        vec2 delta=driveXZ-laneAxis.xy;
        vec2 pos=vec2(dot(delta,laneAxis.zw),dot(delta,vec2(laneAxis.w,-laneAxis.z)));
        vec2 bend=(pos-vec2(-19.45,40.52))/vec2(17.30,14.70);
        float offset=pos.y<40.52 ? (1.-length(bend))*17.30 : -2.15-pos.x;
        // The pickup strip and through lanes have
        // different widths. Centre the tyre bands between actual lines.
        float dist=offset<3.225 ? abs(offset-1.88) :
                   offset<8.55 ? abs(offset-5.87) :
                   abs(offset-10.64);
        float wheel=1.-smoothstep(.055,.58,abs(dist-.83));
        float run=smoothstep(-19.45,-15.45,pos.x)*(1.-smoothstep(108.,119.,pos.y));
        // The waiting curb flares at the crossing. Keep the dark
        // asphalt shoulder against the sloping concrete pan.
        float span=13.30-2.05*(1.-smoothstep(46.75,50.10,pos.y));
        float gutter=min(offset,span-offset);
        float margin=(1.-smoothstep(.48,1.18,gutter))*smoothstep(.02,.35,gutter);
        outgoingLight*=1.-run*(.29*margin+.135*wheel*(.39+wear));
        ` : ''}
        #include <opaque_fragment>
      `);
  };
  asphalt.customProgramCacheKey=()=>frame ? 'pier27-pickup-drive':'pier27-garden-drive';
  return asphalt;
}

// The aerial shows a broad turn around the garden, tightening on the
// waiting-court side. Both edges meet the existing sidewalks. Radii and
// the rise from the garden drive to the crossing are photo estimates.
function pickupTurn(frame,deck,road,parking,slabs,paint,trim,joint){
  const batch=frame.batch, start=-19.45, count=24;
  const low=deck-.15,high=deck+.004;
  const outer=[],inner=[];
  for(let i=0;i<=count;i++){
    const a=i*Math.PI/(2*count),s=Math.sin(a),c=Math.cos(a);
    outer.push([start+(curb-start)*s,40.52-14.70*c]);
    inner.push([start+4.85*s,39-4.98*c]);
  }
  const at=(p,y)=>frame.point(p[0],y,-p[1]);
  // Raise the road and the adjacent sidewalk together. Tangency at
  // both ends keeps the garden threshold and pickup crossing level.
  const rise=i=>THREE.MathUtils.smoothstep(i,0,8);
  const level=i=>THREE.MathUtils.lerp(low,high,rise(i));
  const walkLevel=i=>deck+THREE.MathUtils.lerp(.018,.05,rise(i));
  const sidewalk=slabs.clone();
  sidewalk.color.set('#c8ccc8');
  sidewalk.emissive.set('#32383b');
  for(let i=1;i<=count;i++){
    const a=outer[i-1],b=outer[i],c=inner[i],d=inner[i-1];
    const y=level(i-1),z=level(i);
    batch.quad(road,at(a,y),at(b,z),at(c,z),at(d,y));
    batch.triangle(sidewalk,at([start,39],deck+.05),at(d,deck+.05),at(c,deck+.05));
  }
  // Sweep the kerb and gutter together on each ellipse. Shared
  // sections close the wedge gaps at the tighter island radius.
  const gutter=slabs.clone();
  gutter.color.set('#929da9');
  const finishes=[trim,trim,joint,gutter,joint,joint];
  function connect(a,b){
    finishes.forEach((mat,k)=>batch.quad(mat,a[k],b[k],b[k+1],a[k+1]));
  }
  function profile(offset,lip,y,fall=1){
    return [offset(-.09,lip),offset(.084,lip),offset(.12,lip-.025),
      offset(.12,y+.007*fall),offset(.49,y+.016*fall),offset(.52,y+.006*fall),offset(.52,y)];
  }
  function sweep(points,rx,rd,side,top){
    let last;
    for(let i=0;i<=count;i++){
      const t=i*Math.PI/(2*count),nx=-rd*Math.sin(t),nd=rx*Math.cos(t);
      const scale=side/Math.hypot(nx,nd);
      const [x,d]=points[i],y=level(i);
      const offset=(r,h)=>at([x+nx*r*scale,d+nd*r*scale],h);
      // Ease a broad concrete drainage pan around the outer bend.
      // Keep the two tangents on the straight sections and the inside
      // island on its narrow curb. Both end joints are 52 cm wide.
      const lip=side>0 ? walkLevel(i)+.002 : top;
      // Match the width of the square garden curb and gutter at the
      // tangent, then ease the bevel in as the drive rises.
      const row=profile(offset,lip,y);
      if(side>0 && i<8){
        const t=rise(i),h=THREE.MathUtils.lerp(deck+.012,lip,t);
        row[0]=offset(-.15+.06*t,h);
        row[1]=offset(.14-.056*t,h);
        row[2]=offset(.14-.02*t,h-.025*t);
        row[3]=offset(.15-.03*t,y+.007);
      }
      if(side>0){
        const flare=.38*Math.sin(2*t)**2;
        row[4]=offset(.49+flare,y+.016);
        row[5]=offset(.52+flare,y+.006);
        row[6]=offset(.52+flare,y);
      }
      if(last){
        if(side>0)connect(last,row);
        else connect(row,last);
      }
      last=row;
    }
    return last;
  }
  sweep(outer,curb-start,14.70,1,deck+.052);
  const corner=sweep(inner,4.85,4.98,-1,deck+.052);
  // Continue the inside pan down the waiting court splay. Taper the
  // concrete into the curb cut before the marked crossing at d=43.
  const shoulder=profile((r,h)=>at([-14.6+1.2*(42.08-39)/3.5+r,42.08],h),deck+.052,high);
  connect(shoulder,corner);
  // End at the actual flare point. Keep the back of the curb at walk
  // height while the channel narrows to zero on the roadway side.
  const foot=at([-13.40,42.55],high);
  const lip=at([-13.40,42.55],deck+.05);
  connect([lip,lip,lip,foot,foot,foot,foot],shoulder);
  // Align both lane dividers with the lines on the garden drive and
  // the ends of the stop approach. Width stays constant as lanes widen.
  for(const [entry,exit,stop] of [[28.77,-5.38,42.55],[31.4,-10.645,42.70]]){
    const mark=(i,side)=>{
      // Ease the lateral shift to zero slope at both straight sections.
      const t=THREE.MathUtils.smoothstep(i,0,count);
      const ratio=THREE.MathUtils.lerp((entry-25.82)/8.2,(curb-exit)/12.45,t);
      const a=outer[i],b=inner[i],width=Math.hypot(b[0]-a[0],b[1]-a[1]);
      // The garden stripe is centred on entry. The crossing stripe
      // starts at its outside edge. Interpolate both edges separately.
      const offset=THREE.MathUtils.lerp(side ? .048 : -.048,side*.105,t);
      return at(a.map((v,j)=>v+(b[j]-v)*(ratio+offset/width)),level(i)+.012);
    };
    for(let i=0;i<count;i++){
      batch.quad(paint,mark(i,0),mark(i+1,0),mark(i+1,1),mark(i,1));
    }
    batch.quad(paint,mark(count,0),at([exit,stop],high+.012),
      at([exit-.105,stop],high+.012),mark(count,1));
  }
  // Continue the garden concrete to the arcade. Split the return
  // into pours running from the curved curb back to the straight apron.
  // The rising part is outside the walk. Keep the landing level where
  // it touches the passenger path, just below the existing walk surface.
  const gardenBack=outer[0][1]-2.35;
  const rear=outer.map(([x],i)=>{
    const t=(x-start)/(curb-start);
    return at([x,THREE.MathUtils.lerp(gardenBack,walk[0][1],t*t)],walkLevel(i)-.002*rise(i));
  });
  for(let i=1;i<=count;i++){
    const a=at(outer[i-1],walkLevel(i-1)),b=at(outer[i],walkLevel(i));
    batch.quad(sidewalk,rear[i-1],a,b,rear[i]);
    if(i%2===0 && i<=16){
      const cut=(p,x)=>[p[0]+frame.tx*x,p[1]+.002,p[2]+frame.tz*x];
      batch.quad(joint,cut(b,-.009),cut(b,.009),cut(rear[i],.009),cut(rear[i],-.009));
    }
  }
  // Turn the joint direction across the narrower end of the pour.
  // Intersect each cut with the same chord used by the gutter.
  for(let i=17;i<count;i+=2){
    const [x,d]=outer[i],y=walkLevel(i)+.002;
    batch.quad(joint,at([x,d],y),at([curb,d],y),at([curb,d+.018],y),at([x,d+.018],y));
  }
  // The aerial shows a splayed end to the waiting court. Follow the
  // parking slope down to the lower landing instead of exposing the
  // full slab depth along the drive. This wedge is outside both routes.
  const nose=-21.75,back=-22.50,top=deck+.05;
  const slope=(nose-back)/4.98;
  const cheek=d=>nose-slope*(d-34.02);
  // Wrap the concrete lip around the exposed retaining face. Intersect
  // the two offset lines at the nose so the gutter turns with the curb.
  const miter=Math.hypot(1,slope)-slope;
  const first=profile((r,h)=>at([start,34.02-r],h),top+.002,low);
  const turn=profile((r,h)=>at([nose-miter*r,34.02-r],h),top+.002,low);
  connect(first,turn);
  batch.quad(sidewalk,at([nose,34.02],top),at([start,34.02],top),
    at([start,39],top),at([back,39],top));
  const retaining=gutter.clone();
  retaining.color.set('#858984');
  retaining.userData={wallTiling:true,wallBasis:[frame.tz,-frame.tx]};
  // The channel dies into the lower apron at the bottom of the
  // parking slope. Match its grade breaks and keep the landing level.
  let prev=turn,outerEdge=at([parkingEdge,33.50],parkingEdgeHeight(33.50));
  for(const d of [34.25,35.35,36.45,39]){
    const x=cheek(d),y=parkingEdgeHeight(d);
    const fall=THREE.MathUtils.clamp((36.45-d)/2.43,0,1);
    const row=profile((r,h)=>at([x-r,d],h),top+.002,y,fall);
    const edge=at([parkingEdge,d],y);
    batch.quad(d===34.25?road:parking,outerEdge,prev[6],row[6],edge);
    for(let i=0;i<6;i++)
      batch.quad(i===2?retaining:finishes[i],prev[i],row[i],row[i+1],prev[i+1]);
    prev=row;
    outerEdge=edge;
  }
  let toe=at([back,39],parkingEdgeHeight(39));
  // Turn the curb cap onto the straight retaining wall at the lower
  // court. Meet the first stair landing without crossing its footprint.
  const end=43.07;
  const endLevel=parkingEdgeHeight(end);
  const straight=profile((r,h)=>at([back-r,end],h),top+.002,endLevel,0);
  for(let i=0;i<3;i++)
    batch.quad(i===2?retaining:trim,prev[i],straight[i],straight[i+1],prev[i+1]);
  const head=at([back,end],top);
  batch.quad(retaining,at([back,end],endLevel),straight[3],straight[2],head);
  batch.triangle(trim,head,straight[2],straight[1]);
  for(const d of [40.45,42.9]){
    const edge=at([parkingEdge,d],parkingEdgeHeight(d));
    const foot=at([back,d],parkingEdgeHeight(d));
    batch.quad(sidewalk,outerEdge,toe,foot,edge);
    toe=foot;
    outerEdge=edge;
  }

  return outer[count][1];
}

// The aerial shows a narrow planted divider beyond the waiting court,
// with a break opposite the crossing and a rounded end at the merge.
// This strip is on the closed side of the existing walk boundary.
// Keep the court's high curb and slope the landing to the lane.
function serviceDivider(frame,solid,deck,concrete,edge,driveEdgeX){
  const turf=solid('#d7deb9',.96);
  turf.map=new THREE.TextureLoader().load(new URL('./textures/bocce-lawn.webp',import.meta.url).href);
  turf.map.colorSpace=THREE.SRGBColorSpace;
  turf.map.wrapS=turf.map.wrapT=THREE.RepeatWrapping;
  turf.map.repeat.setScalar(.52);
  turf.map.anisotropy=4;
  turf.userData.groundTiling=true;
  const [a,b]=northCrossing;
  const outer=-19.45;
  const at=(x,d,h)=>frame.point(x,deck+h,-d);
  let last;
  for(const [d,left,h,grass] of [
    [106.4,outer,.05],[107,outer,.14,true],[a-.65,outer,.14,true],
    [a,outer,.004],[b,outer,.004],[b+.65,outer,.14,true],
    [144,outer,.14,true],[149,-18.98,.14,true],[152,-18.10,.14,true],
    [154,-17.14,.14,true],[155.36,-16.08,.14],[155.92,-15.24,.11],[156,-14.98,.11],
  ]){
    const right=d<=152?-15.45:driveEdgeX(d);
    const crown=grass ? h-.035 : h;
    // Return the back of the divider to the lower parking surface.
    // The bank narrows to a retaining edge where the two curves meet.
    const toe=left-3.05*THREE.MathUtils.clamp((152-d)/12,0,1);
    const row=[at(toe,d,-1.10),at(toe,d,.155-deck),at(left,d,h),at(left+.16,d,h),
      at(left+.16,d,crown),at(right-.16,d,crown),at(right-.16,d,h),
      at(right,d,h),at(right,d,.004)];
    if(last){
      const bed=grass && last.grass;
      const mats=[edge,bed?turf:concrete,concrete,edge,bed?turf:concrete,edge,concrete,edge];
      mats.forEach((mat,i)=>frame.batch.quad(mat,last.row[i],row[i],row[i+1],last.row[i+1]));
    }
    last={row,grass};
  }
  const r=last.row;
  frame.batch.quad(edge,r[0],r[2],r[7],r[8]);
}

// Estimated 3 m diameter and 3.75 m shell height. Use the wall UVs for
// a filtered galvanized rib profile instead of stacking dozens of rings.
function buildCisterns(frame,solid,base,{joint,trim,steel}){
  const data=new Uint8Array(64*4);
  for(let i=0;i<64;i++){
    const t=i*Math.PI/32;
    const v=Math.round(198+39*Math.cos(t)-11*Math.sin(2*t));
    data.set([v,v,v,255],4*i);
  }
  const map=new THREE.DataTexture(data,1,64);
  map.colorSpace=THREE.SRGBColorSpace;
  map.wrapT=THREE.RepeatWrapping;
  map.repeat.y=12;
  map.generateMipmaps=true;
  map.minFilter=THREE.LinearMipmapLinearFilter;
  map.magFilter=THREE.LinearFilter;
  map.needsUpdate=true;
  const shell=solid('#a8c2d6',.34);
  shell.map=map;
  shell.userData.wallTiling=true;
  for(const d of tankBays){
    const [x,,z]=frame.point(tanks.x,base,-d);
    const spin=(m,profile)=>turned(frame.batch,m,x,z,profile.map(([h,r])=>[h+base,r]),40);
    spin(joint,[[0,tanks.radius],[.08,tanks.radius]]);
    spin(trim,[[.08,tanks.radius],[.18,tanks.radius],[.21,1.58],[.21,1.48]]);
    spin(shell,[[.21,1.49],[3.96,1.49]]);
    spin(steel,[[3.96,1.49],[3.99,1.51],[4.04,1.51],[4.11,0]]);
    for(const h of [.26,1.49,2.74])spin(trim,[[h,1.50],[h+.055,1.50]]);
    frame.box(steel,tanks.x,wallX+tanks.recess,base+3.44,base+3.63,-d-.11,-d+.11);
  }
}

function buildCanopyFrame(roof,roofBox,box,solid,base,canopy,{steel,trim,lining}){
  const end=passengerEnd;
  const {start:slotStart,end:slotEnd,outer,inner}=passengerSlot;
  const liner=canopyDeck(roof,lining,canopy);
  const web=solid('#303a46',.55),flange=solid('#aebac4',.53);
  const lamp=solid('#efe5c9');
  // Estimated beam depths. The deeper steel at each column tapers out
  // to the thin silver lip. Only main beams bridge the daylight slot.
  function rafter(d,main){
    const atSlot=d>slotStart && d<slotEnd;
    const last=d<canopyCrest ? 3.04 : (atSlot && !main ? outer : inner);
    const depth=main ? .54 : .34;
    const width=main ? .145 : .103;
    const p=(x,h,z)=>roof.point(x,canopy-h,-d+z);
    if(main && atSlot)roofBox(steel,outer,inner,d-width,d+width,canopy-.02,canopy+.03);
    let x=-1.04,h=.19;
    for(const [next,k] of [[.15,depth],[Math.min(last,outer),depth-.06],[last,depth-.14]]){
      if(next<=x)continue;
      roof.batch.quad(web,p(x,0,0),p(next,0,0),p(next,k,0),p(x,h,0));
      roof.batch.quad(flange,p(x,h,-width),p(next,k,-width),p(next,k,width),p(x,h,width));
      for(const z of [-width,width])
        roof.batch.quad(steel,p(x,h,z),p(next,k,z),p(next,k-.045,z),p(x,h-.045,z));
      x=next;h=k;
    }
  }
  let previous=toe;
  function bay(d,lit){
    liner(previous,d);
    if(lit){
      const mid=(previous+d)/2;
      roofBox(web,1.22,1.47,mid-.11,mid+.11,canopy-.23,canopy);
      roofBox(lamp,1.26,1.43,mid-.08,mid+.08,canopy-.25,canopy-.23);
    }
    previous=d;
  }
  for(let i=1;i<12;i++){
    const d=i*2.48-1.62;
    bay(d,i>1);
    rafter(d,false);
  }
  for(const d of posts){
    if(d>posts[0]){
      bay(d-3,false);
      rafter(d-3,false);
    }
    bay(d,true);
    rafter(d,true);
    box(steel,.01,.29,d-.15,d+.15,base,canopy+canopyLift(.15,d));
  }
  bay(end,true);
  roofBox(web,-1.08,inner,end-.15,end,canopy-.22,11.89);
  // The bright edge in the pickup view sits proud of a deep shadow
  // line. Close the girder against the underside of the roof skin.
  roofBox(web,-1.08,-.91,toe,end,canopy-.22,11.81);
  roofBox(flange,-1.12,-.86,toe,end,canopy-.26,canopy-.22);
  roofBox(trim,-1.17,-1.07,toe,end,canopy-.08,11.81);
}

function arcadeTransition(ground,frame,deck,pavement){
  // Join the registration arcade to the plaza and the pickup approach.
  // Ease the exposed 53 mm slab edge at both ends of the long ramp.
  const lip=(x,d,h)=>frame.point(x,deck+h,-d);
  const [[x0,d0],[x1,d1]]=apron.slice(1,3);
  const approach=x=>lip(x,d0+(x-x0)*(d1-d0)/(x1-x0),.05);
  const foot=lip(-2.15,-1.4,-.008);
  const corner=lip(-.82,-1.4,.045);
  ground.quad(pavement,foot,corner,lip(-.82,22,.045),lip(-2.15,22,-.008));
  ground.quad(pavement,lip(-2.15,22,-.008),lip(-.82,22,.045),
    approach(-.82),approach(-2.15));
  ground.quad(pavement,foot,corner,lip(-.82,-2.85,0),lip(-2.15,-2.85,0));
}

export function buildPassengerWalk(ground,frame,local,point,parent,solid,probe,deck,start,{asphalt,parking,pavement},arcade){
  const end=passengerEnd,base=deck+.05,canopy=11.56;
  const steel=solid('#77899e'),soffit=solid('#627489'),joint=solid('#586575'),trim=solid('#b9c2d0');
  soffit.emissive.set('#252e39');
  const sign=solid('#374250'),slabs=solid('#78869a'),paint=solid('#dadad5');
  // Six aluminum courses to the coping. In the curb panorama the
  // solid wing and the exposed glass above it are nearly equal in height.
  const course=.81, sill=base+6*course+.22;
  const windows=pickupRibbon(probe,solid,frame,canopy,sill);
  const slot=probe.apply(solid('#132124',.26),{strength:.52,blur:.18,normalWeight:.19});
  const floor=(mat,ring,h)=>ground.floor(mat,ring.map(([x,d])=>point(x,d)),h);
  const box=(mat,x1,x2,d1,d2,y1,y2)=>frame.box(mat,x1,x2,y1,y2,-d2,-d1);
  // Mipmapped grain and patch-to-patch changes keep the scored pavement
  // readable at walking height and filter out at the end of the colonnade.
  const size=128,pixels=new Uint8Array(size*size*4);
  let seed=2711;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const v=220+Math.sin(x*.12+Math.sin(y*.09))*2+((seed>>>24)/255-.5)*23;
    pixels.set([v,v,v,255],4*(y*size+x));
  }
  const grain=new THREE.DataTexture(pixels,size,size);
  grain.colorSpace=THREE.SRGBColorSpace;grain.wrapS=grain.wrapT=THREE.RepeatWrapping;
  grain.repeat.setScalar(.61);grain.generateMipmaps=true;grain.minFilter=THREE.LinearMipmapLinearFilter;
  grain.magFilter=THREE.LinearFilter;grain.anisotropy=4;grain.needsUpdate=true;
  slabs.map=grain;slabs.userData.groundTiling=true;
  const yard=slabs.clone();
  yard.color.set('#bcbfc1');
  // The sill recess and the end of the pickup roof shade the truck pad.
  // Keep the local projection on the yard material off the public ramps.
  yard.onBeforeCompile=shader=>{
    shader.uniforms.yardFrame={value:new THREE.Vector4(...frame.origin,frame.tx,frame.tz)};
    shader.vertexShader='uniform vec4 yardFrame; varying vec2 yardUV;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',`
        #include <begin_vertex>
        vec2 offsetXZ=position.xz-yardFrame.xy;
        yardUV=vec2(dot(offsetXZ,yardFrame.zw),dot(offsetXZ,vec2(yardFrame.w,-yardFrame.z)));
      `);
    shader.fragmentShader='varying vec2 yardUV;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
        float side=smoothstep(6.,9.6,yardUV.x);
        float canopy=(1.-smoothstep(117.5,120.8,yardUV.y))*smoothstep(-2.,1.,yardUV.x);
        float wheel=abs(abs(mod(157.5-yardUV.y+4.,8.)-4.)-1.);
        float tracks=(1.-smoothstep(.05,.56,wheel))*smoothstep(-2.,4.,yardUV.x);
        outgoingLight*=1.-.42*side-.25*canopy-.10*tracks;
        #include <opaque_fragment>`);
  };
  canopyShade(slabs,frame,canopy,sill,start);
  // Use the same concrete and projected shade on both sides of the
  // registration / pickup joint. Keep the original threshold grades.
  ground.floor(slabs,arcade,deck+.045);
  floor(slabs,apron,base);
  arcadeTransition(ground,frame,deck,pavement);
  const tactile=warningTile(solid);
  const ramp=curbCut(ground,frame,point,slabs,tactile,curb,1,deck);
  const northRamp=curbCut(ground,frame,point,slabs,tactile,curb,1,deck,...northCrossing);
  floor(slabs,[...walk.slice(0,-1),...northRamp.toReversed(),...ramp.toReversed()],base);
  // The one-way drive continues past the terminal to its turning apron.
  // Follow the inside of the bend in the aerial. The radius and the
  // fall to the lower yard are estimated within the old apron perimeter.
  const turn=new THREE.QuadraticBezierCurve(
    new THREE.Vector2(curb,156),new THREE.Vector2(-5.6,164.2),new THREE.Vector2(-9.5,167)
  ).getPoints(12).map(p=>p.toArray());
  // Split one segment at the end wall, preserving the original curve.
  const j=turn.findIndex(([,d])=>d>serviceEnd);
  const [x0,d0]=turn[j-1],[x1,d1]=turn[j];
  const padTurn=turn.toSpliced(j,0,[x0+(x1-x0)*(serviceEnd-d0)/(d1-d0),serviceEnd]);
  const bendEnd=pickupTurn(frame,deck,asphalt,parking,slabs,paint,trim,joint);
  // Split the drive at the start of the descent. The old level
  // pavement left a vertical face against the sloping service yard.
  const driveEdgeX=d=>-15.45+1.65*(d-152)/7.6;
  serviceDivider(frame,solid,deck,yard,joint,driveEdgeX);
  const drive=[[-15.45,39],[-14.6,39],[curb,bendEnd],turn[0],[driveEdgeX(156),156],[-15.45,152]];
  // Cut the loading gutter out of the asphalt so its low point
  // remains visible. Retain the original stations for the turn.
  floor(asphalt,[...drive.slice(0,3),[curb,120],[curb-.55,120],
    [curb-.55,156],...drive.slice(3)],deck+.004);
  const grade=d=>THREE.MathUtils.lerp(loadingGrade,.054,THREE.MathUtils.clamp((d-156)/11,0,1));
  const atGrade=([x,d],h=0)=>frame.point(x,grade(d)+h,-d);
  const driveEdge=[[-17.3,168.1],[-17.3,167],[-17.3,162.4],[-13.8,159.6],drive[4],drive[5]];
  const fall=(x,z)=>grade((x-frame.origin[0])*frame.tz-(z-frame.origin[1])*frame.tx);
  const paving=ring=>frame.batch.floor(asphalt,ring.map(([x,d])=>point(x,d)),fall);
  // Cut the channel out of the asphalt on the same transverse
  // stations as the concrete. Widen the cuts as the drive turns.
  const panOffset=([x,d],offset)=>[x+offset*(1+.42*(d-156)/11),d];
  paving([...padTurn.map(q=>panOffset(q,-.55)),...driveEdge.slice(1,-1)]);
  // Keep the last loading door level all the way to its jamb. The
  // truck pad stays high beside the wall, while the outer edge fans
  // down with the turn. Both meet the yard on the same line at 167.
  const apronPoint=(x,d,y)=>frame.point(x,y,-d);
  let lastRow;
  for(const [x,d] of padTurn){
    const high=loadingGrade+(grade(167)-loadingGrade)*Math.max(0,(d-serviceEnd)/(167-serviceEnd));
    const row=[atGrade([x,d]),apronPoint(1.66,d,high),apronPoint(serviceFace,d,high)];
    if(lastRow){
      for(let j=0;j<2;j++){
        const mat=d<=serviceEnd ? yard : asphalt;
        frame.batch.quad(mat,lastRow[j],lastRow[j+1],row[j+1],row[j]);
      }
      if(d>serviceEnd){
        frame.batch.quad(joint,lastRow[2],row[2],apronPoint(serviceFace,d,.045),
          [lastRow[2][0],.045,lastRow[2][2]]);
      }
    }
    lastRow=row;
  }
  paving([driveEdge[1],driveEdge[0],[serviceFace,168.1],[serviceFace,167]]);
  for(const [a,b] of [[drive[2],drive[3]],[drive[5],drive[0]],...driveEdge.slice(1).map((q,i)=>[driveEdge[i],q])]){
    frame.batch.quad(joint,atGrade(a),atGrade(b),frame.point(b[0],-2.24,-b[1]),frame.point(a[0],-2.24,-a[1]));
  }
  // Sweep the raised edges through the grade change. The apron
  // and lane meet underneath, so the curved curb needs no skirt.
  const yellow=solid('#e3b853');
  {
    const path=driveEdge;
    let last;
    for(let i=0;i<path.length;i++){
      const [x,d]=path[i],a=path[Math.max(0,i-1)],b=path[Math.min(path.length-1,i+1)];
      const dx=b[0]-a[0],dd=b[1]-a[1],len=Math.hypot(dx,dd);
      const row=[[-.09,0],[-.07,.11],[.07,.11],[.09,0]].map(([w,h])=>
        atGrade([x+w*dd/len,d-w*dx/len],h));
      if(last)for(let j=1;j<row.length;j++){
        frame.batch.quad(trim,last[j-1],row[j-1],row[j],last[j]);
      }
      last=row;
    }
  }
  // The concrete truck apron in the aerial opens onto the drive.
  // Grade the outer row down into a shallow concrete valley. Hold
  // the inner slab level at the doors and tie back into the turn.
  // All of this is beyond the last station of the passenger walk.
  const breakX=1.66;
  // Lower the drive lip before the first bay. Ease the valley back
  // to the grade of the turn, leaving the last door clear as well.
  const throat=121.5;
  const drop=d=>.054*THREE.MathUtils.clamp(Math.min((d-120)/(throat-120),(156-d)/4),0,1);
  const pad=(x,d,h=0)=>{
    const lip=THREE.MathUtils.lerp(base,loadingGrade,Math.min(1,(d-end)/(120-end)));
    const slope=Math.max(0,(breakX-x)/(breakX-curb));
    return apronPoint(x,d,lip-slope*drop(d)+h);
  };
  const strips=[curb,breakX,5.48,serviceFace];
  const pours=[end,120,throat,124,128,132,136,140,144,148,152,156];
  for(let i=1;i<pours.length;i++){
    const a=pours[i-1],d=pours[i];
    for(let j=1;j<strips.length;j++){
      const l=strips[j-1],r=strips[j];
      frame.batch.quad(yard,pad(l,a),pad(r,a),pad(r,d),pad(l,d));
      frame.batch.quad(joint,pad(l,d-.025,.004),pad(r,d-.025,.004),pad(r,d,.004),pad(l,d,.004));
    }
  }
  for(const x of [breakX,5.48])box(joint,x,x+.025,120,serviceEnd,loadingGrade,loadingGrade+.004);
  box(joint,curb,serviceFace,end-.026,end,deck,base+.002);
  // Keep the concrete pan continuous from the garden bend to the
  // loading wing. Drop only the curb at each crossing. The 45 cm flares
  // use the same end points and heights as the walkable ramp triangles.
  const gutter=yard.clone();
  gutter.color.set('#929da9');
  // A single sloping pan runs between the pickup ramp and the
  // north crossing. Round its low point into the upright curb face.
  // The curbside view shows a broad concrete strip beyond the white
  // edge. Taper it back to the existing section before both crossings.
  const laneStart=ramp.at(-1)[1],laneEnd=112;
  const panWidth=d=>.52+.86*THREE.MathUtils.clamp(Math.min(d-laneStart,laneEnd-d)/2.5,0,1);
  const finishes=[trim,trim,joint,gutter,gutter,joint,joint];
  const row=(d,t)=>{
    const p=(x,h)=>apronPoint(curb+x,d,deck+.004+t*h);
    // At the tangent the new crease starts on the flat turn pan.
    const low=d===bendEnd ? .007+.009*(.19-.12)/(.49-.12) : .005;
    return [p(.09*t,.046),p(-.084*t,.046),p(-.12*t,.023),
      p(-.12*t,.007),p(-.19,low),p(.03-panWidth(d),.016),p(-panWidth(d),.006),p(-panWidth(d),0)];
  };
  const pour=gutter.clone();
  pour.color.set('#a7aeb6');
  const seam=gutter.clone();
  seam.color.set('#606870');
  let previous=row(bendEnd,1);
  function continuePan(d,t,striped=false,finish=gutter){
    const next=row(d,t);
    // Walk the bevel and pan down to the asphalt. Vertical joints have no tread.
    finishes.forEach((mat,i)=>{
      const surface=i===2 || i===6 ? frame.batch : ground;
      if(striped && i===4){
        // Cut the paint into the sloping pan. Control both the rendered
        // strip and the walk surface with the same cross sections.
        const divide=row=>{
          const a=row[i], b=row[i+1];
          const width=Math.hypot(b[0]-a[0],b[2]-a[2]);
          const at=s=>a.map((v,j)=>THREE.MathUtils.lerp(v,b[j],s/width));
          return [a,at(.05),at(.20),b];
        };
        const l=divide(previous),r=divide(next);
        for(let k=0;k<3;k++)ground.quad(k===1?paint:finish,l[k],r[k],r[k+1],l[k+1]);
      }else surface.quad(mat,previous[i],next[i],next[i+1],previous[i+1]);
    });
    previous=next;
  }
  continuePan(bendEnd+.60,1);
  for(const [a,b,c,d] of [ramp,northRamp]){
    continuePan(a[1],1);
    continuePan(b[1],0);
    // Close the vertical joint at the edge of each ramp triangle.
    for(const [outer,inner] of [[a,b],[d,c]]){
      frame.batch.triangle(joint,apronPoint(curb,outer[1],base),apronPoint(curb,outer[1],deck+.004),
        apronPoint(curb,inner[1],deck+.004));
    }
    // Leave the asphalt exposed between flares, flush with the ramp.
    previous=row(c[1],0);
    continuePan(d[1],1);
    if(d[1]===laneStart){
      // Broad concrete pours between the two tapers. Share the
      // pan vertices with the walkable ground, even at the saw cuts.
      const start=laneStart+2.5,stop=laneEnd-2.5;
      const count=Math.round((stop-start)/3.6);
      continuePan(start,1,true);
      for(let i=1;i<=count;i++){
        const station=THREE.MathUtils.lerp(start,stop,i/count);
        continuePan(station-.026,1,true,i%3===1?gutter:pour);
        continuePan(station,1,true,seam);
      }
      continuePan(laneEnd,1,true);
    }
  }
  // Sweep the same cross section into the taller service curb. Two
  // extra faces close its back as the yard falls away from the lip.
  const section=[[.11,.004],[.11,.098],[.084,.132],[-.092,.132],
    [-.118,.103],[-.14,.017],[-.21,.008],[-.49,.010],[-.55,.009],[-.55,.004]];
  const loading=[joint,trim,yellow,yellow,yellow,gutter,gutter,joint,joint];
  previous=[apronPoint(curb+.09,end,deck+.004),previous[0],...previous];
  // Collapse the three raised faces to a single edge at each end
  // of the flush truck crossing. Keep the joint at the asphalt seam.
  function joinCurb(next,flush=false){
    loading.forEach((m,i)=>{
      if(previous[i]===previous[i+1]){
        if(next[i]!==next[i+1])frame.batch.triangle(m,previous[i],next[i],next[i+1]);
      }else if(next[i]===next[i+1]){
        frame.batch.triangle(m,previous[i],next[i],previous[i+1]);
      }else{
        frame.batch.quad(flush&&i<7?gutter:m,previous[i],next[i],next[i+1],previous[i+1]);
      }
    });
    previous=next;
  }
  joinCurb(section.map(([offset,h])=>atGrade([curb+offset,120],h-.004)));
  // Match the concrete pour stations on both sides of the channel.
  // At the bend the channel tapers to zero before the yellow curb
  // resumes on the descending drive, beyond the fifth door.
  for(const d of pours.slice(2)){
    const lip=pad(curb,d),t=drop(d)/.054;
    const pan=(dx,h)=>atGrade([curb-dx,d],h*t);
    joinCurb([lip,lip,lip,lip,pan(.09,-.062),pan(.14,-.062),
      pan(.21,-.052),pan(.49,.006),pan(.55,.005),pan(.55,0)],d!==throat);
  }
  for(const q of padTurn.slice(1)){
    const d=q[1],rise=THREE.MathUtils.clamp(Math.min(d-160,167-d)/1.35,0,1);
    if(rise>0){
      joinCurb(section.map(([offset,h])=>atGrade(panOffset(q,offset),rise*(h-.004))));
    }else{
      const lip=atGrade(q);
      joinCurb([lip,lip,lip,lip,...section.slice(4).map(([offset])=>atGrade(panOffset(q,offset)))],d<=160);
    }
  }
  for(const [a,b] of [[bendEnd,ramp[0][1]],[ramp.at(-1)[1],northRamp[0][1]]])
    box(tactile,curb+.10,curb+.80,a+.3,b-.3,base,base+.009);
  box(paint,-10.75,-10.645,laneStart,laneEnd,deck+.005,deck+.009);
  for(let d=48;d<110;d+=6.1)box(paint,-5.42,-5.33,d,d+2.1,deck+.005,deck+.009);
  // The short markings occupy the middle of the outer lane in the
  // pickup aerial. Leave space for the paired arrows and crossing.
  for(let d=60;d<110;d+=6.1)box(paint,-12.86,-12.75,d,d+2.1,deck+.005,deck+.009);
  // Far crossing and taper visible at the canopy break in the aerial.
  // Stop at the asphalt joint. A higher paint box over the gutter
  // left a broken white edge where the pan rose through it.
  box(paint,-15.28,curb-.52,112,112.34,deck+.005,deck+.009);
  for(let x=-15.05;x<curb-.42;x+=.92)box(paint,x,x+.42,...northCrossing,deck+.005,deck+.009);
  for(let d=119;d<150;d+=6.1)box(paint,-5.42,-5.33,d,d+2.1,deck+.005,deck+.009);
  // Two through lanes survive the painted merge. The striped
  // shoulder follows the inside curve in the 2023 aerial.
  const taper=local(-13.7,119,-10.65,136);
  taper.box(paint,0,taper.length,deck+.005,deck+.009,-.05,.05);
  box(paint,-10.69,-10.60,136,155,deck+.005,deck+.009);
  // Follow the inside of the turn with a narrowing hatched
  // shoulder. Each stripe lies on the same plane as the lane.
  const stripe=(a,b,width)=>{
    const dx=b[0]-a[0],dd=b[1]-a[1],w=width/(2*Math.hypot(dx,dd));
    const side=([x,d],s)=>atGrade([x+s*dd*w,d-s*dx*w],.013);
    frame.batch.quad(paint,side(a,1),side(b,1),side(b,-1),side(a,-1));
  };
  const edge=turn.map(([x,d],i)=>[x-.65-1.06*Math.sin(Math.PI*i/(turn.length-1)),d]);
  for(let i=1;i<turn.length;i++){
    stripe(edge[i-1],edge[i],.13);
    if(i>1 && i<turn.length-2){
      const [x,d]=turn[i];
      stripe([x-.59,d],[edge[i][0]-.17,d+.38],.14);
    }
  }
  stripe([-10.645,155],[-10.645,156],.11);
  const bend=new THREE.QuadraticBezierCurve(new THREE.Vector2(-10.645,156),
    new THREE.Vector2(-10.645,160.5),new THREE.Vector2(-15.5,161.7)).getPoints(10);
  for(let i=1;i<bend.length;i++)stripe(bend[i-1].toArray(),bend[i].toArray(),.11);
  // The merge arrow follows the service lane toward the island nose.
  const merge=local(-8.75,139,-9.92,144);
  merge.box(paint,0,3.55,deck+.006,deck+.014,-.15,.15);
  frame.batch.triangle(paint,merge.point(3.28,deck+.014,-.68),
    merge.point(3.28,deck+.014,.68),merge.point(merge.length,deck+.014,0));
  // Two ranks of long arrows in the pickup panorama and aerial.
  // Inset the shoulders where the stem meets the swept arrowhead.
  for(const d of [53.4,92.4])for(const x of [-4.03,-8.02]){
    const arrow=local(x,d,x,d+1);
    const p=(s,w)=>arrow.point(s,deck+.012,w);
    frame.batch.quad(paint,p(0,-.116),p(0,.116),p(2.17,.116),p(2.17,-.116));
    for(const side of [-1,1]){
      frame.batch.triangle(paint,p(1.74,.55*side),p(2.17,.116*side),p(3.58,0));
    }
    frame.batch.triangle(paint,p(2.17,-.116),p(2.17,.116),p(3.58,0));
  }
  for(let d=start;d<end;d+=1.82)box(joint,curb+.92,pickupEdge(d),d,d+.012,base,base+.004);
  for(let x=curb+2.25;x<wallX;x+=2.25)box(joint,x,x+.012,start,end,base,base+.004);

  // The Public Works view across the steps shows a continuous high
  // soffit. Only the window bank has an open strip between roof and wall.
  const {start:slotStart,end:slotEnd,outer,inner}=passengerSlot;
  const roof=pitchedCanopy(frame);
  const roofBox=(mat,a,b,near,far,lo,hi)=>canopyPanels(a,b,near,far,
    (x0,x1,d0,d1)=>roof.box(mat,x0,x1,lo,hi,-d1,-d0));
  const lining=canopyLining(frame.batch,solid);
  buildCanopyFrame(roof,roofBox,box,solid,base,canopy,{steel,trim,lining});
  // Deep channel along the slot and a bright folded edge at the drive.
  roofBox(joint,outer-.12,outer,slotStart,slotEnd,canopy-.31,12.07);
  roofBox(trim,outer-.24,outer+.045,slotStart,slotEnd,canopy-.35,canopy-.31);
  roofBox(steel,inner,inner+.12,start,end,11.59,11.87);
  // Fold the roof skin down to meet the recessed glazing on the
  // inboard edge of the daylight slot.
  roofBox(joint,inner+.12,inner+.46,slotStart,slotEnd,11.52,12.10);
  roofBox(trim,inner-.04,inner+.46,slotStart,slotEnd,12.08,12.14);
  for(const d of [slotStart,slotEnd])roofBox(joint,outer,inner,d-.06,d+.06,canopy,12.09);
  for(const d of bollards)box(steel,curb+.14,curb+.36,d-.11,d+.11,base,base+.94);
  // From the glass return to the far pickup bay, station d increases
  // northward. Recesses go into the terminal, clear of the covered walk.
  const face=local(wallX,end,wallX,canopyCrest);
  const recessed=local(inner,end,inner,canopyCrest);
  const u=d=>end-d;
  const cladding=passengerMetal(solid,base,canopy,true);
  canopyShade(cladding,frame,canopy,sill,start);
  const head=base+3.34;
  // Positions and recess depths estimated from the columns in the
  // curbside view. The widest pair sits opposite the waiting court.
  // Leave the fluted corner uninterrupted below the two louvers,
  // grouping the closed pairs near the step in the low wing.
  const openings=[[37.36,39.68,.32,slot],[40.12,41.86,.36,steel],[44.4,49.8,.94,cladding]];
  function skin(near,far,lo,hi,inset=0){
    face.box(cladding,u(far),u(near),lo,hi,-.14-inset,-inset);
    for(let d=30;d<far;d+=5.4){
      if(d<=near)continue;
      // Standing seams catch side light across the projecting wing.
      // The channel stops where the window interrupts the sheet.
      const x=u(d);
      face.box(joint,x-.043,x+.043,lo,hi,-.01-inset,.024-inset);
      face.box(trim,x-.018,x+.018,lo,hi,.024-inset,.038-inset);
    }
  }
  // Carry the tall fluted wall all the way back to the glass return.
  // A full-height folded edge closes it against the pitched soffit.
  const setback=inner-wallX;
  roofBox(joint,inner-.09,inner,canopyCrest,slotStart,canopy-.45,canopy+.02);
  skin(canopyCrest,slotStart,sill,canopy,setback);
  skin(canopyCrest,wingStart,head,sill,setback);
  skin(wingStart,slotEnd,head,sill-.22);
  // Return the low wing to the tall wall and fold the cap over the corner.
  box(cladding,wallX,inner,wingStart,wingStart+.09,deck,sill-.22);
  const cap=u(slotEnd),endCap=u(wingStart);
  // Return a folded parapet around the entire projecting wing. The
  // drip stands proud of the wall, the sloping back meets the glass shoe.
  const profile=[[-.22,0],[-.19,.05],[-.135,.05],[-.105,.165],[.03,.165],
    [.095,.105],[.16,-setback+.09],[.225,-setback+.09],[.225,-setback-.04]];
  const folds=[steel,joint,joint,trim,trim,steel,sign,joint];
  const rim=(x,[h,z])=>face.point(x,sill+h,z);
  for(let i=0;i<folds.length;i++){
    const a=profile[i],b=profile[i+1];
    face.batch.quad(folds[i],rim(cap,a),rim(endCap,a),rim(endCap,b),rim(cap,b));
  }
  // Close the underside behind the wall skin, including the open
  // strip above the recessed service doors.
  face.batch.quad(joint,rim(cap,[-.22,-.14]),rim(endCap,[-.22,-.14]),
    rim(endCap,[-.22,-setback]),rim(cap,[-.22,-setback]));
  for(const x of [cap,endCap]){
    const root=rim(x,[-.22,-setback]);
    for(let i=0;i<folds.length;i++)
      face.batch.triangle(steel,root,rim(x,profile[i]),rim(x,profile[i+1]));
  }
  // The upper ribbon and the wall behind the tanks share the rear plane.
  const {recess}=tanks;
  skin(slotEnd,end,deck,canopy,recess);
  box(cladding,wallX,inner,slotEnd-.08,slotEnd,deck,sill-.22);
  box(slabs,wallX,wallX+recess,slotEnd,end,deck,base);
  buildCisterns(frame,solid,base,{joint,trim,steel});
  let last=canopyCrest;
  for(const [near,far,depth,leaf] of openings){
    const entry=near<wingStart?recessed:face;
    if(last<wingStart)skin(last,Math.min(wingStart,near),deck,head,setback);
    if(near>wingStart)skin(Math.max(last,wingStart),near,deck,head);
    last=far;
    const a=u(far),b=u(near);
    entry.box(joint,a,b,base,head,-depth-.12,-depth);
    entry.box(steel,a,b,deck,base,-depth,0);
    for(const x of [a,b-.13])entry.box(cladding,x,x+.13,base,head,-depth,.026);
    entry.box(joint,a,b,head-.28,head,-depth,.07);
    // Only the service leaves project a hood into the colonnade.
    // Keep the glass pair flush with the adjacent wall.
    if(leaf!==slot){
      entry.box(trim,a-.20,b+.20,head-.14,head+.10,-.05,.54);
      entry.panel(steel,a-.20,b+.20,head-.14,head-.095,.546);
    }
    if(depth>.5){
      entry.box(sign,a+.12,b-.12,head-.31,head-.27,-depth,.06);
      entry.box(steel,a+.12,b-.12,head-.27,head-.16,-.02,.15);
    }
    const pitch=(b-a-.32)/2;
    for(const x of [a+.16,a+.16+pitch]){
      entry.panel(leaf,x,x+pitch-.034,base+.08,head-.32,-depth+.03);
      entry.panel(trim,x,x+pitch-.034,base+.08,base+.23,-depth+.044);
      if(leaf===cladding){
        entry.box(sign,x+.17,x+pitch-.20,base+1.33,base+1.98,-depth+.03,-depth+.09);
        entry.panel(slot,x+.20,x+pitch-.23,base+1.38,base+1.93,-depth+.096);
      }
    }
  }
  // The pickup photograph shows a continuous fluted wall above and
  // below the punched windows. Fit the cutouts between rolled courses.
  // The folded liner, pane setback and opening lengths are estimates.
  const bottom=base+3*course,top=bottom+course;
  const lights=[[56.4,62.6],[66.9,73.3],[78.3,84.65],[88.6,94.55]];
  // Shallow punched lights reflect the planting across the drive.
  // Set their frames down inside the returns, away from direct sky.
  const lightGlass=probe.apply(solid('#535446',.24),{strength:.75,blur:.13,normalWeight:.42});
  const liner=solid('#404951',.55);
  // The ribbed sheets turn on the jambs. The shadow behind the bright
  // edge continues around the sill and across the top of each opening.
  skin(last,slotEnd,deck,bottom);
  skin(last,slotEnd,top,head);
  for(const [near,far] of lights){
    const a=u(far),b=u(near),depth=.32;
    skin(last,near,bottom,top);
    last=far;
    const lo=bottom+.067,hi=top-.065;
    face.box(cladding,a,b,bottom,lo,-depth,0);
    face.box(cladding,a,b,hi,top,-depth,0);
    face.box(liner,a,b,lo,lo+.045,-depth-.04,-.018);
    face.box(sign,a,b,hi-.058,hi,-depth-.04,.008);
    for(const x of [a,b-.082])face.box(liner,x,x+.082,lo,hi,-depth-.04,.012);
    face.panel(lightGlass,a+.08,b-.08,lo+.04,hi-.05,-depth);
    const sillEdge=(x,z,h)=>face.point(x,lo+h,z);
    face.batch.quad(steel,sillEdge(a,.048,0),sillEdge(b,.048,0),
      sillEdge(b,-depth+.035,.044),sillEdge(a,-depth+.035,.044));
    face.box(trim,a-.02,b+.02,lo-.035,lo,0,.048);
    for(let i=1;i<4;i++){
      const x=a+(b-a)*i/4;
      face.box(joint,x-.016,x+.016,lo+.045,hi-.058,-depth-.01,-depth+.035);
    }
  }
  skin(last,slotEnd,bottom,top);
  // High strip above the last cistern in the Public Works view.
  recessed.box(sign,u(114),u(109.8),7.10,7.98,0,.06);
  recessed.panel(slot,u(113.91),u(109.89),7.18,7.90,.065);
  recessed.box(steel,u(111.94),u(111.86),7.16,7.92,.06,.115);
  // Louver banks above the service entries and at the far end.
  for(const [d,y] of [[34,5.56],[34,9.12],[97,8.65],[103,8.65],[109,8.65]]){
    const x=u(d),w=recessed;
    w.box(trim,x-1.13,x+1.13,y,y+.61,0,.05);
    w.panel(sign,x-1.08,x+1.08,y+.05,y+.56,.054);
    for(let k=1;k<6;k++)w.panel(steel,x-1.08,x+1.08,y+k*.09,y+k*.09+.027,.062);
  }

  // The whole window bank is recessed behind the fluted aluminum.
  // Fold the jambs back to the ends of the glass.
  const left=u(slotEnd),right=u(slotStart);
  face.box(sign,left,right,canopy-.37,canopy,-setback-.14,-setback+.22);
  face.box(steel,left,right,canopy-.40,canopy-.35,-setback+.08,-setback+.32);
  for(const x of [left,right])face.box(trim,x-.07,x+.07,sill,canopy,-setback-.14,-setback+.12);
  // Narrow butt joints and a single horizontal pressure cap in the
  // Public Works photograph. Slight pane rotations break up reflected
  // edges at the joints without moving the frame or the floor below.
  const panes=Math.round((right-left)/1.27),pitch=(right-left)/panes;
  // The long silver rail borders the reflected roof, with a much
  // shallower upper light under the header. Keep the glass behind it.
  const transom=canopy-2.26;
  for(let i=0;i<panes;i++){
    const a=left+pitch*i,b=a+pitch,tilt=.009*Math.sin(13.17*i);
    const point=(x,y)=>face.point(x,y,-setback+(x===a?-tilt:tilt));
    face.batch.quad(windows,point(a,sill+.20),point(b,sill+.20),point(b,canopy-.37),point(a,canopy-.37));
    if(i)face.box(sign,a-.021,a+.021,sill+.22,canopy-.37,-setback-.03,-setback+.054);
  }
  // The deep horizontal rail lines up with the short folded returns
  // between groups of glazing panels in the curbside photograph.
  face.box(sign,left,right,transom-.054,transom+.054,-setback-.02,-setback+.124);
  for(const x of [left,right-.09])face.box(cladding,x,x+.09,sill+.20,canopy-.32,-setback+.12,-setback+.29);
  face.box(trim,left,right,transom-.016,transom+.025,-setback+.12,-setback+.15);
  for(let i=0;i<posts.length;i+=2){
    const d=posts[i],w=local(-.01,d+.18,-.01,d-.18);
    w.box(sign,-.02,.38,deck+1.98,deck+2.29,0,.045);
    facadeLettering(parent,w,String(3+i/2),.18,deck+2.135,.053,.27,.24,'#f3f4f5','Arial');
  }
  const marker=local(-.01,76.8+.21,-.01,76.8-.21);
  marker.box(sign,-.08,.50,deck+2.40,deck+2.96,0,.046);
  for(const [line,y] of [['Pick-up',2.81],['Drop-off',2.54]])
    facadeLettering(parent,marker,line,.21,deck+y,.052,.54,.22,'#eff1f3','Arial');
  for(const d of [95.4,114.2]){
    const a=u(d+1.18),b=u(d);
    recessed.box(steel,a,b,base,base+2.27,.025,.058);
    recessed.panel(soffit,a+.055,b-.055,base+.025,base+2.21,.064);
    recessed.box(trim,b-.19,b-.15,base+.88,base+1.12,.068,.103);
  }
  return {tactile,slabs,lining};
}
