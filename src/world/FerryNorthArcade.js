// The Port's existing-conditions plan and TEF's as-built photographs show
// freestanding metal kiosks inside the column line with a continuous aisle.
import { allowFootprint } from './WalkableFootprint.js';
import { facadeLettering } from './FacadeLettering.js';
import { turned } from './WaterfrontFixtures.js';

const ends=[-100.8,-21.9], pitch=(ends[1]-ends[0])/18;
const zone={id:'ferry-north-arcade',name:'Ferry Building · North Arcade'};
const kiosks=[[-61.5,'Peaches Patties'],[-43.8,'Fort Point'],[-34.9,'Blue Bottle'],[-26.1,'Mishka']];
export function northArcadeZone(u,v){
  if(u>=-73.4 && u<=ends[1] && v>=8.85 && v<17.3)return zone;
  return null;
}
export function allowNorthArcade(rect,extend) {
  allowFootprint(rect(-73.4,ends[1]-.18,9.85,12.8),extend,.15);
  allowFootprint(rect(-73.4,ends[1]-.18,-5.7,8.86),extend,.14);
  for(let j=0;j<18;j++){
    const center=ends[0]+(j+.5)*pitch;
    if(center>=-72.4)allowFootprint(rect(center-1.33,center+1.33,7.55,11.3),extend,.12);
  }
}
export function buildNorthArcade(batch,ground,solid,wall,point,rect,parent,floor) {
  const cream=solid('#d8d8ce'),trim=solid('#e7e3d8'),grout=solid('#9c9e99'),foot=solid('#c1b6a7');
  const bronze=solid('#514743',.44),aluminum=solid('#9f9a91',.4),enamel=solid('#f3ecda'),walnut=solid('#866c52');
  const ceiling=solid('#b9a697'),bottle=solid('#6a5741',.36);
  const lamp=solid('#f7e9ce');lamp.emissive.set('#ffdfab');lamp.emissiveIntensity=.87;
  for(const [mat,color,intensity] of [[ceiling,'#c9b6ab',.52],[cream,'#dce1e0',.36],[trim,'#e2e2dd',.35],
    [walnut,'#bc9d80',.23],[bronze,'#88797c',.18]]){
    mat.emissive.set(color);mat.emissiveIntensity=intensity;
  }
  const w=wall(point(0,0),point(1,0));
  ground.floor(floor,rect(ends[0],ends[1],-3,17.24),.049);
  batch.floor(ceiling,rect(ends[0],ends[1],9.35,17.26),4.61);
  for(let j=0;j<18;j++){
    const a=ends[0]+j*pitch,b=a+pitch,mid=(a+b)/2;
    const pier=pitch*.10+.025;
    w.box(cream,a-pier,a+pier,.25,2.68,-9.67,-8.86);
    w.box(foot,a-pier-.054,a+pier+.054,.05,.28,-9.72,-8.81);
    w.box(trim,a-pier-.065,a+pier+.065,2.63,2.78,-9.74,-8.78);
    for(const y of [.82,1.37,1.92,2.47]) w.box(grout,a-pier,a+pier,y,y+.011,-9.674,-8.855);
    batch.floor(grout,rect(a,a+.022,-3,17.22),.055);
    // Narrow radial joints continue over the stone arch and into its soffit.
    const radius=pitch*.4;
    for(let n=1;n<10;n++){
      const theta=n*Math.PI/10,c=Math.cos(theta),s=Math.sin(theta);
      const at=(r,d,t)=>w.point(mid+r*c-t*s,2.7+r*s+t*c,d);
      batch.quad(grout,at(radius,-8.835,-.008),at(radius+.31,-8.835,-.008),
        at(radius+.31,-8.835,.008),at(radius,-8.835,.008));
      batch.quad(grout,at(radius-.016,-8.88,-.008),at(radius-.016,-9.32,-.008),
        at(radius-.016,-9.32,.008),at(radius-.016,-8.88,.008));
    }
    w.box(cream,a-.085,a+.085,4.43,4.63,-17.25,-9.38);
    const [x,z]=point(mid,11.65);
    turned(batch,bronze,x,z,[[4.03,.033],[4.58,.033]],8);
    turned(batch,enamel,x,z,[[3.77,.25],[3.80,.26],[3.97,.17],[4.05,.072]],16);
    turned(batch,lamp,x,z,[[3.773,0],[3.773,.242]],16);
  }
  for(const v of [1.9,4.25,6.6,8.84,11.3,13.7,16.05])batch.floor(grout,rect(ends[0],ends[1],v,v+.019),.055);
  const counterFace=wall(point(0,-.72),point(1,-.72));
  const mesh=solid('#9b9890',.45);
  for(const x of [-51.9,-39.1,-30.3]){
    w.box(walnut,x-.96,x+.96,.78,.86,-16.34,-15.51);
    for(const t of [x-.65,x+.65])w.box(bronze,t-.045,t+.045,.05,.78,-16.16,-15.70);
    for(const v of [15.18,16.67]){
      w.box(walnut,x-.94,x+.94,.43,.51,-v-.16,-v+.16);
      for(const t of [x-.66,x+.66])w.box(bronze,t-.038,t+.038,.05,.43,-v-.10,-v+.10);
    }
  }
  for(const [x,name] of kiosks){
    const w=counterFace;
    const a=x-2.68,b=x+2.68;
    w.box(bronze,a,b,.05,1.09,-15.93,-13.54);
    w.box(aluminum,a,b,.13,.19,-15.92,-13.515);
    for(let t=a+.88;t<b;t+=.89)w.box(bronze,t,t+.018,.19,.98,-13.545,-13.528);
    w.box(enamel,a-.05,b+.05,1.03,1.17,-15.94,-13.43);
    for(const t of [a,b])w.box(aluminum,t-.028,t+.028,1.17,3.29,-16.06,-15.98);
    w.box(walnut,a,b,1.09,3.33,-16.08,-15.96);
    w.box(bronze,a-.06,b+.06,3.28,3.43,-16.15,-13.50);
    for(const pos of [a,b]) w.box(bronze,pos-.045,pos+.045,1.12,3.33,-13.64,-13.54);
    w.box(aluminum,a,b,2.54,2.61,-13.665,-13.54);
    w.box(mesh,a+.065,b-.065,2.64,3.24,-13.74,-13.70);
    for(let pos=a+.1;pos<b;pos+=.09)w.panel(aluminum,pos,pos+.018,2.64,3.24,-13.68);
    w.box(bronze,a+.18,a+1.1,1.20,2.56,-13.8,-13.67);
    w.panel(enamel,a+.23,a+1.05,1.25,2.49,-13.66);
    facadeLettering(parent,w,name,a+.64,2.32,-13.65,.73,.19,'#615049');
    for(let y=1.42;y<=2.16;y+=.11)w.panel(aluminum,a+.32,a+.94,y,y+.018,-13.65);
    w.box(bronze,b-.80,b-.45,1.17,1.27,-13.81,-13.58);
    w.box(bronze,b-.79,b-.46,1.27,1.52,-13.79,-13.74);
    for(const y of [1.54,1.92]){
      w.box(enamel,a+.08,b-.08,y,y+.045,-15.98,-15.61);
      for(let j=0;j<14;j++){
        const [bx,bz]=point(a+.26+j*.36,15.09);
        turned(batch,bottle,bx,bz,[[y+.045,.059],[y+.21,.059],[y+.25,.03],[y+.28,.03],[y+.28,0]],8);
        turned(batch,enamel,bx,bz,[[y+.08,.0605],[y+.14,.0605]],8);
      }
    }
    const side=wall(point(a,12.85),point(a,11.96));
    side.box(bronze,0,.81,3.05,3.10,-.03,.03);
    side.box(foot,.08,.79,2.54,3.02,-.035,.035);
    facadeLettering(parent,side,name,.435,2.77,.04,.64,.24,'#3b3833');
  }
}
