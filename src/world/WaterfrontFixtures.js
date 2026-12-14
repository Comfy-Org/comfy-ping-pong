// Revolve a [height, radius] profile directly into a static waterfront surface batch.
export function turned(batch,mat,x,z,profile,sides=16) {
  const point=(i,[y,r])=>[x+r*Math.cos(i*2*Math.PI/sides),y,z+r*Math.sin(i*2*Math.PI/sides)];
  for(let j=1;j<profile.length;j++) for(let i=0;i<sides;i++) {
    batch.quad(mat,point(i,profile[j-1]),point(i,profile[j]),point(i+1,profile[j]),point(i+1,profile[j-1]));
  }
}
