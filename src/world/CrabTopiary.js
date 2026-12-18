// Jeff Brees' Crab Topiary (2003). Proportions estimated from the Port's
// catalog and the plaza photographs by Michael Rivera and besopha.
import * as THREE from 'three';
import {beam} from './WaterfrontFixtures.js';

export const benchRadius=2.76;
const tau=2*Math.PI;
export function crabBedRing(radius){
  return Array.from({length:8},(_,i)=>{
    const angle=tau*(i+.5)/8;
    return [radius*Math.cos(angle),radius*Math.sin(angle)];
  });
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
          rings[end].push({pos:at(x,y,r),u:.61*i+.37*course+x*length*.72,v});
        }
        v+=Math.hypot(nextR-r,nextY-y)*4.3;
      }
      function triangle(a,b,c){
        for(const q of [a,b,c]){positions.push(...q.pos);uv.push(q.u,q.v);colors.push(tint.r,tint.g,tint.b);}
      }
      const [left,right]=rings;
      for(let j=0;j<profile.length;j++){
        const k=(j+1)%profile.length;
        triangle(left[j],right[j],right[k]);triangle(left[j],right[k],left[k]);
      }
      for(let j=1;j<profile.length-1;j++){
        triangle(left[0],left[j],left[j+1]);triangle(right[0],right[j+1],right[j]);
      }
    }
  }
  function section(inner,outer,lo,hi,lean=0){
    const b=Math.min(.007,(hi-lo)/4,(outer-inner)/4);
    return [[inner+b,lo],[outer-b,lo],[outer,lo+b],[outer,hi-b],[outer-b,hi],
      [inner+b,hi],[inner,hi-b],[inner,lo+b]].map(([r,y])=>[r+lean*(y-lo),y]);
  }
  function strap({at,len},t,path,width){
    const dt=width/(2*len*path[0][0]);
    for(let j=1;j<path.length;j++){
      const [a,h]=path[j-1],[b,k]=path[j];
      const point=(side,r,y)=>at(t+side*dt,y,r);
      const thickness=.016;
      batch.quad(metal,point(-1,a,h),point(1,a,h),point(1,b,k),point(-1,b,k));
      batch.quad(metal,point(1,a-thickness,h),point(-1,a-thickness,h),point(-1,b-thickness,k),point(1,b-thickness,k));
      for(const side of [-1,1])batch.quad(metal,point(side,a,h),point(side,b,k),point(side,b-thickness,k),point(side,a-thickness,h));
    }
  }
  function fastener({at,len},t,y,r,size){
    const center=at(t,y,r+.005);
    const rim=i=>at(t+size*Math.cos(i*tau/8)/(r*len),y+size*Math.sin(i*tau/8),r);
    for(let j=0;j<8;j++)batch.triangle(bolt,rim(j),rim(j+1),center);
  }

  // The seat and back are separate on each face, with room for their iron ends.
  for(let i=0;i<5;i++){
    const r=2.255+i*.101,h=.492+i*.0035;
    boards(outside,section(r,r+.096,h-.043,h),.031,i);
    const lo=.502+i*.080,back=2.31-.27*(lo-.502);
    boards(outside,section(back-.035,back,lo,lo+.068,-.27),.043,i+3);
  }
  for(const f of outside){
    for(const t of [.11,.89]){
      const pt=(r,y)=>f.at(t,y,r);
      beam(batch,metal,pt(2.47,.080),pt(2.56,.449),.056);
      beam(batch,metal,pt(2.63,.082),pt(2.53,.420),.043);
      beam(batch,metal,pt(2.24,.444),pt(2.70,.456),.050);
      strap(f,t,[[2.25,.438],[2.32,.50],[2.22,.878]],.042);
      for(let j=0;j<5;j++){
        const h=.535+j*.08;fastener(f,t,h,2.31-.27*(h-.502)+.012,.010);
      }
    }
  }
  // Separate planting trough behind the benches and the iron-mounted centre box.
  for(const f of outside)batch.quad(metal,f.at(0,.077,2.04),f.at(1,.077,2.04),f.at(1,.18,2.04),f.at(0,.18,2.04));
  boards(outside,section(2.10,2.17,.138,.731),.005,2);
  boards(outside,section(2.08,2.19,.724,.761),.005,4);
  for(let i=0;i<4;i++)boards(pedestal,section(.916,.961,.714+i*.188,.896+i*.188),.002,i);
  boards(pedestal,section(.89,1,1.452,1.525),.002,4);
  boards(pedestal,section(.89,.932,1.521,1.552),.002,2);
  for(const f of pedestal){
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
  const petals=['#fff9df','#ca2348','#f999bc','#e82c37'].map(c=>new THREE.Color(c));
  let seed=39;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const sprigs=[],sprigUV=[],sprigTint=[];
  const greens=['#517337','#456932','#769449','#365d2d'].map(c=>new THREE.Color(c));
  // Root each bent stem at soil level. The broad leaves and small florets
  // are alpha-cut silhouettes and retain their shape when seen edge on in groups.
  function sprig(x,d,angle,spread,height,width,flower,green){
    const cs=Math.cos(angle),sn=Math.sin(angle);
    const ends=flower?[.503,.997]:[.003,.497];
    const bands=flower?[0,.60,.86,1]:[0,.50,1];
    const vertex=(side,t)=>{
      const dx=spread*t*t;
      sprigs.push(...p(x+dx*cs-side*width*sn,.714+height*t,d+dx*sn+side*width*cs));
      sprigUV.push(ends[side<0?0:1],t);
      const tint=t>=.60 && flower?flower:green;
      sprigTint.push(tint.r,tint.g,tint.b);
    };
    for(let j=1;j<bands.length;j++){
      const lo=bands[j-1],hi=bands[j];
      vertex(-1,lo);vertex(1,lo);vertex(1,hi);
      vertex(-1,lo);vertex(1,hi);vertex(-1,hi);
    }
  }
  // Plant in the corners of the octagonal trough as well as along each face.
  // Flower heads sit at different heights on a continuous bed of green foliage.
  for(let i=0;i<480;i++){
    const a=random()*tau;
    const outer=2.13*Math.cos(tau/16)/Math.cos((a+tau/16)%(tau/8)-tau/16);
    const r=Math.sqrt(random())*outer,x=r*Math.cos(a),d=r*Math.sin(a);
    if(Math.abs(x)<.90 && Math.abs(d)<.76)continue;
    const h=.84+.14*random()+.08*Math.sin(3*x+2*d);
    const size=.15+.11*random();
    const clear=Math.abs(d)>.86 || Math.abs(x)>1.24-.52*Math.abs(d);
    if(clear){
      for(let j=0;j<6;j++){
        const spin=a+j*tau/6,stagger=.5+.5*Math.sin(2*x-3*d+2*j);
        sprig(x,d,spin,size*(.55+.42*stagger),h-.714+.065*stagger,size*.46,null,greens[(i+j)%4]);
      }
    }
    if(i%3===0)continue;
    const patch=Math.floor(4*a/tau+1.7*Math.cos(x*3-d));
    const petal=petals[THREE.MathUtils.euclideanModulo(patch,petals.length)];
    for(let j=0;j<4;j++){
      const angle=j*tau/4+a;
      const height=h+.095+.041*random()-.714,width=.058+.032*random();
      if(!clear)continue;
      const fx=x+.042*Math.cos(angle),fd=d+.042*Math.sin(angle);
      sprig(fx,fd,angle,.056,height,width*1.24,petal,greens[i%4]);
      sprig(fx,fd,angle+1.5,.048,height*.94,width,petal,greens[(i+1)%4]);
    }
  }
  // Low foliage fills the trough lip below the taller flowering stems.
  for(const [i,[x,d]] of crabBedRing(2.04).entries()){
    const angle=tau*(i+1.5)/8,bx=2.04*Math.cos(angle),bd=2.04*Math.sin(angle);
    for(let j=0;j<16;j++){
      const t=(j+.5)/16,fx=x+(bx-x)*t,fd=d+(bd-d)*t;
      for(let k=0;k<3;k++)sprig(fx,fd,angle+k*tau/3+j,.092,.16+.047*Math.sin(j+i),.084,null,greens[(i+j+k)%4]);
    }
  }
  const atlas=new THREE.TextureLoader().load(new URL('./textures/pier-39-bedding-plants.webp',import.meta.url).href);
  atlas.colorSpace=THREE.SRGBColorSpace;atlas.anisotropy=4;
  const bedding=new THREE.MeshStandardMaterial({map:atlas,alphaTest:.38,roughness:.83,vertexColors:true,side:THREE.DoubleSide});
  // Use a rounded clump normal for daylight on both sides of a thin leaf.
  bedding.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',
      '#include <normal_fragment_begin>\nnormal=normalize(normal+mat3(viewMatrix)*vec3(0.,.80,0.));');
  };
  const plantGeometry=new THREE.BufferGeometry();
  plantGeometry.setAttribute('position',new THREE.Float32BufferAttribute(sprigs,3));
  plantGeometry.setAttribute('uv',new THREE.Float32BufferAttribute(sprigUV,2));
  plantGeometry.setAttribute('color',new THREE.Float32BufferAttribute(sprigTint,3));
  plantGeometry.computeVertexNormals();
  const bed=new THREE.Mesh(plantGeometry,bedding);bed.name='Pier 39 topiary · bedding plants';
  bed.receiveShadow=true;parent.add(bed);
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
