// Open beech games shelf beside the orange sofa, from IMG_0220 at 0:32.
// The outer size is estimated. The end frames rise above the top board.
import { box, column, cyl, extrude, place, prop, rod, span } from './kit.mjs';

const p=prop('ladder_shelf', {
  matte: { emissive: '#29251f', emissiveIntensity: .50 },
  satin: { emissive: '#26231d', emissiveIntensity: .42 }
});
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
// The round, dark-edged game lies across two flat boxes. The colored
// pieces stand proud of its printed face in the view from the sofa.
const gameLevel = levels[2];
gameBox(-.159,.027,gameLevel,.329,.271,.065,'#243b51','#315489','#d3c8a5',-2);
gameBox(.151,.019,gameLevel,.281,.269,.065,'#244b39','#408250','#dedbcc',2);
gameBox(-.236,-.075,gameLevel+.065,.149,.059,.079,'#9b3745','#b94d53','#dec8aa',-4);
const discX=.027, discZ=.029, discY=gameLevel+.066, radius=.178;
p.add('satin','#222328',cyl(radius,.019,40).translate(discX,discY,discZ));
const printY=discY+.0192;
for (let i=0; i<20; i++) {
  const a = 2*Math.PI*i/20, b = 2*Math.PI*(i+1)/20;
  const point=(r,t)=>[discX+r*Math.cos(t),discZ+r*Math.sin(t)];
  const wedge=[point(.017,a+.016),point(radius*.88,a+.016),point(radius*.88,b-.016),point(.017,b-.016)];
  p.add('matte',i%2?'#565053':'#c1a580',column(wedge,printY,printY+.0006));
  for (const band of [.55,.85]) {
    const inside=band-.035;
    const ring=[point(radius*inside,a),point(radius*band,a),point(radius*band,b),point(radius*inside,b)];
    p.add('matte',i%2?'#884f47':'#577662',column(ring,printY+.0006,printY+.001));
  }
}
p.add('satin','#863f3b',cyl(.014,.002,18).translate(discX,printY,discZ));
for (const [x,z,color,lean] of [[-.092,-.021,'#c04c47',-.010],[-.025,.010,'#d4a52c',-.007],
  [.047,-.011,'#385b9d',.004],[.092,.016,'#439467',.012]]) {
  const base=[x,printY+.002,z], top=[x+lean,printY+.072,z-.006];
  p.add('satin',color,rod(base,top,.0027,8));
  // Two crossed fins give the colored heads a different outline as the player passes.
  const fin=[[-.003,-.031],[-.013,-.015],[-.014,-.004],[-.009,.005],[.009,.005],
    [.014,-.004],[.012,-.015],[.003,-.031]];
  for (const angle of [0, Math.PI/2]) {
    const head=extrude(fin,-.0009,.0009,.0003).rotateY(angle).translate(...top);
    p.add('satin',color,head);
  }
}

// Pale, shallow cases. The lower lid seam and small clasps show through
// the uprights. Sizes and the artwork on the hidden faces are estimates.
for(const side of [-1,1]){
  const x=side*.162;
  let y=levels[3];
  for(let i=0;i<2;i++) {
    const at=place([x,y,.018],side*(i-1)*2);
    p.add('satin','#cfcac0',box(.305,.038,.220,.003).translate(0,.019,0),{at});
    p.add('satin','#dfdcd1',box(.307,.013,.222,.002).translate(0,.043,0),{at});
    for(const end of [-1,1]){
      p.add('metal','#a5a39d',box(.021,.012,.002).translate(end*.122,.035,.111),{at});
    }
    y+=.050;
  }
  if(side<0) {
    gameBox(x,-.028,y,.222,.156,.074,'#a8463e','#ad463e','#dcc08a',-3);
  } else {
    const legend=place([x-.020,y+.024,.024],2);
    y=gameBox(x,.024,y,.235,.175,.036,'#cccbc3','#ece7d9','#e7e1d1',2);
    // The four dark letters are visible on the white spine, above the metal case.
    const letters=[
      [[1,1],[0,1],[0,0],[1,0]],
      [[0,0],[0,1],[1,1],[1,0],[0,0]],
      [[0,1],[0,0],[1,0],[1,1]],
      [[0,0],[0,1],[1,1],[1,.5],[0,.5]]
    ];
    letters.forEach((line,i)=>{
      const at=([u,v])=>[(i-2)*.021+u*.015,(v-.5)*.011,.0889];
      for (let j=1;j<line.length;j++) {
        p.add('matte','#42413c',rod(at(line[j-1]),at(line[j]),.0013,5),{at:legend});
      }
    });
    gameBox(x-.016,.004,y,.205,.151,.025,'#598855','#77a76e','#bf8273',-3);
  }
}
gameBox(-.095,-.012,levels[4],.225,.165,.036,'#353337','#474146','#aaa99e',2);
await p.save(OUT,{size:[.75,1.9,.45]});
