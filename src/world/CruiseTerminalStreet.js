// Pier 27 frontage in waterfront metres. OpenStreetMap contributors (ODbL),
// Lombard crossing 1409301636 / 1409301638 / 196831117 and the inland walk.
// Island outlines, curb profiles and lane widths estimated from Esri World
// Imagery. Keep the streetcar on the same alignment as the moving car.
import {pierPoint as xy,pierCoordinates} from './PierOne.js';
import {surveyedTracks} from './ChestnutStreetcar.js';
import {palmMedianPaving} from './WaterfrontPalms.js';
import {beam} from './WaterfrontFixtures.js';

const south=-908,north=-1055.4,road=-.09,walk=.055;
const west=[
  [south,-27.984],[-975,-27.25],[-985.22,-27.39],[-994.52,-28.13],
  [-1008.49,-29.26],[-1022.98,-30.79],[-1030.89,-32.14],[-1038.6,-33.47],
  [north,-37.26]
];

// The two landings are offset by nearly seven metres. Flare the ramps
// into the sidewalk and keep the top of the north promenade ramp clear.
function sidewalk(batch,fill,w,edge,side,center,material,lip,inside){
  const run=1.75,half=2.05,flare=1.35;
  const i=edge.findIndex(([u])=>u<center);
  const [a,b]=edge[i-1],[c,d]=edge[i];
  const point=(offset,rise=0)=>{
    const u=center+offset;
    return [u,b+(d-b)*(u-a)/(c-a)+side*rise];
  };
  const start=point(half+flare),end=point(-half-flare);
  const high=[point(half,run),point(-half,run)],low=[point(half),point(-half)];
  const grade=(x,z)=>{
    const [u,v]=pierCoordinates(x,z);
    const depth=side*(v-point(u-center)[1]);
    const fraction=Math.max(depth/run,(Math.abs(u-center)-half)/flare);
    return road+(walk-road)*Math.min(1,Math.max(0,fraction));
  };
  fill([...edge.slice(0,i),start,...high,end,...edge.slice(i),...inside],walk,material);
  fill([start,low[0],high[0]],grade,material);
  fill([...low,high[1],high[0]],grade,material);
  fill([low[1],end,high[1]],grade,material);
  const curb=[...edge.slice(0,i),start,...low,end,...edge.slice(i)];
  for(let j=1;j<curb.length;j++){
    const p=curb[j-1],q=curb[j];
    if(p===low[0] && q===low[1])continue;
    const face=w(p,q);
    if(q===low[0] || p===low[1]){
      const tip=p===low[1]?0:face.length,back=face.length-tip;
      batch.triangle(lip,face.point(tip,road,0),face.point(back,road,0),face.point(back,walk,0));
    }else face.box(lip,0,face.length,road,walk+.002,-.09,.09);
  }
}

export function buildCruiseStreet(batch,fill,w,solid,curb,inside,palms,{roads,paving,concrete,lowerConcrete,grass}){
  const paint=solid('#e2dfcd'),lip=solid('#b7b1a4'),gutter=solid('#938f87');
  const iron=solid('#555a58'),steel=solid('#bcbab2',.35),yellow=solid('#d5a651');
  const cycle=roads.clone();
  cycle.color.set('#93c6ac');
  cycle.emissive.set('#305e47');
  cycle.emissiveIntensity=.47;
  const median=palmMedianPaving(paving,palms,{left:north,right:south,near:-24,far:0});
  const stripe=(mat,a,b,width,y=-.067)=>batch.strip(mat,[xy(a),xy(b)],width,y);
  const band=([u,v],[x,z],lo,hi)=>[[u,v+lo],[x,z+lo],[x,z+hi],[u,v+hi]];
  const apron=west.map(([u,v])=>[u,v-(u===south?3.8:3.5)]);
  sidewalk(batch,fill,w,curb,1,-1047.88,lowerConcrete,lip,inside);
  sidewalk(batch,fill,w,west,-1,-1040.97,concrete,lip,apron.toReversed());

  // The cut in the terrain extends behind the inland sidewalk. Return
  // the verge to the cut edge, closing the daylight gap over the bay.
  const bank=grass.clone();
  bank.color.set('#9da78d');
  // Sampled heights along the existing hill mesh at v = -44. A short
  // vertical return hides differences between the two triangulations.
  const crest=[[south,1.63],[-921,2.03],[-938,1.49],[-958,1.22],
    [-978,1.33],[-1008,1.57],[-1033,1.30],[north,1.01]];
  const stations=[...new Set([...apron,...crest].map(([u])=>u))].sort((a,b)=>b-a);
  function sample(path,u){
    const i=path.findIndex(([x])=>x<=u);
    if(!i)return path[0][1];
    const [a,b]=path[i-1],[c,d]=path[i];
    return b+(d-b)*(u-a)/(c-a);
  }
  const toe=u=>[u,sample(apron,u)];
  const ridge=u=>[u,-44];
  const vertex=([u,v],h)=>{
    const [x,z]=xy([u,v]);
    return [x,h,z];
  };
  for(let i=1;i<stations.length;i++){
    const a=stations[i-1],b=stations[i];
    const ha=sample(crest,a),hb=sample(crest,b);
    batch.quad(bank,vertex(toe(a),walk),vertex(toe(b),walk),vertex(ridge(b),hb),vertex(ridge(a),ha));
    batch.quad(gutter,vertex(ridge(a),ha-.25),vertex(ridge(b),hb-.25),
      vertex(ridge(b),hb+.09),vertex(ridge(a),ha+.09));
  }
  for(const u of [south,north]){
    const f=w(toe(u),ridge(u));
    batch.triangle(gutter,f.point(0,walk,0),f.point(f.length,walk,0),f.point(f.length,sample(crest,u),0));
  }

  const front=[[south,5.55],...curb.slice(1,-1),[north,.79]];
  fill([...front,...west.toReversed()],road,roads);
  for(let i=1;i<front.length;i++){
    const a=front[i-1],b=front[i];
    batch.floor(cycle,band(a,b,-1.87,-.18).map(xy),-.078);
    batch.floor(gutter,band(a,b,-.18,0).map(xy),-.08);
    const offset=([u,v],d)=>[u,v-d];
    stripe(paint,offset(a,1.93),offset(b,1.93),.11);
  }

  // Split the old continuous median around the turning channel. The rails
  // remain embedded in the lower slab, including through the crossing.
  const [inland,bay]=surveyedTracks(north,south).map(line=>line.map(p=>pierCoordinates(...p)));
  const shift=(line,d)=>line.map(([u,v])=>[u,v+d]);
  fill([...shift(inland,-1.65),...shift(bay,1.65).reverse()],-.08,median);
  for(const line of [inland,bay]){
    for(let i=1;i<line.length;i++){
      const f=w(line[i-1],line[i]);
      for(const s of [-.7175,.7175]){
        f.box(iron,0,f.length,-.081,-.059,s-.083,s+.083);
        f.box(steel,0,f.length,-.059,-.05,s-.032,s+.032);
      }
      beam(batch,iron,f.point(0,5.78,0),f.point(f.length,5.78,0),.019);
    }
  }
  function island(ring){
    fill(ring,.043,median);
    ring.forEach((p,i)=>{
      const f=w(p,ring[(i+1)%ring.length]);
      f.box(lip,0,f.length,road,.055,-.075,.075);
    });
  }
  island([[south,-14.84],[-979,-14.28],[-982,-14.8],[-983.4,-16.24],[-982,-17.14],[south,-17.46]]);
  island([[south,-7.86],[-929,-7.7],[-934,-7.25],[-932,-6.63],[-920,-5.23],[south,-5.2]]);
  island([[-993.9,-6.94],[-996,-5.25],[-1003,-2.35],[-1007,-2.4],
    [-1029.77,-4.6],[-1044.4,-6.41],[-1043.6,-11.1],[-1029.77,-9.47]]);
  island([[-1016.8,-15.05],[-1026,-15.1],[-1041.8,-17.54],[-1041.3,-20.32],
    [-1029,-19.32],[-1020,-17.12]]);
  island([[-1049.9,-11.94],[-1050.75,-7.38],[north,-8.45],[north,-12.62]]);
  island([[-1047.7,-18.63],[-1047.15,-21.15],[north,-22.21],[north,-19.6]]);

  function lane(points){
    let distance=0;
    for(let i=1;i<points.length;i++){
      const [u,v]=points[i-1],[x,z]=points[i],length=Math.hypot(x-u,z-v);
      const at=d=>[u+(x-u)*d/length,v+(z-v)*d/length];
      for(let next=-(distance%10);next<length;next+=10){
        if(next+3>0)stripe(paint,at(Math.max(0,next)),at(Math.min(next+3,length)),.12);
      }
      distance+=length;
    }
  }
  lane([[south,.42],[-992.55,1.1],[-1029.77,-1.19],[-1044.1,-2.96]]);
  lane([[south,-20.47],[-977,-19.84],[-1008,-19.06],[-1029,-22.39],[-1040,-24.44]]);
  lane([[-1014,-24.62],[-1030,-26.72],[-1039,-28.26]]);
  // White taper into the northbound left pocket and the yellow gore
  // where vehicles cross the tracks. Leave a break between the two noses.
  stripe(paint,[-919,-5.16],[-946,-2.59],.14);
  stripe(paint,[-919,-5.16],[-946,-3.4],.14);
  stripe(paint,[-946,-2.59],[-984.2,-2.22],.14);
  stripe(paint,[-946,-6.76],[-983.7,-6.5],.14);
  stripe(yellow,[-983.7,-6.5],[-989.4,-11.92],.18);
  stripe(yellow,[-989.4,-11.92],[-983.4,-16.24],.18);
  for(let j=1;j<=4;j++){
    const u=-983.6-j*1.1;
    stripe(yellow,[u,-6.65-j*1.03],[u,-16.12+j*.8],.19);
  }

  // Three zebra runs across the traffic lanes and the flush rail slab.
  // Paint sits below the rail heads and stops short of both curb faces.
  const crossing=v=>-1047.88+.198*(1.1-v);
  for(const [start,count,step] of [[1,7,1.15],[-11.46,6,1.09],[-20.62,11,1.19]]){
    for(let i=0;i<count;i++){
      const v=start-i*step,u=crossing(v);
      stripe(paint,[u-1.89,v-.37],[u+1.89,v+.37],.55,-.064);
    }
  }
}
