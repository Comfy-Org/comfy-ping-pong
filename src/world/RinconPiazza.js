import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const bearing = Math.atan2(0.318, 0.948);
const tx = Math.cos(bearing), tz = Math.sin(bearing);
const origin = [193.9,-129.6];

export function piazzaPoint(u,v) {
  return [origin[0]+tx*u+tz*v, origin[1]+tz*u-tx*v];
}

export function piazzaCoordinates(x,z) {
  const dx=x-origin[0], dz=z-origin[1];
  return [tx*dx+tz*dz, tz*dx-tx*dz];
}

export function restaurantBatch(name) {
  const building = new THREE.Group();
  building.name = name;
  building.position.set(origin[0],0,origin[1]);
  building.rotation.y = -bearing;
  const parts = new Map();
  function place(material, geometry, u,y,v) {
    geometry.translate(u,y,-v);
    if (!parts.has(material)) parts.set(material,[]);
    parts.get(material).push(geometry);
  }
  function box(mat,u,v,y,width,depth,height) {
    place(mat,new THREE.BoxGeometry(width,height,depth),u,y+height/2,v);
  }
  function cylinder(mat,u,v,y,top,bottom,height,sides=16) {
    place(mat,new THREE.CylinderGeometry(top,bottom,height,sides),u,y+height/2,v);
  }
  function finish(parent) {
    for(const [mat,geometries] of parts){
      // Mix flat-shaded foliage and indexed architectural pieces in one batch per finish.
      const buffers=geometries.map(g=>g.index?g.toNonIndexed():g);
      const combined=mergeGeometries(buffers);
      const mesh=new THREE.Mesh(combined,mat);
      building.add(mesh);
      for(const geometry of new Set([...geometries,...buffers]))geometry.dispose();
    }
    parent.add(building);
  }
  return {building, place, box, cylinder, finish};
}
