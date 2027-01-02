import { BufferGeometry, Color, Float32BufferAttribute, InstancedMesh, Matrix4, NormalBlending, PlaneGeometry, Vector2 } from 'three';
import { crossing } from './RiverService.js';
import { clamp } from './EnvironmentData.js';
import { currentAt, seaSmoke } from './SkyWaterAirData.js';

// The host supplies surveyed channels in the positive (flood) direction.
// Integrate velocity rather than multiplying by elapsed time. Neither a
// change of prediction nor slack water can jump an existing ripple.
export function currentEffects(street, { channels, toward, localTime, grade, count, paint, mist }) {
  const paths = channels.map(crossing);
  const pose = new Matrix4();
  const shift = { bearing:new Vector2(), distance:0, weight:0,
    // Resolve the river into along/across coordinates at the bend. The
    // accumulated distance remains continuous through a change of heading.
    course:channels[0].map(([x,z]) => new Vector2(x,z)) };
  const flake = new BufferGeometry();
  flake.setAttribute('position',new Float32BufferAttribute([
    0,0,-.5, -.45,0,-.2, -.36,0,.26, 0,0,.5, .5,0,.14, .32,0,-.27,
  ],3));
  flake.setIndex([0,1,2, 0,2,3, 0,3,4, 0,4,5]);
  flake.computeVertexNormals();
  const leaves = new InstancedMesh(flake,paint,count);
  const haze = new InstancedMesh(new PlaneGeometry(),mist.clone(),count);
  haze.material.color.set('#e2ebed');
  haze.material.blending = NormalBlending;
  haze.name = 'Sea smoke';
  leaves.name = 'Channel drift';
  for (let i=0; i<count; i++) leaves.setColorAt(i,new Color([0xad7935,0x776746,0xd1a453,0x66503a][i%4]));
  for (const mesh of [leaves,haze]) {
    mesh.frustumCulled = false;
    mesh.visible = false;
    street.group.add(mesh);
  }
  const min = new Vector2(Infinity,Infinity), max = new Vector2(-Infinity,-Infinity);
  for (const channel of channels) for (const [x,z] of channel) {
    const point = new Vector2(x,z);
    min.min(point); max.max(point);
  }
  let current, smoke = 0, elapsed = 0;
  function sample(snapshot, now, wind) {
    current = currentAt(snapshot,now);
    if (current) {
      const [x,,z] = toward(current.bearing);
      direction.set(x,z);
    }
    const { hour,minute } = localTime(now);
    smoke = seaSmoke(snapshot,now,hour+minute/60,wind);
  }
  const direction = new Vector2();
  function update(dt,state) {
    const step = Math.min(.25,dt);
    elapsed += step;
    shift.weight += ((current ? 1 : 0)-shift.weight)*(1-Math.exp(-dt/2));
    if (current) {
      shift.distance += current.speed*step;
      shift.bearing.addScaledVector(direction,Math.abs(current.speed)*step);
    }
    const camera = street.game.camera.position;
    const height = grade + state.offset;
    // Avoid evaluating every path on the inland walk.
    if (camera.x < min.x-200 || camera.x > max.x+200 || camera.z < min.y-200 || camera.z > max.y+200) {
      leaves.visible = haze.visible = false;
      return;
    }
    haze.material.opacity = smoke*.15;
    for (const mesh of [leaves,haze]) {
      const fog = mesh === haze;
      mesh.visible = fog ? smoke > .01 : !!current;
      if (!mesh.visible) continue;
      let n=0;
      for (let i=0;i<count;i++) {
        const path = paths[i%paths.length];
        const along = path.length * (i*.618034 % 1) + shift.distance;
        const s = along - path.length*Math.floor(along/path.length);
        const { x,z,heading } = path.pose(s,false);
        const range = Math.hypot(x-camera.x,z-camera.z);
        const limit = fog ? 185 : 105;
        if (range >= limit) continue;
        const across = 5*Math.sin(i*12.37);
        const fade = clamp(Math.min(s,path.length-s)/10)*clamp((limit-range)/25);
        const y = fog ? 1.12+.38*Math.sin(i*4+elapsed*.22) : .018;
        if (fog) {
          pose.makeRotationY(Math.atan2(camera.x-x,camera.z-z));
          pose.scale({x:11*fade,y:(2.1+.65*Math.sin(elapsed*.28+i))*fade,z:1});
        } else {
          pose.makeRotationY(i*7+.27*Math.sin(elapsed*.57+i));
          pose.scale({x:.14*fade,y:1,z:(i%4 === 1 ? .46 : .25)*fade});
        }
        pose.setPosition(x+across*Math.cos(heading),height+y,z-across*Math.sin(heading));
        mesh.setMatrixAt(n++,pose);
      }
      mesh.count=n;
      mesh.visible=n>0;
      if (n) mesh.instanceMatrix.needsUpdate=true;
    }
  }
  function dispose() {
    for (const mesh of [leaves,haze]) { mesh.geometry.dispose(); mesh.dispose(); }
    haze.material.dispose();
  }
  return { shift,sample,update,dispose };
}
