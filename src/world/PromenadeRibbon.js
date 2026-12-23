import * as THREE from 'three';

// Promenade Ribbon, Acconci / Saitowitz / Solomon. The architect gives a
// five-foot concrete band with an eight-inch solid-glass centre. The texture
// uses aggregate sampled from Benoît Prieur’s July 2022 Pier 23 photo (CC0).
const width = 1.524;
const glassWidth = .2032;
const panelPair = width * 2;

export function addPromenadeRibbon(parent, ground, path, height) {
  const texture = new THREE.TextureLoader().load(new URL('./textures/promenade-ribbon.webp', import.meta.url).href);
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  const concrete = new THREE.MeshStandardMaterial({map:texture,roughness:.94});
  const glass = new THREE.MeshPhysicalMaterial({map:texture,roughness:.35,clearcoat:.42,clearcoatRoughness:.28});
  const positions = [], uvs = [], sides = [[], []];
  const offsets = [-width / 2, -glassWidth / 2, glassWidth / 2, width / 2];
  const directions = path.slice(1).map(([x,z],i) => new THREE.Vector2(x-path[i][0],z-path[i][1]).normalize());
  let length = 0;
  path.forEach(([x,z],i) => {
    const incoming = directions[Math.max(0,i-1)], outgoing = directions[Math.min(i,directions.length-1)];
    const tangent = incoming.clone().add(outgoing).normalize();
    // The mitre keeps both edges continuous when the promenade changes bearing.
    const scale = 1 / tangent.dot(incoming);
    offsets.forEach((offset,j) => {
      positions.push(x-tangent.y*offset*scale,height,z+tangent.x*offset*scale);
      uvs.push(.5+offset/width,length/panelPair);
      if (i && j<3) {
        const a=4*(i-1)+j, b=a+4;
        sides[j===1 ? 1 : 0].push(a,a+1,b,b,a+1,b+1);
      }
    });
    if(i){
      // Use the same mitred outer corners as the glass and concrete mesh.
      const edge=j=>[positions[3*j],positions[3*j+2]];
      ground.register([4*i-4,4*i-1,4*i+3,4*i].map(edge),height);
    }
    if(i+1<path.length)length+=Math.hypot(path[i+1][0]-x,path[i+1][1]-z);
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs,2));
  geometry.setIndex(sides[0].concat(sides[1]));
  geometry.addGroup(0,sides[0].length,0);
  geometry.addGroup(sides[0].length,sides[1].length,1);
  geometry.computeVertexNormals();
  const ribbon = new THREE.Mesh(geometry,[concrete,glass]);
  ribbon.name = 'Promenade Ribbon · Herb Caen Way';
  ribbon.receiveShadow = true;
  parent.add(ribbon);
}
