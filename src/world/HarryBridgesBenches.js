import * as THREE from 'three';
import { GroundSunMask } from './GroundSunMask.js';
import { turned, waterfrontSeatTimber } from './WaterfrontFixtures.js';

// Metres from the centre of the footprint. The seat curves up into a
// raked back. The forward board rolls over the front of the casting.
const half=.94, feet=[-.768,.768], pads=[-.186,.177];
const slats=[
  // depth, height, inclination
  [.289,.398,-1.29],[.257,.449,-.37],[.189,.459,.025],
  [.119,.454,.10],[.049,.445,.13],[-.021,.437,.09],[-.091,.435,-.035],
  [-.156,.454,-.54],[-.190,.511,-1.18],[-.207,.579,-1.37],
  [-.221,.648,-1.37],[-.235,.717,-1.37],[-.249,.786,-1.37],[-.263,.855,-1.37],
];

// Sweep the flat faces of the iron plates and supports.
function section(batch,mat,a,b,profile){
  const from=profile.map(([d,y])=>[a,y,d]),to=profile.map(([d,y])=>[b,y,d]);
  for(let i=0;i<profile.length;i++){
    const j=(i+1)%profile.length;
    batch.quad(mat,from[i],from[j],to[j],to[i]);
  }
  const end=profile.map(([d,y])=>new THREE.Vector2(d,y));
  for(const [i,j,k] of THREE.ShapeUtils.triangulateShape(end,[])){
    batch.triangle(mat,from[i],from[j],from[k]);
    batch.triangle(mat,to[k],to[j],to[i]);
  }
}

// Estimated cast sections. Sweep the broad face and rolled shoulders
// continuously around each bend, including the flare above the shoe.
// Both ends terminate inside the adjoining plate or seat frame.
function casting(batch,mat,x,path){
  let previous;
  for(const [i,[d,y,a,b]] of path.entries()){
    const [z0,y0]=path[Math.max(0,i-1)],[z1,y1]=path[Math.min(path.length-1,i+1)];
    const length=Math.hypot(y1-y0,z1-z0),nz=(y1-y0)/length,ny=(z0-z1)/length;
    const rim=[[.78,1],[1,.62],[1,-.62],[.78,-1],[-.78,-1],[-1,-.62],[-1,.62],[-.78,1]]
      .map(([u,v])=>[x+a*u,y+ny*b*v,d+nz*b*v]);
    if(previous)for(let j=0;j<rim.length;j++){
      const k=(j+1)%rim.length;
      batch.quad(mat,previous[j],previous[k],rim[k],rim[j]);
    }
    previous=rim;
  }
}

function armrest(batch,mat,x){
  const path=[[.222,.466,.029,.022],[.222,.49,.024,.017]];
  for(let i=0;i<=9;i++){
    const t=i*Math.PI/18;
    path.push([.118+.104*Math.cos(t),.524+.104*Math.sin(t),.024,.016]);
  }
  path.push([-.045,.638,.025,.015],[-.119,.639,.025,.015],
    [-.148,.636,.025,.016],[-.168,.628,.026,.018],[-.19,.609,.029,.019]);
  casting(batch,mat,x,path);
  // Saddle plates nest in the sloping front board and the raked back.
  section(batch,mat,x-.035,x+.035,[[.187,.465],[.257,.455],[.255,.47],[.242,.476],[.188,.479]]);
  section(batch,mat,x-.034,x+.034,[[-.204,.579],[-.177,.583],[-.174,.597],
    [-.182,.637],[-.192,.646],[-.217,.642]]);
}

// Round the two wear edges and bevel the cut ends inside the original
// span. Estimated 5 mm relief lets the gaps read down the paired row.
function board(batch,mat,i,d,y,angle){
  const c=Math.cos(angle),s=Math.sin(angle);
  const at=(x,v,h)=>[x,y+s*v+c*h,d+c*v-s*h];
  const profile=[[-.027,-.016],[.027,-.016],[.030,-.013],[.030,.010],
    [.028,.014],[.024,.016],[-.024,.016],[-.028,.014],[-.030,.010],[-.030,-.013]];
  const ring=(x,end)=>profile.map(([v,h])=>at(x,end?v*.85:v,end?h*.74:h));
  const left=ring(-half,true),right=ring(half,true);
  const stations=[left,ring(-half+.005,false),ring(half-.005,false),right];
  const start=batch.parts.get(mat)?.length ?? 0;
  for(let k=1;k<stations.length;k++){
    const a=stations[k-1],b=stations[k];
    for(let j=0;j<a.length;j++){
      const next=(j+1)%a.length;
      batch.quad(mat,a[j],b[j],b[next],a[next]);
    }
  }
  const uv=batch.surfaceUVs.get(mat);
  const capStart=batch.parts.get(mat).length;
  for(let j=2;j<left.length;j++){
    batch.triangle(mat,left[0],left[j-1],left[j]);
    batch.triangle(mat,right[0],right[j],right[j-1]);
  }
  // Unroll the grain in board coordinates. Sample across the thickness
  // at the cut instead of stretching one column of texels over the end.
  const points=batch.parts.get(mat);
  for(let j=start;j<points.length;j+=3){
    const dy=points[j+1]-y,dz=points[j+2]-d;
    const v=s*dy+c*dz,h=c*dy-s*dz,end=j>=capStart;
    uv.push(i*.317+(end?4*h:points[j]*.54),i*.439+(end?4*v+1.8*h:2.8*v+1.6*h));
  }
}

// Domed heads with a dark seated rim. Orient both with the local face
// even on the rolled nose and omit the ones hidden by the arm saddles.
function fixings(batch,iron,polished,d,y,angle,face=.016){
  const c=Math.cos(angle),s=Math.sin(angle);
  for(const x of feet){
    const rim=(j,r,h)=>{
      const t=j*Math.PI/4,v=r*Math.sin(t);
      return [x+r*Math.cos(t),y+s*v+c*h,d+c*v-s*h];
    };
    const center=rim(0,0,face+.003);
    for(let j=0;j<8;j++){
      const a=rim(j,.007,face+.0015),b=rim(j+1,.007,face+.0015);
      batch.quad(iron,rim(j,.011,face+.0003),a,b,rim(j+1,.011,face+.0003));
      batch.triangle(polished,center,b,a);
    }
  }
}

function footPlate(batch,iron,polished,x,d){
  // Clipped corners keep the anchor lugs inside the original base.
  const outline=[[-.051,-.05],[.051,-.05],[.064,-.037],[.064,.037],
    [.051,.05],[-.051,.05],[-.064,.037],[-.064,-.037]];
  const ring=(y,k)=>outline.map(([u,v])=>[x+u*k,y,d+v*k]);
  const base=ring(0,1),lip=ring(.012,1),top=ring(.021,.90);
  for(let i=0;i<base.length;i++){
    const j=(i+1)%base.length;
    batch.quad(iron,base[i],lip[i],lip[j],base[j]);
    batch.quad(iron,lip[i],top[i],top[j],lip[j]);
    batch.triangle(iron,[x,.021,d],top[j],top[i]);
    batch.triangle(iron,[x,0,d],base[i],base[j]);
  }
  for(const u of [-.046,.046]){
    turned(batch,iron,x+u,d,[[.021,.012],[.024,.012],[.024,.008]],10);
    turned(batch,polished,x+u,d,[[.024,.008],[.030,.008],[.032,.006],[.032,0]],6);
  }
}

function bench(batch,w,wood,iron,polished){
  batch.surfaceUVs=new Map(wood.map(mat=>[mat,[]]));
  for(const [i,[d,y,angle]] of slats.entries()){
    board(batch,wood[i%wood.length],i,d,y,angle);
    const saddle=(d>=.187 && d<=.257) || (y>=.579 && y<=.648);
    if(!saddle)fixings(batch,iron,polished,d,y,angle);
  }
  // The long under-seat stretcher ties the two paired feet together.
  w.box(iron,-.79,.79,.345,.411,-.065,-.015);
  for(const x of feet){
    for(const d of pads){
      const side=Math.sign(d);
      // Low bevelled foot plates and wide, splayed mounting sockets.
      footPlate(batch,iron,polished,x,d);
      const leg=[[d,.019,.036,.041],[d,.033,.033,.036],
        [d-side*.005,.066,.025,.026],[d-side*.018,.156,.023,.024],
        [d-side*.036,.23,.023,.023],[d-side*.057,.29,.026,.024],
        [side*.096,.324,.029,.026],[side*.075,.38,.031,.032]];
      casting(batch,iron,x,leg);
      // Follow the same splay with a raised rib on the outer face.
      const web=leg.slice(1).map(([z,y,a,b])=>[z,y,a*.26,b*.43]);
      casting(batch,iron,x+Math.sign(x)*.023,web);
    }
    section(batch,iron,x-.032,x+.032,[
      [-.306,.863],[-.301,.876],[-.278,.88],[-.194,.474],[-.147,.435],[-.039,.416],
      [.212,.445],[.276,.411],[.24,.384],[-.021,.344],[-.173,.362],
      [-.202,.373],[-.22,.397],[-.229,.432],
    ]);
    // Raised spine down the back of each casting, inside the rear envelope.
    section(batch,iron,x-.014,x+.014,[
      [-.298,.841],[-.306,.837],[-.236,.432],[-.222,.407],[-.22,.436],
    ]);
  }
  // Three through-fixings sit on the sloping back rib of each support.
  // Match the rib angle to keep the rims flush with the casting.
  const rake=.070/.405;
  for(const y of [.511,.648,.786]){
    fixings(batch,iron,polished,-.306+(.837-y)*rake,y,Math.atan2(1,-rake),0);
  }
  // The lighter centre strap and darker end loops read separately from
  // the timber even when the row is viewed lengthwise from the shelter.
  for(const x of feet)armrest(batch,iron,x);
  armrest(batch,polished,0);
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
  const wood=waterfrontSeatTimber(solid),iron=solid('#394347',.42),polished=solid('#949e9f',.36);
  for(const mat of wood){
    mat.color.multiply(new THREE.Color('#89a3d0'));
    mat.onBeforeCompile=shader=>{
      shader.uniforms.benchThrow={value:new THREE.Vector2(...throwPerMetre)};
      // Contact at the saddles and soft shade beneath the three arms.
      const varying='varying vec3 vSeatPosition;\n';
      shader.vertexShader=varying+shader.vertexShader.replace('#include <uv_vertex>',`
        #include <uv_vertex>
        vSeatPosition=position;
        #ifdef USE_INSTANCING
          vMapUv+=fract(instanceMatrix[3].xz*.183);
        #endif
      `);
      shader.fragmentShader=varying+`
        uniform vec2 benchThrow;
        float railDistance(vec2 p,vec2 a,vec2 b){
          vec2 span=b-a;
          return length(p-a-span*clamp(dot(p-a,span)/dot(span,span),0.,1.));
        }
      `+shader.fragmentShader.replace('#include <map_fragment>',`
        #include <map_fragment>
        vec3 seat = vSeatPosition;
        float lateral = min(abs(seat.x), abs(abs(seat.x) - ${feet[1]}));
        float mount = min(distance(seat.yz, vec2(.47,.222)), distance(seat.yz, vec2(.61,-.19)));
        float contact = 1.0 - smoothstep(.027,.089,length(vec2(lateral,mount)));
        float arm = (1.0 - smoothstep(.01,.114,lateral)) * (1.0 - smoothstep(.51,.66,seat.y));
        // Compare in a common projection at rail height. Trace the
        // rounded nose down to the saddle, including the short return.
        vec2 p = seat.xz + benchThrow*(.635-seat.y);
        p.x -= ${feet[1]}*clamp(round(p.x/${feet[1]}),-1.,1.);
        vec2 nose = vec2(0.,.118);
        vec2 bend = vec2(0.,.192)+benchThrow*(.635-.598);
        vec2 shoe = vec2(0.,.222)+benchThrow*(.635-.47);
        float rail = railDistance(p,vec2(0.,-.16),nose);
        rail = min(rail,min(railDistance(p,nose,bend),railDistance(p,bend,shoe)));
        float armShade = (1.-smoothstep(.013,.041,rail))*(1.-smoothstep(.47,.58,seat.y));
        float edge = smoothstep(.930,.94,abs(seat.x));
        diffuseColor.rgb *= (1.-.44*contact-.19*arm)*(1.-.40*armShade)*(1.-.19*edge);
      `);
    };
  }
  iron.metalness=.27;
  polished.metalness=.36;
  const poses=sites.map(({x,z,yaw})=>new THREE.Matrix4().makeRotationY(-yaw).setPosition(x,.05,z));
  let shade;
  batch.instanceFixture(parent,'Harry Bridges Plaza benches',poses,(b,w)=>{
    bench(b,w,wood,iron,polished);
    shade=benchShade(b,sites,throwPerMetre);
  });
  return shade;
}

// Project the template once at foot-plate resolution, then stamp it along
// the straight row. All six benches share one heading and one sun angle.
function benchShade(batch,sites,throwPerMetre){
  const {x,z,yaw}=sites[0],s=Math.sin(yaw),c=Math.cos(yaw);
  const scale=144,shade=[.25,.28,.35];
  const layers=Array.from(batch.parts.values(),vertices=>[vertices,'#b70000']);
  const tile=GroundSunMask.fromTriangles(layers,{
    origin:[-1.5,-1.25],axisU:[1,0],axisV:[0,1],size:[3,2],
    throwPerMetre,referenceHeight:0,shade,
  },scale).uniforms.sunMask.value.image;
  const ctx=tile.getContext('2d');
  ctx.setTransform(scale,0,0,-scale,1.5*scale,.75*scale);
  const pool=(u,v,rx,rz,opacity)=>{
    ctx.save();ctx.translate(u,v);ctx.scale(rx,rz);
    const g=ctx.createRadialGradient(0,0,.32,0,0,1);
    g.addColorStop(0,`rgba(255,0,0,${opacity})`);g.addColorStop(1,'rgba(255,0,0,0)');
    ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();
  };
  // Ambient shade follows the long seat pan even on the sunward side.
  // Stamp the plate footprint into the same tile, with a tight contact
  // core and progressively softer falloff across the surrounding stone.
  for(const u of [-.63,0,.63])pool(u,.01,.62,.47,.30);
  for(const u of feet)for(const v of pads){
    pool(u,v,.23,.19,.53);
    for(const [spread,alpha] of [[.042,.14],[.023,.24],[.012,.42],[.005,.88]]){
      ctx.fillStyle=`rgba(255,0,0,${alpha})`;
      ctx.beginPath();
      ctx.roundRect(u-.064-spread,v-.05-spread,.128+2*spread,.10+2*spread,.014+spread);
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
