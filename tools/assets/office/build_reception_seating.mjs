// Furniture dimensions estimated from the 201 Spear walkthrough. Front is +Z.
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { prop, THREE, box, lathe, cyl, rod, roundRect, column, sheet } from './kit.mjs';

const save = (p, name) => p.save(`public/assets/office/${name}.glb`);
const padded = (w, h, d, r) => new RoundedBoxGeometry(w, h, d, 3, r);
const chair = prop('corridor_lounge_chair');
function cushion(w, h, d, r, x, y, z, color, lean = 0) {
  chair.add('matte', color, padded(w, h, d, r).rotateX(lean).translate(x,y,z), {
    shade: (x,y,z) => .94 + .04*Math.sin(x*20+y*17) + .028*Math.cos(z*58-y*26)
  });
}
chair.add('matte','#39332b',cyl(.19,.026,20));
cushion(.47,.19,.45,.024, 0,.115,0,'#83652f');
cushion(.69,.19,.66,.045, 0,.30,0,'#aa823d');
for (const side of [-1,1]) cushion(.115,.32,.65,.037, side*.292,.444,-.004,'#ad8845');
cushion(.5,.105,.475,.042, 0,.426,.066,'#ba9650');
cushion(.68,.285,.117,.036, 0,.454,-.27,'#ab8745');
cushion(.535,.306,.13,.043, 0,.572,-.197,'#bb974f',-.11);
await save(chair, 'corridor_lounge_chair');

// A straight-grained veneer crosses the whole circular top. Sample it in strips parallel to the grain.
function walnutTop(p, r, y, tone) {
  p.add('satin','#674532',lathe([[0,y-.035],[r-.006,y-.035],[r,y-.029],[r,y-.004],[r-.003,y]],64));
  const vertices=[], indices=[], strips=56, steps=8;
  for (let i=0;i<=strips;i++) {
    const z=(r-.003)*Math.cos(Math.PI*i/strips), span=(r-.003)*Math.sin(Math.PI*i/strips);
    for (let j=0;j<=steps;j++) {
      vertices.push(span*(2*j/steps-1),y,z);
      if (i<strips && j<steps) {
        const a=i*(steps+1)+j, b=a+steps+1;
        indices.push(a,a+1,b,a+1,b+1,b);
      }
    }
  }
  const top=new THREE.BufferGeometry();
  top.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  top.setIndex(indices);
  top.computeVertexNormals();
  p.add('satin',tone,top,{shade:(x,y,z)=>.92+.044*Math.sin(z*210+1.2*Math.sin(x*4))+.034*Math.cos(z*73+x*1.5)});
}
for (const [name,r,height,base] of [
  ['cafe_table_reception_walnut',.40,.43,.171],
  ['cafe_table_corridor',.218,.485,.10],
]) {
  const p=prop(name);
  p.add('matte','#40332b',cyl(base*.89,.012,32));
  p.add('satin','#805d43',lathe([[base*.96,.01],[base,.017],[base,height-.05],[base*.98,height-.034]],48),{
    shade:(x,y,z)=>.9+.11*Math.cos(23*Math.atan2(z,x)+.25*Math.sin(y*4))
  });
  walnutTop(p,r,height,'#946e54');
  await save(p,name);
}
const tulip=prop('cafe_table_reception_tulip');
tulip.add('satin','#625e57',lathe([[0,0],[.18,0],[.18,.012],[.162,.022],[.104,.035],[.068,.054],[.039,.084],[.025,.13],[.017,.26],[.018,.44],[.056,.466]],40));
tulip.add('satin','#eeeae1',lathe([[0,.465],[.205,.465],[.235,.472],[.24,.48],[.24,.488],[.237,.492],[0,.492]],48));
await save(tulip,'cafe_table_reception_tulip');

const plant=prop('corridor_table_plant');
plant.add('matte','#d9ccb0',lathe([[0,0],[.047,0],[.054,.009],[.063,.098],[.061,.103],[.054,.103],[.053,.092],[0,.092]],26));
plant.add('matte','#533c28',cyl(.053,.002,24).translate(0,.094,0));
for(let i=0;i<33;i++) {
  const angle=i*2.39996, lean=.025+.05*(i%7)/6;
  const tip=.157+.063*(i%9)/8, dx=Math.sin(angle), dz=Math.cos(angle);
  const start=[dx*.012,.09,dz*.012], joint=[dx*lean*.45,tip-.03,dz*lean*.45];
  plant.add('matte','#6d7942',rod(start,joint,.0017,4));
  const verts=[...joint, dx*lean*.76+dz*.011,tip+.003,dz*lean*.76-dx*.011,
    dx*lean*.76,tip+.01,dz*lean*.76, dx*lean*.76-dz*.011,tip+.003,dz*lean*.76+dx*.011, dx*lean,tip,dz*lean];
  const blade=new THREE.BufferGeometry();
  blade.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
  blade.setIndex([0,1,2,0,2,3,1,4,2,2,4,3,0,2,1,0,3,2,1,2,4,2,3,4]);
  blade.computeVertexNormals();
  plant.add('matte',['#58703e','#748149','#425e36'][i%3],blade);
}
await save(plant,'corridor_table_plant');

const sofa=prop('reception_sectional_sofa');
const bend=x=> .17*x*x-.09*x;
function sweep(w,d,z,y0,y1,r,bevel,color) {
  const footprint=roundRect(-w/2,-d/2,w/2,d/2,r,10);
  // Insert points along straight portions so the front and back follow the sweep through the middle.
  const points=[];
  for(let i=0;i<footprint.length;i++) {
    const a=footprint[i], b=footprint[(i+1)%footprint.length];
    const count=Math.max(1,Math.ceil(Math.abs(b[0]-a[0])/.09));
    for(let j=0;j<count;j++) {
      const t=j/count, x=a[0]+(b[0]-a[0])*t;
      points.push([x,z+a[1]+(b[1]-a[1])*t+bend(x)]);
    }
  }
  sofa.add('matte',color,column(points,y0,y1,bevel,4),{
    shade:(x,y,z)=>.976+.02*Math.sin(9*x+4*z)+.014*Math.cos(12*z-8*y)
  });
}
sweep(2.64,.69,0,0,.125,.27,.018,'#4e4943');
sweep(2.73,.79,.015,.062,.405,.31,.091,'#ded2bf');
sweep(2.56,.21,-.264,.33,.765,.10,.097,'#e2d7c5');
for(const [x,angle,color] of [[-.58,-.17,'#302d38'],[-.17,.13,'#d6c3c2'],]) {
  const pillow=padded(.382,.36,.141,.057).rotateX(-.22).rotateZ(angle).translate(x,.572,bend(x)-.078);
  sofa.add('matte',color,pillow);
  if(color!=='#53414a') {
    const patches=[[-.044,-.036,.067,'#d9a8b8'],[.015,.016,.092,'#bab0cb'],[-.042,.034,.056,'#d1b5c0'],[.003,-.061,.051,'#afa4c8']];
    for(const [cx,cy,r,ink] of patches) {
      const edge=Array.from({length:13},(_,i)=>{
        const a=i*2*Math.PI/13, radius=r*(1+.12*Math.sin(3*a+.7));
        return [cx+radius*Math.cos(a),cy+radius*.68*Math.sin(a)];
      });
      const mark=new THREE.ShapeGeometry(new THREE.Shape(edge.map(q=>new THREE.Vector2(...q))));
      const layer=patches.findIndex(q=>q[0]===cx);
      sofa.add('matte',ink,mark.translate(0,0,.0711+layer*.00035).rotateX(-.22).rotateZ(angle).translate(x,.572,bend(x)-.078));
    }
  }
}
const drape=sheet((u,v)=>{
  const x=.66+(u-.5)*.62+.021*Math.sin(7*v+u*5);
  // Over the top of the back cushion, down its face, then onto the seat.
  const path=[[.78,-.31],[.786,-.25],[.752,-.15],[.613,-.103],[.478,-.086],[.416,-.013],[.415,.16]];
  const i=Math.min(path.length-2,Math.floor(v*(path.length-1))), t=v*(path.length-1)-i;
  const fold=Math.sin(19*u+1.7*v)*.017+Math.sin(37*u-2*v)*.006;
  return [x,THREE.MathUtils.lerp(path[i][0],path[i+1][0],t)+fold*(.34+.55*v),
    bend(x)+THREE.MathUtils.lerp(path[i][1],path[i+1][1],t)+fold];
},24,18,.003);
sofa.add('matte','#513940',drape);
await save(sofa,'reception_sectional_sofa');

for(const [name,colors,reeds] of [
  ['reception_art_books',['#caad71','#c07f8e'],true],
  ['reception_table_journal',['#393938'],false]
]) {
  const setting=prop(name);
  let y=0;
  for(const [i,color] of colors.entries()) {
    const angle=i*.105-.12;
    for(const [dy,h,w,d,tint] of [[0,.004,.19,.14,color],[.004,.014,.183,.134,'#d5cfc0'],[.018,.004,.19,.14,color]]) {
      setting.add('matte',tint,box(w,h,d,.0014).rotateY(angle).translate(-.035,y+dy+h/2,0));
    }
    y+=.022;
  }
  for(let i=0;i<4;i++) setting.add('satin',reeds?'#ddc7c4':'#e9e3d4',box(.099-i*.011,.001,.007).rotateY(-.12).translate(-.048,y+.0006,-.035+i*.014));
  setting.add('satin',reeds?'#a99b7b':'#d5cbb8',lathe([[0,0],[.029,0],[.027,.006],[.024,.062],[.017,.069],[.011,.069],[.011,.061]],20).translate(.113,0,.04));
  if(reeds) for(let i=0;i<6;i++) setting.add('matte','#806247',rod([.113,.06,.04],[.113+.027*Math.sin(2.4*i),.135+.015*Math.cos(i),.04+.022*Math.cos(2.4*i)],.0013,4));
  await save(setting,name);
}

const display=prop('reception_tv_rolling_stand');
// Screen width and height are estimated against the .78 m sofa back in the walkthrough.
display.add('satin','#2e2d2b',box(.45,.036,.31,.009).translate(0,.068,-.01));
for(const x of [-.177,.177]) for(const z of [-.115,.105]) {
  display.add('matte','#282828',cyl(.028,.025,12).rotateZ(Math.PI/2).translate(x,.028,z));
}
display.add('metal','#575659',box(.046,1.07,.038,.005).translate(0,.606,-.062));
display.add('satin','#23242a',box(.728,.423,.035,.008).translate(0,1.207,-.012));
display.add('gloss','#191a22',box(.715,.407,.002).translate(0,1.208,.006));
await save(display,'reception_tv_rolling_stand');

const lamp=prop('reception_floor_lamp_globes',{opal:{
  roughness:.63,emissive:'#ffe0a6',emissiveIntensity:.68
}});
lamp.add('satin','#817a6a',lathe([[0,0],[.125,0],[.125,.018],[.11,.027],[.023,.03],[0,.03]],36));
for(const [x,z,height] of [[.049,0,1.67],[-.10,.015,1.09]]) {
  lamp.add('metal','#b4ab95',rod([x,.022,z],[x,height-.07,z],.0095,12));
  lamp.add('satin','#93836c',cyl(.049,.013,24).translate(x,height-.107,z));
  lamp.add('opal','#fff0ca',lathe([[0,-.098],[.063,-.098],[.086,-.088],[.103,-.065],[.112,-.035],[.114,.007],[.108,.045],[.092,.078],[.067,.099],[.033,.109],[0,.112]],36).translate(x,height,z),{
    shade:(x,y,z)=>.89+.1*Math.sin(14*(y-height))
  });
}
await save(lamp,'reception_floor_lamp_globes');
