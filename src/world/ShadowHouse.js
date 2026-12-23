// Rotating Shadow House, Exploratorium Gallery 5. The circular pad and square
// lath canopy are fitted to the lagoon photographs and 2025 Pier 17 aerial.
// Dimensions, door orientation at rest and rotation period are estimates.
// https://www.exploratorium.edu/exhibits/rotating-shadow-house
import * as THREE from 'three';
import { pierPoint } from './PierOne.js';

const center = pierPoint([-583.7, 198.8]);
const halfWidth = 2.42, halfDepth = 2.02, roofHeight = 3.08;
const wallPitch = .105, roofPitch = .115;
const floorHeight = .085, radius = 4.55;

// Sample the same laths along the lobby sun direction. The stripes remain
// visible this far down the pier, beyond the office shadow camera's extent.
function turntableFinish(solid, orientation) {
  const finish = solid('#c9c5b6');
  finish.onBeforeCompile = shader => {
    shader.uniforms.houseRotation = orientation;
    shader.uniforms.houseCenter = { value: new THREE.Vector2(...center) };
    shader.vertexShader = 'varying vec2 deckXZ; uniform vec2 houseCenter;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\ndeckXZ = position.xz - houseCenter;');
    shader.fragmentShader = `
      varying vec2 deckXZ;
      uniform vec2 houseRotation;
      float slat(float coord, float pitch, float width) {
        float blur = max(fwidth(coord), .001);
        float dist = abs(fract(coord / pitch + .5) - .5) * pitch;
        return mix(1. - smoothstep(.5*width-blur, .5*width+blur, dist),
                   width/pitch, smoothstep(.25*pitch, pitch, blur));
      }
    ` + shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      mat2 invRot = mat2(houseRotation.x, houseRotation.y, -houseRotation.y, houseRotation.x);
      vec2 origin = invRot * deckXZ;
      vec2 light = invRot * vec2(-.30/.62, .72/.62);
      vec2 roof = origin + light * ${roofHeight.toFixed(3)};
      float shade = 0.;
      if(abs(roof.x)<2.55 && abs(roof.y)<2.16) {
        shade = slat(roof.x, ${roofPitch}, .076);
        if(abs(abs(roof.y)-2.02)<.06) shade=1.;
      }
      for(int side=0; side<2; side++){
        float dz = light.y;
        float hit = ((side==0 ? -2.02 : 2.02)-origin.y)/(abs(dz)<.0001 ? .0001 : dz);
        if(hit>.18 && hit<2.98 && abs(origin.x+light.x*hit)<2.42)
          shade=max(shade, slat(hit-.24, ${wallPitch}, .066));
      }
      float radial = length(deckXZ);
      if(abs(radial-3.12)<.09) diffuseColor.rgb *= .44;
      if(abs(radial-3.12)<.033) diffuseColor.rgb *= 1.58;
      if(abs(radial-4.47)<.045) diffuseColor.rgb *= .56;
      diffuseColor.rgb *= 1. - .43 * shade;
    `);
  };
  return finish;
}

export function buildShadowHouse(parent, solid, ground) {
  const orientation = { value: new THREE.Vector2(1, 0) };
  const outline = Array.from({length: 64}, (_, i) => {
    const t = 2*Math.PI*i/64;
    return [center[0]+radius*Math.cos(t), center[1]+radius*Math.sin(t)];
  });
  const finish = turntableFinish(solid, orientation);
  finish.name = 'Shadow House circular track';
  ground.floor(finish, outline, floorHeight);

  const parts = [], barriers = [];
  function box(x,y,z,w,h,d,tint) { parts.push({x,y,z,w,h,d,tint}); }
  function barrier(x,z,w,d) { barriers.push({x,z,w,d, bounds:{name:'Shadow House screen or seat'}}); }
  const wood = ['#b1a183','#b9aa90','#a89980','#c1b398','#b0a38e'];
  const steel = '#626967';
  for(const side of [-1,1]){
    const z = side*halfDepth;
    for(let i=0; i<27; i++)
      box(0,.24+i*wallPitch,z,2*halfWidth,.066,.048,wood[(i*3+(side+1))%wood.length]);
    for(const x of [-halfWidth,0,halfWidth])
      box(x,1.56,z,.085,2.99,.085,steel);
    for(const h of [.16,2.99])
      box(0,h,z,2*halfWidth+.14,.12,.12,steel);
    // Two open ends give access to the seats along the screened sides.
    box(0,.45,side*1.65,3.12,.095,.46,'#a28a66');
    for(const x of [-1.18,1.18]) box(x,.235,side*1.65,.12,.41,.33,steel);
    for(let i=0;i<8;i++) barrier(-halfWidth+(i+.5)*halfWidth/4,z,halfWidth/4,.10);
    for(let i=0;i<5;i++) barrier((i-2)*.624,side*1.65,.624,.46);
  }
  for(const x of [-halfWidth,halfWidth]){
    for(const z of [-halfDepth,halfDepth]) box(x,.088,z,.21,.12,.13,'#525754');
  }
  for(const x of [-halfWidth,halfWidth])
    box(x,2.99,0,.11,.13,2*halfDepth+.19,steel);
  for(let i=-22;i<=22;i++)
    box(i*roofPitch,roofHeight,0,.076,.085,4.32,['#b8b4a6','#c8c6b8','#c0bcb0'][(i+22)%3]);
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(),solid('#ffffff'),parts.length);
  mesh.name='Rotating Shadow House';
  const transform=new THREE.Matrix4(), color=new THREE.Color();
  for(const [i,part] of parts.entries()){
    transform.makeScale(part.w,part.h,part.d).setPosition(part.x,part.y,part.z);
    mesh.setMatrixAt(i,transform); mesh.setColorAt(i,color.set(part.tint));
  }
  mesh.position.set(center[0],floorHeight,center[1]);
  parent.add(mesh);

  function update(time) {
    const angle=.27+time*(2*Math.PI/300), c=Math.cos(angle), s=Math.sin(angle);
    mesh.rotation.y=angle;
    orientation.value.set(c,s);
    for(const {x,z,w,d,bounds} of barriers){
      const cx=center[0]+c*x+s*z, cz=center[1]-s*x+c*z;
      const rx=(Math.abs(c)*w+Math.abs(s)*d)/2, rz=(Math.abs(s)*w+Math.abs(c)*d)/2;
      bounds.minX=cx-rx; bounds.maxX=cx+rx;
      bounds.minZ=cz-rz; bounds.maxZ=cz+rz;
    }
  }
  update(0);
  return {update, colliders: barriers.map(b=>b.bounds)};
}
