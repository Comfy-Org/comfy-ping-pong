// OSM covered sidewalk 1217947939, terminal footprint 262476981 and the
// April 2022 Street View at the passenger pickup (joR_Yvbv9fABakBXpQiwZw).
// The footprint follows the outer columns. The wall setback, canopy height,
// post spacing and cladding modules are estimates from the curbside view.
import * as THREE from 'three';
import {allowFootprint} from './WalkableFootprint.js';
import {facadeLettering} from './FacadeLettering.js';

const curb=-2.15,wallX=6.9;
export const passengerEnd=117.55;
// Fit the long daylight strip in the aerial to the existing glazing line.
// Both roof skins, the soffit and the window bank share the same breaks.
export const passengerSlot={outer:3.85,inner:wallX,start:62.5,end:95};
const posts=Array.from({length:15},(_,i)=>28.8+6*i);
const northCrossing=[114,117.1];
const bollards=Array.from({length:49},(_,i)=>29.55+1.78*i)
  .filter(d=>(d<43 || d>46.3) && d<northCrossing[0]);
const zone={id:'pier-27-passenger-walk',name:'Pier 27 · Passenger pick-up and drop-off'};
const apron=[[-8.6,22],[-6.5,22],[1.3,27.9],[1.3,29.9],[curb,30.6],[-4.6,27.2],[-8.6,24.5]];
const walk=[[curb,27.6],[3.05,27.6],[3.05,29.26],[wallX,29.26],[wallX,passengerEnd],[curb,passengerEnd]];
export function passengerZone(x,d){
  return x>=curb && x<=(d<29.26?3.05:wallX) && d>=27.6 && d<=passengerEnd ? zone : null;
}
export function allowPassengerWalk(extend,point,obstacle){
  for(const ring of [apron,walk])allowFootprint(ring.map(([x,d])=>point(x,d)),extend,.18,.31);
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
export function passengerMetal(solid,base,top){
  const height=2048, pixels=new Uint8Array(4*height);
  for(let i=0;i<height;i++){
    const y=(i+.5)/height*(top-base), t=y%.81;
    const rib=t<.56?Math.cos(t/.07*Math.PI*2):0;
    const shade=1-.36*Math.exp(-y*5)-.45*Math.exp((y+base-top)*.74);
    const v=Math.round((t<.016?130:218+27*rib)*shade);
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

// Soft falloff under the overhang, with daylight returning through the
// open strip and at the last column. Use the same projection on both
// surfaces so the light continues across the wall and walk without a seam.
function canopyShade(mat,frame){
  mat.onBeforeCompile=shader=>{
    const {outer,start,end}=passengerSlot;
    shader.uniforms.pickupFrame={value:new THREE.Vector4(...frame.origin,frame.tx,frame.tz)};
    shader.uniforms.pickupSlot={value:new THREE.Vector4(outer,start,end,passengerEnd)};
    shader.vertexShader='uniform vec4 pickupFrame; varying vec2 pickup;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',`
        #include <begin_vertex>
        vec2 delta=position.xz-pickupFrame.xy;
        pickup=vec2(dot(delta,pickupFrame.zw),dot(delta,vec2(pickupFrame.w,-pickupFrame.z)));
      `);
    shader.fragmentShader='uniform vec4 pickupSlot; varying vec2 pickup;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
        float openEnd=smoothstep(pickupSlot.w-5.,pickupSlot.w,pickup.y);
        float lightwell=smoothstep(pickupSlot.y-2.,pickupSlot.y+2.,pickup.y)
          *(1.-smoothstep(pickupSlot.z-2.,pickupSlot.z+2.,pickup.y))
          *smoothstep(pickupSlot.x-2.,pickupSlot.x+1.,pickup.x);
        float shade=smoothstep(-1.6,5.7,pickup.x)*(1.-openEnd)*(1.-.76*lightwell);
        // Light through the slot reaches the siding past the outer beam.
        float along=pickup.y-.31*(7.-pickup.x);
        float post=1.-smoothstep(.12,.24,abs(mod(along-28.8+3.,6.)-3.));
        float approach=smoothstep(23.,30.,pickup.y);
        shade*=smoothstep(-1.5,3.,pickup.y);
        outgoingLight*=mix(vec3(1.83,1.60,1.34),vec3(1.),approach);
        outgoingLight*=mix(vec3(1.),vec3(.42,.49,.61),shade);
        outgoingLight*=1.+lightwell*(.26-.64*post);
        #include <opaque_fragment>
      `);
  };
}

// The plaza probe has sky where the pickup roof should be. Intersect the
// reflected sightline with the underside of the roof in terminal coordinates.
// This moves the shadow across the glass as the viewer approaches the wall
// and leaves sky visible through the long opening above the window bank.
function pickupRibbon(probe,solid,frame,canopy){
  const glass=probe.apply(solid('#103f58',.26),{strength:.51,blur:.24,normalWeight:.46});
  const reflectPlaza=glass.onBeforeCompile;
  glass.customProgramCacheKey=()=>'pier27-pickup-glass';
  glass.onBeforeCompile=shader=>{
    reflectPlaza(shader);
    const {outer,start,end}=passengerSlot;
    shader.uniforms.pickupAxis={value:new THREE.Vector4(...frame.origin,frame.tx,frame.tz)};
    shader.uniforms.pickupRoof={value:new THREE.Vector4(outer,start,end,canopy)};
    shader.fragmentShader='uniform vec4 pickupAxis, pickupRoof;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
        vec3 bounce=reflect(eyeRay,surfaceNormal);
        float rise=pickupRoof.w-vRoomWorld.y;
        vec2 hit=vRoomWorld.xz-pickupAxis.xy+bounce.xz*rise/max(bounce.y,.001);
        float x=dot(hit,pickupAxis.zw);
        float d=dot(hit,vec2(pickupAxis.w,-pickupAxis.z));
        float gap=smoothstep(pickupRoof.y-.1,pickupRoof.y+.1,d)
          *(1.-smoothstep(pickupRoof.z-.1,pickupRoof.z+.1,d));
        float cover=smoothstep(-1.24,-.94,x)*(1.-gap*smoothstep(pickupRoof.x-.1,pickupRoof.x+.1,x));
        float web=abs(mod(d-28.8+3.,6.)-3.);
        float beam=1.-smoothstep(.10,.18,web);
        float edge=1.-smoothstep(.04,.16,abs(x-pickupRoof.x));
        vec3 steel=mix(vec3(.008,.016,.031),vec3(.14,.19,.23),max(beam,edge));
        outgoingLight=mix(outgoingLight,steel,.94*max(cover,beam)*step(-1.24,x)*step(.001,bounce.y));
        #include <opaque_fragment>
      `);
  };
  return glass;
}

// Share the wearing course on both sides of the garden tangent.
export function pickupAsphalt(road){
  const asphalt=road.clone();
  asphalt.color.set('#b4c3d9');
  return asphalt;
}

// The aerial shows a broad turn around the garden, tightening on the
// waiting-court side. Both edges meet the existing sidewalks. Radii and
// the rise from the garden drive to the crossing are photo estimates.
function pickupTurn(frame,local,point,deck,road,slabs,paint,trim,joint){
  const batch=frame.batch, start=-19.45, count=24;
  const low=deck-.15,high=deck+.004;
  const outer=[],inner=[];
  for(let i=0;i<=count;i++){
    const a=i*Math.PI/(2*count),s=Math.sin(a),c=Math.cos(a);
    outer.push([start+(curb-start)*s,40.52-14.70*c]);
    inner.push([start+4.85*s,39-4.98*c]);
  }
  const at=(p,y)=>frame.point(p[0],y,-p[1]);
  const level=i=>low+(high-low)*Math.min(1,i/8);
  const edge=(a,b)=>local(...a,...b);
  const sidewalk=slabs.clone();
  sidewalk.color.set('#c6c4bd');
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
  function sweep(points,rx,rd,side,top){
    let last;
    for(let i=0;i<=count;i++){
      const t=i*Math.PI/(2*count),nx=-rd*Math.sin(t),nd=rx*Math.cos(t);
      const scale=side/Math.hypot(nx,nd);
      const [x,d]=points[i],y=level(i);
      const offset=(r,h)=>at([x+nx*r*scale,d+nd*r*scale],h);
      // Blend the lower garden curb up to the raised passenger walk.
      const lip=side>0 ? THREE.MathUtils.lerp(deck+.018,top,Math.min(1,i/8)) : top;
      const row=[offset(-.09,lip),offset(.084,lip),offset(.12,lip-.025),
        offset(.12,y+.007),offset(.49,y+.016),offset(.52,y+.006)];
      if(last){
        const finishes=[trim,trim,joint,gutter,joint];
        const [a,b]=side>0?[last,row]:[row,last];
        finishes.forEach((mat,k)=>batch.quad(mat,a[k],b[k],b[k+1],a[k+1]));
      }
      last=row;
    }
  }
  sweep(outer,curb-start,14.70,1,deck+.052);
  sweep(inner,4.85,4.98,-1,deck+.05);
  // Align both lane dividers with the lines on the garden drive and
  // the ends of the stop approach. Width stays constant as lanes widen.
  for(const [entry,exit,stop] of [[28.77,-5.38,42.55],[31.4,-10.645,42.70]]){
    const mark=(i,offset)=>{
      const t=i/count;
      const ratio=THREE.MathUtils.lerp((entry-25.82)/8.2,(curb-exit)/12.45,t);
      const a=outer[i],b=inner[i],width=Math.hypot(b[0]-a[0],b[1]-a[1]);
      return at(a.map((v,j)=>v+(b[j]-v)*(ratio+offset/width)),level(i)+.012);
    };
    for(let i=0;i<count;i++){
      batch.quad(paint,mark(i,0),mark(i+1,0),mark(i+1,.105),mark(i,.105));
    }
    batch.quad(paint,mark(count,0),at([exit,stop],high+.012),
      at([exit-.105,stop],high+.012),mark(count,.105));
  }
  // Fill only the wedge outside the traffic lane. The covered walk,
  // accessible throat and public walking polygons keep their old grades.
  const path=[...outer,[curb,23.50],[start,23.50]];
  batch.floor(sidewalk,path.map(p=>point(...p)),deck+.036);
  // Return the raised sidewalk to the lower parking court.
  edge([start,34.02],[start,39]).panel(trim,0,4.98,.10,deck+.05);
  // The waiting court owns the straight return to the ramp.

  return outer[count][1];
}

export function buildPassengerWalk(ground,frame,local,point,parent,solid,probe,deck,start,road,arcade){
  const end=passengerEnd,base=deck+.05,canopy=11.56;
  const steel=solid('#77899e'),soffit=solid('#627489'),joint=solid('#586575'),trim=solid('#b9c2d0');
  soffit.emissive.set('#252e39');
  const sign=solid('#374250'),slabs=solid('#78869a'),paint=solid('#dadad5');
  const windows=pickupRibbon(probe,solid,frame,canopy);
  const slot=probe.apply(solid('#454c49',.26),{strength:.75,blur:.18,normalWeight:.39});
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
  yard.color.set('#a4a8a9');
  canopyShade(slabs,frame);
  // Use the same concrete and projected shade on both sides of the
  // registration / pickup joint. Keep the original threshold grades.
  ground.floor(slabs,arcade,deck+.045);
  floor(slabs,apron,base);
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
  const asphalt=pickupAsphalt(road);
  const bendEnd=pickupTurn(frame,local,point,deck,asphalt,slabs,paint,trim,joint);
  // Split the drive at the start of the descent. The old level
  // pavement left a vertical face against the sloping service yard.
  const driveEdgeX=d=>-15.45+1.65*(d-152)/7.6;
  const drive=[[-15.45,39],[-14.6,39],[curb,bendEnd],turn[0],[driveEdgeX(156),156],[-15.45,152]];
  floor(asphalt,drive,deck+.004);
  const grade=d=>deck+.004-(deck-.05)*THREE.MathUtils.clamp((d-156)/11,0,1);
  const atGrade=([x,d],h=0)=>frame.point(x,grade(d)+h,-d);
  const driveEdge=[[-17.3,168.1],[-17.3,167],[-17.3,162.4],[-13.8,159.6],drive[4],drive[5]];
  const fall=(x,z)=>grade((x-frame.origin[0])*frame.tz-(z-frame.origin[1])*frame.tx);
  const paving=ring=>frame.batch.floor(asphalt,ring.map(([x,d])=>point(x,d)),fall);
  paving([...turn,...driveEdge.slice(1,-1)]);
  paving([...turn,[9.32,167],[9.32,156]]);
  paving([driveEdge[1],driveEdge[0],[9.32,168.1],[9.32,167]]);
  for(const [a,b] of [[drive[2],drive[3]],[drive[5],drive[0]],...driveEdge.slice(1).map((q,i)=>[driveEdge[i],q])]){
    frame.batch.quad(joint,atGrade(a),atGrade(b),frame.point(b[0],-2.24,-b[1]),frame.point(a[0],-2.24,-a[1]));
  }
  // Sweep the raised edges through the grade change. The apron
  // and lane meet underneath, so the curved curb needs no skirt.
  for(const path of [turn,driveEdge]){
    let last;
    for(let i=0;i<path.length;i++){
      const [x,d]=path[i],a=path[Math.max(0,i-1)],b=path[Math.min(path.length-1,i+1)];
      const dx=b[0]-a[0],dd=b[1]-a[1],len=Math.hypot(dx,dd);
      const row=[[-.09,0],[-.07,.11],[.07,.11],[.09,0]].map(([w,h])=>
        atGrade([x+w*dd/len,d-w*dx/len],h));
      if(last)for(let j=1;j<row.length;j++)frame.batch.quad(trim,last[j-1],row[j-1],row[j],last[j]);
      last=row;
    }
  }
  // Tie the loading doors to scored concrete, flush with the end of the
  // canopy walk. The apron beyond the last post remains outside navigation.
  const apronPoint=(x,d,y)=>frame.point(x,y,-d);
  for(const [a,b,lo,hi] of [[end,120,base,deck+.004],[120,156,deck+.004,deck+.004]]){
    frame.batch.quad(yard,apronPoint(curb,a,lo),apronPoint(9.32,a,lo),
      apronPoint(9.32,b,hi),apronPoint(curb,b,hi));
  }
  for(let d=120;d<156;d+=4)box(joint,curb,9.32,d,d+.025,deck+.004,deck+.008);
  for(const x of [1.66,5.48])box(joint,x,x+.025,120,156,deck+.004,deck+.008);
  // At the north crossing the yellow edge continues to the bend
  // beside the loading wing. Lay the haunch and shallow pan back
  // onto the drive, ending at the first point of the yard slope.
  const yellow=solid('#e3b853');
  const section=[[-.55,.009],[-.14,.017,trim],[-.118,.103,yellow],
    [-.092,.132,yellow],[.084,.132,yellow],[.11,.098,trim],[.11,.004,joint]];
  const profile=(d,k)=>section.map(([x,h])=>apronPoint(curb+x,d,deck+.005+k*(h-.005)));
  let prev=profile(end,0);
  for(const [d,k] of [[120,1],[155.85,1],[156,0]]){
    const row=profile(d,k);
    for(let i=1;i<row.length;i++)frame.batch.quad(section[i][2],prev[i-1],row[i-1],row[i],prev[i]);
    prev=row;
  }
  box(joint,curb,9.32,end-.026,end,deck,base+.002);
  // Cast gutter pans slope back up to the asphalt. Taper both ends
  // to the flares so neither crossing has a raised strip in its path.
  const gutter=yard.clone();
  gutter.color.set('#bac1c9');
  for(const [a,b] of [[bendEnd,ramp[0][1]],[ramp.at(-1)[1],northRamp[0][1]]]){
    const toe=curb-.14;
    const at=(x,d,h)=>apronPoint(x,d,deck+h);
    frame.batch.quad(gutter,at(toe,a,.009),at(curb-.71,a+.32,.017),
      at(curb-.71,b-.32,.017),at(toe,b,.009));
    box(joint,curb-.74,curb-.71,a+.32,b-.32,deck+.004,deck+.017);
    box(joint,toe,curb,a,b,deck+.004,base-.019);
    box(trim,toe+.024,curb+.04,a,b,base-.019,base+.004);
    box(tactile,curb+.10,curb+.80,a+.3,b-.3,base,base+.009);
  }
  box(paint,-10.75,-10.645,46.6,112,deck+.005,deck+.009);
  for(let d=48;d<110;d+=6.1)box(paint,-5.42,-5.33,d,d+2.1,deck+.005,deck+.009);
  for(let d=54.1;d<110;d+=6.1)box(paint,-13.75,-13.66,d,d+2.1,deck+.005,deck+.009);
  // Far crossing and taper visible at the canopy break in the aerial.
  box(paint,-15.28,curb-.22,112,112.34,deck+.005,deck+.009);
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
  const edge=turn.map(([x,d],i)=>[x-.24-1.16*Math.sin(Math.PI*i/(turn.length-1)),d]);
  for(let i=1;i<turn.length;i++){
    stripe(edge[i-1],edge[i],.13);
    if(i>1 && i<turn.length-2){
      const [x,d]=turn[i];
      stripe([x-.18,d],[edge[i][0]-.17,d+.38],.14);
    }
  }
  stripe([-10.645,155],[-10.645,156],.11);
  const bend=new THREE.QuadraticBezierCurve(new THREE.Vector2(-10.645,156),
    new THREE.Vector2(-10.645,160.5),new THREE.Vector2(-15.5,161.7)).getPoints(10);
  for(let i=1;i<bend.length;i++)stripe(bend[i-1].toArray(),bend[i].toArray(),.11);
  const roadMark=local(0,0,1,0);
  for(const [word,x,d] of [['ONLY',-12.85,72],['MERGE',-12.85,52.6]]){
    const label=facadeLettering(parent,roadMark,word,x,deck+.023,-d,1.43,3.54,'#dfdfd9','Arial',{weight:800});
    label.rotateX(-Math.PI/2);
  }
  for(const d of [52.3,94.2])for(const x of [-4.03,-8.31]){
    const w=local(x,d,x,d+1);
    w.box(paint,0,1.65,deck+.006,deck+.014,-.116,.116);
    w.batch.triangle(paint,w.point(1.56,deck+.014,-.42),w.point(1.56,deck+.014,.42),w.point(2.65,deck+.014,0));
  }
  for(let d=start;d<end;d+=1.82)box(joint,curb+.92,wallX,d,d+.012,base,base+.004);
  for(let x=curb+2.25;x<wallX;x+=2.25)box(joint,x,x+.012,start,end,base,base+.004);

  // The Public Works view across the steps shows a continuous high
  // soffit. Only the window bank has an open strip between roof and wall.
  const {start:slotStart,end:slotEnd,outer}=passengerSlot;
  box(soffit,-1.08,outer,start,end,canopy,11.81);
  for(const [a,b] of [[start,slotStart],[slotEnd,end]])
    box(soffit,outer,wallX,a,b,canopy,11.86);
  // Deep channel along the slot and a bright folded edge at the drive.
  box(joint,outer-.12,outer,slotStart,slotEnd,canopy-.31,12.07);
  box(trim,outer-.24,outer+.045,slotStart,slotEnd,canopy-.35,canopy-.31);
  box(sign,-1.08,-.84,start,end,canopy-.17,canopy);
  box(trim,-1.13,-.82,start,end,canopy-.20,canopy-.16);
  box(steel,wallX,wallX+.12,start,end,11.59,11.87);
  // Fold the roof skin down to meet the recessed glazing on the
  // inboard edge of the daylight slot.
  box(joint,wallX+.12,wallX+.46,slotStart,slotEnd,11.52,12.10);
  box(trim,wallX-.04,wallX+.46,slotStart,slotEnd,12.08,12.14);
  for(const d of [slotStart,slotEnd])box(joint,outer,wallX,d-.06,d+.06,canopy,12.09);
  for(let d=start+.45;d<end-.12;d+=1.48){
    const span=d>slotStart && d<slotEnd?outer-.02:wallX;
    box(steel,-1.06,span,d-.035,d+.035,canopy-.14,canopy);
  }
  const lamp=solid('#efe5c9');
  for(const d of posts){
    box(steel,.01,.29,d-.15,d+.15,base,canopy);
    box(joint,-1.06,wallX,d-.052,d+.052,canopy-.31,canopy+.035);
    box(steel,-1.06,wallX,d-.13,d+.13,canopy-.35,canopy-.30);
    box(joint,1.45,1.65,d+1.72,d+1.94,canopy-.16,canopy);
    box(lamp,1.46,1.64,d+1.73,d+1.93,canopy-.18,canopy-.16);
  }
  for(const d of bollards)box(steel,curb+.14,curb+.36,d-.11,d+.11,base,base+.94);
  // From the glass return to the far pickup bay, station d increases
  // northward. Recesses go into the terminal, clear of the covered walk.
  const face=local(wallX,end,wallX,29.22);
  const u=d=>end-d;
  const cladding=passengerMetal(solid,base,canopy);
  canopyShade(cladding,frame);
  const head=base+3.34, sill=base+4.0;
  // Positions and recess depths estimated from the columns in the
  // curbside view. The widest pair sits opposite the waiting court.
  const openings=[[32.6,35.8,.36,slot],[38.1,40.6,.36,steel],[44.4,49.8,.94,cladding]];
  function skin(near,far,lo,hi){
    face.box(cladding,u(far),u(near),lo,hi,-.14,0);
    for(let d=30;d<far;d+=5.4){
      if(d<=near)continue;
      face.box(joint,u(d)-.022,u(d)+.022,lo,hi,.001,.015);
      face.panel(trim,u(d),u(d)+.018,lo,hi,.017);
    }
  }
  skin(29.22,slotStart,sill,canopy);
  skin(slotEnd,end,sill,canopy);
  skin(29.22,end,head,sill);
  let last=29.22;
  for(const [near,far,depth,leaf] of openings){
    skin(last,near,deck,head);
    last=far;
    const a=u(far),b=u(near);
    face.box(joint,a,b,base,head,-depth-.12,-depth);
    face.box(steel,a,b,deck,base,-depth,0);
    for(const x of [a,b-.13])face.box(cladding,x,x+.13,base,head,-depth,.026);
    face.box(joint,a,b,head-.28,head,-depth,.07);
    face.box(trim,a-.20,b+.20,head-.14,head+.10,-.05,.54);
    face.panel(steel,a-.20,b+.20,head-.14,head-.095,.546);
    if(depth>.5){
      face.box(sign,a+.12,b-.12,head-.31,head-.27,-depth,.06);
      face.box(steel,a+.12,b-.12,head-.27,head-.16,-.02,.15);
    }
    const pitch=(b-a-.32)/2;
    for(const x of [a+.16,a+.16+pitch]){
      face.panel(leaf,x,x+pitch-.034,base+.08,head-.32,-depth+.03);
      face.panel(trim,x,x+pitch-.034,base+.08,base+.23,-depth+.044);
      if(leaf===cladding){
        face.box(sign,x+.17,x+pitch-.20,base+1.33,base+1.98,-depth+.03,-depth+.09);
        face.panel(slot,x+.20,x+pitch-.23,base+1.38,base+1.93,-depth+.096);
      }
    }
  }
  // Long punched lights below the high glass, with the metal skin
  // returning to the recessed pane on all four sides. Lengths and the
  // 22 cm reveal are estimated from the SF Public Works pickup view.
  const bottom=deck+1.89,top=deck+2.46;
  skin(last,end,deck,bottom);
  skin(last,end,top,head);
  for(const d of [52,63.5,78.3,88.6]){
    const far=d+5.95,a=u(far),b=u(d);
    skin(last,d,bottom,top);
    last=far;
    face.box(sign,a,b,bottom,bottom+.065,-.26,.032);
    face.box(sign,a,b,top-.075,top,-.26,.032);
    for(const x of [a,b-.07])face.box(joint,x,x+.07,bottom,top,-.26,.02);
    face.panel(slot,a,b,bottom,top,-.22);
    face.box(trim,a-.04,b+.04,bottom-.035,bottom,-.23,.072);
    for(let i=1;i<4;i++){
      const x=a+(b-a)*i/4;
      face.box(sign,x-.024,x+.024,bottom,top,-.23,-.16);
    }
  }
  skin(last,end,bottom,top);
  // Louver banks above the service entries and at the far end.
  for(const [d,y] of [[34,5.56],[34,9.12],[97,8.65],[103,8.65]]){
    const x=u(d);
    face.box(trim,x-1.13,x+1.13,y,y+.61,0,.05);
    face.panel(sign,x-1.08,x+1.08,y+.05,y+.56,.054);
    for(let k=1;k<6;k++)face.panel(steel,x-1.08,x+1.08,y+k*.09,y+k*.09+.027,.062);
  }

  // The whole window bank is recessed behind the fluted aluminum.
  // Return the jambs and sill into the opening and carry full-height
  // fins through the shade cast by the canopy.
  const left=u(slotEnd),right=u(slotStart);
  face.box(joint,left,right,sill-.16,sill+.04,-.44,.09);
  face.box(trim,left,right,sill+.04,sill+.09,-.44,.13);
  face.box(sign,left,right,canopy-.32,canopy,-.44,.06);
  for(const x of [left,right])face.box(trim,x-.07,x+.07,sill,canopy,-.44,.05);
  face.panel(windows,left,right,sill,canopy-.31,-.30);
  const panes=Math.round((right-left)/1.75);
  for(let i=1;i<panes;i++){
    const x=left+(right-left)*i/panes;
    face.box(sign,x-.031,x+.031,sill,canopy-.30,-.32,-.216);
    if(i%3===1){
      face.box(joint,x-.056,x+.056,sill,canopy-.30,-.23,-.012);
      face.box(trim,x-.062,x+.062,sill,canopy-.30,-.014,.023);
    }
  }
  for(const y of [sill+2.1,sill+4.2])
    face.box(sign,left,right,y-.026,y+.026,-.31,-.224);
  for(let i=0;i<posts.length;i+=2){
    const d=posts[i],w=local(-.01,d+.18,-.01,d-.18);
    w.box(sign,-.02,.38,deck+1.98,deck+2.29,0,.045);
    facadeLettering(parent,w,String(3+i/2),.18,deck+2.135,.053,.27,.24,'#f3f4f5','Arial');
  }
  const marker=local(-.01,76.8+.21,-.01,76.8-.21);
  marker.box(sign,-.08,.50,deck+2.40,deck+2.96,0,.046);
  for(const [line,y] of [['Pick-up',2.81],['Drop-off',2.54]])
    facadeLettering(parent,marker,line,.21,deck+y,.052,.54,.22,'#eff1f3','Arial');
  for(const d of [95.4,108]){
    const a=u(d+1.18),b=u(d);
    face.box(steel,a,b,base,base+2.27,.025,.058);
    face.panel(soffit,a+.055,b-.055,base+.025,base+2.21,.064);
    face.box(trim,b-.19,b-.15,base+.88,base+1.12,.068,.103);
  }
  return tactile;
}
