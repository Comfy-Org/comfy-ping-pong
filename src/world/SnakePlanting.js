// Snake plants and polished river stones shared by the entrance and corridor troughs.
import * as THREE from 'three';

const bladeShapes = [
  { turn: 0.59, bend: 0.11, sway: 0.073 },
  { turn: -1.12, bend: 0.19, sway: -0.12 },
  { turn: 1.37, bend: 0.23, sway: 0.057 },
  { turn: -.74, bend: .28, sway: .086 },
];

function bladeGeometry(shape, tile) {
  const positions = [], uvs = [], colors = [], indices = [];
  const segments = 13;
  for (let row = 0; row <= segments; row++) {
    const t = row / segments;
    // Narrow basal sheaths leave the river stones visible between rosettes.
    const shoulder = THREE.MathUtils.smoothstep(t, -.03, .22);
    const tip = (1-t**(2.9+.20*tile))**1.14;
    const halfWidth = .0009 + (.048+.003*tile)*(.27+.73*shoulder)*tip;
    const turn = shape.turn * (.38*Math.sin(t*Math.PI) + 1.42*t*t);
    const wave = Math.sin(t*(7+tile)+tile*.88);
    const centerX = shape.sway*(.72*Math.sin(t*Math.PI*1.30)-.42*t)
      +.018*Math.sin(2.4*tile+t*9)*t*t;
    const centerZ = shape.bend * (t*t + 0.32 * Math.sin(2 * Math.PI * t));
    for (const side of [-1, -.60, 0, .60, 1]) {
      // At the soil line the sides wrap around the emerging leaf. The
      // blade opens gradually above the sheath, showing more of its face.
      const rolled=1-THREE.MathUtils.smoothstep(t,.025,.37);
      const dx = side * halfWidth*(1-.37*rolled);
      // Rolled margins turn away from the window while the flatter faces
      // on either side of the central rib catch its long, narrow reflection.
      const rib = side===0 ? .57-.23*t : Math.abs(side)<1 ? .25-.12*t : 0;
      const lip = Math.abs(side)===1 ? (.19+.18*side*wave)*Math.sin(Math.PI*t) : 0;
      const fold = halfWidth * (.72*rolled*side*side + rib + lip);
      positions.push(centerX + dx * Math.cos(turn) + fold * Math.sin(turn), t,
        centerZ - dx * Math.sin(turn) + fold * Math.cos(turn));
      // Inner folds sit in the shade of the rosette. Exposed tips catch
      // diffuse daylight, especially on the side facing away from the fold.
      const shade=.39+.57*THREE.MathUtils.smoothstep(t,0,.61)+.04*Math.abs(side);
      colors.push(shade,shade,shade);
      uvs.push((tile + 0.012 + 0.976 * (side+1)/2) / bladeShapes.length, t);
    }
    if (row > 0) {
      for (let j=0;j<4;j++) {
        const a=(row-1)*5+j;
        indices.push(a,a+1,a+5,a+1,a+6,a+5);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

// Short shoots visible between the white stones in IMG_0209. A new leaf
// emerges rolled around itself through a split, dry basal sheath.
function rolledShootGeometry() {
  const positions=[],colors=[],indices=[];
  const color=new THREE.Color();
  function strip(rows,section) {
    const start=positions.length/3, sides=10;
    for(let i=0;i<=rows;i++)for(let j=0;j<=sides;j++){
      const [x,y,z,tint]=section(i/rows,j/sides);
      positions.push(x,y,z);
      color.set(tint);colors.push(color.r,color.g,color.b);
      if(i<rows && j<sides){
        const a=start+i*(sides+1)+j;
        indices.push(a,a+sides+1,a+1,a+1,a+sides+1,a+sides+2);
      }
    }
  }
  strip(8,(t,u)=>{
    const angle=u*5.77+.92*t;
    const r=(.014+.009*Math.sin(t*Math.PI))*(1-.94*t**2)*(.69+.31*u);
    return [r*Math.cos(angle)+.026*t*t,t*(.215-.021*(1-u)),r*Math.sin(angle),
      u>.89?'#b5aa51':u<.18?'#30412c':'#51663a'];
  });
  strip(3,(t,u)=>{
    const angle=u*5.64+.45;
    const h=.025+.017*Math.sin(Math.PI*u)**2+.029*u**3;
    const r=.016+t*(.009+.006*u);
    return [r*Math.cos(angle),t*h,r*Math.sin(angle),t<.4?'#8e7456':u>.68?'#b89872':'#9e895c'];
  });
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geometry.setIndex(indices);geometry.computeVertexNormals();
  return geometry;
}

// The broad highlight on folded leaves in IMG_0209 follows the window as
// the viewer moves. Supplement the room probe with the two bright display bays.
export function reflectLeafWindows(material,bays,frontZ) {
  const previous=material.onBeforeCompile;
  const priorKey=material.customProgramCacheKey();
  material.customProgramCacheKey=()=>priorKey+'/leaf-windows';
  material.onBeforeCompile=function(shader,renderer){
    previous.call(this,shader,renderer);
    shader.uniforms.leafBayEdges={value:new THREE.Vector4(bays[0][0],bays[0][1],bays[1][0],bays[1][1])};
    shader.uniforms.leafWindowZ={value:frontZ};
    shader.fragmentShader='uniform vec4 leafBayEdges; uniform float leafWindowZ;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
        vec3 eyeRay=normalize(vProbePosition-cameraPosition);
        vec3 leafNormal=inverseTransformDirection(normal,viewMatrix);
        vec3 bounce=reflect(eyeRay,leafNormal);
        if(bounce.z>.025){
          vec2 hit=vProbePosition.xy+bounce.xy*(leafWindowZ-vProbePosition.z)/bounce.z;
          vec4 edges=smoothstep(leafBayEdges-.12,leafBayEdges+.12,vec4(hit.x));
          float aperture=(edges.x-edges.y+edges.z-edges.w)*smoothstep(.55,1.3,hit.y)*(1.-smoothstep(3.8,4.42,hit.y));
          float grazing=1.-clamp(dot(-eyeRay,leafNormal),0.,1.);
          float coat=.033+.20*grazing*grazing;
          outgoingLight+=aperture*coat*vec3(.48,.61,.75);
        }
        #include <opaque_fragment>`);
  };
  material.needsUpdate=true;
}

export function addSnakePlanting(group, beds, random) {
  const blades = bladeShapes.map(() => []);
  const stones = [], shoots = [];
  const pose = new THREE.Object3D();
  pose.rotation.order = 'YXZ';
  function place(bed, run, cross, y) {
    pose.position.set(bed.x + (bed.alongX ? run : cross), y,
      bed.z + (bed.alongX ? cross : run));
  }

  for (const bed of beds) {
    const runCount = Math.floor((bed.length - 0.08) / 0.065);
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < runCount; col++) {
        const run = ((col + 0.5 + 0.33 * (row % 2) + 0.32 * (random()-0.5)) / runCount - 0.5) * (bed.length - 0.092);
        const cross = ((row + 0.5 + (random()-0.5)*0.45) / 8 - 0.5) * 0.412;
        place(bed, run, cross, 0.589 + random() * 0.016);
        pose.scale.set(0.034 + random()*0.016, 0.012 + random()*0.010, 0.023 + random()*0.015);
        pose.rotation.set((random()-.4)*.69, random()*Math.PI, (random()-.45)*.63);
        pose.updateMatrix();
        stones.push({ matrix: pose.matrix.clone(), shade: 0.65 + 0.35 * random() });
      }
    }
    const rosettes = Math.round(bed.length * 5.9);
    for (let i = 0; i < rosettes; i++) {
      const run = ((i + 0.5 + (random() - 0.5)*0.38) / rosettes - 0.5) * (bed.length - 0.13);
      const cross = (i % 2 ? 0.065 : -0.065) + (random()-0.5)*0.055;
      const height = 0.77 + random()*0.34;
      const angle = random() * 2 * Math.PI;
      if(i%3!==1){
        const scale=.69+.46*(.5+.5*Math.sin(i*2.3+bed.x));
        place(bed,run+.068*Math.cos(angle),cross+Math.sign(cross)*.083,.583);
        pose.rotation.set(.15*Math.sin(i),angle,.13*Math.cos(angle));
        pose.scale.setScalar(scale);pose.updateMatrix();
        shoots.push(pose.matrix.clone());
      }
      for (let j = 0; j < 8; j++) {
        const spread = j/7;
        const yaw = angle + j * 2.40 + random()*0.38;
        place(bed, run + 0.026*spread*Math.sin(yaw), cross + 0.026*spread*Math.cos(yaw), 0.585);
        const outerArc=spread*spread*(.10+random()*.32);
        pose.rotation.set(.025+outerArc, yaw, (random()-.5)*(.12+.24*spread));
        pose.scale.set(0.68 + spread*0.38 + random()*0.28,
          height * (0.98 - spread*0.44 + (random()-0.5)*0.17), 0.57 + random()*0.48);
        pose.updateMatrix();
        // IMG_0210 shows an occasional broader, silver-mottled outer leaf
        // among the upright dark blades. Keep it below the high green tips.
        const greenForm=Math.floor(random()*3);
        const paleOuter=j===6 && (i+Math.round(bed.x*2))%3===0;
        if(paleOuter){
          pose.scale.x*=1.17;
          pose.scale.y*=.84;
          pose.updateMatrix();
        }
        blades[paleOuter ? 3 : greenForm].push(pose.matrix.clone());
      }
    }
  }

  const map=new THREE.TextureLoader().load(new URL('./textures/lobby-snake-blades.webp',import.meta.url).href);
  map.colorSpace=THREE.SRGBColorSpace;
  map.anisotropy=8;
  const leaf = new THREE.MeshPhysicalMaterial({ map, vertexColors:true, roughness:.36, envMapIntensity:1.02, side:THREE.DoubleSide,
    clearcoat:.60,clearcoatRoughness:.23,emissiveMap:map, emissive:'#867e51', emissiveIntensity:.37 });
  bladeShapes.forEach((shape, index) => {
    const leaves = new THREE.InstancedMesh(bladeGeometry(shape, index), leaf, blades[index].length);
    blades[index].forEach((matrix, i) => leaves.setMatrixAt(i, matrix));
    group.add(leaves);
  });
  const buds=new THREE.InstancedMesh(rolledShootGeometry(),
    new THREE.MeshStandardMaterial({vertexColors:true,roughness:.56,side:THREE.DoubleSide}),shoots.length);
  buds.name='Rolled snake plant shoots';
  shoots.forEach((matrix,i)=>buds.setMatrixAt(i,matrix));group.add(buds);
  const pebble=new THREE.MeshPhysicalMaterial({color:'#c9ccca',roughness:.32,
    clearcoat:.38,clearcoatRoughness:.24,envMapIntensity:.68,vertexColors:true});
  // The white river pebbles in IMG_0209 have blunt, uneven shoulders.
  // Deform the shared stone once. Instance rotations vary the exposed face.
  const riverStone=new THREE.SphereGeometry(1,11,6);
  const pos=riverStone.attributes.position;
  const shape=new THREE.Vector3();
  const stoneColors=[];
  for(let i=0;i<pos.count;i++){
    shape.fromBufferAttribute(pos,i);
    const bulge=1+.12*Math.sin(4*shape.x+2*shape.z)*Math.cos(3*shape.z-shape.y);
    // The photograph shows cool, pale crowns with gray contact patches
    // where overlapping pebbles turn underneath the stones beside them.
    const light=.49+.48*THREE.MathUtils.smoothstep(shape.y,-.42,.81)+.03*bulge;
    const seam=shape.x+.39*shape.z+.10*Math.sin(3.8*shape.y);
    const band=Math.max(0,1-Math.abs(seam+.31)*7)*Math.max(0,shape.z);
    stoneColors.push((.985-.12*band)*light,(1-.094*band)*light,(1-.068*band)*light);
    pos.setXYZ(i,shape.x*bulge,shape.y*(1.10-.28*shape.y**2),shape.z*(bulge+.16*shape.x));
  }
  riverStone.setAttribute('color',new THREE.Float32BufferAttribute(stoneColors,3));
  riverStone.computeVertexNormals();
  const mesh = new THREE.InstancedMesh(riverStone, pebble, stones.length);
  const tone = new THREE.Color();
  stones.forEach(({matrix, shade}, index) => {
    mesh.setMatrixAt(index, matrix);
    mesh.setColorAt(index, tone.setRGB(shade, shade*(.978+.022*Math.sin(index*1.21)), shade*(.94+.085*Math.sin(index*1.37))));
  });
  group.add(mesh);
  mesh.name='Polished planter stones';
  return {leaf,pebble};
}
