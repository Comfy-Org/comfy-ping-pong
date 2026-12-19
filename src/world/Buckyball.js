// The Exploratorium lists a height of 25 ft and 4,500 LEDs. Shell radii,
// guard and supports are estimates from Jeremy Ambers' photos for the studio.
import * as THREE from 'three';
import { pierPoint } from './PierOne.js';

const [x,z]=pierPoint([-582.72,31.36]); // OSM node 6433062291
const guardRadius=2.65;
export function addBuckyballColliders(colliders){
  const bands=16, step=2*guardRadius/bands;
  for(let i=0;i<bands;i++){
    const lo=-guardRadius+i*step,halfWidth=Math.sqrt(guardRadius**2-(lo+step/2)**2);
    colliders.push({name:'Buckyball guard',minX:x-halfWidth,maxX:x+halfWidth,minZ:z+lo,maxZ:z+lo+step});
  }
}

function fullerene(){
  // Truncate each directed edge of a regular icosahedron a third of the way
  // from its origin. The nearest pairs now outline pentagons and hexagons.
  const poles=[new THREE.Vector3(0,1,0),new THREE.Vector3(0,-1,0)];
  for(const sign of [-1,1])for(let i=0;i<5;i++){
    const a=(2*i+(sign<0?1:0))*Math.PI/5;
    poles.push(new THREE.Vector3(2*Math.cos(a),sign,2*Math.sin(a)).divideScalar(Math.sqrt(5)));
  }
  const vertices=[];
  for(const a of poles)for(const b of poles){
    if(Math.abs(a.dot(b)-1/Math.sqrt(5))<1e-7)vertices.push(a.clone().lerp(b,1/3).normalize());
  }
  const edges=[],length=Math.min(...vertices.slice(1).map(p=>p.distanceTo(vertices[0])));
  for(let i=0;i<vertices.length;i++)for(let j=0;j<i;j++){
    if(Math.abs(vertices[i].distanceTo(vertices[j])-length)<1e-7)edges.push([i,j]);
  }
  return {vertices,edges};
}

function lightChannels(positions,uv,time){
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  const material=new THREE.ShaderMaterial({
    uniforms:{clock:time},side:THREE.DoubleSide,
    vertexShader:`
      varying vec2 lens; varying vec3 location;
      void main(){lens=uv;location=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
    `,
    fragmentShader:`
      uniform float clock; varying vec2 lens; varying vec3 location;
      void main(){
        float dist=length(vec2(lens.x*1.23,(fract(lens.y)-.5)*2.85));
        float aa=clamp(fwidth(dist),.03,.8);
        float lamp=1.-smoothstep(.64-aa*.5,.64+aa*.5,dist);
        lamp=mix(lamp,.28,smoothstep(.42,1.3,fwidth(lens.y)));
        float phase=dot(location,vec3(.75,.36,-.84))+.70*sin(location.y*.83-clock*.29)+clock*.54;
        float wave=.5+.5*cos(phase);
        vec3 hue=mix(vec3(1.,.24,.43),vec3(1.,.90,.64),.5+.5*cos(phase*.49-clock*.19));
        hue=mix(hue,vec3(.20,.48,1.),smoothstep(.36,.94,sin(clock*.12-1.3))*.83);
        vec3 luminous=hue*(.90+1.75*wave);
        gl_FragColor=vec4(mix(vec3(.20,.175,.185)+hue*(.14+.32*wave),luminous,lamp),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `
  });
  return new THREE.Mesh(geometry,material);
}

export function buildBuckyball(parent,time){
  const group=new THREE.Group();group.name='Exploratorium Buckyball';group.position.set(x,.063,z);
  group.rotation.y=.143;parent.add(group);
  const metal=new THREE.MeshStandardMaterial({color:0xbab9bc,metalness:.42,roughness:.39});
  const guard=new THREE.MeshStandardMaterial({color:0x888b8b,metalness:.28,roughness:.54});
  const {vertices,edges}=fullerene(),outer=2.56;
  const top=Math.max(...vertices.map(p=>p.y)),center=new THREE.Vector3(0,7.62-top*outer,0);
  const metalMembers=[],guardMembers=[],positions=[],uv=[];
  function member(list,a,b,width,depth,outward){
    const dir=b.clone().sub(a).normalize();
    const outwardHint=outward || (Math.abs(dir.y)<.9?new THREE.Vector3(0,1,0):new THREE.Vector3(0,0,1));
    const side=dir.clone().cross(outwardHint).normalize(),normal=side.clone().cross(dir);
    const transform=new THREE.Matrix4().makeBasis(side,dir,normal);
    transform.scale(new THREE.Vector3(width,a.distanceTo(b)+.003,depth));
    list.push(transform.setPosition(a.clone().lerp(b,.5)));
    return {side,normal};
  }
  const shellPoint=(vertex,r)=>vertex.clone().multiplyScalar(r).add(center);
  for(const [r,count,width,depth] of [[outer,16,.135,.095],[1.35,9,.090,.072]]){
    for(const [i,j] of edges){
      const a=shellPoint(vertices[i],r),b=shellPoint(vertices[j],r);
      const {side,normal}=member(metalMembers,a,b,width,depth,vertices[i].clone().add(vertices[j]));
      for(const facing of [-1,1]){
        for(const [end,edge] of [[0,-1],[0,1],[1,1],[0,-1],[1,1],[1,-1]]){
          const p=(end?b:a).clone().addScaledVector(side,edge*width*.39).addScaledVector(normal,facing*(depth*.5+.001));
          positions.push(p.x,p.y,p.z);uv.push(edge,end*count);
        }
      }
    }
  }
  const ring=(a,r,h)=>new THREE.Vector3(r*Math.cos(a),h,r*Math.sin(a));
  for(const p of vertices.filter(v=>v.y< -top+.0001)){
    const angle=Math.atan2(p.z,p.x),foot=ring(angle,2.04,.05),joint=shellPoint(p,outer);
    member(metalMembers,foot,joint,.115,.165);
    member(metalMembers,ring(angle,1.87,.038),ring(angle,2.20,.038),.22,.055);
    member(metalMembers,joint,shellPoint(p,1.35),.028,.028);
  }
  for(const p of vertices.filter(v=>v.y>top-.0001)){
    member(metalMembers,shellPoint(p,1.35),shellPoint(p,outer),.02,.02);
  }
  for(let i=0;i<12;i++){
    const a=2*Math.PI*i/12;
    member(guardMembers,ring(a,guardRadius,.01),ring(a,guardRadius,1.08),.042,.042);
  }
  // Square welded mesh. One repeating transparent texture keeps the distant
  // fence from shimmering or turning into an opaque cylinder.
  const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#989a99';
  ctx.fillRect(0,0,4,64);ctx.fillRect(0,0,64,4);
  const meshMap=new THREE.CanvasTexture(canvas);meshMap.wrapS=meshMap.wrapT=THREE.RepeatWrapping;
  meshMap.repeat.set(240,15);meshMap.colorSpace=THREE.SRGBColorSpace;
  const mesh=new THREE.Mesh(new THREE.CylinderGeometry(guardRadius,guardRadius,1,72,1,true),
    new THREE.MeshBasicMaterial({map:meshMap,side:THREE.DoubleSide,transparent:true,depthWrite:false}));
  mesh.position.y=.56;group.add(mesh);
  for(const height of [.065,1.065]){
    const rail=new THREE.Mesh(new THREE.TorusGeometry(guardRadius,.022,6,72),guard);
    rail.rotation.x=Math.PI/2;rail.position.y=height;group.add(rail);
  }
  const box=new THREE.BoxGeometry();
  for(const [parts,material] of [[metalMembers,metal],[guardMembers,guard]]){
    const members=new THREE.InstancedMesh(box,material,parts.length);
    parts.forEach((matrix,i)=>members.setMatrixAt(i,matrix));members.computeBoundingSphere();group.add(members);
  }
  const lamps=lightChannels(positions,uv,time);lamps.name='Buckyball LED channels';group.add(lamps);
}
