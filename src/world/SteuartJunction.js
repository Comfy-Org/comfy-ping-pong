// Steuart / Don Chee Way. OSM ways 160325575, 160325580 and 331003151.
// RHaworth's July 2012 junction detail shows paired trolley contact wires,
// a separate tram wire and a raised jumper. Heights and fittings are estimates.
import { beam, turned } from './WaterfrontFixtures.js';
import { facadeLettering } from './FacadeLettering.js';

export const junctionTracks = [
  [[-304.1,-109.6],[-304.4,-103.6],[-303.1,-100.4],[-301.8,-97.6],[-301.2,-96.9],[-299.7,-94.9],[-297.5,-93.2],[-296.3,-92.4],[-295.1,-91.7],[-290.5,-89.8]],
  [[-300.6,-99.7],[-301.2,-98.6],[-301.8,-97.6],[-304.7,-94.5],[-307.2,-92.8],[-311.4,-91.3],[-316.6,-90.4]],
  [[-316.6,-90.4],[-290.5,-89.8],[-232.7,-88.1],[-228.9,-88.3],[-225.2,-89.4],[-220.9,-91.4],[-218.1,-94.5],[-216,-97.3],[-214.2,-101.9]],
];
const stop = [-287.6,-101.85]; // boarding point 6370811840, flag on curb side
const stations = [-393, -361, -328, -307, -288, -262, -235];
const roadZ = x => -92.5 + (x + 301.3) * .022;
const poleBases = stations.flatMap(x => [[x,roadZ(x)-8.8],[x,roadZ(x)+7.8]]);
const turnAnchors = [[-308.9,-113.1],[-294,-108.2]];
const wireY = 5.72;
const trolleyOffsets = [-2.12,-1.51,1.51,2.12];

export function allowSteuartFixtures(colliders) {
  for (const [x,z] of [...poleBases, ...turnAnchors, stop]) {
    colliders.push({name:'Steuart transit pole',minX:x-.13,maxX:x+.13,minZ:z-.13,maxZ:z+.13});
  }
}

// Locate the actual intersection with each curved rail alignment, so the crossing
// hardware stays attached to both conductors if a track point moves.
function buildContact(batch,wire,clip,porcelain,from,to) {
  const [ax,az] = from, [bx,bz] = to;
  const dx=bx-ax, dz=bz-az, length=Math.hypot(dx,dz);
  beam(batch,wire,[ax,wireY,az],[bx,wireY,bz],.031);
  for (const offset of trolleyOffsets) {
    const a=az-roadZ(ax)-offset, b=bz-roadZ(bx)-offset;
    if ((a<0)===(b<0)) continue;
    const t=a/(a-b), x=ax+dx*t, z=az+dz*t;
    const along=(u,h)=>[x+u*dx/length,wireY+h,z+u*dz/length];
    beam(batch,clip,along(-.42,.035),along(.42,.035),.085);
    const railPoint=(u,h)=>[x+u,wireY+h,z+u*.022];
    beam(batch,clip,railPoint(-.53,.035),railPoint(.53,.035),.061);
    beam(batch,clip,railPoint(-.48,.105),railPoint(.48,.105),.036);
    for(const u of [-.44,0,.44]) beam(batch,clip,railPoint(u,.035),railPoint(u,.13),.054);
    if (offset===trolleyOffsets[0] || offset===trolleyOffsets[2]) {
      // The low arched jumper and the flared insulator skirts are visible
      // against the brick windows in RHaworth’s sidewalk photograph.
      for (const side of [-1, 1]) {
        const u = side * .46;
        const [cx, , cz] = railPoint(u, 0);
        turned(batch, porcelain, cx, cz, [
          [wireY+.06,.033], [wireY+.08,.038], [wireY+.084,.071],
          [wireY+.099,.069], [wireY+.118,.040], [wireY+.125,.060],
          [wireY+.143,.053], [wireY+.153,.029],
        ], 10);
        turned(batch, clip, cx, cz, [[wireY+.15,.029],[wireY+.197,.029]], 8);
        beam(batch, clip, railPoint(u-.052,.071), railPoint(u+.052,.071), .084);
      }
      // The ends descend into the terminal stems. The crown sits a little
      // off centre, as in the photograph. All dimensions are estimated.
      const segments = 10;
      let previous = railPoint(.46, .193);
      for (let j = 1; j <= segments; j++) {
        const angle = Math.PI * j / segments;
        const rise = Math.sin(angle);
        const point = railPoint(.46*Math.cos(angle) - .048*rise, .193 + .17*rise);
        beam(batch, wire, previous, point, .024);
        previous = point;
      }
    }
  }
}

export function buildSteuartJunction(batch,wall,solid,parent,turns) {
  const pole=solid('#535e61'), wire=solid('#353b3a'), clip=solid('#77827f',.53);
  const porcelain=solid('#82948c'), yellow=solid('#e4aa35'), red=solid('#a83d34');
  for(const [x,z] of [...poleBases,...turnAnchors]) {
    turned(batch,pole,x,z,[[.015,.17],[.18,.17],[.28,.12],[6.58,.083]],12);
  }
  for(const x of stations) {
    const z=roadZ(x), anchors=[-8.8,-2.12,-1.51,1.51,2.12,7.8];
    const support=d=>[x,6.02+.45*(d/8.8)**2,z+d];
    for(let i=1;i<anchors.length;i++)beam(batch,wire,support(anchors[i-1]),support(anchors[i]),.021);
    for(const d of trolleyOffsets)beam(batch,clip,support(d),[x,wireY,z+d],.031);
  }
  // Diagonal pull-offs suspend the two diverging curved contact wires.
  // The fittings follow the rail vertices instead of smoothing across the turn.
  for(const [mast,contacts] of [
    [turnAnchors[0], [[-305.5,-103.6],[-308.2,-99.7],[-312.3,-96.6]]],
    [turnAnchors[1], [[-299.5,-103.5],[-301.8,-97.6],[-297.5,-93.2]]],
  ]) {
    for(const [x,z] of contacts) {
      beam(batch,wire,[mast[0],6.48,mast[1]],[x,wireY+.13,z],.022);
      turned(batch,clip,x,z,[[wireY,.035],[wireY+.13,.045]],8);
    }
  }
  for(const d of trolleyOffsets) {
    const first=stations[0], last=stations.at(-1);
    beam(batch,wire,[first,wireY,roadZ(first)+d],[last,wireY,roadZ(last)+d],.033);
  }
  for(const path of turns) {
    for(let i=1;i<path.length;i++) buildContact(batch,wire,clip,porcelain,path[i-1],path[i]);
  }
  const [x,z]=stop;
  turned(batch,pole,x,z,[[.015,.065],[3.41,.065]],12);
  turned(batch,yellow,x,z,[[1.18,.068],[1.83,.068]],12);
  const flag=wall([x,z],[x+1,z]);
  flag.box(red,-.018,.54,2.68,3.33,-.047,.047);
  const reverse=wall([x+.52,z],[x-.48,z]);
  facadeLettering(parent,reverse,'MUNI',.26,3.07,.051,.48,.18,'#fff6e6','Arial, sans-serif');
  facadeLettering(parent,flag,'MUNI',.26,3.07,.051,.48,.18,'#fff6e6','Arial, sans-serif');
}
