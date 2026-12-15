// The 150-foot SkyStar with 36 suspended gondolas, seen across Pier 41.
// Centre follows OSM node 11423890645. The wheel plane and support spread
// are estimated from the oblique silhouette in the Crab House window photo.
import {beam} from './WaterfrontFixtures.js';

export function buildSkyStarWheel(batch,point,wall,solid){
  const frame=wall(point(-3.46,-287.91),point(-3.26,-286.93));
  const white=solid('#edece4'),silver=solid('#c5c6c0'),glass=solid('#596775'),base=solid('#606363');
  white.emissive.set('#60615c');
  const at=(x,y,d)=>frame.point(x,y,d);
  const tube=(m,a,b,r)=>beam(batch,m,a,b,r);
  const radius=20.6,hub=24.8,count=36;
  const rim=(angle,r,d)=>at(r*Math.cos(angle),hub+r*Math.sin(angle),d);
  frame.box(base,-16,16,.06,.27,-6.5,6.5);
  for(const side of [-1,1]){
    for(const foot of [-11.2,11.2]){
      tube(white,at(foot,.27,side*5.5),at(0,hub,side*2.0),.68);
      tube(silver,at(foot*.59,10.4,side*4.05),at(-foot*.27,18.1,side*2.94),.17);
    }
    tube(white,at(0,hub,side*1.68),at(0,hub,side*2.47),1.28);
  }
  for(let i=0;i<count;i++){
    const angle=i*2*Math.PI/count,next=(i+1)*2*Math.PI/count;
    for(const side of [-1,1]){
      const z=side*1.42;
      tube(white,rim(angle,radius,z),rim(next,radius,z),.20);
      tube(silver,rim(angle,radius-.86,z),rim(next,radius-.86,z),.12);
      tube(white,rim(angle,radius-.86,z),rim(next,radius,z),.082);
      tube(silver,rim(angle,1.1,side*1.86),rim(angle,radius-.86,z),.096);
    }
    tube(white,rim(angle,radius,-1.5),rim(angle,radius,1.5),.12);
    const x=radius*Math.cos(angle),y=hub+radius*Math.sin(angle);
    tube(silver,at(x,y,0),at(x,y-.68,0),.105);
    frame.box(white,x-.83,x+.83,y-.84,y-.63,-1.03,1.03);
    frame.box(glass,x-.77,x+.77,y-1.93,y-.84,-.98,.98);
    frame.box(white,x-.79,x+.79,y-2.30,y-1.93,-.98,.98);
  }
}
