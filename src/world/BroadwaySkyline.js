import { broadwayBrick } from './BroadwayCorner.js';

// The broadcast block across from the piers, seen up Broadway. Retain
// the bayview footprint including the jog at the north end. Recesses,
// floor splits and roof plant heights are estimates from SFGATE's KGO
// exterior photos (18158733, 21303172) and Esri World Imagery.
function broadcastCenter(batch, wall, ring, top, finish, shell, inset, brick) {
  const concrete = finish('#d2c3a9'), cap = finish('#eee5d2');
  const shade = finish('#473e39'), steel = finish('#454f54'), roof = finish('#a09c8e');
  const panes = ['#3b556d','#506779','#587286','#35485d','#49667f'].map(finish);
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
        w.panel(panes[1],0,w.length,top+lo,top+hi);
        continue;
      }
      for (let j=0;j<n;j++) {
        const a = w.length*j/n, b = w.length*(j+1)/n;
        const tone = (i*3+Math.floor(j/4)+j%2)%panes.length;
        w.panel(panes[tone],a,b,top+lo,top+hi);
        w.panel(steel,a,a+.075,top+lo,top+hi,-.025);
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

// Match unnamed OSM outlines by their first east/north vertex, independent
// of array order. Keep the courtyard cuts in the surveyed Front Street ring.
const parcels = new Map([
  ['-666.5,936.3','cove'], ['-651,895.5','davis'],
  ['-618.4,943.5','loft'], ['-604.3,861.2','low'],
]);

// ACLA's Broadway Cove roof plan and Bruce Damonte's street elevations
// establish the relative heights. Floor heights and bay widths are estimates.
export function broadwayBlocks(batch, wall, finish, shell, inset) {
  const plaster = finish('#e5dfd4'), trim = finish('#aaa9a2'), steel = finish('#343e46');
  const glass = ['#4e6671','#79929b','#445464','#61757e'].map(finish);
  let brick;

  function windowBay(w,a,b,lo,hi,sign,tone) {
    const mid = (a+b)/2;
    w.panel(steel,a,b,lo,hi,.055*sign);
    w.panel(glass[tone%glass.length],a+.12,b-.12,lo+.13,hi-.16,.085*sign);
    if (b-a>1.6) w.panel(steel,mid-.05,mid+.05,lo,hi,.105*sign);
    w.panel(steel,a,b,hi-.68,hi-.59,.11*sign);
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
      const bays = front ? 20 : Math.max(1,Math.round(len/4.25));
      // Reserve individual sash geometry for the exposed elevations.
      // The courtyard returns and inland face read as a single plane.
      const detailed = cove ? [2,3,7,11].includes(i) : i===2;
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
        w.panel(face,a,a+.39,base-.7,floor,.06);
        windowBay(w,a+.45,b-.08,base+.19,floor-.23,1,i+j);
        for (let k=0;k<levels-Number(lower);k++) {
          const y = floor+k*3.07;
          if (!cove && i===2) {
            // Davis pairs narrow full-height sashes with wider divided lights.
            const wide = j===0 || j===bays-1;
            windowBay(w,a+.46,a+(wide?2.18:1.46),y+.24,y+2.83,1,j+k);
            windowBay(w,b-1.48,b-.46,y+.24,y+2.83,1,j+k+2);
          } else if (j%3===1) {
            windowBay(w,a+.55,a+span*.42,y+.17,y+2.79,1,j+k);
            windowBay(w,b-span*.42,b-.55,y+.17,y+2.79,1,j+k+1);
          } else {
            w.panel(trim,a+.28,b-.28,y,y+3.07,.024);
            windowBay(w,a+.58,b-.58,y+.17,y+2.79,1,i+j+k);
          }
        }
      }
      if (!front) w.panel(steel,0,len,top-.12,top,.045);
    }
    batch.floor(trim,roof,top);
    // Set back the lift overrun behind the flat parapet on each block.
    const w=walls[cove?1:2], u=w.length*(cove ? .5 : .26);
    w.box(plaster,u-4.3,u+4.3,top,top+2.65,-12,-3.4);
    w.box(trim,u-4.4,u+4.4,top+2.65,top+2.85,-12.1,-3.3);
  }

  // The low neighbours flank the red Davis facade in the street photo.
  // Preserve the long masonry return and two runs of lights on the north roof.
  function neighbours(ring,base,height,low) {
    const top=base+height;
    shell(batch,ring,ring,-.2,top,low?trim:brick,plaster);
    for (const i of low?[2,3]:[0,3]) {
      const w=wall(ring[i],ring[(i+1)%ring.length]);
      const n=Math.round(w.length/5.3), span=w.length/n;
      w.box(plaster,0,w.length,top-.55,top,-.28,.15);
      w.panel(plaster,0,w.length,base+.8,base+4.4,-.05);
      for (let j=0;j<n;j++) {
        const a=span*j;
        w.panel(low?trim:plaster,a,a+.38,base-.46,top-.55,-.15);
        windowBay(w,a+.55,a+span-.16,base+1.12,base+4.15,-1,j);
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
    if (kind==='studio') broadcastCenter(batch,wall,ring,base+h,finish,shell,inset,brick);
    else if (kind==='cove' || kind==='davis') housing(ring,base,kind==='cove');
    else neighbours(ring,base,h,kind==='low');
    return true;
  };
}
