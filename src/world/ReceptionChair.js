import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export function upholstery(random) {
  // Offset successive warp yarns by half a stitch so the light catches the weave.
  const swatch = document.createElement('canvas');
  swatch.width = swatch.height = 128;
  const ctx = swatch.getContext('2d');
  const image = ctx.createImageData(128, 128);
  const warp = Array.from({ length: 32 }, () => random() * 10);
  const weft = Array.from({ length: 32 }, () => random() * 11);
  for (let y = 0; y < 128; y++) {
    for (let x = 0; x < 128; x++) {
      const thread = Math.floor(x / 4), row = Math.floor(y / 4);
      const over = (thread + row) % 2 === 0;
      const crown = Math.sin(Math.PI * ((over ? x : y) % 4 + 0.5) / 4);
      // Short flecks follow individual yarns across several crossings.
      // Vary their phases by row so the weave does not read as a grid.
      const fleck = 5*Math.sin(x*Math.PI/16 + weft[row]) + 3*Math.sin(y*Math.PI/8 + warp[thread]);
      const value = 137 + (over ? warp[thread] : weft[row]) + 15*crown + fleck + random()*12;
      const offset = (y*128 + x)*4;
      // Undyed warm-gray yarn; the window light supplies the cool highlights.
      image.data.set([value + 11, value + 7, value, 255], offset);
    }
  }
  ctx.putImageData(image, 0, 0);
  const map = new THREE.CanvasTexture(swatch);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(5, 5);
  map.anisotropy = 8;
  return new THREE.MeshStandardMaterial({ map, roughness: 0.96, side: THREE.DoubleSide });
}

// The chair has an almost flat back across the shoulders. The shell rolls
// forward much lower at each arm, enclosing a separate seat and back pad.
function armShell() {
  const vertices = [], uvs = [], faces = [];
  const steps = 64, sides = 24;
  const welt = [];
  for (let i = 0; i <= steps; i++) {
    const angle = (2*i/steps - 1) * Math.PI;
    const shoulder = THREE.MathUtils.smoothstep(Math.abs(angle), 0.81, 1.70);
    const crown = 0.955 - 0.425*shoulder - 0.155*THREE.MathUtils.smoothstep(Math.abs(angle), 1.94, 2.89);
    const bottom = 0.245 + 0.072*shoulder;
    const arm = Math.exp(-((Math.abs(angle)-1.96)**2)/.20);
    const sin = Math.sin(angle), cos = Math.cos(angle);
    const sideX = Math.sign(sin)*Math.pow(Math.abs(sin), 0.79);
    const sideZ = -Math.sign(cos)*Math.pow(Math.abs(cos), 0.65);
    for (let j = 0; j <= sides; j++) {
      const a = 2*Math.PI*j/sides;
      const height = (1+Math.sin(a))/2;
      const padding = Math.cos(a)*0.043;
      vertices.push(sideX*(0.326 + 0.066*height + .026*arm + padding),
        bottom + height*(crown-bottom), sideZ*(0.303 + padding + 0.07*height) - 0.038*height);
      // The narrow welt follows the upper outside of the back and drops
      // with the shell onto the two arms (IMG_0209).
      if (j===5 && i<steps) welt.push(new THREE.Vector3().fromArray(vertices, vertices.length-3));
      uvs.push(i/steps*2.5, j/sides*1.35);
      if (i && j) {
        const top = i*(sides+1)+j, back = top-sides-1;
        faces.push(back-1, back, top-1, back, top, top-1);
      }
    }
  }
  const shell = new THREE.BufferGeometry();
  shell.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  shell.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  shell.setIndex(faces);
  shell.computeVertexNormals();
  const seam = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(welt,true),steps*2,.0032,6,true);
  return { shell, seam };
}

export function makeReceptionChair(random, satin) {
  const chair = new THREE.Group();
  const cloth = upholstery(random);
  const metal = new THREE.MeshStandardMaterial({ color: '#403e40', roughness: 0.48, metalness: 0.39 });
  const { shell, seam } = armShell();
  const piping = cloth.clone();
  piping.color.set('#d6d0c8');
  chair.add(new THREE.Mesh(shell, cloth),new THREE.Mesh(seam,piping));

  // Rounded rectangular cushions with a crowned face. The front arc also
  // gives the sitting system points across the full width of the seat lip.
  function pad(width, height, depth, exponent, y, z, pitch, seat) {
    const geometry = new THREE.SphereGeometry(1, 40, 24);
    const positions = geometry.attributes.position;
    const rounded = v => Math.sign(v)*Math.pow(Math.abs(v),exponent);
    for (let i = 0; i < positions.count; i++) {
      const u=rounded(positions.getX(i)), v=rounded(positions.getY(i)), w=rounded(positions.getZ(i));
      let dy=0, dz=0;
      if(seat && v>0){
        // The stuffed lip stands proud of the hollow occupied by the sitter.
        const hollow=Math.exp(-2.4*u*u-2.1*(w+.08)**2);
        const bunch=Math.exp(-((w-.72)**2)/.042);
        dy=v*(-.026*hollow+.005*bunch*Math.cos(12*u+.45));
      } else if(!seat && w>0){
        const crown=Math.exp(-((v-.63)**2)/.15);
        dz=w*(.011*Math.cos(3.3*u)-.012*crown*(.5+.5*Math.cos(15*u+2*v)));
      }
      positions.setXYZ(i,u*width/2,v*height/2+dy,w*depth/2+dz);
    }
    geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, cloth);
    mesh.position.set(0,y,z);
    mesh.rotation.x = pitch;
    chair.add(mesh);
    if(seat){
      // Welt follows the pad surface at its lower lip, clear of the shell.
      const points=[];
      const latitude=-.36;
      const ring=Math.sqrt(1-latitude*latitude);
      for(let k=0;k<72;k++){
        const a=2*Math.PI*k/72;
        points.push(new THREE.Vector3(rounded(ring*Math.cos(a))*width/2,
          rounded(latitude)*height/2,rounded(ring*Math.sin(a))*depth/2));
      }
      mesh.add(new THREE.Mesh(new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(points,true),72,.0024,5,true),piping));
    }
  }
  pad(0.683,0.103,0.636,0.56,0.397,0.036,0.025,true);
  pad(0.624,0.51,0.129,0.49,0.673,-0.246,-0.17,false);

  function rail(from, to, width, depth, material=metal) {
    const direction = new THREE.Vector3().subVectors(to, from);
    const length=direction.length();
    const geometry=material===satin ? new RoundedBoxGeometry(width,length,depth,1,.003)
      : new THREE.BoxGeometry(width,length,depth);
    const piece = new THREE.Mesh(geometry, material);
    piece.position.copy(from).lerp(to, 0.5);
    piece.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),direction.normalize());
    chair.add(piece);
  }
  // The dark steel cradle sits just below the wrapped underside in IMG_0209.
  const pan=new THREE.Mesh(new RoundedBoxGeometry(.612,.049,.502,2,.023),metal);
  pan.position.set(0,.259,-.016);
  chair.add(pan);
  for (const side of [-1, 1]) {
    const near = new THREE.Vector3(side*0.305,0.219,0.218);
    const far = new THREE.Vector3(side*0.305,0.219,-0.267);
    rail(near, far, 0.028, 0.041);
    rail(new THREE.Vector3(side*.305,.244,-.258),new THREE.Vector3(side*.303,.315,-.229),.026,.042);
    for (const joint of [near, far]) {
      // The dark joint descends into a satin sleeve with a small black glide.
      const foot=new THREE.Vector3(side*.324,.002,joint.z*1.35);
      const collar=foot.clone().lerp(joint,.83);
      const sole=foot.clone().lerp(joint,.035);
      rail(joint,collar,.022,.025);
      rail(collar,sole,.026,.029,satin);
      rail(sole,foot,.027,.030);
    }

  }
  for (const z of [-0.267,0.218]) {
    rail(new THREE.Vector3(-0.305,0.219,z),new THREE.Vector3(0.305,0.219,z),0.035,0.041);
  }
  chair.traverse(part => { if (part.isMesh) part.castShadow = part.receiveShadow = true; });
  return chair;
}
