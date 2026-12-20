import * as THREE from 'three';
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

function bench(batch,w,wood,iron,polished){
  const cut=[[-.030,-.016],[.030,-.016],[.030,.011],[.025,.016],[-.025,.016],[-.030,.011]];
  for(const [i,[d,y,angle]] of slats.entries()){
    const c=Math.cos(angle),s=Math.sin(angle);
    section(batch,wood[i%wood.length],-half,half,cut.map(([v,h])=>[d+c*v-s*h,y+s*v+c*h]));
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
      w.box(iron,x-.06,x+.06,0,.018,d-.057,d+.057);
      section(batch,iron,x-.03,x+.03,[
        [d-.03,.018],[d+.03,.018],[d+.024-side*.026,.20],[side*.096+.023,.354],
        [side*.096-.023,.354],[d-.024-side*.026,.20],
      ]);
      for(const v of [-.042,.042])turned(batch,polished,x+v,d,[[.018,.012],[.024,.009],[.024,0]],8);
    }
    section(batch,iron,x-.032,x+.032,[
      [-.314,.879],[-.277,.884],[-.194,.474],[-.147,.435],[-.039,.416],
      [.212,.445],[.276,.411],[.24,.384],[-.021,.344],[-.208,.364],[-.229,.432],
    ]);
  }
  // The lighter centre strap and darker end loops read separately from
  // the timber even when the row is viewed lengthwise from the shelter.
  for(const x of [...feet,0]){
    const loop=[[.244,.448],[.241,.536],[.228,.590],[.201,.626],[.161,.643],
      [-.085,.656],[-.192,.64],[-.215,.6],[-.18,.597],[-.077,.626],
      [.155,.612],[.181,.598],[.195,.57],[.202,.525],[.202,.448]];
    const metal=x===0 ? polished : iron;
    section(batch,metal,x-.025,x+.025,loop);
    w.box(metal,x-.036,x+.036,.467,.478,.18,.253);
    w.box(metal,x-.035,x+.035,.582,.65,-.211,-.172);
  }
}

export function addPlazaBenchCollisions(colliders,sites){
  for(const {x,z,yaw} of sites){
    const c=Math.abs(Math.cos(yaw)),s=Math.abs(Math.sin(yaw));
    const hx=half*c+.315*s,hz=half*s+.315*c;
    colliders.push({name:'Harry Bridges Plaza bench',minX:x-hx,maxX:x+hx,minZ:z-hz,maxZ:z+hz});
  }
}

export function buildPlazaBenches(batch,parent,solid,sites){
  const wood=waterfrontSeatTimber(solid),iron=solid('#303738',.49),polished=solid('#a7aeab',.38);
  for(const mat of wood)mat.color.multiply(new THREE.Color('#839fcb'));
  iron.metalness=.27;
  polished.metalness=.32;
  polished.emissive.set('#434644');
  const poses=sites.map(({x,z,yaw})=>new THREE.Matrix4().makeRotationY(-yaw).setPosition(x,.05,z));
  batch.instanceFixture(parent,'Harry Bridges Plaza benches',poses,(b,w)=>bench(b,w,wood,iron,polished));
}

// Draw into the plaza's red sunlight channel. The slat projection uses
// the same throw as the light towers. Contact stays centred on each foot.
export function shadePlazaBench(ctx,rotation){
  const c=Math.cos(rotation),s=Math.sin(rotation);
  const du=-.52*c-.66*s,dv=.52*s-.66*c;
  ctx.rotate(rotation);
  ctx.fillStyle='#c50000';
  for(const [z,y,angle] of slats){
    const width=.060*Math.abs(Math.cos(angle)+dv*Math.sin(angle))+.018;
    ctx.fillRect(-half+du*y,z+dv*y-width/2,half*2,width);
  }
  const pool=(x,z,rx,rz,ink)=>{
    ctx.save();
    ctx.translate(x,z);ctx.scale(rx,rz);
    const g=ctx.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,ink);g.addColorStop(.35,ink);g.addColorStop(1,'#000');
    ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();
  };
  pool(0,0,1.27,.59,'#8b0000');
  ctx.lineWidth=.061;ctx.strokeStyle='#a60000';
  for(const x of feet)for(const z of pads){
    ctx.beginPath();ctx.moveTo(x,z);ctx.lineTo(x+du*.39,z*.55+dv*.39);ctx.stroke();
    pool(x,z,.235,.205,'#ff0000');
  }
}
