import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const up = new THREE.Vector3(0, 1, 0);
const vector = coords => new THREE.Vector3(...coords);
// Batch rigid tubes, wheels and fittings by finish across a group of parked vehicles.
export class CycleGeometry {
  parts = new Map();
  transform = new THREE.Matrix4();

  add(finish, color, geometry) {
    geometry.applyMatrix4(this.transform);
    const buffer = geometry.index ? geometry.toNonIndexed() : geometry;
    if (buffer !== geometry) geometry.dispose();
    buffer.deleteAttribute('uv');
    const rgb = new THREE.Color(color);
    const colors = new Float32Array(buffer.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) rgb.toArray(colors,i);
    buffer.setAttribute('color',new THREE.BufferAttribute(colors,3));
    if (!this.parts.has(finish)) this.parts.set(finish,[]);
    this.parts.get(finish).push(buffer);
  }

  tube(a,b,radius,color,finish='paint',sides=8) {
    const start = vector(a), end = vector(b);
    const axis = end.clone().sub(start);
    const midpoint = start.add(end).multiplyScalar(.5);
    const geometry = new THREE.CylinderGeometry(radius,radius,axis.length(),sides);
    geometry.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up,axis.normalize()));
    this.add(finish,color,geometry.translate(midpoint.x,midpoint.y,midpoint.z));
  }

  bend(points,radius,color,finish='paint') {
    const curve = new THREE.CatmullRomCurve3(points.map(vector));
    this.add(finish,color,new THREE.TubeGeometry(curve,points.length * 3,radius,8,false));
  }

  ring(x,y,z,radius,gauge,color,finish) {
    const geometry = new THREE.TorusGeometry(radius,gauge,7,48);
    this.add(finish,color,geometry.translate(x,y,z));
  }

  oval(center,dimensions,color) {
    const geometry = new THREE.SphereGeometry(1,14,8);
    this.add('rubber',color,geometry.scale(...dimensions).translate(...center));
  }

  finish(name,environment) {
    const group = new THREE.Group();
    group.name = name;
    for (const [finish,parts] of this.parts) {
      const metal = finish === 'metal';
      const material = new THREE.MeshStandardMaterial({
        vertexColors:true, metalness:metal ? .69 : .08,
        roughness:{metal:.32,paint:.38,rubber:.85}[finish],
        envMap:environment,envMapIntensity:metal ? 1 : .36,
      });
      const mesh = new THREE.Mesh(mergeGeometries(parts),material);
      for (const part of parts) part.dispose();
      mesh.castShadow = mesh.receiveShadow = true;
      group.add(mesh);
    }
    return group;
  }
}

// Small ellipses at the tire and foot contacts ground the parked bikes even
// on renderers with shadow maps disabled. All patches share a single mesh.
export function contactPatches(points) {
  const positions = [], colors = [], indices = [];
  for (const [x,z,rx,rz,opacity=.38,yaw=0] of points) {
    const c=Math.cos(yaw), s=Math.sin(yaw);
    const center = positions.length / 3;
    positions.push(x,.002,z);
    colors.push(.08,.08,.08,opacity);
    for (let i=0; i<16; i++) {
      const angle = i*Math.PI/8;
      const dx=rx*Math.cos(angle), dz=rz*Math.sin(angle);
      positions.push(x+c*dx+s*dz,.002,z-s*dx+c*dz);
      colors.push(.08,.08,.08,0);
      indices.push(center,center+1+(i+1)%16,center+1+i);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors,4));
  geometry.setIndex(indices);
  return new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({
    vertexColors:true,transparent:true,depthWrite:false,
  }));
}
