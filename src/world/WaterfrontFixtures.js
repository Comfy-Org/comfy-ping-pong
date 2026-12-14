import * as THREE from 'three';

// Revolve a [height, radius] profile directly into a static waterfront surface batch.
export function turned(batch,mat,x,z,profile,sides=16) {
  const point=(i,[y,r])=>[x+r*Math.cos(i*2*Math.PI/sides),y,z+r*Math.sin(i*2*Math.PI/sides)];
  for(let j=1;j<profile.length;j++) for(let i=0;i<sides;i++) {
    batch.quad(mat,point(i,profile[j-1]),point(i,profile[j]),point(i+1,profile[j]),point(i+1,profile[j-1]));
  }
}

export function beam(batch,mat,a,b,width) {
  const axis=new THREE.Vector3(...b).sub(new THREE.Vector3(...a)).normalize();
  const v=new THREE.Vector3(-axis.z,0,axis.x);
  if(v.lengthSq()<.001)v.set(1,0,0);
  v.normalize().multiplyScalar(width/2);
  const w=v.clone().cross(axis).normalize().multiplyScalar(width/2);
  const points=p=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([s,t])=>new THREE.Vector3(...p).addScaledVector(v,s).addScaledVector(w,t).toArray());
  const lo=points(a),hi=points(b);
  for(let i=0;i<4;i++)batch.quad(mat,lo[i],hi[i],hi[(i+1)%4],lo[(i+1)%4]);
}
