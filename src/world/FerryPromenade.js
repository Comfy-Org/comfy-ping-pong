// OSM 659131332 and 659131334 locate the rear walk and its southern return.
// Wharf 661723975 supplies the water edge and the boarding recesses to the north.
import { allowFootprint } from './WalkableFootprint.js';
import { beam, turned } from './WaterfrontFixtures.js';

const edge = [[-110.9,73.7],[-102.5,73.8],[-102.4,66.1],[-58.1,66.1],
  [-58.2,73.7],[-56,73.7],[-56,78.2],[-50.6,78.3],[-50.5,73.8],[-48.9,73.8],
  [-48.8,66.1],[17.1,66.1],[18.6,79],[21.6,103.7]];
const eastDeck = [[-110.5,55.6],...edge,[114,103.7],[114,55.6]];
const returns = [[-110.3,-100.81,-5.3,58.3],[100.81,111.2,-5.3,58.3]];
const waterfront = {id:'ferry-east-promenade',name:'Ferry Building · Bayside Promenade'};
const benches = [[-12.4,63.9],[-7.3,63.9],[5.9,63.7],[10.7,63.9]];
// The Perkins&Will bayside photograph locates a group of pale shades against
// the glazing. Table spacing, furniture dimensions and canopy colors are estimates.
const cafeTables = [[-25,58.75],[-30.3,58.89],[-35.7,58.73]];
const chairOffset = .77;
// Align the tapered gallery supports to the existing upper window bays. The
// architect’s promenade photo gives the profile and apparent rhythm.
const galleryPosts = Array.from({length:22},(_,i)=>(i-10.5)*(201.6/22));
const postLine = 59.00;
const bin = [-4.5,64];

export function promenadeZone(u,v) {
  if (u>=-110.5 && u<=111.2 && v>56.2 && v<=66.1) return waterfront;
  if (returns.some(([a,b,c,d])=>u>=a && u<=b && v>=c && v<=d)) return waterfront;
  return null;
}

export function allowBaysideWalk(rect,extend,colliders,block) {
  // The ferry boarding fingers have their own gates. Keep the public route
  // inside the rail, clear of ticketed areas and the water beside the wharf.
  allowFootprint(rect(-110.1,111.1,56.25,65.65),extend,.18);
  for(const bounds of returns) allowFootprint(rect(...bounds),extend,.18);
  allowFootprint(rect(-2.4,2.4,54.8,60),extend,.13);
  // Tie both returns back into Herb Caen Way at the mapped front walk.
  allowFootprint(rect(-106,-99,-5.65,-2.6),extend,.13);
  allowFootprint(rect(100,107,-5.65,-2.6),extend,.13);
  for(const [u,v] of benches) block(colliders,rect(u-1.18,u+1.18,v-.32,v+.32),'promenade bench');
  for (const u of galleryPosts) {
    block(colliders,rect(u-.16,u+.16,postLine-.16,postLine+.16),'bayside gallery column');
  }
  for (const [u,v] of cafeTables) {
    block(colliders,rect(u-.47,u+.47,v-.47,v+.47),'café table');
    for (const du of [-chairOffset,chairOffset]) {
      block(colliders,rect(u+du-.22,u+du+.22,v-.23,v+.23),'café chair');
    }
  }
  block(colliders,rect(bin[0]-.26,bin[0]+.26,bin[1]-.26,bin[1]+.26),'litter bin');
}

function waterfrontRail(w,m) {
  const n=Math.ceil(w.length/2.1), pitch=w.length/n;
  for(let i=0;i<n;i++) {
    const u=i*pitch;
    const r=i%4===0?.12:.042;
    w.box(m,u-r,u+r,.07,1.12,-r,r);
    for(let j=1;j<10;j++) {
      const t=u+j*pitch/10;
      w.panel(m,t-.015,t+.015,.17,1.02);
    }
  }
  w.box(m,0,w.length,.15,.195,-.034,.034);
  w.box(m,0,w.length,1.04,1.10,-.044,.044);
}

function buildCafeTables(batch,solid,point,iron,wood) {
  const canvas = solid('#ece7d8'), seam = solid('#cfc8b8');
  const enamel = solid('#566460',.52);
  for (const [index,[u,v]] of cafeTables.entries()) {
    const [x,z] = point(u,v);
    const place = (du,y,dv) => {
      const [px,pz] = point(u+du,v+dv);
      return [px,y,pz];
    };
    turned(batch,iron,x,z,[[.05,.30],[.09,.32],[.14,.12],[.18,.06],[.76,.043]],16);
    turned(batch,wood,x,z,[[.76,.46],[.79,.48],[.811,.47],[.811,.017]],28);
    turned(batch,iron,x,z,[[.81,.021],[2.62,.021],[2.64,.049],[2.69,.035],[3.10,.016]],12);

    const hub = place(0,3.10,0);
    const canopy = (panel,r,y) => {
      const a = (panel + index*.27)*Math.PI/4;
      return place(r*Math.cos(a),y,r*Math.sin(a));
    };
    for (let j=0;j<8;j++) {
      const a = canopy(j,1.46,2.37), b = canopy(j+1,1.46,2.37);
      const hem = canopy(j+.5,1.345,2.325);
      const shoulder = canopy(j,.68,2.69), next = canopy(j+1,.68,2.69);
      batch.triangle(canvas,hub,shoulder,next);
      batch.triangle(canvas,shoulder,a,hem);
      batch.triangle(canvas,shoulder,hem,next);
      batch.triangle(canvas,next,hem,b);
      beam(batch,seam,shoulder,a,.015);
      beam(batch,iron,place(0,2.49,0),canopy(j,.80,2.63),.012);
    }
    for (const side of [-1,1]) {
      const cx = side*chairOffset;
      const [seatX,seatZ] = point(u+cx,v);
      turned(batch,enamel,seatX,seatZ,[[.48,.225],[.508,.23],[.516,.004]],16);
      for (const du of [-.15,.15]) for (const dv of [-.14,.14]) {
        beam(batch,iron,place(cx+du*1.23,.055,dv*1.26),place(cx+du,.49,dv),.024);
      }
      for (const dv of [-.185,.185]) {
        beam(batch,iron,place(cx+side*.14,.42,dv),place(cx+side*.20,.88,dv),.022);
      }
      for (const y of [.67,.80]) {
        const a = place(cx+side*.17,y,-.205), b = place(cx+side*.225,y,0);
        const c = place(cx+side*.17,y,.205);
        const up = ([px,py,pz])=>[px,py+.065,pz];
        batch.quad(enamel,a,b,up(b),up(a));
        batch.quad(enamel,b,c,up(c),up(b));
      }
    }
  }
}

function finishPromenadeFloor(deck,point) {
  const [x,z]=point(0,0), [tx,tz]=point(1,0);
  const dx=(tx-x).toFixed(8), dz=(tz-z).toFixed(8);
  deck.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec2 deckCoords;\n'+shader.vertexShader.replace(
      '#include <project_vertex>', `#include <project_vertex>
      vec2 wharf=(modelMatrix*vec4(transformed,1.0)).xz-vec2(${x},${z});
      deckCoords=vec2(dot(wharf,vec2(${dx},${dz})),dot(wharf,vec2(${dz},-${dx})));`
    );
    shader.fragmentShader='varying vec2 deckCoords;\n'+shader.fragmentShader.replace(
      '#include <color_fragment>', `#include <color_fragment>
      float cover=(1.0-smoothstep(98.0,101.0,abs(deckCoords.x)))
          *(1.0-smoothstep(56.4,59.52,deckCoords.y));
      diffuseColor.rgb*=mix(vec3(1.0),vec3(.42,.45,.49),cover);
      vec2 slab=floor(vec2((deckCoords.x+109.0)/2.65,(deckCoords.y-58.65)/2.55));
      float tint=fract(sin(dot(mod(slab,31.0),vec2(14.73,36.52)))*1587.16);
      diffuseColor.rgb*=.94+.085*tint;`
    );
  };
}

export function buildBaysideWalk(batch,ground,wall,solid,point,rect) {
  const deck=solid('#b4b2aa'), fascia=solid('#888980'), joint=solid('#9d9b94');
  const rail=solid('#668281',.50), wood=solid('#926c4d'), iron=solid('#4c5756');
  finishPromenadeFloor(deck,point);
  const post=solid('#706d65',.47), collar=solid('#aa9b82',.41);
  for (const u of galleryPosts) {
    const [x,z]=point(u,postLine);
    turned(batch,collar,x,z,[[.047,.184],[.093,.184],[.12,.161],[.46,.145],[.49,.123]],16);
    turned(batch,post,x,z,[[.48,.118],[.62,.087],[3.94,.066],[4.20,.088],[4.30,.107]],16);
    turned(batch,collar,x,z,[[.46,.149],[.49,.149],[.52,.123],[.53,.101]],16);
  }
  ground.floor(deck,eastDeck.map(([u,v])=>point(u,v)),.046);
  for(const bounds of returns) ground.floor(deck,rect(...bounds),.046);
  // The joint pattern continues around the corner beneath the gallery.
  for(let u=-109;u<112;u+=2.65) batch.floor(joint,rect(u,u+.026,56.3,65.90),.05);
  for(const v of [58.65,61.2,63.75]) batch.floor(joint,rect(-110,111,v,v+.028),.05);
  for(let j=1;j<edge.length;j++) {
    const [u,v]=edge[j-1], [t,z]=edge[j], w=wall(point(u,v),point(t,z));
    w.box(fascia,0,w.length,-.58,.045,-.085,.085);
    for(let d=.65;d<w.length;d+=4.3) w.box(iron,d-.19,d+.19,-2.7,-.57,-.26,.10);
    // Leave the ends of the two mapped boarding fingers open at the water.
    if (!(v>73.6 && z>73.6 && Math.abs(v-z)<.2)) waterfrontRail(w,rail);
  }
  for(const [u,v] of benches) {
    const w=wall(point(u-1.18,v),point(u+1.18,v));
    for(const t of [.26,2.1]) w.box(iron,t-.06,t+.06,.05,.92,-.25,.28);
    for(let j=0;j<5;j++) w.box(wood,0,w.length,.455,.50,-.30+j*.12,-.205+j*.12);
    for(let j=0;j<3;j++) w.box(wood,0,w.length,.60+j*.13,.70+j*.13,-.29,-.21);
  }
  buildCafeTables(batch,solid,point,iron,wood);
  const [x,z]=point(...bin);
  turned(batch,iron,x,z,[[.046,.26],[.11,.30],[.81,.32],[.87,.34],[.93,.23],[.90,.18]],16);
}
