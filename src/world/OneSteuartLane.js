import * as THREE from 'three';
import { RoomReflectionProbe } from './RoomReflectionProbe.js';
import { CurtainWallGlazing } from './CurtainWallGlazing.js';

// One Steuart Lane. SOM's stacked volumes and the two waterfront elevations
// in the Chronicle photos guide the bay counts. Offsets, frame depths and
// terrace heights are estimates in metres inside the mapped outer walls.
export function buildOneSteuartLane(parent, batch, walls, solid, ring, height, neighbors) {
  const glass = new CurtainWallGlazing(neighbors);
  const stone = solid('#f6efe2');
  const map = new THREE.TextureLoader().load(new URL('./textures/pier-29-cast-concrete.webp', import.meta.url).href);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(.23, .68);
  stone.map = map;
  stone.emissive.set('#46433e');
  stone.userData.wallTiling = true;
  const soffit = solid('#c4c0b5');
  const bronze = solid('#393635', .45);
  const rail = solid('#87979c', .38);
  const guard = solid('#7195a6', .32);
  guard.transparent = true;
  guard.opacity = .37;
  guard.depthWrite = false;

  // Interpolate across the surveyed corners, skipping the extra point on
  // Howard's nearly straight edge. u increases away from Howard, v inland.
  const [a,b,c,d] = ring;
  const width = Math.hypot(b[0]-a[0], b[1]-a[1]);
  const depth = Math.hypot(d[0]-a[0], d[1]-a[1]);
  function point(u, v) {
    const s = u / width, t = v / depth;
    return a.map((x, i) => (x + (b[i]-x)*s)*(1-t) + (d[i] + (c[i]-d[i])*s)*t);
  }
  const rect = (left, right, front, rear) => [
    point(left,front), point(left,rear), point(right,rear), point(right,front),
  ];
  const landing = 5.6;
  const pitch = (height - landing) / 20;
  const y = row => landing + row * pitch;
  const faces = outline => walls(batch, outline);
  const panes = (w, l, r, lo, hi, count, rows, offset, tint, first = 0) =>
    glass.addPanel(w, [l,r], [lo,hi], {
      depth: offset, columns: [0,count], rows: [first,first+rows], filter: tint,
    });

  // Baked from the game at the Howard corner with the tower hidden.
  // One probe wraps both streets, including the glass above the shop heads.
  const probe = new RoomReflectionProbe(new URL('./textures/howard-corner-probe.webp', import.meta.url).href, {
    origin: [-13.05,-74.3], axis: [1,0], capture: [0,2.65,0],
    min: [-27,-.15,-46], max: [70,64,78],
  });
  const shop = probe.apply(solid('#20262b',.26), { strength:.63, normalWeight:.52, blur:.62 });
  const trim = solid('#232528',.35);
  trim.emissive.set('#101113');
  const timber = solid('#b56948',.54);
  const veneer = new THREE.TextureLoader().load(new URL('./textures/lobby-walnut-veneer.webp', import.meta.url).href);
  veneer.wrapS = veneer.wrapT = THREE.RepeatWrapping;
  veneer.colorSpace = THREE.SRGBColorSpace;
  veneer.repeat.set(.7,.28);
  timber.map = veneer;
  timber.emissiveMap = veneer;
  timber.emissive.set('#b46a49');
  timber.userData.wallTiling = true;

  // The timber surround lines up under the first balcony slot in the
  // oblique street photo. Keep the entire recess behind the stone returns.
  function portal(w,l,r) {
    const mid = (l+r)/2;
    const a = mid-1.18, b = mid+1.18;
    w.box(soffit,l,r,0,.035,-1.63,.32);
    w.panel(shop,l,r,.035,landing,-1.59);
    w.box(trim,l,l+.065,.04,landing,-1.59,-1.46);
    w.box(trim,r-.065,r,.04,landing,-1.59,-1.46);
    w.box(trim,a-.08,b+.08,.035,3.98,-1.62,-1.42);
    w.box(timber,a,b,.05,3.88,-1.42,-1.29);
    w.box(trim,a+.25,b-.25,.06,3.56,-1.29,-1.23);
    w.box(timber,a+.29,b-.29,.21,3.52,-1.23,-1.18);
    w.box(trim,mid-.02,b-.26,.17,2.87,-1.18,-1.11);
    w.panel(shop,mid+.035,b-.32,.23,2.81,-1.10);
    w.box(bronze,b-.41,b-.32,.08,2.98,-1.10,-.95);
    // Bands of recessed lights in the wood, including the overdoor.
    for (let i=0; i<8; i++) {
      const x = a+.39+i*.222;
      for (let j=i<4 ? 0 : 8; j<10; j++) {
        const y = .38+j*.326;
        w.panel(rail,x-.039,x+.039,y,y+.105,-1.17);
      }
    }
    for (const x of [l,r]) w.box(stone,x-.06,x+.06,.04,landing,-1.65,-.7);
    for (const x of [a,b]) w.panel(bronze,x-.021,x+.021,3.97,landing,-1.55);
    // Slatted soffit behind a shallow projecting glass canopy.
    w.box(soffit,l,r,landing-.08,landing,-1.65,.12);
    for (const x of [l,r]) w.box(bronze,x-.055,x+.055,5.16,5.49,-1.61,.52);
    for (let j=0; j<26; j++) {
      const x = l+.08+(r-l-.16)*j/25;
      w.box(bronze,x-.026,x+.026,5.19,5.27,-1.6,.49);
    }
    w.box(guard,l,r,5.27,5.32,-1.6,.51);
    w.box(trim,l,r,5.16,5.29,.47,.52);
  }

  // The lane has a blind, fluted service bay on the south and open
  // shopfronts towards Howard. The clear upper lights return around the corner.
  const base = faces(rect(.55,width-.55,.55,depth-.55));
  for (const [side,w] of base.entries()) {
    const bays = side % 2 ? 8 : 9;
    const step = w.length / bays;
    for (let i = 0; i < bays; i++) {
      const l = i * step, r = l + step;
      const start = l+.64;
      w.box(stone,l,start,.19,3.92,-.86,.32);
      w.box(trim,l,start,0,.19,-.86,.33);
      if (side === 3 && i === 2) {
        w.box(stone,l,start,3.92,4.28,-.84,.32);
        w.panel(shop,l,start,4.28,landing,-.74);
        portal(w,start,r);
        continue;
      }
      w.box(trim,start,r,0,.19,-.86,.09);
      w.box(stone,l,r,3.92,4.28,-.84,.32);
      w.panel(shop,l,r,4.28,landing,-.74);
      for (let j=0; j<3; j++) {
        const x = l+j*step/3;
        w.panel(trim,x,x+.047,4.28,landing,-.71);
      }
      if (side === 3 && i < 2) {
        const end = i === 1 ? r-1.47 : r;
        w.box(bronze,start,end,.19,3.92,-.83,.03);
        const n = Math.ceil((end-start)/.16);
        for (let j=0; j<n; j++) {
          const x = start+(end-start)*j/n;
          w.box(stone,x,x+.089,.19,3.92,.03,.23);
        }
        if (end < r) {
          w.box(trim,end,r,3.55,3.92,-.83,.04);
          w.panel(shop,end,r,.19,3.55,-.52);
          for (const x of [end+.07,r-.07]) w.box(bronze,x-.07,x+.07,.19,3.55,-.56,.04);
        }
        continue;
      }
      // Flush dark metal framing, with deeper stone jambs outside it.
      w.panel(shop,start,r,.19,3.92,-.17);
      w.box(trim,start,r,3.55,3.92,-.19,.04);
      for (let j=0; j<=3; j++) {
        const x = start+.055+(r-start-.11)*j/3;
        const half = j===0 || j===3 ? .058 : .031;
        w.box(trim,x-half,x+half,.19,3.55,-.19,.019);
      }
      for (const x of [l+.11,start-.11]) w.panel(bronze,x-.018,x+.018,.19,3.92,.324);
    }
    // Close the deep transom reveal where two recessed glass runs meet.
    w.box(trim,0,.062,4.27,landing,-.8,.015);
  }

  function balustrade(w, l, r, base, offset) {
    w.panel(guard,l,r,base,base+1.02,offset);
    w.panel(rail,l,r,base+1.02,base+1.07,offset);
  }

  function frame(w, l, r, row, end, screen) {
    const count = Math.max(2, Math.round((r-l)/1.95));
    const unit = (r-l-.32)/count;
    const cap = screen ? end-2 : end;
    // The fixed lights sit just behind the limestone. The deep
    // reveals in the waterfront photos occur only at the balcony slots.
    panes(w,l,r,y(row),y(cap),count,cap-row,-.19,[2.05,1.52,1.13],row);
    for (let j = 0; j <= count; j++) {
      const u = l + .16 + j*unit;
      const half = j === 0 || j === count ? .16 : .105;
      w.box(stone,u-half,u+half,y(row)+.23,y(end),-.25,0);
    }
    for (let f = row; f < end; f++) {
      const base = y(f);
      w.box(stone,l,r,base,base+(f === row ? .32 : .19),-.26,.05);
      if (f >= cap) continue;
      // Alternate narrow opening lights between the full-height panes.
      // The dark hopper head is only across the narrow leaf.
      for (let j = (f-row)%3; j < count; j += 3) {
        const u = l+.16+j*unit, split = u+.39*unit;
        w.box(stone,split-.071,split+.071,base+.19,y(f+1),-.23,-.025);
        w.panel(bronze,u,split-.07,y(f+1)-1.19,y(f+1)-1.12,-.165);
      }
    }
    if (screen) {
      // Open two-storey crown with an inner rail and cross beams.
      w.box(stone,l,r,height-.22,height,-.46,.05);
      w.box(soffit,l,r,height-.18,height-.045,-2.62,-2.47);
      for (let j=0; j<=count; j+=2) {
        const x = l+.16+j*unit;
        w.box(soffit,x-.071,x+.071,height-.19,height-.04,-2.6,-.26);
      }
    }
  }

  // The vertical balcony slot changes sides. Each full-width setback story
  // sits behind the forward glass and carries the terrace of the next tier.
  const tiers = [
    // first row, end, Howard setback, south setback, bay, inland, slot
    [0, 4, .12, .15, .15, .25, .32],
    [5, 8, .35, .15, .35, 1.1, .32],
    [9, 12, .35, 3.9, .35, 1.1, .67],
    [13, 16, 1.9, 3.9, .65, 3.2, .67],
    [17, 20, 1.9, 7.6, 1.0, 4.6, .72],
  ];
  for (const [index,tier] of tiers.entries()) {
    const [row,end,left,right,front,rear,split] = tier;
    const outline = rect(left,width-right,front,depth-rear);
    const screen = end === 20;
    const top = screen ? end-2 : end;
    batch.floor(soffit,outline,y(row));
    batch.floor(soffit,outline,y(top)-.02);
    for (const [side,w] of faces(outline).entries()) {
      const L = w.length;
      if (side === 3) {
        const mid = L*split, l = mid-1.68, r = mid+1.68;
        frame(w,0,l,row,end,screen);
        frame(w,r,L,row,end,screen);
        panes(w,l,r,y(row),y(top),2,top-row,-2.48,[.62,.68,.74],row);
        for (const u of [l,r]) w.box(soffit,u-.035,u+.035,y(row),y(top),-2.5,-.20);
        for (let f = row; f < top; f++) {
          w.box(soffit,l,r,y(f),y(f)+.22,-2.5,-.20);
          balustrade(w,l,r,y(f)+.22,-.57);
        }
      } else {
        frame(w,0,L,row,end,screen);
      }
      if (!screen) {
        w.box(stone,0,L,y(end)-.2,y(end),-.72,0);
        balustrade(w,0,L,y(end),-.1);
      }
    }
    // Keep the terrace glazing under the next overhang, including at the
    // two large setbacks on the south elevation.
    const next = tiers[index+1] ?? tier;
    const inner = screen ? rect(left+5.1,width-right-5.1,front+6.1,depth-rear-5.1)
      : rect(left+2.2, width-Math.max(right+2.2, next[3]+.6),
        front+2.55, depth-Math.max(rear+2.2, next[5]+.6));
    for (const w of faces(inner)) {
      if (screen) {
        w.panel(rail,0,w.length,y(top),height-2.45,0);
      } else {
        panes(w,0,w.length,y(top),y(top+1),Math.round(w.length/2),1,0,[.88,.86,.84],top);
      }
    }
    if (screen) batch.floor(soffit,inner,height-2.45);
  }
  glass.finish(parent, 'Howard and Steuart Lane glazing');
}
