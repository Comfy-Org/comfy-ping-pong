// Embarcadero Plaza. OSM steps 196667180/181 descend to court loop 196662083.
// Stone dimensions and the east landing are estimated from Dead.rabbit's
// Steuart Tower and Spear Tower photograph (April 2021).
import * as THREE from 'three';
import { allowFootprint } from './WalkableFootprint.js';

const lawnEnd = [[-349.6,-129],[-334.1,-128.6],[-334.6,-109.3],[-350.0,-109.7]];
const flights = [
  {from:[-333.67,-106.575], to:[-384.3,-107.44], center:25.53, link:[[-359.2,-104.4],[-359.2,-109.7]]},
  {from:[-383.8,-132.42], to:[-333.17,-131.555], center:24.6, link:[[-359.2,-134.1],[-359.2,-129]]},
  {from:[-333.17,-131.555], to:[-333.67,-106.575], center:12.54},
];
const sphere = {x:-336.9,z:-118.6,radius:.62,halfBase:.76};
const soilY=.142, capY=.166, toeY=.025;
const low = .024, rise = .15, top = low + 3*rise, tread = .44, halfWidth = 1.85;

const apronDepth=2.5;

// Section through the street-facing slope for the projected tree shadows.
// At both ends of the row the paved walk continues past the raised terrace.
export function courtApronSection(x){
  const {from:[a,b],to:[c,d]}=flights[0];
  if(x<c || x>a)return null;
  const slope=(d-b)/(c-a);
  const rim=b+(x-a)*slope;
  return {rim,toe:rim+apronDepth*Math.hypot(1,slope),low,top,slope};
}

export function allowBocceTerrace(extend, colliders) {
  allowFootprint(lawnEnd,extend,.1);
  for (const {from,to,center,link} of flights) {
    if (link) {
      const [[x,z],[,endZ]] = link;
      extend(x-halfWidth+.38,x+halfWidth-.38,Math.min(z,endZ)-.2,Math.max(z,endZ)+.2);
    }
    // Short sections follow the curb angle without cutting into either path.
    const dx=to[0]-from[0], dz=to[1]-from[1], length=Math.hypot(dx,dz);
    for (const [start,end] of [[0,center-halfWidth],[center+halfWidth,length]]) {
      for (let a=start;a<end;a+=2) {
        const b=Math.min(a+2,end);
        const x0=from[0]+dx*a/length,x1=from[0]+dx*b/length;
        const z0=from[1]+dz*a/length,z1=from[1]+dz*b/length;
        colliders.push({minX:Math.min(x0,x1)-.21,maxX:Math.max(x0,x1)+.21,
          minZ:Math.min(z0,z1)-.21,maxZ:Math.max(z0,z1)+.21,name:'terrace curb'});
      }
    }
  }
  const {x,z,radius} = sphere;
  colliders.push({minX:x-radius,maxX:x+radius,minZ:z-radius,maxZ:z+radius,name:'stone sphere'});
}

// The older court photograph shows low grass with uneven clover patches.
// Only the near view needs individual blades. The existing lawn supplies
// the color and clover flecks at the distance of the One Market view.
function courtGroundcover(parent,lawn,fringe){
  let seed=196662083;
  const random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  function tuft(flowered){
    const positions=[],colors=[];
    const triangle=(a,b,c,base,tip)=>{
      positions.push(...a,...b,...c);colors.push(base.r,base.g,base.b,
        base.r,base.g,base.b,tip.r,tip.g,tip.b);
    };
    const green=new THREE.Color('#527153'),sunlit=new THREE.Color('#829567');
    for(let i=0;i<12;i++){
      const a=i*2.4+random()*.35,x=(random()-.5)*.10,z=(random()-.5)*.10;
      const h=.022+.031*random(),dx=.011*Math.cos(a),dz=.011*Math.sin(a);
      triangle([x-dz*.25,0,z+dx*.25],[x+dz*.25,0,z-dx*.25],[x+dx,h,z+dz],green,sunlit);
    }
    if(flowered){
      const leaf=new THREE.Color('#63865a'),white=new THREE.Color('#dedec5'),shade=new THREE.Color('#adb592');
      for(let i=0;i<5;i++){
        const x=(random()-.5)*.19,z=(random()-.5)*.19,y=.022+.019*random();
        for(let j=0;j<3;j++){
          const a=j*2.094+i,dx=.014*Math.cos(a),dz=.014*Math.sin(a);
          triangle([x,.009,z],[x+dx*.68-dz*.35,.014,z+dz*.68+dx*.35],
            [x+dx,.018,z+dz],green,leaf);
          triangle([x,.009,z],[x+dx,.018,z+dz],[x+dx*.68+dz*.35,.014,z+dz*.68-dx*.35],green,leaf);
        }
        if(i%2===0){
          triangle([x-.0015,.006,z],[x+.0015,.006,z],[x+.004,y,z],green,leaf);
          for(let j=0;j<7;j++){
            const a=j*2*Math.PI/7,b=(j+1)*2*Math.PI/7;
            triangle([x+.004+.007*Math.cos(a),y,z+.007*Math.sin(a)],
              [x+.004+.007*Math.cos(b),y,z+.007*Math.sin(b)],[x+.004,y+.005,z],shade,white);
          }
        }
      }
    }
    const shape=new THREE.BufferGeometry();
    shape.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    shape.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    shape.computeVertexNormals();return shape;
  }
  const inside=(x,z)=>{
    let inLawn=false;
    for(let i=0,j=lawn.length-1;i<lawn.length;j=i++){
      const [a,b]=lawn[i],[c,d]=lawn[j];
      if((b>z)!==(d>z) && x<a+(c-a)*(z-b)/(d-b))inLawn=!inLawn;
    }
    return inLawn && (Math.abs(x-sphere.x)>.86 || Math.abs(z-sphere.z)>.86);
  };
  const forms=[tuft(false),tuft(true)], pose=new THREE.Object3D();
  // Both sides of the low blades pick up diffuse skylight from the turf.
  const material=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide});
  const xs=lawn.map(p=>p[0]),zs=lawn.map(p=>p[1]);
  const minX=Math.min(...xs),maxX=Math.max(...xs),minZ=Math.min(...zs),maxZ=Math.max(...zs);
  for(let left=minX;left<maxX;left+=12){
    const mid=left+6,centerZ=(minZ+maxZ)/2;
    const groups=[[],[]];
    for(let i=0;i<120;i++){
      const cx=left+random()*12,cz=minZ+random()*(maxZ-minZ),spread=.17+random()*.97;
      const blooming=random()<.46;
      for(let j=0;j<11;j++){
        const a=random()*Math.PI*2,r=Math.sqrt(random())*spread;
        const x=cx+Math.cos(a)*r,z=cz+Math.sin(a)*r;
        if(!inside(x,z) || !inside(x+.13,z+.13) || !inside(x-.13,z-.13))continue;
        pose.position.set(x-mid,0,z-centerZ);pose.rotation.y=random()*Math.PI*2;
        pose.scale.setScalar(.66+random()*.64);pose.updateMatrix();
        groups[blooming && random()<.53?1:0].push(pose.matrix.clone());
      }
    }
    // Shorter tufts along the inside of the cap break up the clipped
    // grass line. Share the existing nearby patches and their draw calls.
    for(const [x,z] of fringe){
      if(x<left || x>=left+12 || !inside(x,z))continue;
      pose.position.set(x-mid,0,z-centerZ);
      pose.rotation.y=random()*Math.PI*2;
      pose.scale.setScalar(.78+random()*.54);
      pose.updateMatrix();
      groups[0].push(pose.matrix.clone());
    }
    const near=new THREE.Group();
    groups.forEach((poses,i)=>{
      if(!poses.length)return;
      const mesh=new THREE.InstancedMesh(forms[i],material,poses.length);
      poses.forEach((m,j)=>mesh.setMatrixAt(j,m));
      mesh.receiveShadow=true;near.add(mesh);
    });
    const patch=new THREE.LOD();patch.name='Bocce lawn groundcover';
    patch.position.set(mid,soilY+.001,centerZ);
    patch.addLevel(near,0);patch.addLevel(new THREE.Group(),23,.1);parent.add(patch);
  }
}

function buildEdge(w,center,ground,stone,cap,joint,pointing,rail) {
  const ring = (a,b,d0,d1) => [[a,d0],[b,d0],[b,d1],[a,d1]].map(([u,d])=>{
    const [x,,z]=w.point(u,0,d);
    return [x,z];
  });
  // The outer pavement rises gently to the rim, leaving the central loop level.
  const heightAt=(x,z)=>{
    const d=-(x-w.origin[0])*w.tz+(z-w.origin[1])*w.tx;
    return low+(top-low)*Math.max(0,Math.min(1,(d+apronDepth)/apronDepth));
  };
  ground.floor(stone,ring(0,w.length,-apronDepth,0),heightAt);
  for (const [start,end] of [[0,center-halfWidth],[center+halfWidth,w.length]]) {
    // The photograph shows a continuous ledge on the lawn side. Shorter
    // stones sit back from its nose, with pale runs beneath their joints.
    // Both courses fit within the existing curb footprint.
    const ledge=top-.16;
    const lowerCount=Math.ceil((end-start)/1.65);
    for(let i=0;i<lowerCount;i++){
      const a=start+(end-start)*i/lowerCount,b=start+(end-start)*(i+1)/lowerCount;
      w.box(stone,a+.006,b-.006,-.025,ledge-.018,-.16,.23);
      w.box(cap,a+.006,b-.006,ledge-.018,ledge,-.16,.25);
      if(i+1<lowerCount)
        w.box(pointing,b-.006,b+.006,-.025,ledge-.006,-.15,.223);
    }
    const upperCount=Math.ceil((end-start)/.83);
    for(let i=0;i<upperCount;i++){
      const a=start+(end-start)*i/upperCount,b=start+(end-start)*(i+1)/upperCount;
      w.box(stone,a+.006,b-.006,ledge,top+.105,-.16,.012);
      w.box(cap,a+.006,b-.006,top+.105,top+.13,-.19,.024);
      if(i+1<upperCount)
        w.box(pointing,b-.006,b+.006,ledge,top+.124,-.15,.004);
      if(i%4!==1 && i+1<upperCount){
        const drip=.035+.047*(.5+.5*Math.sin(i*4.7+start));
        // Short mineral trails run off the lip onto the darker faces.
        w.batch.quad(pointing,w.point(b-.014,top+.105,.013),w.point(b+.008,top+.105,.013),
          w.point(b-.003,top+.094-drip*.40,.013),w.point(b-.009,top+.094-drip*.40,.013));
        w.batch.triangle(pointing,w.point(b-.009,top+.094-drip*.40,.013),
          w.point(b-.003,top+.094-drip*.40,.013),w.point(b-.011,top+.091-drip,.013));
      }
    }
  }
  const a=center-halfWidth,b=center+halfWidth;
  for (let step=0;step<3;step++) {
    const front=step*tread, h=top-step*rise;
    ground.floor(stone,ring(a,b,front,front+tread),h);
    w.panel(stone,a,b,h-rise,h,front+tread);
    w.panel(cap,a,b,h-.014,h,front+tread+.002);
    // The step noses have narrow joints continued down the riser. Stagger
    // adjacent courses as in the view behind the stone sphere.
    for(let u=a+.58+(step%2)*.48;u<b-.10;u+=1.21){
      ground.floor(joint,ring(u-.005,u+.005,front,front+tread),h+.001);
      w.panel(joint,u-.005,u+.005,h-rise,h,front+tread+.003);
    }
  }
  if (rail) {
    for (const u of [a+.10,b-.10]) {
      for (const [d,h] of [[-.14,top],[1.24,low+rise]]) {
        w.box(rail,u-.023,u+.023,h,h+.83,d-.023,d+.023);
      }
      const upright = wallHeight => [w.point(u-.027,top+wallHeight,-.29),
        w.point(u+.027,top+wallHeight,-.29),w.point(u+.027,low+rise+wallHeight,1.39),
        w.point(u-.027,low+rise+wallHeight,1.39)];
      const bot=upright(.80),upper=upright(.85);
      w.batch.quad(rail,...bot);
      w.batch.quad(rail,...upper);
      for (let i=0;i<4;i++) w.batch.quad(rail,bot[i],bot[(i+1)%4],upper[(i+1)%4],upper[i]);
    }
  }
  // Close the triangular ends of the graded apron, including the west returns.
  for (const u of [0,w.length]) {
    w.batch.triangle(stone,w.point(u,low,-apronDepth),w.point(u,low,0),w.point(u,top,0));
  }
}

// The Ferry Bocce League's courts-palms photograph shows a low stone
// perimeter with a broad toe, a slightly proud cap and grass just below it.
// Sections and joint spacing are estimates in metres. Positive offsets face
// the planting, keeping the full raised section inside the surveyed lawn.
function planterBeds(parent,ground,lawn,courts,stone,cap,solid,walk){
  const batch=ground.batch;
  const [south,north]=courts;
  // Follow the outer boundary from one side of the west entrance to the
  // other. Let the short returns finish against the existing court boards.
  const ends=[...lawn.slice(3,-1),...lawn.slice(0,3)];
  ends[0]=[north[2][0]+.02,lawn[3][1]];
  ends[ends.length-1]=[south[1][0]-.05,lawn[2][1]];
  ground.floor(walk,[ends[0],ends[1],ends.at(-2),ends.at(-1)],.014);
  const edges=ends.slice(1).map(([x,z],i)=>{
    const dx=x-ends[i][0],dz=z-ends[i][1],length=Math.hypot(dx,dz);
    return {length,nx:dz/length,nz:-dx/length};
  });
  // Bisect the corners once so the slab, bevel, lip and shade turn together.
  const corners=ends.map(([x,z],i)=>{
    const a=edges[i-1]??edges[0],b=edges[i]??edges.at(-1);
    const scale=1/(1+a.nx*b.nx+a.nz*b.nz);
    return d=>[x+d*(a.nx+b.nx)*scale,z+d*(a.nz+b.nz)*scale];
  });
  const shadePositions=[],shadeColors=[],fringe=[];
  const face=stone.clone(),foot=stone.clone(),mortar=solid('#424843');
  face.onBeforeCompile=stone.onBeforeCompile;
  face.color.setScalar(.68);
  foot.color.setScalar(.84);
  const lift=([x,z],y)=>[x,y,z];
  // Each straight run has one continuous foundation under the individual
  // stones. Only the east run is broken, where it meets the sphere plinth.
  for(const [i,{length}] of edges.entries()){
    const at=(s,d)=>{
      const [x,z]=corners[i](d),[u,v]=corners[i+1](d);
      return [x+(u-x)*s/length,z+(v-z)*s/length];
    };
    const point=(s,d,y)=>lift(at(s,d),y);
    const band=(a,b,d,e)=>[at(a,d),at(b,d),at(b,e),at(a,e)];
    const station=z=>length*(z-ends[i][1])/(ends[i+1][1]-ends[i][1]);
    const runs=ends[i]===lawn[6] ? [
      [0,station(sphere.z+sphere.halfBase)],
      [station(sphere.z-sphere.halfBase),length],
    ] : [[0,length]];
    for(const [start,end] of runs){
      const side=(mat,a,b,d,y,e,h)=>batch.quad(mat,
        point(a,d,y),point(b,d,y),point(b,e,h),point(a,e,h));
      function shade(d,e,y,from,to){
        const ring=band(start,end,d,e);
        for(const j of [0,1,2,0,2,3]){
          shadePositions.push(...lift(ring[j],y));
          shadeColors.push(.012,.017,.022,j<2?from:to);
        }
      }
      ground.floor(foot,band(start,end,-.055,.15),toeY);
      side(face,start,end,-.055,-.04,-.055,toeY);
      side(mortar,start,end,.127,toeY,.127,capY-.006);
      // Register a single continuous walking height per run. The narrow
      // stone joints and edge bevels are visual, never steps for the player.
      ground.floor(mortar,band(start,end,.11,.266),capY-.006);
      const count=Math.round((end-start)/1.43);
      for(let j=0;j<count;j++){
        const a=start+(end-start)*j/count+.004,b=start+(end-start)*(j+1)/count-.004;
        side(face,a,b,.114,toeY,.114,capY-.032);
        side(mortar,a,b,.114,capY-.032,.101,capY-.024);
        side(stone,a,b,.101,capY-.024,.101,capY-.008);
        side(cap,a,b,.101,capY-.008,.109,capY);
        batch.floor(stone,band(a,b,.109,.266),capY);
        side(cap,a,b,.266,capY,.272,capY-.006);
        side(face,a,b,.272,capY-.006,.272,soilY-.006);
        for(const s of [a,b]){
          batch.quad(face,point(s,.114,toeY),point(s,.27,toeY),
            point(s,.266,capY),point(s,.109,capY));
        }
      }
      for(let s=start+.12;s<end-.12;s+=.058){
        const cluster=Math.sin(s*4.5+i)+Math.sin(s*1.17);
        if(cluster>-.6)fringe.push(at(s,.334+.04*Math.cos(s*57)));
        if(cluster>.62)fringe.push(at(s+.024,.405+.063*Math.sin(s*38)));
      }
      // Near-black contact inside the reveal, fading across the ledge.
      // Keep the path and turf falloffs independent of the time of day.
      shade(.114,.082,toeY+.001,.63,.31);
      shade(.082,-.055,toeY+.001,.31,.025);
      const pathY=i===0 || i===edges.length-1 ? .015 : .013;
      shade(-.055,-.084,pathY,.46,.20);
      shade(-.084,-.19,pathY,.20,0);
      shade(.272,.31,soilY+.001,.51,.21);
      shade(.31,.415,soilY+.001,.21,0);
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(shadePositions,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(shadeColors,4));
  const shade=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({
    vertexColors:true,side:THREE.DoubleSide,transparent:true,depthWrite:false,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
  }));
  shade.name='Bocce planter contact shade';
  parent.add(shade);
  // Both lanes remain below the grass. Trace their outside edges instead
  // of drawing a solid lawn through the middle of the playing surfaces.
  const grass=[...corners.map(c=>c(.269)),south[2],south[3],south[4],north[1],north[2]];
  return {grass,fringe};
}

export function buildBocceTerrace(parent,ground,wall,solid,lawn,courts,walk) {
  const stone=solid('#ffffff',.92);
  const aggregate=new THREE.TextureLoader().load(new URL('./textures/bocce-terrace-stone.webp',import.meta.url).href);
  aggregate.colorSpace=THREE.SRGBColorSpace;aggregate.wrapS=aggregate.wrapT=THREE.RepeatWrapping;
  aggregate.repeat.setScalar(1.65);aggregate.anisotropy=8;
  stone.map=aggregate;stone.bumpMap=aggregate;stone.bumpScale=.0013;
  stone.userData.groundTiling=true;stone.name='Bocce terrace aggregate';
  // Project side faces vertically so granular stone keeps its scale where
  // the horizontal walkway turns down on the risers and the plinth.
  stone.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`
      #include <uv_vertex>
      if(abs(normal.y)<.5){
        vec2 face=vec2(abs(normal.x)>.5?position.z:position.x,position.y);
        vMapUv=(mapTransform*vec3(face,1.)).xy;
        vBumpMapUv=vMapUv;
      }`);
  };
  const cap=stone.clone();
  cap.onBeforeCompile=stone.onBeforeCompile;
  cap.color.setScalar(1.16);cap.emissive.set('#849497');cap.emissiveIntensity=.115;
  const joint=solid('#565c59');
  const pointing=stone.clone();pointing.onBeforeCompile=stone.onBeforeCompile;
  pointing.name='Bocce recessed pointing';pointing.color.setScalar(1.52);
  pointing.emissive.set('#abb7b7');pointing.emissiveIntensity=.34;
  const turf=solid('#ffffff',.98);
  turf.map=new THREE.TextureLoader().load(new URL('./textures/bocce-lawn.webp',import.meta.url).href);
  turf.map.colorSpace=THREE.SRGBColorSpace;
  turf.map.wrapS=turf.map.wrapT=THREE.RepeatWrapping;
  turf.map.repeat.setScalar(.68);turf.map.anisotropy=8;
  turf.userData.groundTiling=true;
  const {grass,fringe}=planterBeds(parent,ground,lawn,courts,stone,cap,solid,walk);
  ground.floor(turf,grass,soilY);
  courtGroundcover(parent,grass,fringe);
  const rail=solid('#4c6069',.48);
  for (const {from,to,center,link} of flights) buildEdge(wall(from,to),center,ground,stone,cap,joint,pointing,link && rail);
  const {x,z,radius,halfBase}=sphere;
  const base=wall([x-halfBase,z],[x+halfBase,z]);
  const plinth=stone.clone();
  plinth.onBeforeCompile=shader=>{
    stone.onBeforeCompile(shader);
    shader.vertexShader='varying vec2 plinthOffset;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      `#include <begin_vertex>\n plinthOffset=position.xz-vec2(${x},${z});`);
    shader.fragmentShader='varying vec2 plinthOffset;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      float damp=length(plinthOffset)+.018*sin(18.*plinthOffset.x)*sin(29.*plinthOffset.y);
      diffuseColor.rgb*=mix(vec3(.32,.41,.32),vec3(1.),smoothstep(.26,.56,damp));
    `);
  };
  const seat=soilY+.095;
  base.box(plinth,0,base.length,-.035,seat,-halfBase,halfBase);
  // A sphere has continuous normals and UVs. The silvery aggregate and
  // irregular dark growth near the base follow the 2021 court photograph.
  const map=new THREE.TextureLoader().load(new URL('./textures/bocce-sphere-stone.webp',import.meta.url).href);
  map.colorSpace=THREE.SRGBColorSpace;
  map.wrapS=THREE.RepeatWrapping;
  map.anisotropy=4;
  const orb=new THREE.Mesh(new THREE.SphereGeometry(radius,48,32),
    new THREE.MeshStandardMaterial({map,roughness:.91,emissiveMap:map,
      emissive:'#bdcbd1',emissiveIntensity:.29}));
  orb.name='Bocce terrace stone sphere';
  orb.position.set(x,seat-.05+radius,z);
  orb.castShadow=orb.receiveShadow=true;
  parent.add(orb);
}
