import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const point = (x, y, z) => new THREE.Vector3(x, y, z);
const up = point(0, 1, 0);
const tau = 2 * Math.PI;

// The white ceramic has staggered, scooped facets that catch the lobby light.
function ceramicVase() {
  const positions = [];
  const triangle = (a, b, c) => positions.push(...a, ...b, ...c);
  const profile = [[0,.111],[.018,.126],[.064,.148],[.12,.169],[.18,.178],
    [.241,.172],[.296,.154],[.348,.127],[.362,.124]];
  const sectors = 12;
  function rimPoint(row, column) {
    const [y, radius] = profile[row];
    const angle = (column + (row % 2) * .22) * tau / sectors;
    return [radius * Math.cos(angle), y, radius * Math.sin(angle)];
  }
  for (let row = 0; row < profile.length - 1; row++) {
    for (let i = 0; i < sectors; i++) {
      const a = rimPoint(row, i), b = rimPoint(row, i + 1);
      const c = rimPoint(row + 1, i + 1), d = rimPoint(row + 1, i);
      // Short bevels surround a gently tilted four-sided face, so the
      // rows read as thumb impressions instead of a triangulated surface.
      const center = a.map((v,k) => (v+b[k]+c[k]+d[k])*.25);
      const rim = [a,d,c,b];
      const face = rim.map((corner,k) => corner.map((value,axis) => {
        const v = center[axis] + (value-center[axis])*.74;
        return axis === 1 ? v : v * (k<2 ? .971 : .992);
      }));
      triangle(face[0],face[1],face[2]);
      triangle(face[0],face[2],face[3]);
      for (let k=0; k<4; k++) {
        const next=(k+1)%4;
        triangle(rim[k],rim[next],face[next]);
        triangle(rim[k],face[next],face[k]);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  // Rounded clay softens the change in normal across each hand-pressed facet.
  const normals = geometry.getAttribute('normal');
  const facet = new THREE.Vector3(), radial = new THREE.Vector3();
  for (let i = 0; i < normals.count; i++) {
    facet.fromBufferAttribute(normals,i);
    radial.set(positions[i*3],0,positions[i*3+2]).normalize();
    radial.y = facet.y;
    facet.lerp(radial.normalize(),.63).normalize();
    normals.setXYZ(i,facet.x,facet.y,facet.z);
  }
  return geometry;
}

// Curved across the midrib as well as along its length. Shared by sepals,
// broad round petals and the bent, fleshy leaves at the base of the plant.
function blade(origin, axis, side, normal, halfWidth, cup, bend) {
  const positions = [], indices = [];
  const sections = 8;
  for (let i = 0; i <= sections; i++) {
    const t = i / sections;
    const width = Math.pow(Math.sin(Math.PI * t), .78) * halfWidth;
    for (const edge of [-1, 0, 1]) {
      const p = origin.clone().addScaledVector(axis, t).addScaledVector(side, edge * width);
      p.addScaledVector(normal, bend * t*t + cup * (1 - edge*edge) * Math.sin(Math.PI*t));
      positions.push(p.x,p.y,p.z);
    }
    if (i === 0) continue;
    for (let j = 0; j < 2; j++) {
      const k = i * 3 + j;
      indices.push(k-3,k,k+1, k-3,k+1,k-2);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions,3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export function receptionOrchid() {
  const plant = new THREE.Group();
  plant.name = 'Reception moth orchids';
  const pot = new THREE.Mesh(ceramicVase(),
    new THREE.MeshStandardMaterial({color:'#edece2',emissive:'#41413e',roughness:.42}));
  plant.add(pot);
  const greenery = [], flowers = [];
  function add(geometry, color, pieces = greenery) {
    const buffer = geometry.index ? geometry.toNonIndexed() : geometry;
    if (buffer !== geometry) geometry.dispose();
    buffer.deleteAttribute('uv');
    const tint = new THREE.Color(color);
    const colors = new Float32Array(buffer.getAttribute('position').count * 3);
    for (let i = 0; i < colors.length; i += 3) tint.toArray(colors, i);
    buffer.setAttribute('color', new THREE.BufferAttribute(colors,3));
    pieces.push(buffer);
  }
  function oval(center, x, y, z, color, pieces = greenery) {
    const geometry = new THREE.SphereGeometry(1, 9, 6);
    geometry.scale(x,y,z).translate(center.x, center.y, center.z);
    add(geometry,color,pieces);
  }
  function stem(curve, radius, color, segments) {
    add(new THREE.TubeGeometry(curve, segments, radius, 5, false), color);
  }
  function blossom(center, facing, size) {
    const right = up.clone().cross(facing).normalize();
    const vertical = facing.clone().cross(right).normalize();
    // Three narrow sepals sit behind a pair of much broader lateral petals.
    for (const [angle, length, width, tint] of [
      [0,.041,.016,'#eee9d6'],[2.36,.038,.015,'#e1ddc9'],[-2.36,.038,.015,'#e8e3d1'],
      [-1.08,.048,.029,'#fffaf0'],[1.08,.048,.029,'#fcfaed']]) {
      const axis = vertical.clone().multiplyScalar(Math.cos(angle)).addScaledVector(right,Math.sin(angle));
      const side = facing.clone().cross(axis).normalize();
      add(blade(center,axis.multiplyScalar(length * size),side,facing,width * size,.005,.008),tint,flowers);
    }
    oval(center.clone().addScaledVector(facing,.009),.009,.008,.009,'#edcf70',flowers);
    const lip = center.clone().addScaledVector(facing,.013).addScaledVector(vertical,-.006);
    add(blade(lip,vertical.clone().multiplyScalar(-.016),right,facing,.008,.003,.006),'#c98c43',flowers);
  }

  oval(point(0,.350,0),.121,.014,.121,'#493d2a');
  for (let i = 0; i < 12; i++) {
    const angle = i * 2.4;
    const radial = point(Math.cos(angle),0,Math.sin(angle));
    const base = radial.clone().multiplyScalar(.032); base.y = .352;
    const axis = radial.clone().multiplyScalar(.14 + (i%4)*.019);
    axis.y = .19 + (i%3)*.027;
    add(blade(base, axis, radial.clone().cross(up), up, .039, .018, -.115 + (i%3)*.022),
      ['#385222','#46612d','#2c4725'][i%3]);
  }
  const sprays = [[-.32,.96,-.12],[-.22,1.02,.09],[-.12,.985,.19],
    [.16,.985,-.16],[.25,1.01,-.01],[.29,.976,.16]];
  for (const [x,y,z] of sprays) {
    const start = point(x*.18,.35,z*.18);
    const curve = new THREE.CubicBezierCurve3(start,point(x*.18,.67,z*.22),
      point(x*.53,y+.074,z*.6),point(x,y-.055,z));
    stem(curve,.0038,'#655c37',17);
    const stake = point(x*.29,.75,z*.29);
    stem(new THREE.LineCurve3(start,stake),.0024,'#423528',1);
    for (let j=0; j<5; j++) {
      const t=.62+j*.083;
      const node=curve.getPoint(t);
      const side=j%2 ? -1 : 1;
      const face=point(x*2.2+side*.42,.12+j*.025,z*3.6+side*.57).normalize();
      const center=node.clone().addScaledVector(face,.022);
      stem(new THREE.LineCurve3(node,center),.0025,'#6b7646',1);
      blossom(center,face,1.02-j*.052);
    }
    oval(curve.getPoint(.997),.009,.013,.01,'#c8c991');
  }
  // Ivory petals transmit a little of the lobby light from behind the blooms.
  for (const [pieces,emissive] of [[greenery,'#11170b'],[flowers,'#88857b']]) {
    const geometry = mergeGeometries(pieces);
    for (const part of pieces) part.dispose();
    plant.add(new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({
      vertexColors:true, side:THREE.DoubleSide, roughness:.69, emissive
    })));
  }
  for (const mesh of plant.children) mesh.castShadow = mesh.receiveShadow = true;
  return plant;
}
