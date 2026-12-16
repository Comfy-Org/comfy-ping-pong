// Dining furniture across the kitchen at 0:50 and 1:01.
import { THREE, prop, lathe, sheet, profile, span, rod, roundRect, extrude } from './kit.mjs';

const output=process.argv[2] ?? 'public/assets/office';
const table=prop('cafe_table_kitchen');
table.add('satin','#38393b',lathe([[0,0],[.293,0],[.300,.007],[.297,.016],
  [.257,.022],[.047,.034],[.036,.052],[.036,.704],[.105,.713],[0,.713]],48));
table.add('satin','#f0ede5',lathe([[0,.710],[.433,.710],[.447,.716],
  [.45,.722],[.45,.744],[.444,.750],[0,.750]],56));
await table.save(output+'/cafe_table_kitchen.glb',{size:[.9,.75,.9]});

const chair=prop('cafe_chair_beige',{upholstery:{roughness:.82,emissive:'#554738'}});
const section=[
  [.237,.452,.192],[.217,.452,.220],[.145,.445,.230],[.012,.435,.230],
  [-.103,.433,.217],[-.155,.450,.205],[-.178,.505,.203],
  [-.194,.622,.204],[-.211,.755,.190],[-.221,.836,.166],[-.225,.885,.122],
  [-.225,.906,.071],[-.224,.913,.018],
];
const shellPoint=(u,row)=>{
  const side=u*2-1, v=row/(section.length-1);
  const [z,y,halfWidth]=section[row];
  return [side*halfWidth,y+.019*side*side*(1-v)-.045*side**4*v,
    z+.037*side*side*v-.027*side**4*(1-v)];
};
chair.add('upholstery','#dec6a6',sheet((u,v)=>shellPoint(u,Math.round(v*(section.length-1))),
  14,section.length-1,.012),{crease:60});
// A padded lip and a narrow welt run around the curved seat in the 1:01 foreground.
const padPoint=(u,row)=>{
  const [x,y,z]=shellPoint(u,row);
  const crown=.014+.009*Math.sin(Math.PI*u)*Math.sin(Math.PI*row/5);
  return [.99*x,y+crown,z+.003];
};
chair.add('upholstery','#e2c8a9',sheet((u,v)=>padPoint(u,Math.round(v*5)),16,5,.012),{crease:68});
const seam=[];
for(let row=5;row>0;row--)seam.push(padPoint(0,row));
for(let i=0;i<=12;i++)seam.push(padPoint(i/12,0));
for(let row=1;row<=5;row++)seam.push(padPoint(1,row));
const welt=new THREE.CatmullRomCurve3(seam.map(([x,y,z])=>new THREE.Vector3(x,y-.006,z)));
chair.add('upholstery','#bba484',new THREE.TubeGeometry(welt,50,.0018,6,false),{crease:62});
for(const side of [-1,1]){
  for(const end of [-1,1]){
    chair.add('satin','#323334',rod([side*.237,.009,end*.252],
      [side*.182,.434,end*.136],.009,8));
  }
  chair.add('satin','#3c3c3b',rod([side*.183,.425,-.143],[side*.183,.425,.155],.010,8));
}
await chair.save(output+'/cafe_chair_beige.glb');

const booth=prop('green_booth');
// Two modules meet at the walnut table. The end-on view at 0:45 shows
// a continuous upholstered base. At 1:01 the back pads roll away from
// one another at the joint, with a darker crease above the seat.
const seat=[[-.325,.082],[.310,.082],[.325,.10],[.325,.39],
  [.320,.418],[.302,.438],[.265,.447],[.17,.451],
  [-.093,.448],[-.169,.434],[-.227,.421],[-.325,.421]];
booth.add('matte','#a0a392',profile(seat,-1,1,.014,4),{crease:55});
const cushionOutline=roundRect(-1,.413,1,1.10,[.045,.045,.094,.094],8);
const cushion=extrude(cushionOutline,-.325,-.155,.034,5);
const points=cushion.attributes.position;
for(let i=0;i<points.count;i++){
  const x=points.getX(i),y=points.getY(i),z=points.getZ(i);
  const height=(y-.413)/.687, front=(z+.325)/.17;
  // The rear stays almost vertical. The sitter-facing side leans back
  // and swells softly across the middle third of the pad.
  const crown=.037*Math.sin(Math.PI*height)*(1-Math.pow(x,8));
  points.setZ(i,z+front*(.043-.12*height+crown));
}
booth.add('matte','#93978e',cushion,{crease:67});
booth.add('matte','#303132',span([-.967,0,-.29],[.967,.087,.288],.005));
await booth.save(output+'/green_booth.glb',{size:[2,1.1,.65]});

// The dining table between the two white pedestals has a walnut top, black
// square-tube trestles and a low stretcher visible between the chairs.
const dining=prop('dining_table_wood_kitchen',{walnut:{roughness:.38}});
dining.add('walnut','#9e764f',span([-.90,.715,-.45],[.90,.760,.45],.005));
for(const x of [-.69,.69]){
  for(const z of [-.313,.313])
    dining.add('satin','#373838',span([x-.020,0,z-.020],[x+.020,.714,z+.020],.003));
  for(const y of [.018,.678])
    dining.add('satin','#373838',span([x-.021,y,-.332],[x+.021,y+.035,.332],.003));
}
dining.add('satin','#3a3938',span([-.69,.19,-.016],[.69,.222,.016],.002));
await dining.save(output+'/dining_table_wood_kitchen.glb',{size:[1.8,.760,.9]});

// At 1:00 the armless black chairs have horizontal padded channels, with a
// continuous upholstered back behind them and a separate rounded seat.
const blackChair=prop('dining_chair_black_kitchen');
blackChair.add('satin','#292a2b',span([-.215,.401,-.208],[.215,.459,.246],.020));
blackChair.add('satin','#29292c',profile([[-.257,.443],[-.190,.443],
  [-.218,.928],[-.243,.950],[-.268,.934]],-.202,.202,.006,2));
for(let row=0;row<8;row++){
  const y=.464+row*.059, z=-.184-row*.004;
  blackChair.add('satin','#323337',profile([[z-.027,y],[z-.007,y],[z+.006,y+.011],
    [z+.008,y+.037],[z+.003,y+.047],[z-.008,y+.055],[z-.027,y+.055]],
    -.202,.202,.004,2));
}
for(const side of [-1,1]){
  for(const end of [-1,1]){
    blackChair.add('satin','#333438',rod([side*.214,.009,end*.259],
      [side*.181,.417,end*.168],.010,10));
  }
  blackChair.add('satin','#37383a',rod([side*.18,.396,-.183],[side*.18,.396,.175],.012));
}
await blackChair.save(output+'/dining_chair_black_kitchen.glb',{size:[.447,.943,.538]});
