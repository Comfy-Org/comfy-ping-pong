// Freestanding exercise station beside the drinks fridge in IMG_0220, 0:28.
// Dimensions estimated against the fridge. +Z faces the ping-pong table.
import { box, prop, rod, span } from './kit.mjs';

const station=prop('weight_rack');
const enamel='#282b2b', rubber='#191a1a', chrome='#a9b0ab';
const rail=(a,b,r=.016,color=enamel,finish='satin')=>
  station.add(finish,color,rod(a,b,r,10),{crease:65});
const block=(color,w,h,d,x,y,z,bevel=.003)=>
  station.add('satin',color,box(w,h,d,bevel).translate(x,y,z));

for(const side of [-1,1]){
  const x=side*.461;
  block(enamel,.052,.047,.584,x,.029,0);
  for(const z of [-.299,.299])block(rubber,.070,.036,.047,x,.018,z);
  block(enamel,.047,1.202,.048,x,.649,-.163);
  rail([x,.054,.19],[x,.293,-.163],.022);
  block(chrome,.035,.297,.036,x,1.386,-.163);
  for(const y of [1.285,1.334,1.383,1.432])
    block(rubber,.008,.008,.002,x,y,-.144);
  rail([x,1.50,-.163],[x,1.625,-.116],.019);
  rail([x,1.625,-.116],[x,1.649,.020],.020,rubber);
  rail([x,1.211,-.163],[x,1.211,.22],.021);
  block(rubber,.079,.053,.197,x,1.244,.013,.017);
  rail([x,1.21,.177],[x,1.348,.209],.017,rubber);
  // A narrow band hangs from the handle to the front of the foot.
  rail([x,1.206,.19],[x-side*.021,.081,.232],.005,rubber);
}
block(enamel,.928,.040,.045,0,.418,-.163);
block(enamel,.923,.047,.044,0,1.211,-.163);
block(rubber,.239,.337,.057,0,1.210,-.119,.023);
// The pale crest is visible on the central pad. The lettering is indistinct.
for(const side of [-1,1]){
  rail([0,1.269,-.088],[side*.055,1.238,-.088],.0033,'#c2beb0');
  rail([side*.055,1.238,-.088],[side*.036,1.200,-.088],.0033,'#c2beb0');
  rail([side*.036,1.200,-.088],[0,1.179,-.088],.0033,'#c2beb0');
}
station.add('satin','#d1c8ac',span([-.056,1.219,-.090],[.056,1.230,-.086]));
await station.save(process.argv[2] ?? 'public/assets/office/weight_rack.glb');
