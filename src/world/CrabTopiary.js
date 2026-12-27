// Jeff Brees' Crab Topiary (2003). Proportions estimated from the Port's
// catalog and the plaza photographs by Michael Rivera and besopha.
import * as THREE from 'three';
import {pierBedding} from './Pier39Bedding.js';
import {beam} from './WaterfrontFixtures.js';

export const benchRadius=2.76;
const tau=2*Math.PI;
export function crabBedRing(radius){
  return Array.from({length:8},(_,i)=>{
    const angle=tau*(i+.5)/8;
    return [radius*Math.cos(angle),radius*Math.sin(angle)];
  });
}

// A single mesh on the plaza. Follow the octagon under the trough and
// feather out beyond the slats. Each foot has a much shorter falloff.
function planterShade(parent,w,faces,feet){
  const positions=[],colors=[],indices=[];
  const axes=crabBedRing(1).map(([u,d])=>[u*w.tx-d*w.tz,u*w.tz+d*w.tx]);
  function patch([x,,z],stops,outline=axes){
    const count=outline.length;
    const center=positions.length/3;
    let start=center;
    positions.push(x,.080,z);
    colors.push(1,1,1,stops[0][1]);
    for(const [radius,alpha] of stops){
      const ring=positions.length/3;
      for(let i=0;i<count;i++){
        const [dx,dz]=outline[i];
        positions.push(x+radius*dx,.080,z+radius*dz);
        colors.push(1,1,1,alpha);
        const j=(i+1)%count;
        if(start===center)indices.push(center,ring+j,ring+i);
        else indices.push(start+i,start+j,ring+j,start+i,ring+j,ring+i);
      }
      start=ring;
    }
  }
  patch(w.point(0,0,0),[[2.05,.94],[2.16,.78],[2.32,.49],[2.60,.34],[2.84,.12],[3.10,0]]);
  // Project a short, feathered seat shadow from each mitred section.
  // Keep the breaks at the corners and light between the paired feet.
  function strip(a,b,halfWidth,alpha){
    const dx=b[0]-a[0],dz=b[2]-a[2],len=Math.hypot(dx,dz);
    for(const [offset,opacity] of [[-1,0],[-.58,alpha],[.58,alpha],[1,0]]){
      const i=positions.length/3;
      for(const [x,,z] of [a,b]){
        const d=halfWidth*offset/len;
        positions.push(x-dz*d,.080,z+dx*d);
        colors.push(1,1,1,opacity);
      }
      if(offset>-1)indices.push(i-2,i,i+1,i-2,i+1,i-1);
    }
  }
  const cast=([x,y,z])=>[x+.47*(y-.077),.080,z-.32*(y-.077)];
  for(const {at,len} of faces){
    for(let j=0;j<5;j++){
      const r=2.303+j*.101;
      const y=.492+j*.0035,end=.031/(r*len);
      strip(cast(at(end,y,r)),cast(at(1-end,y,r)),.057,.32);
    }
  }
  // Scale from the actual four corners so the tight dark contact follows
  // the splay of the shoe. The broader penumbra falls between the feet.
  for(const {foot,head,corners} of feet){
    const outline=corners.toReversed().map(([x,,z])=>[x-foot[0],z-foot[2]]);
    patch(foot,[[1,.96],[1.27,.62],[1.85,.19],[2.68,0]],outline);
    strip(foot,cast(head),.054,.60);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,4));
  geo.setIndex(indices);
  const shadow=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({
    color:'#211914',vertexColors:true,transparent:true,depthWrite:false,
  }));
  shadow.name='Pier 39 topiary · paving contacts';
  shadow.raycast=()=>{};
  parent.add(shadow);
}

// Timber sections follow the grain around each miter. The two plaza photographs
// from 2012 show slatted backs, iron straps and a faceted, open-topped pedestal.
function planterJoinery(batch,w,solid,parent,soil){
  const p=(x,y,d)=>w.point(x,y,d);
  const metal=solid('#353332',.54),bolt=solid('#807971',.39);
  const material=solid('#dab08b',.52);
  const grain=new THREE.TextureLoader().load(new URL('./textures/ferry-seat-hardwood.webp',import.meta.url).href);
  grain.colorSpace=THREE.SRGBColorSpace;grain.wrapS=grain.wrapT=THREE.RepeatWrapping;
  grain.anisotropy=4;material.map=grain;material.vertexColors=true;
  const positions=[],uv=[],colors=[];
  const palette=['#be826e','#c88c70','#b27a62','#d29375'].map(c=>new THREE.Color(c));
  const face=(a,b)=>{
    const len=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const at=(t,y,r)=>p((a[0]+t*(b[0]-a[0]))*r,y,(a[1]+t*(b[1]-a[1]))*r);
    return {len,at};
  };
  const faces=ring=>ring.map((a,i)=>face(a,ring[(i+1)%ring.length]));
  const outside=faces(crabBedRing(1));
  const pedestal=faces([[1.26,0],[.78,.88],[-.78,.88],[-1.26,0],[-.78,-.88],[.78,-.88]]);
  function boards(frames,profile,gap,course){
    for(const [i,{at,len}] of frames.entries()){
      const rings=[[],[]],tint=palette[(i+course)%palette.length];
      let v=.39*course;
      for(let j=0;j<profile.length;j++){
        const [r,y]=profile[j],[nextR,nextY]=profile[(j+1)%profile.length];
        const length=r*len,t=gap/length;
        for(let end=0;end<2;end++){
          const x=end?1-t:t;
          // Dark underside and lighter worn upper arris on each board.
          const light=[.49,.49,.76,.94,1.28,1.13,.82,.63][j];
          rings[end].push({pos:at(x,y,r),u:.61*i+.37*course+x*length*.72,v,light});
        }
        v+=Math.hypot(nextR-r,nextY-y)*4.3;
      }
      function triangle(a,b,c,endGrain=false){
        for(const q of [a,b,c]){
          const light=endGrain ? .59 : q.light;
          positions.push(...q.pos);uv.push(q.u,q.v);
          colors.push(tint.r*light,tint.g*light,tint.b*light);
        }
      }
      const [left,right]=rings;
      for(let j=0;j<profile.length;j++){
        const k=(j+1)%profile.length;
        triangle(left[j],right[j],right[k]);triangle(left[j],right[k],left[k]);
      }
      for(let j=1;j<profile.length-1;j++){
        triangle(left[0],left[j],left[j+1],true);triangle(right[0],right[j+1],right[j],true);
      }
    }
  }
  function section(inner,outer,lo,hi,lean=0){
    const b=Math.min(.007,(hi-lo)/4,(outer-inner)/4);
    return [[inner+b,lo],[outer-b,lo],[outer,lo+b],[outer,hi-b],[outer-b,hi],
      [inner+b,hi],[inner,hi-b],[inner,lo+b]].map(([r,y])=>[r+lean*(y-lo),y]);
  }
  function strap({at,len},t,path,width){
    // Sweep the strap over the last slat and down behind it. Keep a
    // constant width and turn the inner edge with the outer bend.
    let prev;
    for(const [r,y,inside=r-.016,h=y] of path){
      const dt=width/(2*len*r);
      const next=[at(t-dt,y,r),at(t+dt,y,r),at(t+dt,h,inside),at(t-dt,h,inside)];
      if(prev)for(let j=0;j<4;j++){
        const k=(j+1)%4;
        batch.quad(metal,prev[j],prev[k],next[k],next[j]);
      }
      prev=next;
    }
  }
  function fastener({at,len},t,y,r,size){
    const center=at(t,y,r+.005);
    const rim=i=>at(t+size*Math.cos(i*tau/8)/(r*len),y+size*Math.sin(i*tau/8),r);
    for(let j=0;j<8;j++)batch.triangle(bolt,rim(j),rim(j+1),center);
  }

  // A small flared shoe gives each splayed support a level bearing on
  // the paving. The profile and base width are estimated below the seat.
  const feet=[];
  function shoe(f,t,r,head){
    const rim=(width,y)=>{
      const dt=width/(r*f.len);
      return [f.at(t-dt,y,r-width),f.at(t+dt,y,r-width),
        f.at(t+dt,y,r+width),f.at(t-dt,y,r+width)];
    };
    let bottom=rim(.052,.077);
    feet.push({foot:f.at(t,.077,r),head,corners:bottom});
    for(const [width,y] of [[.052,.092],[.036,.107]]){
      const top=rim(width,y);
      for(let j=0;j<4;j++){
        const k=(j+1)%4;
        batch.quad(metal,bottom[j],bottom[k],top[k],top[j]);
      }
      bottom=top;
    }
    batch.quad(metal,...bottom);
  }

  // The seat and back are separate on each face, with room for their iron ends.
  for(let i=0;i<5;i++){
    const r=2.255+i*.101,h=.492+i*.0035;
    boards(outside,section(r,r+.096,h-.043,h),.031,i);
    const lo=.502+i*.080,back=2.31-.27*(lo-.502);
    boards(outside,section(back-.035,back,lo,lo+.068,-.27),.021,i+3);
  }
  for(const f of outside){
    for(const t of [.11,.89]){
      const pt=(r,y)=>f.at(t,y,r);
      for(const [r,end,y,width] of [[2.47,2.56,.449,.056],[2.63,2.53,.420,.043]]){
        const head=pt(end,y);
        shoe(f,t,r,head);
        beam(batch,metal,pt(r,.096),head,width);
      }
      beam(batch,metal,pt(2.24,.444),pt(2.70,.456),.050);
      strap(f,t,[[2.25,.438],[2.323,.502],[2.22,.884],
        [2.212,.897,2.201,.886],[2.198,.903,2.196,.889],
        [2.166,.903,2.168,.889],[2.151,.895,2.164,.885],
        [2.146,.88,2.162,.878],[2.18,.752,2.196,.752]],.045);
      for(let j=0;j<5;j++){
        const h=.535+j*.08;fastener(f,t,h,2.31-.27*(h-.502)+.014,.010);
      }
    }
  }
  planterShade(parent,w,outside,feet);
  // Separate planting trough behind the benches and the iron-mounted centre box.
  for(const f of outside)batch.quad(metal,f.at(0,.077,2.04),f.at(1,.077,2.04),f.at(1,.18,2.04),f.at(0,.18,2.04));
  // Recessed toe rail and three horizontal courses behind the open legs.
  boards(outside,section(2.05,2.12,.115,.158),.005,1);
  for(let i=0;i<3;i++){
    const lo=.15+i*.194;
    boards(outside,section(2.10,2.17,lo,lo+.19),.005,i+1);
  }
  boards(outside,section(2.08,2.19,.724,.761),.005,4);
  for(let i=0;i<4;i++)boards(pedestal,section(.916,.961,.714+i*.188,.896+i*.188),.002,i);
  boards(pedestal,section(.89,1,1.452,1.525),.002,4);
  boards(pedestal,section(.89,.932,1.521,1.552),.002,2);
  for(const f of pedestal){
    // Return the dark liner below the wood cap around the open pedestal.
    batch.quad(metal,f.at(0,1.37,.90),f.at(1,1.37,.90),f.at(1,1.458,.90),f.at(0,1.458,.90));
    for(const end of [0,1]){
      const t=end?1-.032/f.len:.032/f.len;
      strap(f,t,[[.970,.714],[.970,1.452]],.064);
      for(const y of [.79,1.06,1.36])fastener(f,t,y,.972,.018);
    }
  }
  for(const side of [-1,1])beam(batch,metal,p(side*.55,1.506,-.52),p(side*.90,1.506,.66),.062);
  for(const d of [-.48,.60])beam(batch,metal,p(-.90,1.445,d),p(.90,1.445,d),.068);
  batch.floor(soil,crabBedRing(2.14).map(([x,d])=>{const [u,,v]=p(x,.714,d);return [u,v];}),.714);
  batch.floor(soil,pedestal.map(f=>{const [x,,z]=f.at(0,1.37,.943);return [x,z];}),1.37);
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geometry.computeVertexNormals();const timber=new THREE.Mesh(geometry,material);
  timber.name='Pier 39 topiary · planter and bench timber';timber.castShadow=true;timber.receiveShadow=true;parent.add(timber);
}

// The plaza photographs show rounded heads among the tall spikes.
// Reuse one small dome of folded florets across the eight planting beds.
function flowerHeads(parent,clusters){
  const positions=[],colors=[],indices=[];
  function vertex(x,y,z,light){
    positions.push(x,y,z);
    colors.push(light,light,light);
    return positions.length/3-1;
  }
  // The darker underside sinks into the leaf crown. It also closes
  // the spaces between petals when seen from across the plaza.
  const root=vertex(0,-.54,0,.18);
  const rim=[];
  for(let i=0;i<7;i++){
    const a=i*tau/6,c=Math.cos(a),s=Math.sin(a);
    const spread=i===0 ? 0 : .57;
    const h=i===0 ? .48 : .15+.06*Math.cos(a*3);
    const center=vertex(spread*c,h,spread*s,.59);
    if(i>0)rim.push(center);
    for(let k=0;k<10;k++){
      const phi=k*tau/10+a*.5,r=k%2 ? .33 : .45;
      const u=r*Math.cos(phi),v=r*Math.sin(phi);
      vertex(c*(spread+u)-s*v,h+.32*r-(i===0 ? 0 : .76*u),s*(spread+u)+c*v,k%2 ? .83 : 1.28);
      indices.push(center,center+(k+1)%10+1,center+k+1);
    }
  }
  rim.forEach((v,i)=>indices.push(root,v,rim[(i+1)%rim.length]));
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mat=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide});
  const mesh=new THREE.InstancedMesh(geo,mat,clusters.length);
  const matrix=new THREE.Matrix4(),scale=new THREE.Vector3();
  clusters.forEach(({point,angle,size,tint},i)=>{
    matrix.makeRotationY(angle).scale(scale.setScalar(size));
    matrix.setPosition(...point);
    mesh.setMatrixAt(i,matrix);
    mesh.setColorAt(i,tint);
  });
  mesh.name='Pier 39 topiary · clustered flowers';
  mesh.receiveShadow=true;
  parent.add(mesh);
}

export function buildCrabTopiary(batch,w,solid,parent,environment){
  const p=(x,y,d)=>w.point(x,y,d);
  const iron=solid('#57585a',.56),bronze=solid('#77766d',.47),stud=solid('#adb0a2',.39);
  const patina=new THREE.TextureLoader().load(new URL('./textures/pier-39-cast-metal.webp',import.meta.url).href);
  patina.colorSpace=THREE.SRGBColorSpace;patina.wrapS=patina.wrapT=THREE.RepeatWrapping;
  patina.anisotropy=4;
  for(const m of [iron,bronze,stud]){
    m.map=patina;m.bumpMap=patina;m.bumpScale=.009;
    m.metalness=.72;m.envMap=environment;m.envMapIntensity=1.03;
  }
  const soil=solid('#403722');
  planterJoinery(batch,w,solid,parent,soil);
  const leaves=['#493d2c','#6d5037','#794e38','#455f28','#637b32','#98a245'].map(c=>solid(c));
  const petals=['#fff9df','#d72a40','#f999bc','#ef283a'].map(c=>new THREE.Color(c));
  let seed=39;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const greens=['#3c642d','#284f28','#799942','#214424'].map(c=>new THREE.Color(c));
  const clusters=[];
  const {sprig,finish}=pierBedding(p,.714);
  // Plant in the corners of the octagonal trough as well as along each face.
  // Flower heads sit at different heights on a continuous bed of green foliage.
  for(let i=0;i<480;i++){
    const a=random()*tau;
    const outer=2.13*Math.cos(tau/16)/Math.cos((a+tau/16)%(tau/8)-tau/16);
    const r=Math.sqrt(random())*outer,x=r*Math.cos(a),d=r*Math.sin(a);
    if(Math.abs(x)<.90 && Math.abs(d)<.76)continue;
    // Lower the cream border and group the taller, red blooms
    // behind it, leaving sightlines to the timber pedestal.
    const high=.5+.5*Math.sin(5*a+1.1*Math.cos(4*d));
    const border=r>outer*.83;
    const h=.84+.10*random()+(border ? .055 : .155)*high+.07*(1-r/outer);
    const size=.15+.11*random();
    const clear=Math.abs(d)>.86 || Math.abs(x)>1.24-.52*Math.abs(d);
    if(clear){
      for(let j=0;j<6;j++){
        const spin=a+j*tau/6,stagger=.5+.5*Math.sin(2*x-3*d+2*j);
        sprig(x,d,spin,size*(.55+.42*stagger),h-.714+.065*stagger,size*.46,null,greens[(i+j)%4]);
      }
    }
    if(i%3===0)continue;
    const patch=Math.floor(7*a/tau+1.7*Math.cos(x*3-d));
    const petal=border ? petals[0] : high>.63 ? petals[i%2?1:3]
      : petals[THREE.MathUtils.euclideanModulo(patch,petals.length)];
    for(let j=0;j<4;j++){
      const angle=j*tau/4+a;
      const height=h+.064+.054*random()-.714,width=.033+.022*random();
      if(!clear)continue;
      const fx=x+.042*Math.cos(angle),fd=d+.042*Math.sin(angle);
      // Vary the spaces between groups without consuming any more
      // random samples from the sculpture's seeded sequence.
      if(border && Math.cos(a*9+.8*Math.sin(4*d))<-.14)continue;
      if(j===0 || (border && j===2)){
        sprig(fx,fd,angle,.062,height,width,null,greens[i%4]);
        const point=p(fx+.062*Math.cos(angle),.714+height-.024,fd+.062*Math.sin(angle));
        clusters.push({point,angle,size:width+(border ? .008 : .025),tint:petal});
      }else{
        sprig(fx,fd,angle,.056,height-.044,width,petal,greens[i%4]);
      }
    }
  }
  // Low foliage fills the trough lip below the taller flowering stems.
  for(const [i,[x,d]] of crabBedRing(2.04).entries()){
    const angle=tau*(i+1.5)/8,bx=2.04*Math.cos(angle),bd=2.04*Math.sin(angle);
    for(let j=0;j<16;j++){
      const t=(j+.5)/16,fx=x+(bx-x)*t,fd=d+(bd-d)*t;
      const outward=angle-tau/16;
      const rise=.18+.052*Math.sin(1.3*j+i);
      for(let k=0;k<3;k++)sprig(fx,fd,outward+k*tau/3+j,.092,rise,.084,null,greens[(i+j+k)%4]);
      if(j<2 || j>13){
        // Low trailers turn over the timber at the octagon corners.
        sprig(fx,fd,outward+.33*Math.sin(j+i),.205,.28,.077,null,greens[i%4],.124);
      }
    }
  }
  // Rivera's plaza photo shows a low skirt of small cream flowers with
  // taller, staggered spikes near the pedestal in Leclercq's side view.
  // Keep these groups deterministic without advancing the sculpture seed.
  const yellow=new THREE.Color('#ffed82');
  for(let i=0;i<8;i++){
    const angle=i*tau/8,c=Math.cos(angle),s=Math.sin(angle);
    for(let j=0;j<13;j++){
      const t=(j-6)*.106,r=1.73+.065*Math.sin(i+j*2.4);
      const x=c*r-s*t,d=s*r+c*t;
      for(let k=0;k<3;k++){
        const a=angle+k*tau/3+j;
        sprig(x,d,a,.132,.19+.066*Math.cos(i+j+k),.075,null,greens[(j+k)%4]);
      }
      if(Math.cos(j*.7+i*2)>.12){
        for(let k=0;k<3;k++)sprig(x,d,angle+k*2.4,.061,.27+.05*Math.sin(j+k),.036,petals[0],greens[k]);
      }
    }
    for(let j=0;j<5;j++){
      const t=.31*Math.cos(i*2.4)+(j-2)*.085,r=1.37+.06*Math.sin(j*4);
      const x=c*r-s*t,d=s*r+c*t;
      const height=.55-.068*Math.abs(j-2)+.06*Math.sin(i+j*3);
      const color=i%3===1?yellow:petals[i%2?0:3];
      const lean=angle+Math.sin(3*i+5*j);
      for(let k=0;k<2;k++)sprig(x,d,lean+k*tau/4,.055,height-.022*k,.052,color,greens[k]);
    }
  }
  finish(parent,'Pier 39 topiary · bedding plants');
  flowerHeads(parent,clusters);
  // Sweep oval cross sections along each forged limb. The arms flare on
  // approach to the hinged jaws, then end in separate, flattened curved tips.
  const parts=new Map();
  function limb(mat,knots){
    if(!parts.has(mat))parts.set(mat,{vertices:[],indices:[],uvs:[],seams:[]});
    const {vertices,indices,uvs,seams}=parts.get(mat);
    const curve=new THREE.CatmullRomCurve3(knots.map(([x,y,d])=>new THREE.Vector3(x,y,d)),false,'centripetal');
    const count=5*(knots.length-1),sides=14,base=vertices.length/3;
    let length=0,previous=curve.getPoint(0);
    for(let i=0;i<=count;i++){
      const t=i/count,q=curve.getPoint(t),axis=curve.getTangent(t);
      const normal=new THREE.Vector3(-axis.y,axis.x,0).normalize(),across=axis.clone().cross(normal).normalize();
      const j=Math.min(knots.length-2,Math.floor(i/5)),f=i/5-j;
      const width=THREE.MathUtils.lerp(knots[j][3],knots[j+1][3],f),thick=THREE.MathUtils.lerp(knots[j][4],knots[j+1][4],f);
      length+=q.distanceTo(previous);previous=q;
      const at=base+i*(sides+1);
      seams.push([at,at+sides]);
      const ring=Array.from({length:sides+1},(_,k)=>{
        uvs.push(k/sides,length*1.6);
        const v=q.clone().addScaledVector(normal,width*Math.cos(tau*k/sides)).addScaledVector(across,thick*Math.sin(tau*k/sides));
        return p(v.x,v.y,v.z);
      });
      for(const vertex of ring)vertices.push(...vertex);
      const prev=at-sides-1;
      if(i>0)for(let k=0;k<sides;k++){
        indices.push(prev+k,prev+k+1,at+k,prev+k+1,at+k+1,at+k);
      }
      if(i===0 || i===count)for(let k=1;k<sides-1;k++){
        if(i===0)indices.push(at,at+k+1,at+k);else indices.push(at,at+k,at+k+1);
      }
    }
  }
  for(const side of [-1,1]){
    for(let j=0;j<4;j++){
      // The bent sheet-metal legs splay at four different depths. Their
      // projecting knees are higher than the joints hidden under the plants.
      const d=-.72+j*.44,kneeX=1.58-j*.17,kneeY=3.47-j*.23;
      const toeX=.56+j*.11;
      limb(iron,[[side*.60,2.97,d,.095,.073],
        [side*(kneeX-.12),kneeY-.09,d-.16,.108,.067],
        [side*kneeX,kneeY,d-.18,.045,.040],
        [side*(kneeX-.035),kneeY-.24,d-.12,.134,.066],
        [side*(.74*kneeX+.26*toeX),2.43,d+.01,.077,.049],
        [side*toeX,1.53,d*.85+.12,.024,.023]]);
    }
    // One claw is higher and turns farther in over the shell than the other.
    const rise=side<0?.77:0;
    const arm=(x,y,d,r,b)=>{
      // The high claw tilts inward and toward the plaza, revealing its broad studded face.
      const tilt=side<0?Math.max(0,y-3.85)*.47:0;
      return [side*x+tilt,y,d+tilt*1.10,r,b];
    };
    limb(bronze,[arm(.61,2.69,0,.16,.16),arm(1.27,2.91+rise*.4,.06,.11,.12),
      arm(1.63,3.18+rise*.65,.02,.165,.095),arm(1.82,3.75+rise,.10,.042,.064)]);
    // A projecting folded plate interrupts the taper just below the palm.
    limb(iron,[arm(1.50,3.16+rise*.65,.045,.067,.048),arm(1.65,3.42+rise*.85,.065,.147,.071),
      arm(1.81,3.54+rise*.94,.08,.096,.049),arm(1.93,3.73+rise,.095,.010,.012)]);
    limb(iron,[arm(1.78,3.60+rise,.1,.11,.1),arm(1.78,3.98+rise,.12,.255,.15),
      arm(1.54,4.29+rise,.19,.30,.165),arm(1.38,4.37+rise,.21,.165,.14)]);
    limb(bronze,[arm(1.52,4.32+rise,.21,.18,.143),arm(1.22,4.42+rise,.24,.13,.12),
      arm(.93,4.39+rise,.27,.079,.09),arm(side<0?.40:.66,4.22+rise,.30,.008,.012)]);
    limb(iron,[arm(1.69,4.07+rise,.17,.16,.13),arm(1.39,4.12+rise,.23,.117,.10),
      arm(1.12,4.10+rise,.24,.074,.064),arm(side<0?.63:.87,3.89+rise,.30,.008,.012)]);
    for(let j=0;j<11;j++){
      const y=3.84+random()*.41,x=1.82-(y-3.84)*.56+(random()-.5)*.19;
      limb(stud,[arm(x,y+rise,.296,.028,.032),arm(x-.006,y+rise+.022,.354,.047,.042),arm(x-.014,y+rise+.043,.369,.018,.020)]);
    }
    const eyeHeight=side<0?3.88:3.67;
    limb(bronze,[arm(.27,3.32,.36,.044,.043),arm(.41,eyeHeight-.11,.52,.027,.028),
      arm(.64,eyeHeight,.59,.023,.025)]);
    limb(iron,[arm(.61,eyeHeight,.59,.03,.03),arm(.66,eyeHeight+.014,.60,.062,.062),
      arm(.716,eyeHeight+.02,.61,.011,.016)]);
  }
  for(const [mat,{vertices,indices,uvs,seams}] of parts){
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geo.setIndex(indices);
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
    geo.computeVertexNormals();
    const normals=geo.getAttribute('normal'),blend=new THREE.Vector3(),other=new THREE.Vector3();
    for(const [first,last] of seams){
      blend.fromBufferAttribute(normals,first).add(other.fromBufferAttribute(normals,last)).normalize();
      normals.setXYZ(first,blend.x,blend.y,blend.z);normals.setXYZ(last,blend.x,blend.y,blend.z);
    }
    const mesh=new THREE.Mesh(geo,mat);
    mesh.name='Crab Topiary · metalwork';mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);
  }
  // A low moss core carries separate cushions of succulents. The clusters
  // stand proud of the core, exposing pockets of brown moss between plants.
  const shell=(a,b)=>{
    const x=Math.cos(b)*Math.cos(a),y=Math.sin(b),d=Math.cos(b)*Math.sin(a);
    const lump=1+.14*Math.sin(7*x+3*d)*Math.cos(4*y-2*x)+.095*Math.sin(5*d-6*y);
    return [1.0*lump*x,3.01+.54*lump*y-.13*x,.70*lump*d];
  };
  for(let j=0;j<16;j++)for(let k=0;k<36;k++){
    const a=tau*k/36,b=(j/16-.5)*Math.PI;
    batch.quad(soil,p(...shell(a,b)),p(...shell(a+tau/36,b)),p(...shell(a+tau/36,b+Math.PI/16)),p(...shell(a,b+Math.PI/16)));
  }
  const clumps=145;
  for(let i=0;i<clumps;i++){
    const a=i*2.399963+.11*random(),b=Math.asin(1-2*(i+.5)/clumps);
    const center=new THREE.Vector3(...shell(a,b));
    const normal=new THREE.Vector3(Math.cos(b)*Math.cos(a),1.7*Math.sin(b),1.45*Math.cos(b)*Math.sin(a)).normalize();
    const u=new THREE.Vector3(-Math.sin(a),0,Math.cos(a)),v=normal.clone().cross(u).normalize();
    const family=Math.floor(random()*leaves.length),r=.075+.085*random();
    const count=3+Math.floor(random()*5);
    for(let head=0;head<count;head++){
      const spin=random()*tau,spread=head===0?0:r*(.65+random()*.56);
      const base=center.clone().addScaledVector(u,spread*Math.cos(spin)).addScaledVector(v,spread*Math.sin(spin));
      base.addScaledVector(normal,head===0?.075:.025);
      const size=head===0?r:r*(.48+.26*random());
      const leaf=leaves[head%4===3?Math.min(family+1,leaves.length-1):family];
      const tip=(angle,length,lift)=>{
        const q=base.clone().addScaledVector(u,length*Math.cos(angle)).addScaledVector(v,length*Math.sin(angle)).addScaledVector(normal,lift);
        return p(q.x,q.y,q.z);
      };
      for(let j=0;j<8;j++){
        const angle=spin+j*2.399963,length=size*(1-j*.067),lift=size*(.48+j*.064);
        batch.quad(leaf,tip(angle,0,0),tip(angle-.39,length*.77,lift*.70),
          tip(angle,length,lift),tip(angle+.39,length*.77,lift*.68));
      }
    }
  }
}
