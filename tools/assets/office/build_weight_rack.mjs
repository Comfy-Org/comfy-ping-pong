// Freestanding exercise station beside the drinks fridge in IMG_0220, 0:28.
// Dimensions estimated against the fridge. +Z faces the ping-pong table.
import { box, prop, rod, sheet } from './kit.mjs';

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
// The cushion narrows above the crest and rolls over at the foot. Cross
// sections are estimated from the frontal view beside the drinks fridge.
const rows = [
  [1.038,.064], [1.044,.078], [1.055,.087], [1.084,.096],
  [1.153,.112], [1.201,.114], [1.234,.106], [1.259,.101],
  [1.281,.105], [1.310,.117], [1.336,.119], [1.352,.116],
  [1.363,.109], [1.370,.093]
];
function cushion(u, v) {
  const index = v * (rows.length - 1);
  const lo = Math.min(rows.length - 2, Math.floor(index));
  const t = index - lo;
  const [y0,w0] = rows[lo], [y1,w1] = rows[lo+1];
  const across = 2 * u - 1;
  const crown = (1 - across**4) * Math.sin(Math.PI * v)**0.45;
  return [across * (w0 + (w1-w0)*t), y0 + (y1-y0)*t, -.117 + .027*crown];
}
station.add('matte', rubber, sheet(cushion, 14, rows.length-1, .024));
for (const side of [-1,1]) {
  for (let row=0; row<rows.length-1; row++) {
    rail(cushion((side+1)/2, row/(rows.length-1)),
      cushion((side+1)/2, (row+1)/(rows.length-1)), .0045, '#30302d');
  }
}
// The pale curved emblem and its central band are legible in the frame.
// Short strokes suggest the indistinct print without inventing lettering.
const ink = '#b8b2a3';
function printLine(points, radius=.0021) {
  const onFace = ([x,y]) => {
    const row = rows.findIndex(([h]) => h >= y);
    const [h0,w0] = rows[row-1], [h1,w1] = rows[row];
    const t = (y-h0)/(h1-h0), width = w0+(w1-w0)*t;
    const z = cushion((x/width+1)/2, (row-1+t)/(rows.length-1))[2];
    return [x,y,z+.013];
  };
  for (let i=1; i<points.length; i++) rail(onFace(points[i-1]), onFace(points[i]), radius, ink, 'matte');
}
for (const side of [-1,1]) {
  const stroke = points => printLine(points.map(([x,y])=>[side*x,y]));
  stroke([[.018,1.271],[.012,1.264],[.011,1.245],[.016,1.237]]);
  stroke([[0,1.235],[.027,1.229],[.050,1.214],[.062,1.198]]);
  stroke([[.018,1.224],[.032,1.215],[.040,1.203]]);
  stroke([[.060,1.180],[.046,1.173],[.032,1.151],[.009,1.142],[0,1.143]]);
  stroke([[.043,1.181],[.021,1.177],[.012,1.160]]);
}
printLine([[-.064,1.193],[0,1.196],[.064,1.193]],.0030);
printLine([[-.061,1.185],[0,1.189],[.061,1.185]],.0020);
await station.save(process.argv[2] ?? 'public/assets/office/weight_rack.glb');
