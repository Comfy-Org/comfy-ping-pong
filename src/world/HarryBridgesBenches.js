import * as THREE from 'three';
import { GroundSunMask } from './GroundSunMask.js';
import { turned, waterfrontSeatTimber } from './WaterfrontFixtures.js';

// Metres from the centre of the footprint. The seat curves up into a
// raked back. The forward board rolls over the front of the casting.
const half=.94, feet=[-.768,.768], pads=[-.186,.177];
const supports=[feet[0],0,feet[1]], strapScale=.62;
const slats=[
  // depth, height, inclination
  [.289,.398,-1.29],[.257,.449,-.37],[.189,.459,.025],
  [.119,.454,.10],[.049,.445,.13],[-.021,.437,.09],[-.091,.435,-.035],
  [-.156,.454,-.54],[-.190,.511,-1.18],[-.207,.579,-1.37],
  [-.221,.648,-1.37],[-.235,.717,-1.37],[-.249,.786,-1.37],[-.263,.855,-1.37],
];

// Trace the backs of the boards so the casting bears on every slat,
// including the rolled nose. Estimated flange and web dimensions.
// The deeper web under the seat joins the leg sockets and stretcher.
function cradle(batch,iron,x,strap=false){
  const depths=[.024,.036,.055,.065,.068,.067,.057,.038,.035,.033,.033,.033,.033,.033];
  let previous;
  for(let i=0;i<slats.length;i++){
    const [d,y,angle]=slats[i],s=Math.sin(angle),c=Math.cos(angle);
    const depth=depths[i];
    const side=[[.033,0],[.033,.006],[.019,.011],[.019,depth-.010],
      [.029,depth-.006],[.029,depth-.002],[.026,depth]];
    // The middle arm has a narrower backing strap, with enough depth
    // at the seat to bear on the same rail as the two leg castings.
    const profile=strap ? [[.021,0],[.021,depth*strapScale-.004],[.017,depth*strapScale],
      [-.017,depth*strapScale],[-.021,depth*strapScale-.004],[-.021,0]]
      : [...side,...side.slice().reverse().map(([u,h])=>[-u,h])];
    // Roll the top of each upright back into the last board. Taper
    // both flanges together so the web stays inside the seat envelope.
    const station=(t,width=1,thickness=1,cap=false)=>{
      const rim=profile.map(([u,h])=>{
        const offset=.015+h*thickness;
        return [x+u*width,y+s*t-c*offset,d+c*t+s*offset];
      });
      if(previous)for(let j=0;j<rim.length;j++){
        const k=(j+1)%rim.length;
        batch.quad(iron,previous[j],previous[k],rim[k],rim[j]);
      }
      previous=rim;
      if(cap){
        const outline=profile.map(([u,h])=>new THREE.Vector2(u,h));
        for(const [a,b,k] of THREE.ShapeUtils.triangulateShape(outline,[])){
          batch.triangle(iron,rim[a],rim[b],rim[k]);
        }
      }
    };
    if(!i)station(.017,1,1,true);
    station(0);
    if(i===slats.length-1){
      station(-.011);
      station(-.019,.87,.94);
      station(-.024,.63,.76);
      station(-.026,.39,.49,true);
    }
  }
}

// The raised spine on each outward face tapers into the collars.
// Sweep it with the leg so there are no open ends or separate strips
// passing through the flare. Last coordinate is the relief weight.
const legSection=[[.59,1],[.88,.85],[1,.59],[1,.39],[1,.22,1],[1,-.22,1],
  [1,-.39],[1,-.59],[.88,-.85],[.59,-1],[-.63,-1],[-1,-.65],[-1,.65],[-.63,1]];
// The grip broadens under the palm. Return its lip over a narrow
// fluted web so the underside catches a second line of reflected light.
const gripSide=[[.48,1.11],[.81,.90],[.97,.59],[1,.26],[.97,.06],
  [.83,-.08],[.69,-.12],[.61,-.29],[.60,-.68],[.48,-.92]];
const gripSection=[[0,1.17],...gripSide,[0,-1],
  ...gripSide.slice().reverse().map(([u,v])=>[-u,v])];
function casting(batch,mat,x,path,profile){
  let previous;
  for(const [i,[d,y,a,b,relief=0]] of path.entries()){
    const [z0,y0]=path[Math.max(0,i-1)],[z1,y1]=path[Math.min(path.length-1,i+1)];
    const length=Math.hypot(y1-y0,z1-z0),nz=(y1-y0)/length,ny=(z0-z1)/length;
    const rim=profile
      .map(([u,v,lift=0])=>[x+a*u+lift*relief,y+ny*b*v,d+nz*b*v]);
    if(previous)for(let j=0;j<rim.length;j++){
      const k=(j+1)%rim.length;
      batch.quad(mat,previous[j],previous[k],rim[k],rim[j]);
    }
    previous=rim;
  }
}

// Pair of flared saddles spanning the gaps between the boards. Local
// axes follow the two mounting planes so the shoulders sit on the wood.
const seatMount=[.222,.472,-.14],backMount=[-.197,.613,-1.37];
function saddle(batch,mat,stud,x,d,y,angle){
  const c=Math.cos(angle),s=Math.sin(angle);
  const at=(u,v,h)=>[x+u,y+s*v+c*h,d+c*v-s*h];
  const profile=[[-.032,-.047],[.032,-.047],[.044,-.032],[.044,.032],
    [.032,.047],[-.032,.047],[-.044,.032],[-.044,-.032]];
  const ring=(h,k)=>profile.map(([u,v])=>at(u*k,v*k,h));
  // A rebated shoe follows the sloping board. The narrow lower lip
  // buries the ends in the wood, leaving a reveal under the flange.
  const base=ring(-.012,.93),lip=ring(.002,.93),rim=ring(.005,1),top=ring(.011,.83);
  for(let j=0;j<8;j++){
    const k=(j+1)%8;
    batch.quad(mat,base[j],lip[j],lip[k],base[k]);
    batch.quad(mat,lip[j],rim[j],rim[k],lip[k]);
    batch.quad(mat,rim[j],top[j],top[k],rim[k]);
    batch.triangle(mat,at(0,0,.011),top[k],top[j]);
    batch.triangle(mat,at(0,0,-.009),base[j],base[k]);
  }
  for(const v of [-.031,.031]){
    const bolt=j=>at(.0055*Math.cos(j*Math.PI/3),v+.0055*Math.sin(j*Math.PI/3),.0107);
    for(let j=0;j<6;j++)batch.triangle(stud,bolt(j),bolt(j+1),at(0,v,.015));
  }
}

function armrest(batch,mat,stud,x,grips){
  // Cast a flared socket into each shoe. Walk up the seat normal
  // and back down the rake of the backrest, leaving the bolts exposed.
  const socket=([d,y,angle])=>[
    [.006,.033,.021],[.014,.034,.022],
    [.018,.030,.020],[.025,.026,.017],
  ].map(([h,width,depth])=>[d-h*Math.sin(angle),y+h*Math.cos(angle),width,depth]);
  const path=[...socket(seatMount),[.225,.509,.024,.017]];
  // Eight chords keep the 104 mm bend within about 0.5 mm.
  for(let i=0;i<=8;i++){
    const t=i*Math.PI/16;
    path.push([.118+.104*Math.cos(t),.524+.104*Math.sin(t),.024,.016]);
  }
  path.push([.088,.630,.026,.016],[.041,.634,.031,.017],
    [-.012,.637,.033,.017],[-.064,.639,.031,.016],[-.119,.639,.026,.015],
    [-.139,.636,.025,.016],[-.153,.629,.024,.016],[-.163,.621,.024,.016],
    ...socket(backMount).reverse());
  const start=batch.parts.get(mat).length/3;
  casting(batch,mat,x,path,gripSection);
  grips.push({mat,start,end:batch.parts.get(mat).length/3});
  saddle(batch,mat,stud,x,...seatMount);
  saddle(batch,mat,stud,x,...backMount);
}

// Estimated 6 mm roundover on both wear edges. Relieve just the two
// mating edges at the tight nose bend so the boards clear one another
// without shifting the face centres off the casting or the saddle.
function board(batch,mat,i,d,y,angle,saddle){
  const c=Math.cos(angle),s=Math.sin(angle);
  const side=(sign)=>{
    const w=(i===0 && sign<0 || i===1 && sign>0) ? .0265 : .030;
    return [[w-.003,-.016],[w,-.013],[w,.010],[w-.0008,.013],
      [w-.003,.0152],[w-.006,.016]].map(([v,h])=>[sign*v,h]);
  };
  const profile=[...side(1),...side(-1).reverse()];
  // Round the cut ends as well as the long edges. Carry a full-width
  // flat across the middle to avoid a highlight seam running down it.
  const end=sign=>[[0,.84,.71],[.0015,.96,.92],[.005,1,1]].map(([inset,width,height])=>
    profile.map(([v,h])=>[sign*(half-inset),y+s*v*width+c*h*height,d+c*v*width-s*h*height]));
  const stations=[...end(-1),...end(1).reverse()];
  const left=stations[0],right=stations.at(-1);
  const start=batch.parts.get(mat)?.length ?? 0;
  for(let k=1;k<stations.length;k++){
    const a=stations[k-1],b=stations[k];
    for(let j=0;j<a.length;j++){
      const next=(j+1)%a.length;
      batch.quad(mat,a[j],b[j],b[next],a[next]);
    }
  }
  const uv=batch.surfaceUVs.get(mat);
  for(let j=2;j<left.length;j++){
    batch.triangle(mat,left[0],left[j-1],left[j]);
    batch.triangle(mat,right[0],right[j],right[j-1]);
  }
  // Keep the section in metres for both grain and contact shade. The
  // integer part identifies the board, the sign marks saddle boards.
  const points=batch.parts.get(mat);
  for(let j=start;j<points.length;j+=3){
    const dy=points[j+1]-y,dz=points[j+2]-d;
    uv.push(s*dy+c*dz,(saddle?-1:1)*(i+.5+c*dy-s*dz));
  }
}

// Domed heads with a dark seated rim. Orient both with the local face
// even on the rolled nose and omit the ones hidden by the arm saddles.
function fixings(batch,iron,polished,d,y,angle,face=.016,stations=feet){
  const c=Math.cos(angle),s=Math.sin(angle);
  for(const x of stations){
    const rim=(j,r,h)=>{
      const t=j*Math.PI/4,v=r*Math.sin(t);
      return [x+r*Math.cos(t),y+s*v+c*h,d+c*v-s*h];
    };
    const center=rim(0,0,face+.003);
    for(let j=0;j<8;j++){
      const a=rim(j,.007,face+.0015),b=rim(j+1,.007,face+.0015);
      batch.quad(iron,rim(j,.011,face-.0005),a,b,rim(j+1,.011,face-.0005));
      batch.triangle(polished,center,b,a);
    }
  }
}

// Two anchor ears flare out from the leg. Keep the chamfers inside
// the original 128 × 100 mm shoe. The shadow follows the same outline.
const plateOutline=[[-.033,-.05],[.033,-.05],[.055,-.039],[.064,-.022],
  [.064,.022],[.055,.039],[.033,.05],[-.033,.05],[-.055,.039],[-.064,.022],
  [-.064,-.022],[-.055,-.039]];
function footPlate(batch,iron,polished,x,d){
  const ring=(y,k)=>plateOutline.map(([u,v])=>[x+u*k,y,d+v*k]);
  // A recessed sole, rolled toe and shallow ledge for the washers.
  const sole=ring(0,.92),base=ring(.004,1),lip=ring(.014,1),top=ring(.021,.94);
  for(let i=0;i<base.length;i++){
    const j=(i+1)%base.length;
    batch.quad(iron,sole[i],base[i],base[j],sole[j]);
    batch.quad(iron,base[i],lip[i],lip[j],base[j]);
    batch.quad(iron,lip[i],top[i],top[j],lip[j]);
    batch.triangle(iron,[x,.021,d],top[j],top[i]);
  }
  for(const u of [-.046,.046]){
    turned(batch,iron,x+u,d,[[.021,.013],[.023,.013],[.025,.011],[.025,.008]],10);
    turned(batch,polished,x+u,d,[[.025,.008],[.032,.008],[.034,.006],[.034,0]],6);
  }
}

// Estimated tubular tie with collars at the three slat supports.
function stretcher(batch,iron,polished){
  const end=feet[1];
  const profile=[[.036,.035],[.042,.032],[.046,.027],
    [end-.088,.027],[end-.080,.031],[end-.075,.031],[end-.071,.028],
    [end-.055,.028],[end-.043,.036],[end+.031,.036],
    // Turn a raised ring around a recessed seat for the end nut.
    [end+.035,.039],[end+.041,.039],[end+.044,.035],
    [end+.044,.027],[end+.039,.024],[end+.039,.012]];
  const sections=[...profile.slice().reverse().map(([x,r])=>[-x,r]),...profile];
  let prev;
  for(const [x,r] of sections){
    const ring=Array.from({length:12},(_,i)=>{
      const theta=(i+.5)*Math.PI/6;
      return [x,.374+r*Math.cos(theta),-.04+r*Math.sin(theta)];
    });
    for(let i=0;i<ring.length;i++){
      const j=(i+1)%ring.length;
      if(prev)batch.quad(iron,prev[i],prev[j],ring[j],ring[i]);
      if(!prev)batch.triangle(iron,[x,.374,-.04],ring[j],ring[i]);
      if(x===profile.at(-1)[0])batch.triangle(iron,[x,.374,-.04],ring[i],ring[j]);
    }
    prev=ring;
  }
  // Keep the flats parallel across the aisle. The chamfer and small
  // central pin pick up the same light as the board fasteners.
  for(const side of [-1,1]){
    const hex=(inset,r)=>Array.from({length:6},(_,i)=>{
      const t=i*Math.PI/3;
      return [side*(end+inset),.374+r*Math.cos(t),-.04+r*Math.sin(t)];
    });
    const base=hex(.038,.018),rim=hex(.047,.018),face=hex(.050,.014),pin=hex(.050,.006);
    for(let i=0;i<6;i++){
      const j=(i+1)%6;
      batch.quad(iron,base[i],base[j],rim[j],rim[i]);
      batch.quad(polished,rim[i],rim[j],face[j],face[i]);
      batch.quad(iron,face[i],face[j],pin[j],pin[i]);
      batch.triangle(polished,pin[i],pin[j],[side*(end+.052),.374,-.04]);
    }
  }
}

// Smooth only the grip sweeps on the shared, non-indexed template.
// The flat saddle, bolt heads and facets of the leg castings keep
// their own normals, even where they touch the handhold.
function smoothGrip(geometry,start,end){
  const {position,normal}=geometry.attributes;
  const sums=new Map(),vertices=[];
  for(let i=start;i<end;i++){
    const key=position.getX(i)+','+position.getY(i)+','+position.getZ(i);
    if(!sums.has(key))sums.set(key,new THREE.Vector3());
    const n=sums.get(key);
    n.x+=normal.getX(i);n.y+=normal.getY(i);n.z+=normal.getZ(i);
    vertices.push(n);
  }
  for(const n of sums.values())n.normalize();
  vertices.forEach((n,i)=>normal.setXYZ(start+i,n.x,n.y,n.z));
}

// Inset, height, half-section and rib height, in metres. Use the
// lower stations for both the flared ironwork and its contact shade.
const ankle=[[0,.029,.031,.039],[.002,.036,.033,.037],
  [.004,.043,.032,.035],[.007,.052,.026,.028,.002],
  [.014,.096,.022,.023,.006],[.029,.18,.020,.022,.007],
  [.046,.245,.022,.023,.006],[.055,.271,.024,.024,.002]];

function benchLeg(batch,iron,polished,x,d){
  footPlate(batch,iron,polished,x,d);
  const side=Math.sign(d);
  // Keep every station relative to its own shoe. Snapping both
  // knees to one absolute depth folds the wider rear collar.
  const path=[[d,.019,.031,.039],
    ...ankle.map(([inset,y,a,b,rib])=>[d-side*inset,y,a,b,rib]),
    [d-side*.058,.278,.025,.024],[d-side*.060,.282,.031,.030],
    [d-side*.0645,.292,.033,.031],[d-side*.068,.299,.028,.027],
    [d-side*.071,.305,.029,.027],[d-side*.090,.344,.032,.032],
    [d-side*.102,.374,.029,.029]];
  // Mirror only the width axis. The rib remains on the aisle-facing
  // side of each end casting regardless of front or rear splay.
  const section=x>0 ? legSection : legSection.map(([u,v,h=0])=>[-u,v,-h]).reverse();
  casting(batch,iron,x,path,section);
}

function bench(batch,wood,iron,polished,grips){
  batch.surfaceUVs=new Map([[wood,[]]]);
  for(const [i,[d,y,angle]] of slats.entries()){
    const saddle=(d>=.187 && d<=.257) || (y>=.579 && y<=.648);
    board(batch,wood,i,d,y,angle,saddle);
    if(!saddle)fixings(batch,iron,polished,d,y,angle,.016,supports);
  }
  stretcher(batch,iron,polished);
  cradle(batch,iron,0,true);
  for(const x of feet){
    for(const d of pads)benchLeg(batch,iron,polished,x,d);
    cradle(batch,iron,x);
  }
  // Bolts carry through the timber to the raked flange on all three
  // uprights. Their shallow seats follow the two different web depths.
  for(let i=9;i<slats.length;i++){
    const [d,y,angle]=slats[i];
    fixings(batch,iron,polished,d,y,angle+Math.PI,.048);
    fixings(batch,iron,polished,d,y,angle+Math.PI,.015+.033*strapScale,[0]);
  }
  // The lighter centre strap and darker end loops read separately from
  // the timber even when the row is viewed lengthwise from the shelter.
  for(const x of feet)armrest(batch,iron,polished,x,grips);
  armrest(batch,polished,iron,0,grips);
}

export function addPlazaBenchCollisions(colliders,sites){
  for(const {x,z,yaw} of sites){
    const c=Math.abs(Math.cos(yaw)),s=Math.abs(Math.sin(yaw));
    const hx=half*c+.315*s,hz=half*s+.315*c;
    colliders.push({name:'Harry Bridges Plaza bench',minX:x-hx,maxX:x+hx,minZ:z-hz,maxZ:z+hz});
  }
}

export function buildPlazaBenches(batch,parent,solid,sites,plazaAngle){
  const a=sites[0].yaw-plazaAngle,ca=Math.cos(a),sa=Math.sin(a);
  const throwPerMetre=[-.52*ca-.66*sa,.52*sa-.66*ca];
  const [wood]=waterfrontSeatTimber(solid);
  const iron=solid('#404c50',.39),polished=solid('#a5adae',.33);
  wood.color.multiply(new THREE.Color('#9fb6d0'));
  // Express mount coordinates in the same local section as the castings.
  const mountYZ=([d,y])=>`vec2(${y},${d})`;
  const mountDistance=mount=>{
    const angle=mount[2],s=Math.sin(angle),c=Math.cos(angle);
    return `shoeDistance(seat.yz-${mountYZ(mount)},vec2(${s},${c}),lateral)`;
  };
  wood.onBeforeCompile=shader=>{
    shader.uniforms.benchThrow={value:new THREE.Vector2(...throwPerMetre)};
    // Contact at the saddles and soft shade beneath the three arms.
    const varying='varying vec3 vSeatPosition, vFinish; varying vec3 vSection; varying float vRear;\n';
    shader.vertexShader=varying+shader.vertexShader.replace('#include <uv_vertex>',`
      #include <uv_vertex>
      vSeatPosition=position;
      float slat=floor(abs(uv.y));
      float v=uv.x, h=fract(abs(uv.y))-.5;
      vSection=vec3(v,h,step(0.,uv.y));
      // The cap samples grain across the cut. The long sides share a
      // continuous strip, including the turn under the front of the seat.
      vMapUv=abs(normal.x)>.99 ? vec2(4.*h,4.*v+1.8*h)
                               : vec2(position.x*.54,2.8*v+1.6*h);
      vec2 offset=vec2(0.);
      #ifdef USE_INSTANCING
        offset=fract(instanceMatrix[3].xz*.183);
      #endif
      vMapUv+=offset+slat*vec2(.317,.439);
      // Vary the cut across the row without breaking the grain at
      // the rolled edges. The two ends sample the same board section.
      float tone=fract(slat*.618+offset.x);
      vMapUv.y+=position.x*(tone-.5)*.18;
      // Follow the local roundover on both edges, including the raked
      // back. A narrow highlight separates the face from the dark joint.
      vRear=1.-smoothstep(-.010,.010,h);
      float wear=smoothstep(.021,.027,abs(v))*smoothstep(.010,.015,h);
      float light=mix(.55,1.,smoothstep(-.008,.015,h));
      vFinish=mix(vec3(.67,.57,.47),vec3(1.18,1.13,1.07),tone)
        * (light+.43*wear);
    `);
    shader.fragmentShader=varying+`
      uniform vec2 benchThrow;
      // Project onto the two saddle planes. A clipped corner removes
      // the shadow beyond the flange even at the backrest bend.
      float shoeDistance(vec2 p,vec2 axis,float across){
        vec2 q=vec2(across,abs(dot(p,axis)));
        float plate=max(max(q.x-.044,q.y-.047),.7071*(q.x+q.y-.078));
        return max(plate,abs(dot(p,vec2(axis.y,-axis.x)))-.011);
      }
      float railDistance(vec2 p,vec2 a,vec2 b){
        vec2 span=b-a;
        return length(p-a-span*clamp(dot(p-a,span)/dot(span,span),0.,1.));
      }
    `+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec3 seat = vSeatPosition;
      float lateral = min(abs(seat.x), abs(abs(seat.x) - ${feet[1]}));
      float joint=min(${mountDistance(seatMount)},${mountDistance(backMount)});
      float contact=1.-smoothstep(-.003,.018,joint);
      // Only the front of the timber receives direct arm shadows.
      // The rear instead darkens along the actual casting and strap.
      float strap=mix(.021,.033,step(.38,abs(seat.x)));
      float bearing=1.-smoothstep(strap-.006,strap+.032,lateral);
      float arm = (1.0 - smoothstep(.01,.114,lateral)) * (1.0 - smoothstep(.51,.66,seat.y));
      // Compare in a common projection at rail height. Trace the
      // rounded nose down to the saddle, including the short return.
      // Project both the timber and the rail to the ground using
      // the same signed displacement as the pavement shadow.
      vec2 p = seat.xz + benchThrow*(seat.y-.635);
      p.x -= ${feet[1]}*clamp(round(p.x/${feet[1]}),-1.,1.);
      vec2 nose = vec2(0.,.118)+benchThrow*(.628-.635);
      vec2 bend = vec2(0.,.192)+benchThrow*(.598-.635);
      vec2 shoe = vec2(0.,${seatMount[0]})+benchThrow*(${seatMount[1]}-.635);
      vec2 rear = vec2(0.,${backMount[0]})+benchThrow*(${backMount[1]}-.635);
      float rail = railDistance(p,rear,nose);
      rail = min(rail,min(railDistance(p,nose,bend),railDistance(p,bend,shoe)));
      float softness = .009+.043*max(0.,.635-seat.y)+min(.04,.5*fwidth(rail));
      float armShade = (1.-smoothstep(.026-softness,.026+softness,rail))*(1.-smoothstep(.47,.58,seat.y));
      float edge = smoothstep(.934,.94,abs(seat.x));
      // Vary the ring centre from board to board. Fade the grain
      // before it reaches pixel scale along the length of the row.
      // Bow the growth rings across the cut face. Vary their pitch
      // without adding a lengthwise stripe to the top of the slat.
      vec2 cut=vSection.yx+vec2(.033+.039*vFinish.r,.055-.085*vFinish.g);
      float radius=length(cut)+.00065*sin(170.*cut.y);
      float phase=radius*(1420.+310.*vFinish.b);
      float rings=sin(phase+.48*sin(phase*.41))*(1.-smoothstep(1.,3.,fwidth(phase)));
      diffuseColor.rgb *= 1.+edge*.24*rings;
      // Recess the rim of each exposed fixing into the timber. Fade
      // subpixel contact rings before they shimmer down the row.
      float head=length(vec2(lateral,vSection.x));
      float rim=vSection.z*(1.-smoothstep(.010,.016,head))
        * (1.-smoothstep(.005,.02,fwidth(head)));
      // The slats occlude more sky at the bend than at the seat edge.
      float bendShade=1.-smoothstep(.025,.18,distance(seat.yz,vec2(.47,-.15)));
      // Light catches the roundover before falling into each joint.
      // Ease the dark edge away as the board recedes down the row.
      float side=smoothstep(.024,.030,abs(vSection.x))*(1.-smoothstep(.002,.018,fwidth(vSection.x)));
      float groove=side*(1.-smoothstep(-.012,.012,vSection.y));
      // The slats just below the armrests and above the stretcher
      // lose more skylight than the overhanging ends of the boards.
      float tie=(1.-smoothstep(.032,.14,abs(seat.z+.04)))
        *(1.-smoothstep(.75,.84,abs(seat.x)));
      float underside=max(.55*bearing,.41*tie);
      // The narrow shadow from the washer falls away from the sun.
      float studX=abs(seat.x)<.38 ? 0. : sign(seat.x)*${feet[1]};
      vec2 delta=vec2(seat.x-studX,vSection.x)-.004*benchThrow;
      float stud=vSection.z*(1.-smoothstep(.006,.015,length(delta)))
        *(1.-smoothstep(.005,.022,fwidth(head)));
      float shade=mix(max(.67*contact,.32*rim+.35*stud)+.24*arm+.17*bendShade,underside,vRear);
      diffuseColor.rgb *= vFinish*(1.-shade)*(1.-.55*armShade*(1.-vRear))*(1.-.24*edge)
        *(1.-.39*groove)*(1.+.32*vRear);
    `);
  };
  // The baseplates and the underside of the casting receive less
  // sky light. Fade into the contact shade on the plaza surface.
  iron.onBeforeCompile=polished.onBeforeCompile=shader=>{
    const varying='varying float vCastLight;\n';
    shader.vertexShader=varying+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float y=position.y;
      // Leave the lip and the two washer seats visible against the
      // darker sole. Catch light on the rib and the top of the collar.
      float foot=mix(.24,1.,smoothstep(.003,.047,y));
      float leg=smoothstep(.021,.055,y)*(1.-smoothstep(.30,.36,y));
      float ridge=abs(normal.x*normal.z)*2.;
      foot*=1.+leg*(.11+.39*ridge)+.24*max(normal.y,0.)*(1.-smoothstep(.20,.32,y));
      float seat=1.-.27*smoothstep(.24,.38,y)*(1.-smoothstep(.4,.46,y));
      // Narrow highlight on the crown of the enamel arms. Both the
      // underside of the grip and the shadowed shoe remain dark.
      float crown=smoothstep(.40,.98,normal.y)*smoothstep(.55,.63,y)
        *(1.-smoothstep(.65,.68,y))*smoothstep(-.18,-.12,position.z);
      float mount=min(distance(position.yz,${mountYZ(seatMount)}),distance(position.yz,${mountYZ(backMount)}));
      float socket=mix(.44,1.,smoothstep(.010,.046,mount));
      // Grazing light picks out the cast shoulders and the rolled
      // termination of the two uprights on the track side.
      float upright=smoothstep(.42,.53,y)*(1.-smoothstep(-.26,-.21,position.z));
      float rim=smoothstep(.54,.61,y)*(1.-smoothstep(.65,.68,y))
        *smoothstep(-.17,-.11,position.z)*smoothstep(.68,.98,abs(normal.x));
      vCastLight=foot*seat*socket*(1.+.42*crown+.34*rim+upright*(.26+.65*ridge));
    `);
    shader.fragmentShader=varying+shader.fragmentShader.replace('#include <opaque_fragment>',`
      outgoingLight*=vCastLight;
      #include <opaque_fragment>`);
  };
  iron.metalness=.27;
  polished.metalness=.36;
  const poses=sites.map(({x,z,yaw})=>new THREE.Matrix4().makeRotationY(-yaw).setPosition(x,.05,z));
  const first=parent.children.length,grips=[];
  let shade;
  batch.instanceFixture(parent,'Harry Bridges Plaza benches',poses,b=>{
    bench(b,wood,iron,polished,grips);
    shade=benchShade(b,sites,throwPerMetre);
  });
  for(const mesh of parent.children.slice(first)){
    for(const {mat,start,end} of grips){
      if(mesh.material===mat)smoothGrip(mesh.geometry,start,end);
    }
  }
  return shade;
}

// Project the template once at foot-plate resolution, then stamp it along
// the straight row. All six benches share one heading and one sun angle.
function benchShade(batch,sites,throwPerMetre){
  const {x,z,yaw}=sites[0],s=Math.sin(yaw),c=Math.cos(yaw);
  const scale=144,shade=[.10,.13,.18];
  const frame={
    origin:[-1.5,-1.25],axisU:[1,0],axisV:[0,1],size:[3,2],
    throwPerMetre,referenceHeight:0,shade,
  };
  // Project the metal nearest the pavement separately. Its shadow
  // stays sharp while the higher arms, slats and back soften with
  // distance. Both masks are baked once for the whole instanced row.
  const layers=Array.from(batch.parts.values(),vertices=>[vertices,'#a40000']);
  const low=[];
  for(const [v] of layers)for(let i=0;i<v.length;i+=9){
    if(Math.max(v[i+1],v[i+4],v[i+7])>.30)continue;
    for(let j=i;j<i+9;j++)low.push(v[j]);
  }
  const project=parts=>GroundSunMask.fromTriangles(parts,frame,scale).uniforms.sunMask.value.image;
  const tile=project(layers);
  const ctx=tile.getContext('2d');
  const penumbra=document.createElement('canvas');
  penumbra.width=tile.width/3;penumbra.height=tile.height/3;
  const blur=penumbra.getContext('2d');
  blur.imageSmoothingQuality='high';
  blur.drawImage(tile,0,0,penumbra.width,penumbra.height);
  ctx.globalAlpha=.67;
  ctx.drawImage(penumbra,0,0,tile.width,tile.height);
  ctx.globalAlpha=1;
  ctx.globalCompositeOperation='lighten';
  ctx.drawImage(project([[low,'#b80000']]),0,0);
  ctx.globalCompositeOperation='source-over';
  ctx.setTransform(scale,0,0,-scale,1.5*scale,.75*scale);
  const pool=(u,v,rx,rz,opacity)=>{
    ctx.save();ctx.translate(u,v);ctx.scale(rx,rz);
    const g=ctx.createRadialGradient(0,0,.32,0,0,1);
    g.addColorStop(0,`rgba(255,0,0,${opacity})`);g.addColorStop(1,'rgba(255,0,0,0)');
    ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();
  };
  // The underside blocks sky along its whole span. Feather a rounded
  // rectangle so the occlusion extends through the overhang at both ends.
  for(let i=1;i<=12;i++){
    const r=.025*i, x=half-.13+r, z=.155+r;
    ctx.fillStyle='rgba(255,0,0,'+(.057*(1-i/13))+')';
    ctx.beginPath();
    ctx.roundRect(-x,.035-z,2*x,2*z,.06+r);
    ctx.fill();
  }
  // Keep the centre open between the legs. The mounting sockets
  // interrupt the shade along the tube and carry it down to each foot.
  pool(0,-.04,.94,.19,.14);
  for(const u of supports)pool(u,0,.20,.34,u===0 ? .12 : .28);
  for(const u of feet)for(const v of pads){
    // The foot blocks ambient light directly underneath. Its leg
    // leaves a tapering penumbra in the direction of the sun projection.
    pool(u,v,.19,.152,.26);
    pool(u,v,.10,.086,.46);
    // Distinct lobes where the two anchor ears meet the paving.
    for(const side of [-1,1])pool(u+side*.046,v,.049,.065,.55);
    // Match the splay at the ankle, tightening the shadow near the
    // floor and softening it as it runs up to the leg socket.
    for(const [inset,h,rx,rz,rib=0] of ankle){
      pool(u+throwPerMetre[0]*h,v+throwPerMetre[1]*h-inset*Math.sign(v),
        rx+rib+.012+.30*h,rz+.011+.24*h,.32-h);
    }
    // Let the chamfered sole throw a short directional shadow
    // before blending into the softer occlusion around the shoe.
    for(const [spread,h,alpha] of [[.042,.021,.19],[.026,.017,.35],[.016,.012,.57],
      [.009,.008,.76],[.004,0,.97]]){
      ctx.fillStyle=`rgba(255,0,0,${alpha})`;
      ctx.beginPath();
      // Keep the dark core tight to the chamfered sole. Use the same
      // clipped outline as the mesh, widening only the soft outer bands.
      for(const [dx,dz] of plateOutline){
        ctx.lineTo(u+dx*.92+Math.sign(dx)*spread+h*throwPerMetre[0],
          v+dz*.92+Math.sign(dz)*spread+h*throwPerMetre[1]);
      }
      ctx.closePath();
      ctx.fill();
    }
  }
  const offset=p=>(p.x-x)*c+(p.z-z)*s;
  const length=Math.ceil(Math.max(...sites.map(offset))+3);
  const canvas=document.createElement('canvas');
  canvas.width=length*scale;canvas.height=tile.height;
  const row=canvas.getContext('2d');
  row.fillStyle='#000';row.fillRect(0,0,canvas.width,canvas.height);
  row.globalCompositeOperation='lighten';
  for(const site of sites)row.drawImage(tile,Math.round(offset(site)*scale),0);
  return new GroundSunMask(new THREE.CanvasTexture(canvas),{
    origin:[x-1.5*c+1.25*s,z-1.5*s-1.25*c],axisU:[c,s],axisV:[-s,c],
    size:[length,2],throwPerMetre:[0,0],referenceHeight:.05,shade,
  });
}
