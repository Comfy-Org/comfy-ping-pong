import * as THREE from 'three';
import { broadwayBrick } from './BroadwayCorner.js';

// The broadcast block across from the piers, seen up Broadway. Retain
// the bayview footprint including the jog at the north end. Recesses,
// floor splits and roof plant heights are estimates from SFGATE's KGO
// exterior photos (18158733, 21303172) and Esri World Imagery.
function broadcastCenter(batch, wall, ring, top, finish, shell, inset, brick, glazing) {
  const concrete = finish('#d2c3a9'), cap = finish('#eee5d2');
  const shade = finish('#473e39'), steel = finish('#454f54'), roof = finish('#a09c8e');
  const pane = finish('#506779');
  const faces = outline => outline.map((p,i) => wall(p,outline[(i+1)%outline.length]));
  const outer = faces(ring);
  const podium = inset(ring,.953);
  shell(batch,podium,podium,-.2,top-8.1,brick);
  for (const [i,w] of faces(podium).entries()) {
    if (w.length < 9) continue;
    const bays = Math.round(w.length/7.8);
    for (let j=0;j<bays;j++) {
      const a = w.length*j/bays, b = w.length*(j+1)/bays;
      if ((i+j)%4 !== 1) w.panel(steel,a+.58,b-.58,top-10.85,top-8.4,-.03);
      if (i<=4) w.box(brick,a,a+.58,-.15,top-8.1,-.48,.04);
    }
  }

  // Slabs run around the faceted bay side. The upper terrace sits
  // farther back behind the parapet than the first ribbon of glass.
  for (const [lo,hi] of [[-8.1,-6.1],[-4,-1.96]]) {
    shell(batch,ring,ring,top+lo,top+hi,concrete,cap);
    batch.floor(shade,ring,top+lo);
    for (const w of outer) {
      const count = Math.round(w.length/4.5);
      for (let j=1;j<count;j++) {
        const u = w.length*j/count;
        w.panel(roof,u-.028,u+.028,top+lo,top+hi,-.012);
      }
    }
  }
  for (const [scale,lo,hi] of [[.986,-6.1,-4],[.93,-1.96,-.64]]) {
    for (const [i,w] of faces(inset(ring,scale)).entries()) {
      const n = Math.max(1,Math.round(w.length/1.95));
      w.panel(shade,0,w.length,top+hi-.19,top+hi,-.012);
      if (i>4) {
        w.panel(pane,0,w.length,top+lo,top+hi);
        continue;
      }
      for (let j=0;j<n;j++) {
        const a = w.length*j/n, b = w.length*(j+1)/n;
        const tone = (i*3+Math.floor(j/4)+j%2)%5;
        glazing(w,a,b,top+lo,top+hi,0,2,tone);
      }
    }
  }
  const crown = inset(ring,.973);
  batch.floor(shade,crown,top-.64);
  shell(batch,crown,crown,top-.64,top+.96,concrete,cap);

  // The long stair/plant enclosure parallels the south wall. Leave
  // clear roof between it, the shorter return and the cooling banks.
  const south = outer[4];
  function housing(a,b,d,width,height) {
    const y = top+.96;
    south.box(roof,a,b,y,y+height,d,d+width);
    south.box(cap,a-.14,b+.14,y+height,y+height+.19,d-.14,d+width+.14);
    south.panel(steel,a+.72,b-.72,y+.38,y+height-.3,d-.03);
  }
  housing(12,42,9,10,2.85);
  housing(31,41,19,21,2.2);
  housing(49,64,32,13,3.1);
  housing(35,65,54,7,1.75);
}

// One atlas for single sashes, divided lights and broadcast ribbons.
// Draw the framing into each tile so it stays coplanar with the pane
// at long range. Small gutters keep the neighbouring tiles out of view.
function skylineGlazing(batch,finish) {
  const canvas=document.createElement('canvas');
  canvas.width=512; canvas.height=256;
  const ctx=canvas.getContext('2d');
  const glass=['#4e6671','#79929b','#445464','#61757e'];
  const ribbon=['#3b556d','#506779','#587286','#35485d','#49667f'];
  for (let i=0;i<13;i++) {
    const x=i%8*64,y=Math.floor(i/8)*128;
    ctx.fillStyle='#343e46';
    ctx.fillRect(x,y,64,128);
    if (i>=8) {
      ctx.fillStyle=ribbon[i-8];
      ctx.fillRect(x+4,y,60,128);
      continue;
    }
    const margin=i<4 ? 8 : 4;
    ctx.fillStyle=glass[i%4];
    ctx.fillRect(x+margin,y+8,64-margin*2,112);
    ctx.fillStyle='#343e46';
    ctx.fillRect(x,y+29,64,5);
    if (i>=4) ctx.fillRect(x+31,y,2,128);
  }
  const mat=finish('#ffffff'),map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  map.anisotropy=4;
  mat.map=mat.emissiveMap=map;
  const uv=[];
  batch.surfaceUVs.set(mat,uv);
  return (w,a,b,lo,hi,depth,style,tone)=>{
    const tile=style*4+tone;
    const left=(tile%8*64+1)/512,right=left+62/512;
    const top=1-(Math.floor(tile/8)*128+1)/256,bottom=top-126/256;
    w.panel(mat,a,b,lo,hi,depth);
    uv.push(left,bottom,right,bottom,right,top,left,bottom,right,top,left,top);
  };
}

// Match unnamed OSM outlines by their first east/north vertex, independent
// of array order. Keep the courtyard cuts in the surveyed Front Street ring.
const parcels = new Map([
  ['-666.5,936.3','cove'], ['-651,895.5','davis'],
  ['-682.6,822','commons'], ['-618.4,943.5','loft'], ['-604.3,861.2','low'],
]);

// ACLA's Broadway Cove roof plan and Bruce Damonte's street elevations
// establish the relative heights. Floor heights and bay widths are estimates.
export function broadwayBlocks(batch, wall, finish, shell, inset) {
  const plaster = finish('#e5dfd4'), trim = finish('#aaa9a2'), steel = finish('#343e46');
  const glass = ['#4e6671','#79929b','#445464','#61757e'].map(finish);
  let brick;

  const glazing=skylineGlazing(batch,finish);
  function windowBay(w,a,b,lo,hi,sign,tone,depth=0) {
    glazing(w,a,b,lo,hi,depth+.16*sign,b-a>1.6 ? 1 : 0,tone%4);
  }

  // Broadway Cove's south elevation has two pale projecting wings
  // separated by a darker vertical reveal. Fit the corner stacks to
  // the survey wall and keep the roof enclosure behind both wings.
  function coveCorner(w,base,floor,top) {
    const split=w.length*.48;
    const stone=finish('#d3c3b3');
    w.panel(steel,0,w.length,floor,top);
    for (const [a,b,d] of [[0,split-.6,.72],[split+.6,w.length,.44]]) {
      const span=(b-a)/4;
      w.box(stone,a,b,floor,top,0,d);
      for (let j=0;j<4;j++) {
        const x=a+j*span;
        w.panel(steel,x,x+.26,base-.55,floor,d);
        windowBay(w,x+.3,x+span-.13,base+.13,floor-.16,1,j);
        const wide=j===0 || j===3;
        if (wide) w.box(trim,x+.14,x+span-.14,floor,top-.74,d,d+.28);
        for (let k=0;k<5;k++) {
          const y=floor+3.07*k;
          const dx=wide ? .35 : span*.31;
          windowBay(w,x+dx,x+span-dx,y+.21,y+2.93,1,k+j,d+(wide ? .28 : 0));
        }
      }
      for (let k=0;k<=5;k++) {
        const y=floor+3.07*k;
        w.panel(plaster,a,b,y-.055,y+.12,d+.39);
      }
    }
    w.box(plaster,2,w.length-3,top,top+1.84,-9,-3);
    w.box(trim,1.89,w.length-2.89,top+1.84,top+2.02,-9.1,-2.9);
  }

  function housing(ring, base, cove) {
    const levels = cove ? 5 : 3;
    const floor = base+3.85, top = floor+levels*3.07+.86;
    const walls = ring.map((p,i)=>wall(p,ring[(i+1)%ring.length]));
    shell(batch,ring,ring,-.2,floor,steel);
    const roof = [];
    for (const [i,w] of walls.entries()) {
      const len = w.length;
      const front = cove && i===1;
      roof.push(ring[i]);
      if (cove && i===2) {
        coveCorner(w,base,floor,top);
        continue;
      }
      const bays = front ? 20 : Math.max(1,Math.round(len/4.25));
      // Reserve individual sash geometry for the exposed elevations.
      // The courtyard returns and inland face read as a single plane.
      const detailed = cove ? [3,7,11].includes(i) : i===2 || i===1;
      const span = len/bays;
      for (let j=0;j<bays;j++) {
        const a=j*span, b=a+span;
        const lower = front && ((j>=4 && j<8) || (j>=12 && j<16));
        const high = top-(lower?3.07:0);
        if (lower) {
          const add = (u,d) => {const [x,,z]=w.point(u,top,d); roof.push([x,z]);};
          if (j===4 || j===12) {add(a,0); add(a,-2.35);}
          if (j===7 || j===15) {add(b,-2.35); add(b,0);}
        }
        const face = !cove || lower ? brick : plaster;
        w.panel(face,a,b,floor,high);
        if (lower) {
          w.panel(plaster,a,b,high,top,-2.35);
          w.box(trim,a,b,high-.15,high,-2.35,0);
          if (j===4 || j===12) w.box(plaster,a-.14,a,high,top,-2.35,0);
          if (j===7 || j===15) w.box(plaster,b,b+.14,high,top,-2.35,0);
        }
        if (len<6) continue;
        if (!detailed) {
          for (let k=0;k<levels-Number(lower);k++) {
            const y=floor+k*3.07;
            w.panel(glass[(j+k)%4],a+.79,b-.79,y+.21,y+2.72,.05);
          }
          continue;
        }
        // The Davis elevation bridges a tall shaded opening at the
        // left edge. The dark backing closes it within the skyline.
        const passage=!cove && i===2 && j===0;
        w.panel(face,a,a+.39,base-.7,floor,.51);
        if (passage) {
          w.box(brick,a,a+.39,floor,floor+3.07,0,.51);
          w.box(brick,a+.39,b,floor+2.57,floor+3.07,0,.51);
          w.panel(steel,a+.39,b,floor,floor+2.57,.18);
          w.box(trim,a+.39,b,floor+2.31,floor+2.57,.2,.51);
          windowBay(w,a+.59,b-.16,base+.18,floor-.66,1,2);
        } else windowBay(w,a+.45,b-.08,base+.19,floor-.23,1,i+j);
        for (let k=0;k<levels-Number(lower);k++) {
          const y = floor+k*3.07;
          if (passage && k===0) continue;
          if (!cove && i===2) {
            // Davis pairs narrow full-height sashes with wider divided lights.
            const wide = j===0 || j===bays-1;
            windowBay(w,a+.46,a+(wide?2.18:1.46),y+.24,y+2.83,1,j+k);
            windowBay(w,b-1.48,b-.46,y+.24,y+2.83,1,j+k+2);
          } else if (j%3===1) {
            windowBay(w,a+.55,a+span*.42,y+.17,y+2.79,1,j+k);
            windowBay(w,b-span*.42,b-.55,y+.17,y+2.79,1,j+k+1);
          } else {
            if (cove) w.panel(trim,a+.28,b-.28,y,y+3.07,.12);
            windowBay(w,a+.58,b-.58,y+.17,y+2.79,1,i+j+k,cove ? .12 : 0);
          }
        }
      }
      if (!front) w.panel(steel,0,len,top-.12,top,.045);
    }
    batch.floor(trim,roof,top);
    // Set back the lift overrun behind the flat parapet on each block.
    const w=walls[cove?1:2], u=w.length*(cove ? .5 : .24);
    w.box(plaster,u-4.3,u+4.3,top,top+2.65,-12,-3.4);
    w.box(trim,u-4.4,u+4.4,top+2.65,top+2.85,-12.1,-3.3);
    if (!cove) {
      windowBay(w,u-3.73,u+3.73,top+.18,top+1.95,1,2,-3.4);
      w.box(plaster,u-4.3,u+4.3,top+2,top+2.65,-3.4,-2.23);
    }
  }

  // JLL's NorthPark aerial and the Davis elevation by Bruce Damonte show
  // three rows around two garden courts on the south side of Broadway.
  // Keep the mapped superblock as the podium. Estimate the roof steps,
  // projecting flues and inward-facing sloped glazing within that outline.
  function commons(ring,base,height) {
    const row = wall(ring[0],ring[3]); // Front to Davis, positive depth into the block
    const deck = base+3.35;
    const coping = finish('#c38b74'), shadow = finish('#502f28');
    const terrace = finish('#914e3e'), garden = finish('#526043');
    shell(batch,ring,ring,-.2,deck,brick,garden);
    const at = (u,d) => {
      const [x,,z] = row.point(u,0,d);
      return [x,z];
    };
    const end = (u,a,b) => wall(at(u,a),at(u,b));
    const length = row.length;
    // Each mass sits on the podium. Keep four walls and a roof in
    // the skyline batch without buried undersides or stacked cap boxes.
    function mass(mat,roof,a,b,lo,hi,front,back) {
      row.panel(mat,a,b,lo,hi,front);
      row.panel(mat,a,b,lo,hi,back);
      const p=(u,d)=>row.point(u,hi,d);
      for (const u of [a,b]) batch.quad(mat,row.point(u,lo,front),row.point(u,lo,back),p(u,back),p(u,front));
      batch.quad(roof,p(a,front),p(b,front),p(b,back),p(a,back));
    }
    // Looking from Davis, the blocks are joined over the raised gardens.
    for (const [a,b] of [[14.6,34.8],[47.6,67.8]]) {
      for (const [u,sign] of [[1.6,1],[length-12,-1]]) {
        const top = base+height+.6;
        mass(brick,terrace,u,u+10,deck,top+.21,a,b);
        const face = end(sign>0?u:u+10,a,b);
        for (let j=0;j<4;j++) {
          const x=1.2+j*5;
          windowBay(face,x,x+2.7,deck+.56,deck+2.8,sign,j);
          windowBay(face,x,x+2.7,deck+3.63,deck+5.87,sign,j+1);
        }
      }
    }
    const davis=wall(ring[3],ring[2]);
    for (let i=0;i<10;i++) {
      const x=i*length/10;
      if (i!==2 && i!==7) {
        const start=i*davis.length/10+.8;
        davis.panel(shadow,start,start+6,base+.35,deck-.28,-.15);
        windowBay(davis,start+.24,start+5.76,base+.56,deck-.55,-1,i,-.15);
      }
      row.panel(shadow,x+.6,x+7.2,base+.6,deck-.36,-.09);
      row.panel(steel,x+.9,x+6.9,base+.72,deck-.68,-.17);
    }
    for (const [index,d] of [1,34,67].entries()) {
      const span=(length-3)/10;
      for (let j=0;j<10;j++) {
        const a=1.5+j*span, b=a+span;
        const step=(j+index*2)%5;
        const top=base+height+[.5,.5,1.9,1.1,.1][step];
        const front=d+(step===2 || step===3 ? 1.6 : .65);
        const back=d+13.7;
        mass(brick,terrace,a,b,deck,top+.24,front,back);
        // Stagger the chimney stacks across party walls to break the
        // long profile. A deep masonry cheek shades the projecting bay.
        mass(brick,coping,a+.25,a+1.71,deck,top+1.95,d-.42,front+.25);
        if (index===0 || j<2 || j>=8) {
          row.box(shadow,a+2,b-1,deck+.22,deck+3.06,front-.6,front);
          windowBay(row,a+2.18,b-1.18,deck+.4,deck+2.93,-1,j,front-.6);
          windowBay(row,a+2.27,a+3.54,top-2.68,top-.64,-1,j+1,front);
          windowBay(row,b-2.63,b-1.36,top-2.68,top-.64,-1,j+2,front);
        }
        if (step===2 || step===3) {
          row.box(brick,b-2.5,b-.35,top+.24,top+1.31,front+2,front+5.8);
        }
        if (j===0 || j===9) {
          const face=end(j===0?a:b,front,back);
          for (const x of [1,5,9]) {
            windowBay(face,x,x+2.26,deck+.42,deck+2.87,j===0?1:-1,index+x);
            windowBay(face,x+.38,x+1.88,top-2.73,top-.67,j===0?1:-1,x);
          }
        }
        if (step===1 || step===3) {
          const p=(u,h,z)=>row.point(u,top+.24+h,back-z);
          const l=a+1,r=b-.8;
          batch.quad(glass[1],p(l,0,0),p(r,0,0),p(r,1.66,3),p(l,1.66,3));
          for (const u of [l,r]) batch.triangle(brick,p(u,0,0),p(u,1.66,3),p(u,0,3));
          row.panel(terrace,l,r,top+.24,top+1.9,back-3);
        }
      }
    }
  }

  // The low neighbours flank the red Davis facade in the street photo.
  // Preserve the long masonry return and two runs of lights on the north roof.
  function neighbours(ring,base,height,low) {
    // The low return barely reaches the second-floor sills on Davis.
    const top=base+(low ? 5.3 : height);
    shell(batch,ring,ring,-.2,top,low?trim:brick,plaster);
    for (const i of low?[0,2,3]:[0,3]) {
      const w=wall(ring[i],ring[(i+1)%ring.length]);
      const n=Math.round(w.length/5.3), span=w.length/n;
      w.box(plaster,0,w.length,top-.55,top,-.28,.15);
      w.panel(plaster,0,w.length,base+.8,base+4.4,-.14);
      for (let j=0;j<n;j++) {
        const a=span*j;
        w.panel(low?trim:plaster,a,a+.38,base-.46,top-.55,-.15);
        windowBay(w,a+.55,a+span-.16,base+1.12,base+4.15,-1,j,-.14);
      }
    }
    if (!low) {
      const w=wall(ring[0],ring[1]);
      for (const d of [10,29]) {
        w.box(trim,3,39,top,top+.7,d,d+4.5);
        for (let u=4;u<37;u+=4.8) w.panel(steel,u,u+2.4,top+.21,top+.66,d-.02);
      }
    }
  }

  return (name,first,ring,base,h) => {
    const kind = name==='ABC Broadcast Center (KGO/KRON)'?'studio':!name && parcels.get(first.join(','));
    if (!kind) return false;
    const side = kind==='studio'?4:0;
    brick ??= broadwayBrick(finish,wall(ring[side],ring[side+1]));
    if (kind==='studio') broadcastCenter(batch,wall,ring,base+h,finish,shell,inset,brick,glazing);
    else if (kind==='commons') commons(ring,base,h);
    else if (kind==='cove' || kind==='davis') housing(ring,base,kind==='cove');
    else neighbours(ring,base,h,kind==='low');
    return true;
  };
}
