import { RoomReflectionProbe } from './RoomReflectionProbe.js';
import * as THREE from 'three';
import { facadeLettering } from './FacadeLettering.js';

// Steuart elevation at 155. The parcel and roof height come from the street map.
// The entrance bay, projecting canopy, Perry's windows and ironwork follow
// the hotel's exterior photographs at https://www.hotelgriffon.com/gallery.
function canopy(w, mid, fabric, metal) {
  const half = 1.56, rear = -0.16, front = 2.05, eave = 2.82;
  for (let i = 0; i < 16; i++) {
    const a = mid - half + i * half / 8, b = a + half / 8;
    const roof = u => eave + 0.28 + 0.44 * (1 - ((u - mid) / half) ** 2);
    const cap = d => w.batch.quad(fabric, w.point(a,eave,d),w.point(b,eave,d),w.point(b,roof(b),d),w.point(a,roof(a),d));
    cap(front);
    w.batch.quad(fabric, w.point(a,roof(a),rear),w.point(b,roof(b),rear),w.point(b,roof(b),front),w.point(a,roof(a),front));
  }
  for (const edge of [mid-half, mid+half]) {
    w.box(fabric, edge-.018, edge+.018, eave, eave+.28, rear, front);
    w.box(metal, edge-.029, edge+.029, 0, eave, front-.065, front);
  }
  w.box(metal, mid-half, mid+half, eave-.034, eave, rear, front);
}

function fireEscape(w, mid, y, pitch, metal, last) {
  const a = mid - 1.76, b = mid + 1.76;
  for (const depth of [0.16, 0.97]) w.box(metal,a,b,y-.09,y,depth,depth+.055);
  for (let u=a; u<=b; u+=0.145) w.box(metal,u,u+.031,y-.05,y,0.13,1.03);
  w.box(metal,a,b,y+.77,y+.81,0.98,1.03);
  for (let u=a; u<=b; u+=.21) w.box(metal,u,u+.025,y,y+.78,.995,1.02);
  for (const u of [a,b]) w.box(metal,u,u+.034,y+.77,y+.81,.12,1.02);
  // Braces tie the landings into the wall. Carry handrails up
  // to the following landing instead of stopping at the last tread.
  for (const u of [a+.16,b-.16]) {
    const brace=(dx,h,d)=>w.point(u+dx,y+h,d);
    const section=[[-.96,0],[-.84,0],[-.04,.91],[-.04,.78]];
    for(const x of [-.036,.036])w.batch.quad(metal,...section.map(([h,d])=>brace(x,h,d)));
    for(const i of [1,3]){
      const a=section[i],b=section[(i+1)%4];
      w.batch.quad(metal,brace(-.036,...a),brace(.036,...a),brace(.036,...b),brace(-.036,...b));
    }
  }
  if (last) {
    // The roof ladder and hooked return break the skyline in the city view.
    for (const u of [b-.73,b-.23]) {
      w.box(metal,u-.025,u+.025,y,y+4.52,.74,.79);
      w.box(metal,u-.025,u+.025,y+4.47,y+4.52,-.54,.76);
      w.box(metal,u-.025,u+.025,y+3.65,y+4.49,-.59,-.54);
    }
    for (let i=1;i<15;i++) w.box(metal,b-.73,b-.23,y+.30*i,y+.30*i+.025,.74,.79);
    return;
  }
  for (const d of [.26,.87]) {
    w.batch.quad(metal,w.point(a+.2,y+.78,d),w.point(a+2.79,y+pitch+.78,d),
      w.point(a+2.79,y+pitch+.72,d),w.point(a+.2,y+.72,d));
    for(let i=0;i<=14;i+=2){
      const u=a+.20+i*.185, h=y+i*pitch/14;
      w.box(metal,u,u+.03,h,h+.78,d-.015,d+.015);
    }
  }
  const step = pitch / 14;
  for (let i=0; i<14; i++) {
    const u = a + .20 + i*.185;
    w.box(metal,u,u+.20,y+i*step,y+i*step+.045,.25,.89);
    for (const d of [.26,.87]) {
      w.batch.quad(metal,w.point(u,y+i*step,d),w.point(u+.185,y+(i+1)*step,d),
        w.point(u+.185,y+(i+1)*step-.085,d),w.point(u,y+i*step-.085,d));
    }
  }
}

// SFMTA's view toward Howard shows segmental arches below a square-headed
// top storey and a deep cornice. Fit those openings into the mapped 18 m
// envelope. The 24 cm reveal and the widths of the courses are estimates.
function hotelElevation(w, height, m, baySide=false) {
  const {stucco, reveal, metal, stone, sash, pane, curtain} = m;
  const rows=baySide ? 3 : 4;
  const L = w.length, bay = L / 5, pitch = (height - 5.35) / rows;
  const head = height - 1.02;
  w.panel(stucco,0,L,4.15,4.57);
  for (const [y,h,d,mat] of [[4.15,.09,.16,metal],[4.24,.17,.10,stucco],
      [4.41,.08,.20,stone],[4.49,.08,.12,reveal]]) {
    w.box(mat,0,L,y,y+h,-.66,d);
  }
  for (let row=0;row<rows;row++) {
    const last=row===rows-1;
    const base=4.57+row*pitch, sill=base+.35, spring=sill+1.98;
    const rise=last?0:.22, steps=rise?10:1;
    const top=last?head:base+pitch;
    w.panel(stucco,0,L,base,sill);
    for (let i=0;i<5;i++) {
      const mid=bay*(i+.5), a=mid-.695, b=mid+.695;
      const light=(row+i*3)%5<2?curtain:pane;
      w.panel(stucco,i*bay,a,sill,top);
      w.panel(stucco,b,(i+1)*bay,sill,top);
      // Inner sash sits behind the shaded jamb and the projecting sill.
      for (const x of [a,b]) {
        const inner=x===a?x+.056:x-.056;
        w.batch.quad(reveal,w.point(x,sill,0),w.point(x,spring,0),
          w.point(x,spring,-.24),w.point(x,sill,-.24));
        w.box(sash,Math.min(x,inner),Math.max(x,inner),sill,spring,-.25,-.17);
      }
      w.box(reveal,a-.08,b+.08,sill-.145,sill-.10,-.02,.095);
      w.box(stone,a-.12,b+.12,sill-.10,sill,-.25,.165);
      w.box(sash,a,b,sill+.98,sill+1.045,-.25,-.145);
      w.box(sash,a,b,sill,sill+.065,-.25,-.16);
      w.panel(light,a,b,sill,spring,-.24);
      // Fill the spandrel down to the same curve as the soffit and glass.
      for (let j=0;j<steps;j++) {
        const arc=(k,d,dy=0)=>{
          const t=2*k/steps-1;
          return w.point(mid+.695*t,spring+rise*(1-t*t)+dy,d);
        };
        const p=arc(j,0), q=arc(j+1,0);
        w.batch.quad(stucco,p,q,[q[0],top,q[2]],[p[0],top,p[2]]);
        w.batch.quad(reveal,p,q,arc(j+1,-.24),arc(j,-.24));
        w.batch.quad(sash,arc(j,-.17),arc(j+1,-.17),arc(j+1,-.17,-.063),arc(j,-.17,-.063));
        if (rise) w.batch.triangle(light,w.point(mid,spring,-.24),arc(j,-.24),arc(j+1,-.24));
      }
      if (rise) {
        const y=spring+rise;
        w.box(stone,mid-.087,mid+.087,y,y+.25,0,.056);
      }
    }
    fireEscape(w,L*(baySide ? .50 : .575),sill-.07,pitch,metal,last);
  }
  // Reel SF's Embarcadero photograph shows the escape centred over
  // the entrance. The longer view across the basin shows two raised
  // window banks behind a projecting cornice. Setbacks are estimates.
  if(baySide){
    w.box(reveal,0,L,height-.04,height+.29,-1.42,-.18);
    w.panel(reveal,0,L,height,height+2.65,-.74);
    for(const a of [.25,L*.61]){
      const b=a+L*.39-.25;
      w.box(stucco,a,b,height+.26,height+3.42,-4.8,-.48);
      w.box(stone,a-.055,b+.055,height+3.42,height+3.61,-4.87,-.38);
      for(let i=0;i<3;i++){
        const x=(a+b)/2+(i-1)*1.12;
        w.box(stone,x-.56,x+.56,height+.48,height+2.51,-.49,-.36);
        w.panel(i%2 ? pane : curtain,x-.45,x+.45,height+.61,height+2.39,-.35);
      }
    }
  }
  // Project the cornice in steps, with a shadow under the bracket course.
  w.box(stucco,0,L,head,height,-.24,.02);
  for (const [lo,hi,d,mat] of [[0,.10,.20,stone],[.10,.16,.14,metal],
      [.16,.66,.08,reveal],[.66,.76,.45,metal],[.76,.93,.55,stucco],[.93,1.02,.62,stone]]) {
    w.box(mat,0,L,head+lo,head+hi,0,d);
  }
  for (let i=0;i<=10;i++) {
    const x=.24+(L-.48)*i/10;
    w.box(stucco,x-.085,x+.085,head+.21,head+.66,.08,.26);
    w.box(stone,x-.12,x+.12,head+.53,head+.66,.25,.41);
  }
}

export function buildHotelGriffon(parent, batch, sides, ring, height, materials) {
  const { stone, trim, glass, dark, joint } = materials;
  const stucco = new THREE.MeshStandardMaterial({ color: '#a59e98', roughness: .92, side: THREE.DoubleSide });
  const metal = new THREE.MeshStandardMaterial({ color: '#625e58', roughness: .56, side: THREE.DoubleSide });
  const black = new THREE.MeshStandardMaterial({ color: '#252627', roughness: .85, side: THREE.DoubleSide });
  const timber = new THREE.MeshStandardMaterial({ color: '#644735', roughness: .58, side: THREE.DoubleSide });
  const lining = new THREE.MeshStandardMaterial({ color: '#dec29e', emissive: '#4f3927', roughness: .9, side: THREE.DoubleSide });
  const entranceGlass = materials.storefrontGlass;
  const front = sides.reduce((best,w) => w.tx > best.tx ? w : best);
  const plaster=stucco.clone();
  plaster.color.set('#b1a9a5');
  plaster.map=new THREE.TextureLoader().load(new URL('./textures/pier-35-wing-plaster.webp',import.meta.url).href);
  plaster.map.colorSpace=THREE.SRGBColorSpace;
  plaster.map.wrapS=THREE.RepeatWrapping;
  plaster.map.repeat.set(1/front.length,1/height);
  plaster.anisotropy=4;
  plaster.userData={wallTiling:true,wallBasis:[front.tx,front.tz]};
  const reveal=metal.clone(), sash=metal.clone();
  reveal.color.set('#796e68');
  sash.color.set('#514844');
  // The tree line on the opposite side of Steuart is visible through the
  // reflections. Use the existing street capture for both levels of glass.
  const probe=new RoomReflectionProbe(new URL('./textures/steuart-row-probe.webp',import.meta.url).href,{
    origin:[-152,-101.81],axis:[1,0],min:[-72,-.08,-2.5],max:[72,44,24],capture:[0,3.3,-2.35],
  });
  function glazing(color,strength,opacity=1) {
    const mat=new THREE.MeshStandardMaterial({color,roughness:.32,side:THREE.DoubleSide,
      transparent:opacity<1,depthWrite:opacity===1,opacity});
    mat.forceSinglePass=true;
    return probe.apply(mat,{strength,normalWeight:.51,blur:.6});
  }
  const pane=glazing('#302c2b',.54), curtain=glazing('#99958e',.39);
  const display=glazing('#2c2422',.81,.65);
  hotelElevation(front,height,{stucco:plaster,reveal,metal,stone,sash,pane,curtain});
  const letteringGroup = new THREE.Group();
  for (const w of sides) {
    const L = w.length;
    if (Math.abs(w.tx) < .8) {
      w.panel(stucco,0,L,-.2,height);
      continue;
    }
    if(w!==front){
      const render=plaster.clone();
      render.color.set('#a29d99');
      render.emissive.set('#706b69');
      render.emissiveMap=render.map;
      const light=glass.clone(),blind=glass.clone();
      light.color.set('#57707d');
      light.emissive.set('#43515e');
      blind.color.set('#969fa4');
      blind.emissive.set('#8d9296');
      hotelElevation(w,height-2.65,{stucco:render,reveal,metal,stone,sash,pane:light,curtain:blind},true);
    }
    // Both street faces have a restaurant frontage. The hotel canopy is on Steuart.
    const middle = L*.455;
    if (w === front) {
      // Keep the depth of the sheltered entry visible through the street glazing.
      const a = L*.328, b = L*.582;
      w.box(lining,a-.07,a,0,3.28,-2.4,-.61);
      w.box(lining,b,b+.07,0,3.28,-2.4,-.61);
      w.box(lining,a,b,3.17,3.28,-2.4,-.61);
      w.box(timber,a,b,-.01,.036,-2.4,-.61);
      w.panel(lining,a,b,.03,3.20,-2.4);
      w.box(timber,a+.23,b-.23,.03,2.68,-2.38,-2.26);
      w.panel(display,a+.42,b-.42,.18,2.42,-2.24);
      w.box(timber,middle-.045,middle+.045,.15,2.45,-2.25,-2.20);
      for (const [left,right,seats] of [[.52,L*.275,2],[L*.635,L-.44,3]]) {
        w.panel(timber,left,right,.02,3.32,-2.32);
        w.box(lining,left,right,2.78,3.3,-2.29,-2.23);
        for(let i=0;i<seats;i++) {
          const u = left+(right-left)*(i+.5)/seats;
          w.box(dark,u-.07,u+.07,.05,.75,-1.49,-1.35);
          w.box(trim,u-.39,u+.39,.72,.79,-1.78,-1.10);
          w.box(timber,u-.29,u+.29,.40,.95,-1.93,-1.85);
          w.box(timber,u-.29,u+.29,.38,.45,-1.85,-1.52);
        }
      }
      // Deep transoms and separate dark wood door leaves on each side of
      // the entrance. Return the storefront right up to the masonry face.
      for(const [left,right,n] of [[.52,L*.275,3],[L*.635,L-.44,4]]){
        w.panel(display,left,right,.17,3.18,-.19);
        w.box(sash,left,right,.015,.28,-.66,-.105);
        w.box(sash,left,right,2.40,2.65,-.66,-.095);
        w.box(sash,left,right,3.13,3.29,-.66,-.095);
        w.box(black,left,right,2.65,2.70,-.63,-.125);
        for(let i=0;i<=n;i++){
          const x=left+(right-left)*i/n;
          w.box(sash,x-.054,x+.054,.19,3.2,-.62,-.09);
          if(i<n){
            const b=x+(right-left)/n;
            w.box(sash,x,b,1.89,1.95,-.205,-.125);
            w.box(sash,x,b,.61,.68,-.205,-.125);
          }
        }
      }
      // Keep the recessed entrance behind the canopy and out of navigation.
      w.panel(entranceGlass,a,b,.04,3.18,-.61);
      // The recess continues behind the square jambs to the timber doors.
      // Keep the sill inside the closed frontage and below the glass.
      w.box(reveal,a,b,0,.035,-.61,.025);
      for(const x of [a,b-.105]){
        w.box(sash,x,x+.105,.036,3.18,-2.33,-.59);
        w.box(timber,x,x+.105,.036,.26,-2.32,-.565);
      }
      w.box(sash,a,b,2.82,3.17,-2.33,-.61);
      w.box(timber,middle-.79,middle+.79,.09,.26,-2.25,-2.18);
      w.box(black,a,b,3.17,3.29,-.67,.04);
      w.box(plaster,0,L,3.29,4.15,-.67,.03);
      w.box(timber,a+.30,b-.30,2.40,2.52,-2.24,-2.15);
      w.box(timber,a+.30,b-.30,1.92,1.99,-2.24,-2.15);
      for (const x of [a+.65,b-.65])w.box(timber,x-.032,x+.032,.16,2.42,-2.24,-2.15);
    } else {
      // Keep the dark shopfront in shadow behind the deep masonry opening.
      w.panel(black,0,L,.01,4.15,-.67);
      w.panel(glass,0,L,.13,3.17,-.64);
      w.box(black,0,L,3.17,3.91,-.65,.29);
      w.box(metal,0,L,3.91,4.15,-.65,.12);
    }
    for (const [a,b] of [[0,.52],[L*.275,L*.328],[L*.582,L*.635],[L-.44,L]]) {
      w.box(w===front?plaster:stucco,a,b,-.17,w===front?3.29:3.17,-.66,.03);
    }
    if(w!==front) {
      for (const [a,b,n] of [[.52,L*.275,3],[L*.328,L*.582,2],[L*.635,L-.44,4]]) {
        w.box(dark,a,b,.02,.21,-.68,-.47);
        w.box(dark,a,b,2.57,2.67,-.68,-.47);
        w.box(dark,a,b,3.19,3.29,-.68,-.47);
        for(let i=0;i<=n;i++) {
          const u=a+(b-a)*i/n;
          w.box(dark,u-.033,u+.033,.16,3.23,-.66,-.44);
        }
      }
    } else {
      canopy(w,middle,black,metal);
      facadeLettering(letteringGroup,w,'HOTEL GRIFFON',middle,3.16,2.06,2.12,.28);
      facadeLettering(letteringGroup,w,'155',middle,2.94,2.065,.62,.20);
      const a=L*.635,b=L-.34;
      w.box(black,a,b,3.28,4.13,-.66,.16);
      facadeLettering(letteringGroup,w,'PERRY’S',(a+b)/2,3.72,.17,(b-a)*.82,.53);
      w.box(dark,L*.585,L*.619,1.06,1.79,.03,.105);
      w.panel(trim,L*.589,L*.615,1.13,1.72,.111);
    }
  }
  batch.floor(joint,ring,height);
  const hotel = new THREE.Group();
  hotel.name = 'Hotel Griffon';
  batch.finish(hotel,'Masonry and ironwork');
  hotel.add(letteringGroup);
  parent.add(hotel);
  const {origin, tx, tz, length} = front;
  return {origin, tx, tz, length};
}
