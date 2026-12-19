// Fit the walking controller's rectangles inside a surveyed polygon. Split at each
// vertex so even a concave wharf can have several disjoint spans within one row.
export function allowFootprint(ring,extend,clearance=.35,maxStep=.65) {
  const area=ring.reduce((sum,[x,z],i)=>{
    const [u,v]=ring[(i+1)%ring.length];return sum+x*v-u*z;
  },0);
  const normals=ring.map(([x,z],i)=>{
    const [u,v]=ring[(i+1)%ring.length],scale=Math.sign(area)/Math.hypot(u-x,v-z);
    return [(z-v)*scale,(u-x)*scale];
  });
  const inset=ring.map(([x,z],i)=>{
    const a=normals[(i+ring.length-1)%ring.length],b=normals[i];
    const distance=clearance/(1+a[0]*b[0]+a[1]*b[1]);
    return [x+distance*(a[0]+b[0]),z+distance*(a[1]+b[1])];
  });
  const levels=[...new Set(inset.map(p=>p[1]))].sort((a,b)=>a-b);
  function edges(z) {
    const xs=[];
    for(let i=0;i<ring.length;i++) {
      const [x0,z0]=inset[i],[x1,z1]=inset[(i+1)%inset.length];
      if((z0>z)!==(z1>z))xs.push(x0+(z-z0)*(x1-x0)/(z1-z0));
    }
    return xs.sort((a,b)=>a-b);
  }
  for(let i=1;i<levels.length;i++){
    const start=levels[i-1],end=levels[i];
    const steps=Math.ceil((end-start)/maxStep);
    for(let j=0;j<steps;j++){
      const low=start+(end-start)*j/steps,high=start+(end-start)*(j+1)/steps;
      const a=edges(low+.00001),b=edges(high-.00001);
      for(let k=0;k+1<a.length;k+=2){
        const left=Math.max(a[k],b[k]),right=Math.min(a[k+1],b[k+1]);
        if(left<right)extend(left,right,low,high);
      }
    }
  }
}
