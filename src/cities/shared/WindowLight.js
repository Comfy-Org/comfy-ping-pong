import { Float32BufferAttribute, InstancedMesh, Matrix4, PlaneGeometry } from 'three';
import { nearestOnPath } from './StreetFrame.js';
import { inside } from './Clip.js';

// Unindexed vertical panel pairs from Massing.panel. Record one sample
// per pane before static packing so a mask edge cannot split the glass.
// Only low display windows cast spill. Their footprint stays inside a
// circle wholly in the survey, even along a concave boundary.
export function windowSites(geometry, boundary) {
  const p = geometry.attributes.position;
  if (geometry.index || p.count%6) throw Error('Expected unindexed window panels');
  const centres = new Float32Array(p.count*2), poses = [];
  const edge = [...boundary,boundary[0]];
  for (let i=0;i<p.count;i+=6) {
    const dx = p.getX(i+1)-p.getX(i), dz = p.getZ(i+1)-p.getZ(i);
    const x = p.getX(i)+dx*.5, z = p.getZ(i)+dz*.5;
    for (let j=i;j<i+6;j++) {
      centres[2*j] = x;
      centres[2*j+1] = z;
    }
    const width = Math.hypot(dx,dz);
    if (width < .8 || p.getY(i) > .9 || p.getY(i+1) < 1.7) continue;
    const span = Math.min(6,width*1.5), depth = Math.min(5,width+1.5);
    if (!inside(boundary,[x,z]) || nearestOnPath(edge,x,z).distance < Math.hypot(span,depth)*.5) continue;
    poses.push({x,z,span,depth,angle:Math.atan2(-dz,dx)});
  }
  geometry.setAttribute('paneSite',new Float32BufferAttribute(centres,2));
  return poses;
}

// One shared animated material. The small instanced batch follows its
// frontage's visibility and uses the same power sample as the pane.
export function windowPools(power, lampPool, grade = 0) {
  const material = lampPool().clone();
  power.connect(material,true);
  const plane = new PlaneGeometry(1,1).rotateX(-Math.PI/2);
  const pose = new Matrix4(), scale = new Matrix4();
  const batches = [];
  return {
    attach(glass,sites) {
      if (!sites.length) return;
      const pools = new InstancedMesh(plane,material,sites.length);
      pools.name = 'Window pools';
      sites.forEach(({x,z,span,depth,angle},i)=>{
        pose.makeRotationY(angle).multiply(scale.makeScale(span,1,depth));
        pools.setMatrixAt(i,pose.setPosition(x,grade+.042,z));
      });
      // Keep the glass a leaf mesh for CityChunks range culling.
      glass.parent.add(pools);
      batches.push(pools);
    },
    dispose() {
      for (const mesh of batches) mesh.dispose();
      plane.dispose();
      material.dispose();
    },
    update(night,wetness) {
      material.visible = night > .01;
      material.opacity = night*(.33+.12*wetness);
    },
  };
}
