// Swiss Louis's exterior photo shows the open bays, three awnings and front
// planter rail. The 10.1 m frontage comes from the Building G footprint.
// Patio depth, furniture spacing and heights are estimated from the photograph.
import {beam,turned} from './WaterfrontFixtures.js';

const deckY=3.53;
const bayPosts=[1.65,4.13,5.98,9.97];
const patioHeaters=[3.91,5.88];
export const swissPatioTables=[[32.24,-.40],[32.24,1.86],[32.24,4.64]];
export const swissPatioBounds=[
  ['Patio front railing',31.10,-1.65,31.28,6.67],
  ['Patio side railing',31.10,6.54,35.25,6.67],
  ['Far gallery edge',27.04,-3.34,35.25,-3.22],
  ['Inner gallery edge',27.04,-3.22,27.18,1.88],
  ['Patio rear wall',35.13,-3.32,35.25,6.67],
  ...bayPosts.map(x=>['Bay post',31.90,x-3.52,32.12,x-3.36]),
  ...patioHeaters.map(x=>['Patio heater',31.67,x-3.60,32.01,x-3.28]),
];

export function buildSwissLouisPatio({batch,frame,shop,ground,projectRing,decking,timber,trim,honey,shingles,clapboard,glass,solid}){
  // The apron meets the older landing at d=1.88. Carry the dining floor
  // across the cut in Building G behind its original south wall.
  const apron=[[27.05,-3.32],[31.98,-3.32],[31.98,1.88],[27.05,1.88]];
  const dining=[[31.98,-3.32],[35.25,-3.32],[35.25,6.67],[31.98,6.67]];
  for(const polygon of [apron,dining])ground.floor(decking,projectRing(polygon),deckY);
  frame.box(timber,27.05,31.98,.09,deckY-.016,-3.32,1.88);
  const iron=solid('#312b27'),canvas=solid('#302c2c'),paint=solid('#86755e');
  const edgePaint=solid('#f7f1e8');
  edgePaint.emissive.set('#cec8b6');
  const oak=solid('#916441'),steel=solid('#aaa9a2',.45),leaves=solid('#556737');
  iron.emissive.set('#221c17');canvas.emissive.set('#28252a');paint.emissive.set('#4c443a');
  oak.emissive.set('#634331');steel.emissive.set('#686660');leaves.emissive.set('#526031');
  const flowers=['#d93b45','#e85978','#f197a1'].map(c=>{
    const m=solid(c);m.emissive.copy(m.color).multiplyScalar(.69);return m;
  });
  const pt=(x,h,d)=>shop.point(x,deckY+h,d);
  // Axes of the storefront run left to right, with positive depth toward the pier.
  shop.box(paint,.1,10.1,deckY,6.9,-3.30,-3.16);
  shop.box(paint,.08,.15,deckY,6.84,-3.25,-.06);
  // The corner photo shows a second open bay above the side rail.
  shop.box(trim,9.97,10.14,deckY,5.91,-3.23,-3.06);
  shop.box(paint,.03,10.13,6.14,6.22,-3.25,0);
  // Recessed diamond plaques and stacked stone are visible behind the tables.
  const stone=['#8a7863','#a3927b','#897762','#9b8a74'].map(c=>solid(c));
  for(const m of stone)m.emissive.copy(m.color).multiplyScalar(.42);
  for(let row=0;row<18;row++){
    let x=6.44;
    for(let col=0;x<7.41;col++){
      const w=.24+.18*(.5+.5*Math.sin(col*7.9+row*6.5));
      shop.box(stone[(col+row)%stone.length],x,Math.min(x+w,7.42),
        deckY+row*.163,deckY+row*.163+.15,-3.164,-3.126+.015*Math.cos(row+col));
      x+=w+.012;
    }
  }
  for(const x of [5.54,8.50]){
    const h=1.52,r=.43,d=-3.119;
    const corners=[pt(x,h+r,d),pt(x+r,h,d),pt(x,h-r,d),pt(x-r,h,d)];
    batch.quad(timber,...corners);
    for(let i=0;i<4;i++)beam(batch,iron,corners[i],corners[(i+1)%4],.045);
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4,radius=i%2?.15:.24;
      batch.triangle(iron,pt(x+.035*Math.sin(a),h-.035*Math.cos(a),d+.016),
        pt(x+radius*Math.cos(a),h+radius*Math.sin(a),d+.016),pt(x-.035*Math.sin(a),h+.035*Math.cos(a),d+.016));
    }
  }
  for(const x of bayPosts)shop.box(trim,x-.074,x+.074,deckY,6.10,-.18,.03);

  // Low shingled roof to the left of the projecting corner. The
  // higher room behind it is visible from the foot of both flights.
  const corner=5.96;
  shop.box(honey,.04,corner,5.82,6.35,-.16,.035);
  shop.panel(clapboard,.04,corner,5.82,6.34,.064);
  batch.quad(shingles,pt(.02,2.80,.20),pt(corner,2.80,.20),pt(corner,3.43,-2.2),pt(.02,3.43,-2.2));
  shop.box(trim,0,corner,6.23,6.34,-.01,.22);
  shop.box(honey,corner,10.10,5.78,7.50,-3.23,.09);
  shop.panel(clapboard,corner,10.10,5.78,7.50,.13);
  frame.panel(clapboard,31.83,35.21,5.78,7.50,6.71);
  shop.box(edgePaint,corner-.06,10.17,7.46,7.57,-3.32,.22);
  for(const x of [corner,10.10])shop.box(edgePaint,x-.05,x+.05,5.76,7.48,.085,.16);
  frame.box(edgePaint,35.12,35.24,5.76,7.48,6.64,6.76);
  // Both faces have pale arched surrounds over dark canvas. Keep
  // the two panels blank and let the raised trim cast the outline.
  function opening(w,a,b,d){
    const mid=(a+b)/2;
    for(const [mat,inset,relief] of [[edgePaint,0,.035],[trim,.105,.04]]){
      const r=(b-a)/2-inset;
      w.panel(mat,mid-r,mid+r,5.93,6.77,d+relief);
      const arch=t=>w.point(mid+r*Math.cos(t),6.77+(.46-inset)*Math.sin(t),d+relief);
      for(let i=0;i<16;i++)
        batch.triangle(mat,w.point(mid,6.77,d+relief),arch(i*Math.PI/16),arch((i+1)*Math.PI/16));
    }
  }
  opening(shop,6.26,9.80,.13);
  opening(frame,32.10,34.96,6.71);
  function awning(w,a,b,d){
    batch.quad(canvas,w.point(a,6.02,d),w.point(b,6.02,d),w.point(b,5.78,d+.5),w.point(a,5.78,d+.5));
    w.box(canvas,a,b,5.65,5.78,d+.46,d+.5);
  }
  for(const [a,b] of [[1.68,3.93],[4.13,5.93],[6.14,9.95]])awning(shop,a,b,.18);
  awning(frame,32.10,34.96,6.78);
  marketRoofs(batch,frame,shop,shingles,clapboard,trim,glass);
  function rail(x0,x1,d){
    for(const h of [.10,1.03])beam(batch,iron,pt(x0,h,d),pt(x1,h,d),.046);
    const count=Math.ceil((x1-x0)/.16);
    for(let n=0;n<=count;n++){
      const x=x0+(x1-x0)*n/count;
      beam(batch,iron,pt(x,.08,d),pt(x,1.04,d),n%6===0?.045:.020);
      if(n%3===1){
        for(const side of [-1,1]){
          beam(batch,iron,pt(x,.38,d),pt(x+side*.050,.48,d),.015);
          beam(batch,iron,pt(x+side*.050,.48,d),pt(x,.58,d),.015);
        }
      }
    }
  }
  rail(1.79,10.01,.78);
  for(const [u0,d0,u1,d1] of [[27.12,-3.27,27.12,1.85],[27.12,-3.27,35.15,-3.27],[31.16,6.61,35.17,6.61]]){
    const loc=(t,h)=>frame.point(u0+t*(u1-u0),deckY+h,d0+t*(d1-d0));
    for(const h of [.13,1.01])beam(batch,timber,loc(0,h),loc(1,h),.077);
    const n=Math.ceil(Math.hypot(u1-u0,d1-d0)/.17);
    for(let i=0;i<=n;i++)beam(batch,timber,loc(i/n,.12),loc(i/n,1.01),.041);
  }
  for(const x of [2.20,3.88,5.56,7.77,9.64]){
    shop.box(iron,x-.47,x+.47,4.34,4.63,.68,.96);
    for(let i=0;i<26;i++){
      const [wx,,wz]=pt(x-.43+i*.034,1.08,.82+.072*Math.sin(i*7.3+x));
      const y=4.69+.055*Math.sin(i*2.4+x);
      turned(batch,leaves,wx,wz,[[4.60,.046],[y,.075],[y+.043,.038]],6);
      turned(batch,flowers[i%3],wx,wz,[[y+.01,.027],[y+.078,.049],[y+.103,.023]],6);
    }
  }
  for(const [u,d] of swissPatioTables){
    const x=d+3.44,offset=31.96-u;
    shop.box(oak,x-.42,x+.42,deckY+.71,deckY+.76,offset-.38,offset+.38);
    const [wx,,wz]=pt(x,0,offset);
    turned(batch,iron,wx,wz,[[deckY,.25],[deckY+.07,.22],[deckY+.10,.059],[deckY+.71,.06]],10);
    for(const side of [-1,1]){
      const seat=x+side*.56,back=seat+side*.18;
      shop.box(oak,seat-.18,seat+.18,deckY+.42,deckY+.46,offset-.21,offset+.21);
      for(const edge of [-.18,.18]){
        beam(batch,oak,pt(back,.04,offset+edge),pt(back,.88,offset+edge),.04);
        beam(batch,oak,pt(seat-side*.14,.04,offset+edge),pt(seat-side*.14,.43,offset+edge),.04);
      }
      for(let k=-1;k<=1;k++)beam(batch,oak,pt(back,.47,offset+k*.09),pt(back,.84,offset+k*.09),.031);
      beam(batch,oak,pt(back,.85,offset-.20),pt(back,.85,offset+.20),.06);
    }
  }
  for(const x of patioHeaters){
    const [wx,,wz]=pt(x,0,.12);
    turned(batch,steel,wx,wz,[[deckY,.20],[deckY+.08,.21],[deckY+.68,.15],[deckY+.72,.14]],4);
    for(const dx of [-1,1])for(const dd of [-1,1])
      beam(batch,steel,pt(x+dx*.16,.70,.12+dd*.16),pt(x+dx*.075,2.02,.12+dd*.075),.023);
    turned(batch,steel,wx,wz,[[deckY+1.98,.09],[deckY+2.04,.27],[deckY+2.09,.055]],8);
  }
}

// The stair photograph shows a short hip in front of a taller,
// windowed volume. Heights and concealed ridge setbacks are estimates.
function marketRoofs(batch,f,shop,shingles,siding,trim,glass){
  function hip(a,b,l,r,y,peak){
    // Run the ridge along the long axis, including the short cross hip.
    const cross=b-a<r-l;
    if(cross)[a,b,l,r]=[l,r,a,b];
    const mid=(l+r)/2,run=(r-l)/2;
    const p=(x,z,h=y)=>cross?f.point(z,h,x):f.point(x,h,z);
    const left=p(a+run,mid,peak),right=p(b-run,mid,peak);
    for(const z of [l,r])batch.quad(shingles,p(a,z),p(b,z),right,left);
    batch.triangle(shingles,p(a,l),left,p(a,r));
    batch.triangle(shingles,p(b,r),right,p(b,l));
  }
  hip(31.76,35.31,2.42,6.78,7.57,8.19);
  const top=7.98;
  f.box(siding,34.16,48.62,6.95,top,-5.82,2.45);
  f.box(trim,34.02,48.76,top-.12,top,-5.95,2.58);
  hip(34.02,48.76,-5.95,2.58,top,9.34);
  // The clerestory looks down the stairs over the lower awnings.
  for(const x of [-1.54,2.47]){
    shop.box(trim,x,x+1.96,7.02,7.77,-2.24,-2.15);
    shop.panel(glass,x+.08,x+1.88,7.10,7.69,-2.14);
    shop.box(trim,x+.91,x+1.01,7.09,7.70,-2.15,-2.09);
  }
}
