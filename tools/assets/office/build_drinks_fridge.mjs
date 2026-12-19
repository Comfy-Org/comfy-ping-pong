/**
 * Builds the glass-door drinks fridge in the game room: a black cabinet, 0.60 wide, 1.80 high and
 * 0.60 deep, lit inside and stocked with drinks. The door is the front (+Z).
 *
 * Two pieces are nodes of their own, for the game to move: `door`, which turns about its hinge
 * (its origin; -Y opens it), and `drink`, the can you take out (its origin is under its middle).
 *
 * Usage (from the repo root): node tools/assets/office/build_drinks_fridge.mjs [out.glb]
 */
import { THREE, column, cyl, disc, lathe, prop, random, rod, roundRect, span } from './kit.mjs';

const OUT = process.argv[2] ?? 'public/assets/office/drinks_fridge.glb';

const W = 0.3; // half the width
const H = 1.8;
const BACK = -0.3;
const CABINET = { front: 0.218, wall: 0.036, floor: 0.12, corner: 0.02 };
const DOOR = { back: 0.222, front: 0.268, bottom: 0.125, top: 1.795, stile: 0.05, rail: 0.06, kick: 0.09 };
// Shelf pitch and the colour blocks follow the game-room walkthrough at 0:28.
const INSIDE = { x: 0.26, back: -0.26, front: 0.214, floor: 0.159, top: 1.756 };
const ROWS = [
  ['silver','green','silver','silver','red','red','red'],
  ['silver','silver','silver','blue','blue','blue','silver'],
  ['blue','blue','red','red','green','green','green'],
  ['silver','silver','amber','silver','silver','silver','silver'],
  ['silver','silver','silver','silver','silver','red','red'],
  ['silver','silver','silver','silver','silver','silver','silver'],
  ['silver','silver','silver','silver','silver','silver','silver'],
  ['amber','amber','silver','silver','red','red','silver'],
];
const inks = {silver:'#b3bbb5', red:'#9d4049', blue:'#3d6981', green:'#7d9949', amber:'#bc9e5b'};

const BLACK = '#0b0c0e';
const LINER = '#939c99';
const STEEL = '#c3c6ca';

const p = prop('drinks_fridge', { glass: { opacity: 0.77, roughness: 0.105 } });

// The cabinet: floor, three walls and top in one black shell, rounded at the back corners.
const plan = roundRect(-W, BACK, W, CABINET.front, [CABINET.corner, CABINET.corner, 0, 0]);
const inner = [W - CABINET.wall, BACK + CABINET.wall];
const walls = [...plan.slice(0, -1), [inner[0], CABINET.front], [inner[0], inner[1]], [-inner[0], inner[1]], [-inner[0], CABINET.front], plan.at(-1)];
p.add('gloss', BLACK, column(plan, CABINET.floor, CABINET.floor + 0.035, 0.003));
p.add('gloss', BLACK, column(walls, CABINET.floor + 0.035, H - 0.04));
p.add('gloss', BLACK, column(plan, H - 0.04, H, 0.003));
// The exposed side catches cool window light in the 0:28 frame. A folded
// graphite return separates that sheet from the black glazed door frame.
for (const side of [-1,1]) {
  const edge=side*(W+.0004);
  p.add('satin','#7d878b',span([edge-.00035,.123,BACK+.019],
    [edge+.00035,H-.003,CABINET.front-.014]));
  p.add('gloss','#3b4549',span([edge-.0004,.123,CABINET.front-.016],
    [edge+.0004,H-.003,CABINET.front-.004]));
}
// Its white lining.
{
  const { x, back, front, floor, top } = INSIDE;
  p.add('satin', LINER, span([-x - 0.01, floor - 0.01, back - 0.01], [x + 0.01, floor, front]));
  p.add('satin', LINER, span([-x - 0.01, top, back - 0.01], [x + 0.01, top + 0.01, front]));
  p.add('satin', LINER, span([-x - 0.01, floor, back - 0.01], [x + 0.01, top, back]));
  for (const side of [-1, 1]) p.add('satin', LINER, span([side * x, floor, back], [side * (x + 0.01), top, front]));
  // The lights: a strip up each side behind the door frame, and one across the top.
  for (const side of [-1, 1]) p.add('glow', '#ffffff', span([side * (x - 0.004), floor + 0.04, front - 0.016], [side * (x - 0.012), top - 0.04, front - 0.006]));
  p.add('glow', '#ffffff', span([-x + 0.03, top - 0.008, front - 0.03], [x - 0.03, top - 0.002, front - 0.012]));
}

// The base it stands on: the compressor housing with its grille, set back under the door, on four feet.
p.add('satin', '#111214', span([-W + 0.004, 0.018, BACK + 0.006], [W - 0.004, CABINET.floor, 0.2], 0.003));
for (let i = 0; i < 5; i++) p.add('satin', '#2b2d31', span([-0.23, 0.036 + i * 0.015, 0.199], [0.23, 0.043 + i * 0.015, 0.205]));
for (const x of [-0.24, 0.24]) for (const z of [-0.25, 0.16]) p.add('satin', '#111214', cyl(0.018, 0.02, 8).translate(x, 0, z));

// The door: a black frame round the glass, hinged on the left, with a bar handle on the right.
{
  const { back, front, bottom, top, stile, rail, kick } = DOOR;
  const door = p.part('door', [-W, 0, (back + front) / 2]);
  for (const side of [-1, 1]) door.add('gloss', BLACK, span([side * (W - stile), bottom, back], [side * W, top, front], 0.004));
  door.add('gloss', BLACK, span([-W + stile, top - rail, back], [W - stile, top, front], 0.004));
  door.add('gloss', BLACK, span([-W + stile, bottom, back], [W - stile, bottom + kick, front], 0.004));
  door.add('glass', '#232d30', span([-W + stile - 0.004, bottom + kick - 0.004, 0.243], [W - stile + 0.004, top - rail + 0.004, 0.249]));
  // The two small cream slips on the left stay on the glass as it swings.
  // Only the blocks of ink on the upper slip resolve in the walkthrough.
  for(const y of [1.435,1.337])
    door.add('matte','#dbcba1',span([-.209,y,.251],[-.125,y+.090,.253]));
  for(const [i,width] of [.043,.058,.049,.032].entries())
    door.add('matte','#847c67',span([-.197,1.509-.012*i,.2532],[-.197+width,1.514-.012*i,.254]));
  const x = W - stile / 2;
  door.add('metal', STEEL, rod([x, 0.82, 0.29], [x, 1.27, 0.29], 0.01, 10));
  for (const y of [0.86, 1.23]) door.add('metal', STEEL, rod([x, y, front - 0.002], [x, y, 0.29], 0.007, 8));
}

// The loose can keeps the same height and grip as the hand animation.
// Only the cans facing the player need the rolled rims, tabs and printed panels.
const take = {row:4, col:5};
const rnd = random(17);
function stockCan(into, at, height, ink, detailed, angle) {
  const radius=.032, sides=detailed ? 12 : 6;
  const add=(finish,color,geo)=>into.add(finish,color,geo.translate(...at),{crease:65});
  const body = detailed ? [[.027,0],[.029,.002],[radius,.009],[radius,height-.014],
    [.028,height-.006],[.028,height-.002]] : [[radius,0],[radius,height-.002]];
  add('satin',ink,lathe(body,sides));
  if (!detailed) {
    add('satin',STEEL,disc(.030,sides).translate(0,height-.002,0));
    return;
  }
  add('metal',STEEL,lathe([[.028,height-.005],[.0295,height-.003],[.0295,height],
    [.028,height],[.0268,height-.002]],sides));
  add('satin','#b3b4ae',disc(.027,sides).translate(0,height-.0022,0));
  const tab=new THREE.RingGeometry(.003,.0062,10).scale(.85,1.30,1).rotateX(-Math.PI/2);
  add('metal','#d2d3ca',tab.translate(0,height-.0015,.003));
  const mark=(bottom,top,radians,turn,colour)=>{
    const panel=new THREE.CylinderGeometry(radius+.00025,radius+.00025,top-bottom,
      3,1,true,angle+turn,radians);
    add('satin',colour,panel.translate(0,(top+bottom)/2,0));
  };
  mark(height*.25,height*.76,.85,-.44,ink===inks.silver?'#d6d6ca':'#d2c9ad');
  mark(height*.54,height*.58,.66,-.35,'#787d72');
  mark(height*.44,height*.46,.48,-.31,'#8a8d7e');
}

for (const [row, colours] of ROWS.entries()) {
  const y=INSIDE.floor+row*.202;
  if (row) {
    // The leading wire and the setback below it read as parallel highlights
    // through the dark door. Cross wires support the stock when it opens.
    for (const z of [-.234,.144,.198]) {
      p.add('satin','#bdc2bd',rod([-.258,y-.003,z],[.258,y-.003,z],.003,8));
    }
    for (let x=-.247;x<.256;x+=.031) {
      p.add('satin','#a7ada7',rod([x,y-.005,-.241],[x,y-.005,.198],.002,4));
    }
    p.add('satin','#86908b',span([-.257,y-.013,.193],[.257,y-.007,.198]));
  }
  for (const [col,colour] of colours.entries()) {
    const portable=row===take.row && col===take.col;
    const recessed=rnd()<.10 && !portable;
    for(let depth=recessed?1:0;depth<2;depth++){
      const at=[(col-3)*.072,y,.157-depth*.074];
      const loose=portable && depth===0;
      const height=loose ? .122 : (row===2||row===6?.144:.153);
      stockCan(loose?p.part('drink',at):p,at,height,inks[colour],depth===0||recessed,(rnd()-.5)*1.5);
    }
  }
}
await p.save(OUT, {size:[.6,1.8,.6]});
