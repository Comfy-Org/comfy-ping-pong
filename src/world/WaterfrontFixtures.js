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

// U-shaped galvanised bicycle stand in the supplied wall frame.
export function bikeHoop(batch, frame, metal) {
  const top = angle => frame.point(.42*Math.cos(angle), .67+.31*Math.sin(angle), 0);
  for (let i = 0; i < 9; i++) beam(batch, metal, top(i*Math.PI/9), top((i+1)*Math.PI/9), .056);
  for (const offset of [-.42,.42]) beam(batch, metal, frame.point(offset,.06,0), frame.point(offset,.67,0), .056);
}

export function parkBench(batch,w,m){
  for(let i=0;i<6;i++){
    const d=-.21+i*.089,y=.422+.044*((i-2.1)/3)**2;
    w.box(m.slats[i%3],-1.01,1.01,y,y+.049,d,d+.078);
  }
  for(let i=0;i<5;i++){
    const y=.51+i*.088,d=-.21-i*.021;
    w.box(m.slats[(i+1)%3],-1.01,1.01,y,y+.076,d-.034,d);
  }
  for(const x of [-.85,.85]){
    const path=[[.21,.035],[.165,.26],[.155,.43],[.227,.52],[.22,.64],[.17,.67],
      [-.12,.67],[-.225,.61],[-.31,.936],[-.27,.94],[-.156,.44],[-.21,.26],[-.245,.035]];
    path.slice(1).forEach(([d,h],i)=>beam(batch,m.iron,[x,path[i][1],path[i][0]],[x,h,d],.042));
    w.box(m.iron,x-.041,x+.041,.385,.435,-.22,.25);
    for(const d of [-.25,.21])w.box(m.iron,x-.068,x+.068,.008,.04,d-.055,d+.055);
  }
}

// Galvanized rail along the Exploratorium's pile-supported aprons.
export function pierGuardrail(w,metal,verticalPickets=false){
  w.box(metal,0,w.length,1.0,1.064,-.041,.041);
  for(let x=.12;x<w.length;x+=1.57)w.box(metal,x-.031,x+.031,.05,1.03,-.04,.04);
  if(verticalPickets){
    w.box(metal,0,w.length,.13,.164,-.025,.025);
    const count=Math.ceil(w.length/.135);
    for(let i=0;i<count;i++){
      const x=(i+.5)*w.length/count;
      w.box(metal,x-.010,x+.010,.16,1.0,-.010,.010);
    }
    return;
  }
  for(const y of [.24,.46,.67,.85])w.box(metal,0,w.length,y,y+.019,-.023,.023);
}
