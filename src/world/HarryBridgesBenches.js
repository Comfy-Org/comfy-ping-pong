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

// Sweep a closed side profile across the long axis. The same end cut
// works for a chamfered wood slat or a curved, pierced iron support.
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

function bench(batch,w,wood,iron,polished){
  batch.surfaceUVs=new Map(wood.map(mat=>[mat,[]]));
  const cut=[[-.030,-.016],[.030,-.016],[.030,.011],[.025,.016],[-.025,.016],[-.030,.011]];
  for(const [i,[d,y,angle]] of slats.entries()){
    const c=Math.cos(angle),s=Math.sin(angle);
    const mat=wood[i%wood.length],uv=batch.surfaceUVs.get(mat);
    section(batch,mat,-half,half,cut.map(([v,h])=>[d+c*v-s*h,y+s*v+c*h]));
    // Unroll the grain in board coordinates, even at the seat/back bend.
    const vertices=batch.parts.get(mat);
    for(let j=uv.length*1.5;j<vertices.length;j+=3){
      const dy=vertices[j+1]-y,dz=vertices[j+2]-d;
      uv.push(vertices[j]*.54+i*.317,(s*dy+c*dz)*2.8+(c*dy-s*dz)*1.6+i*.439);
    }
    // Recessed fastener heads follow the changing slat angles.
    for(const x of feet){
      const zFace=d-s*.017;
      const rim=j=>{
        const t=j*Math.PI/4,v=.009*Math.sin(t);
        return [x+.009*Math.cos(t),y+s*v+c*.017,zFace+c*v];
      };
      const center=[x,y+c*.019,d-s*.019];
      for(let j=0;j<8;j++)batch.triangle(iron,center,rim(j),rim(j+1));
    }
  }
  // The long under-seat stretcher ties the two paired feet together.
  w.box(iron,-.79,.79,.345,.411,-.065,-.015);
  for(const x of feet){
    for(const d of pads){
      const side=Math.sign(d);
      // Low bevelled foot plates and wide, splayed mounting sockets.
      section(batch,iron,x-.064,x+.064,[[d-.05,0],[d+.05,0],[d+.05,.011],
        [d+.041,.019],[d-.041,.019],[d-.05,.011]]);
      casting(batch,iron,x,[[d,.017,.036,.041],[d,.033,.033,.036],
        [d-side*.005,.066,.025,.026],[d-side*.018,.156,.023,.024],
        [d-side*.036,.23,.023,.023],[d-side*.057,.29,.026,.024],
        [side*.096,.324,.029,.026],[side*.075,.38,.031,.032]]);
      for(const v of [-.048,.048])turned(batch,iron,x+v,d,[[.019,.012],[.023,.012],[.028,.008],[.028,0]],8);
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
  const wood=waterfrontSeatTimber(solid),iron=solid('#394347',.42),polished=solid('#949e9f',.36);
  for(const mat of wood){
    mat.color.multiply(new THREE.Color('#7198d7'));
    mat.onBeforeCompile=shader=>{
      // Contact at the saddles and soft shade beneath the three arms.
      const varying='varying vec3 vSeatPosition;\n';
      shader.vertexShader=varying+shader.vertexShader.replace('#include <uv_vertex>',`
        #include <uv_vertex>
        vSeatPosition=position;
        #ifdef USE_INSTANCING
          vMapUv+=fract(instanceMatrix[3].xz*.183);
        #endif
      `);
      shader.fragmentShader=varying+shader.fragmentShader.replace('#include <map_fragment>',`
        #include <map_fragment>
        vec3 seat = vSeatPosition;
        float lateral = min(abs(seat.x), abs(abs(seat.x) - ${feet[1]}));
        float mount = min(distance(seat.yz, vec2(.47,.222)), distance(seat.yz, vec2(.61,-.19)));
        float contact = 1.0 - smoothstep(.027,.089,length(vec2(lateral,mount)));
        float arm = (1.0 - smoothstep(.01,.114,lateral)) * (1.0 - smoothstep(.51,.66,seat.y));
        diffuseColor.rgb *= 1.0 - .42*contact - .24*arm;
      `);
    };
  }
  iron.metalness=.27;
  polished.metalness=.36;
  const poses=sites.map(({x,z,yaw})=>new THREE.Matrix4().makeRotationY(-yaw).setPosition(x,.05,z));
  let shade;
  batch.instanceFixture(parent,'Harry Bridges Plaza benches',poses,(b,w)=>{
    bench(b,w,wood,iron,polished);
    shade=benchShade(b,sites,plazaAngle);
  });
  return shade;
}

// Project the template once at foot-plate resolution, then stamp it along
// the straight row. All six benches share one heading and one sun angle.
function benchShade(batch,sites,plazaAngle){
  const {x,z,yaw}=sites[0],s=Math.sin(yaw),c=Math.cos(yaw);
  const a=yaw-plazaAngle,ca=Math.cos(a),sa=Math.sin(a);
  const throwPerMetre=[-.52*ca-.66*sa,.52*sa-.66*ca];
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
  pool(0,0,1.18,.52,.28);
  for(const u of feet)for(const v of pads){
    pool(u,v,.19,.16,.42);
    pool(u,v,.106,.087,.96);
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
