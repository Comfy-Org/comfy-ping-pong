// Open beech games shelf beside the orange sofa, from IMG_0220 at 0:32.
// The outer size is estimated. The end frames rise above the top board.
import { box, column, place, prop, span } from './kit.mjs';

const p=prop('ladder_shelf');
const OUT=process.argv[2] ?? 'public/assets/office/ladder_shelf.glb';
const levels=[.12,.46,.86,1.29,1.72];
const beech='#cba275', edge='#c09970', board='#ddbd91', BLACK='#242426';
for(const x of [-.355,.355]){
  for(const z of [-.205,.205])
    p.add('satin',beech,box(.040,1.9,.040,.002).translate(x,.95,z));
  p.add('satin',beech,box(.040,.040,.37,.002).translate(x,1.88,0));
}
for(const y of levels){
  p.add('satin',board,span([-.336,y-.022,-.215],[.336,y,.215],.002));
  for(const x of [-.354,.354])
    p.add('satin',edge,box(.037,.047,.371,.002).translate(x,y-.024,0));
  p.add('satin',beech,box(.674,.063,.018,.002).translate(0,y+.031,-.204));
}

// Bottom shelf: a hard case and a cardboard box.
{
  const y = levels[0];
  p.add('satin', BLACK, box(0.3, 0.075, 0.24, 0.012).translate(-0.16, y + 0.0375, 0));
  p.add('satin', '#2b2b30', box(0.09, 0.012, 0.014, 0.003).translate(-0.16, y + 0.048, 0.124));
  for (const x of [-0.25, -0.07]) p.add('metal', '#b9bcc0', box(0.022, 0.02, 0.005).translate(x, y + 0.04, 0.1215));
  p.add('matte', '#b88d5c', box(0.24, 0.17, 0.22, 0.003), { at: place([0.19, y + 0.085, -0.01], 8) });
  p.add('satin', '#dccdaa', box(0.05, 0.0012, 0.221), { at: place([0.19, y + 0.1706, -0.01], 8) });
}

// Second shelf: two paddle cases, one on the other, and a tray of balls.
{
  const y = levels[1];
  // A case from above: the round head of the paddle at the origin, its handle off to +x.
  const mouth = Math.asin(0.024 / 0.088);
  const outline = [[0.185, -0.024], [0.185, 0.024]];
  for (let i = 0; i <= 20; i++) {
    const a = mouth + (i / 20) * (Math.PI * 2 - 2 * mouth);
    outline.push([Math.cos(a) * 0.088, Math.sin(a) * 0.088]);
  }
  p.add('satin', BLACK, column(outline, 0, 0.036, 0.009, 2), { at: place([-0.2, y, 0], 20), crease: 50 });
  p.add('satin', '#202024', column(outline, 0, 0.036, 0.009, 2), { at: place([-0.185, y + 0.036, 0.012], -14), crease: 50 });
  p.add('satin', '#d6423a', box(0.05, 0.001, 0.018), { at: place([-0.185, y + 0.0725, 0.012], -14) }); // its label

  for(const [x,turn] of [[.14,-4],[.16,5]]) {
    p.add('satin','#2a2728',box(.24,.05,.17,.009),{at:place([x,y+(turn<0?.025:.075),.012],turn)});
    p.add('satin','#9a6142',box(.11,.013,.002).translate(0,0,.085),{at:place([x,y+(turn<0?.025:.075),.012],turn)});
  }
}

// Two stacks of pale boxes high on the shelf, brighter games below. Fine
// marks stand in for the unreadable spine artwork. All sizes are estimates.
function gameBox(x,z,y,width,depth,height,base,lid,ink,turn) {
  const at=place([x,y,z],turn);
  p.add('matte',base,box(width-.006,height,depth-.006,.0015).translate(0,height/2,0),{at});
  p.add('satin',lid,box(width,height*.72,depth,.0015).translate(0,height*.64,0),{at});
  for(const side of [-1,1]){
    const front=side*(depth/2+.0004);
    p.add('matte',ink,box(width*.36,height*.25,.001).translate(-width*.19,height*.65,front),{at});
    p.add('matte','#e7dfcb',box(width*.13,height*.28,.001).translate(width*.36,height*.65,front),{at});
  }
  return y+height;
}
let y=levels[2];
y=gameBox(-.145,.025,y,.34,.24,.049,'#242937','#345c88','#e2b444',-3);
y=gameBox(-.158,.015,y,.29,.23,.065,'#b83c48','#d45962','#e9cc6a',2);
gameBox(-.14,.014,y,.25,.19,.055,'#c79b37','#e9bf3f','#a74544',-2);
y=gameBox(.175,.018,levels[2],.265,.214,.043,'#3d7851','#508959','#c2ceb0',5);
gameBox(.165,.013,y,.242,.20,.076,'#22242a','#34333a','#9c7a58',-5);
for(const side of [-1,1]){
  y=levels[3];
  for(let i=0;i<3;i++)
    y=gameBox(side*(.161+.004*i),.018,y,.294-.005*i,.217,.028,
      '#ceccbd','#e3e0cf',i%2?'#8a8070':'#81a496',side*(i-1)*2);
  gameBox(side*.16,.018,y,side<0?.236:.222,.178,side<0?.071:.030,
    side<0?'#a7503d':'#dde0bd',side<0?'#b96343':'#c7d2b1',side<0?'#dbb347':'#6e9267',side*3);
}
gameBox(-.095,-.012,levels[4],.225,.165,.036,'#353337','#474146','#aaa99e',2);
await p.save(OUT,{size:[.75,1.9,.45]});
