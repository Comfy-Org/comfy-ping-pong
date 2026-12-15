// Square wall planter beside the office windows in the 0:44 walkthrough.
import { column, prop, random, rod, roundRect, sheet } from './kit.mjs';

const plant = prop('wall_planter');
const rng = random(20144);
const pot = (width,back,front,y0,y1,color) =>
  plant.add('matte',color,column(roundRect(-width/2,back,width/2,front,.009,3),y0,y1,.003,2));
pot(.344,0,.176,.006,.229,'#414447');
pot(.353,0,.181,.224,.243,'#35383a');
pot(.328,.008,.170,.241,.246,'#584d3b');

// The shoots rise from the rim before fanning outward. The painted
// pier shows between the leaf tips, and the dark pot face stays visible.
const palette = ['#94b35f','#779649','#aac374','#889e56','#99ab60'];
for(let stem=0;stem<16;stem++){
  const yaw=stem*2.39996+.24*rng(), dx=Math.cos(yaw), dz=Math.sin(yaw)*.45+.46;
  const baseX=.065*Math.cos(yaw), baseZ=.075+.02*rng();
  const reach=.074+.106*rng(), rise=.13+.15*rng();
  const shoot=t=>[baseX+t*reach*dx, .245+rise*(1.63*t-.71*t*t), baseZ+t*reach*dz];
  plant.add('matte','#607443',rod(shoot(0),shoot(.51),.0028,5));
  plant.add('matte','#70854b',rod(shoot(.51),shoot(1),.0020,5));
  for(let n=0;n<6;n++){
    const t=.14+n*.16, [x,y,z]=shoot(t);
    const a=yaw+(n%2?1:-1)*(.58+.61*rng());
    const ex=Math.cos(a), ez=Math.sin(a)*.60+.36;
    const len=.067+.052*rng(), width=.020+.012*rng(), lift=.018+.028*rng();
    const blade=sheet((s,v)=>{
      const half=width*Math.sin(Math.PI*(.022+.955*s))**.80;
      const side=(v*2-1)*half;
      return [x+s*len*ex-side*ez,
        y+Math.sin(Math.PI*s)*lift-.022*s*s-.23*Math.abs(side),
        z+s*len*ez+side*ex];
    },4,2,.0008);
    plant.add('matte',palette[Math.floor(rng()*palette.length)],blade,{crease:44});
  }
}
await plant.save(process.argv[2] ?? 'public/assets/office/wall_planter.glb');
