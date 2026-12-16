// Snake plants and polished river stones shared by the entrance and corridor troughs.
import * as THREE from 'three';

const bladeShapes = [
  { turn: 0.59, bend: 0.11, sway: 0.073 },
  { turn: -1.12, bend: 0.19, sway: -0.12 },
  { turn: 1.37, bend: 0.23, sway: 0.057 },
];

function leafAtlas() {
  const width = 112, height = 384;
  const canvas = document.createElement('canvas');
  canvas.width = width * bladeShapes.length;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  const pixels = ctx.createImageData(canvas.width, height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      const u = ((x % width) + 0.5) / width;
      const phase = Math.floor(x / width) * 2.65;
      const warp = y + 3.1 * Math.sin(u * 7 + y * 0.027 + phase)
        + 1.7 * Math.sin(u * 19 - y * 0.072);
      const mottling = Math.sin(warp * 0.43 + 1.45 * Math.sin(y * 0.073 + phase))
        + 0.58 * Math.sin(warp * 0.81 + phase)
        + 0.63 * Math.sin(x * 0.31 + y * 0.24) * Math.sin(y * 0.41)
        + 0.65 * Math.sin(x * 0.85 + Math.cos(y * 0.38)) * Math.cos(warp * 0.70);
      const light = THREE.MathUtils.smoothstep(mottling, 0.01, 1.85);
      const rib = 2.4 * Math.sin(x * 1.2 + Math.sin(y * 0.014));
      // Variable yellow-green margins follow the length of the sword leaf.
      // The two sides of one leaf seldom carry equally wide stripes.
      const margin=.069+.023*Math.sin(phase+2.3*(u>.5)+y*.010)
        +.013*Math.sin(y*.046+phase+4*u);
      const edge=1-THREE.MathUtils.smoothstep(Math.min(u,1-u),margin-.015,margin+.016);
      const fleck=.5+.5*Math.sin(y*.16+phase)*Math.sin(x*1.19+y*.025);
      const offset=(x+y*canvas.width)*4;
      pixels.data[offset]=THREE.MathUtils.lerp(39+38*light+rib,179+39*fleck,edge);
      pixels.data[offset+1]=THREE.MathUtils.lerp(51+40*light+rib,166+36*fleck,edge);
      pixels.data[offset+2]=THREE.MathUtils.lerp(34+30*light+rib,60+31*fleck,edge);
      pixels.data[offset+3] = 255;
    }
  }
  ctx.putImageData(pixels, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function bladeGeometry(shape, tile) {
  const positions = [], uvs = [], colors = [], indices = [];
  const segments = 10;
  for (let row = 0; row <= segments; row++) {
    const t = row / segments;
    // Narrow basal sheaths leave the river stones visible between rosettes.
    const shoulder = THREE.MathUtils.smoothstep(t, -.03, .22);
    const tip = (1-t**(2.9+.20*tile))**1.14;
    const halfWidth = .0009 + (.043+.003*tile)*(.34+.66*shoulder)*tip;
    const turn = shape.turn * t * (.39 + .73*t);
    const centerX = shape.sway*(.72*Math.sin(t*Math.PI*1.30)-.42*t)
      +.018*Math.sin(2.4*tile+t*9)*t*t;
    const centerZ = shape.bend * (t*t + 0.32 * Math.sin(2 * Math.PI * t));
    for (const side of [-1, -.60, 0, .60, 1]) {
      const dx = side * halfWidth;
      // Rolled margins turn away from the window while the flatter faces
      // on either side of the central rib catch its long, narrow reflection.
      const fold = halfWidth * (side===0 ? .47-.26*t : Math.abs(side)<1 ? .15-.10*t : .14*Math.sin(Math.PI*t));
      positions.push(centerX + dx * Math.cos(turn) + fold * Math.sin(turn), t,
        centerZ - dx * Math.sin(turn) + fold * Math.cos(turn));
      // Inner folds sit in the shade of the rosette. Exposed tips catch
      // diffuse daylight, especially on the side facing away from the fold.
      const shade=.46+.50*THREE.MathUtils.smoothstep(t,0,.66)+.04*Math.abs(side);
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

export function addSnakePlanting(group, beds, random) {
  const blades = bladeShapes.map(() => []);
  const stones = [];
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
        place(bed, run, cross, 0.589 + random() * 0.012);
        pose.scale.set(0.039 + random()*0.016, 0.012 + random()*0.009, 0.022 + random()*0.015);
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
      for (let j = 0; j < 8; j++) {
        const spread = j/7;
        const yaw = angle + j * 2.40 + random()*0.38;
        place(bed, run + 0.026*spread*Math.sin(yaw), cross + 0.026*spread*Math.cos(yaw), 0.585);
        const outerArc=spread*spread*(.13+random()*.39);
        pose.rotation.set(.025+outerArc, yaw, (random()-.5)*(.12+.24*spread));
        pose.scale.set(0.68 + spread*0.38 + random()*0.28,
          height * (0.98 - spread*0.44 + (random()-0.5)*0.17), 0.57 + random()*0.48);
        pose.updateMatrix();
        blades[Math.floor(random()*blades.length)].push(pose.matrix.clone());
      }
    }
  }

  const map=leafAtlas();
  const leaf = new THREE.MeshStandardMaterial({ map, vertexColors:true, roughness:.40, envMapIntensity:.64, side:THREE.DoubleSide,
    emissiveMap:map, emissive:'#867e51', emissiveIntensity:.37 });
  bladeShapes.forEach((shape, index) => {
    const leaves = new THREE.InstancedMesh(bladeGeometry(shape, index), leaf, blades[index].length);
    blades[index].forEach((matrix, i) => leaves.setMatrixAt(i, matrix));
    group.add(leaves);
  });
  const pebble = new THREE.MeshStandardMaterial({ color: '#dddeda', roughness: .49, vertexColors: true });
  // The white river pebbles in IMG_0209 have blunt, uneven shoulders.
  // Deform the shared stone once. Instance rotations vary the exposed face.
  const riverStone=new THREE.SphereGeometry(1,9,6);
  const pos=riverStone.attributes.position;
  const shape=new THREE.Vector3();
  const stoneColors=[];
  for(let i=0;i<pos.count;i++){
    shape.fromBufferAttribute(pos,i);
    const bulge=1+.08*Math.sin(4*shape.x+2*shape.z)*Math.cos(3*shape.z-shape.y);
    // The photograph shows cool, pale crowns with gray contact patches
    // where overlapping pebbles turn underneath the stones beside them.
    const light=.49+.48*THREE.MathUtils.smoothstep(shape.y,-.42,.81)+.03*bulge;
    stoneColors.push(.98*light,light,light);
    pos.setXYZ(i,shape.x*bulge,shape.y*(1.17-.22*shape.y**2),shape.z*(bulge+.09*shape.x));
  }
  riverStone.setAttribute('color',new THREE.Float32BufferAttribute(stoneColors,3));
  riverStone.computeVertexNormals();
  const mesh = new THREE.InstancedMesh(riverStone, pebble, stones.length);
  const tone = new THREE.Color();
  stones.forEach(({matrix, shade}, index) => {
    mesh.setMatrixAt(index, matrix);
    mesh.setColorAt(index, tone.setRGB(shade, shade * .994, shade * (.935+.067*Math.sin(index*1.37))));
  });
  group.add(mesh);
  return leaf;
}
