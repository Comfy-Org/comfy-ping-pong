import * as THREE from 'three';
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
  const wood = solid('#804734');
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
  const panes = (w, l, r, lo, hi, count, rows, offset, tint) =>
    glass.addPanel(w, [l,r], [lo,hi], {
      depth: offset, interiorGlow: lo < landing ? .041 : 0, columns: [0,count], rows: [0,rows], filter: tint,
    });

  // A tall recessed shopfront and transom under the first projecting slab.
  // The timber portal faces Steuart Lane and stays behind the street line.
  for (const [side,w] of faces(rect(.55,width-.55,.55,depth-.55)).entries()) {
    const bays = side % 2 ? 8 : 9;
    const step = w.length / bays;
    for (let i = 0; i < bays; i++) {
      const l = i * step, r = l + step;
      w.box(stone, l, l+.56, .18, 3.86, -.84, .32);
      w.box(bronze, l, r, 0, .18, -.84, .33);
      w.box(stone, l, r, 3.86, 4.15, -.84, .32);
      panes(w,l,r,4.15,landing,3,1,-.76,[1.12,.93,.74]);
      if (side === 3 && i === 5) {
        w.panel(wood,l+.56,r,.18,3.86,-.76);
        w.box(bronze,l+1.05,r-.5,.18,3.48,-.76,-.65);
        panes(w,l+1.15,r-.6,.22,3.36,2,1,-.64,[.64,.6,.56]);
        w.box(wood,l+1.15,l+1.94,.22,3.36,-.64,-.5);
      } else {
        panes(w,l+.56,r,.18,3.86,3,1,-.76,[.64,.54,.4]);
        for (let j = 1; j < 3; j++) {
          const u = l + .56 + (step-.56)*j/3;
          w.panel(bronze,u-.05,u+.05,.18,3.86,-.73);
        }
      }
    }
  }

  function balustrade(w, l, r, base, offset) {
    w.panel(guard,l,r,base,base+1.02,offset);
    w.panel(rail,l,r,base+1.02,base+1.07,offset);
  }

  function frame(w, l, r, row, end, screen) {
    const count = Math.max(2, Math.round((r-l)/1.95));
    const unit = (r-l)/count;
    const cap = screen ? end-2 : end;
    panes(w,l,r,y(row),y(cap),count,cap-row,-.63,[1.68,1.33,.94]);
    for (let j = 0; j <= count; j++) {
      const u = l + .16 + j*(r-l-.32)/count;
      const half = j === 0 || j === count ? .16 : .105;
      w.box(stone,u-half,u+half,y(row)+.23,y(end),-.66,0);
    }
    for (let f = row; f < end; f++) {
      const base = y(f);
      w.box(stone,l,r,base,base+(f === row ? .36 : .23),-.72,.05);
      if (f >= cap) continue;
      // Narrow opening lights alternate between the fixed panes.
      for (let j = (f-row)%3; j < count; j += 3) {
        const u = l + (j+.45)*unit;
        w.panel(bronze,u-.045,u+.045,base+.24,y(f+1),-.57);
        w.panel(bronze,u,u+.55*unit,y(f+1)-.66,y(f+1)-.58,-.57);
      }
    }
    if (screen) w.box(stone,l,r,height-.22,height,-.68,.05);
  }

  // The vertical balcony slot changes sides. Each full-width setback story
  // sits behind the forward glass and carries the terrace of the next tier.
  const tiers = [
    // first row, end, Howard setback, south setback, bay, inland, slot
    [0, 4, .12, .15, .15, .25, .32],
    [5, 8, .35, .15, .35, 1.1, .32],
    [9, 12, .35, 3.9, .35, 1.1, .67],
    [13, 16, 1.9, 3.9, .65, 3.2, .67],
    [17, 20, 1.9, 7.6, 1.0, 4.6, .67],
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
        panes(w,l,r,y(row),y(top),2,top-row,-2.48,[.62,.68,.74]);
        for (const u of [l,r]) w.box(soffit,u-.035,u+.035,y(row),y(top),-2.5,-.5);
        for (let f = row; f < top; f++) {
          w.box(soffit,l,r,y(f),y(f)+.22,-2.5,-.52);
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
    const inner = rect(left+2.2, width-Math.max(right+2.2, next[3]+.6),
      front+2.55, depth-Math.max(rear+2.2, next[5]+.6));
    for (const w of faces(inner)) {
      if (screen) {
        w.panel(rail,0,w.length,y(top),height-1,0);
      } else {
        panes(w,0,w.length,y(top),y(top+1),Math.round(w.length/2),1,0,[.88,.86,.84]);
      }
    }
    if (screen) batch.floor(soffit,inner,height-1);
  }
  glass.finish(parent, 'Howard and Steuart Lane glazing');
}
