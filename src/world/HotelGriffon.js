import * as THREE from 'three';

// Steuart elevation at 155. The parcel and roof height come from the street map.
// The entrance bay, projecting canopy, Perry's windows and ironwork follow
// the hotel's exterior photographs at https://www.hotelgriffon.com/gallery.
function lettering(parent, wall, text, u, y, depth, width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = Math.max(56, Math.round(512 * height / width));
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#e2cba0';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '600 ' + Math.floor(canvas.height * 0.81) + 'px Georgia, serif';
  ctx.fillText(text, canvas.width / 2, canvas.height / 2, canvas.width * 0.96);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(width, height),
    new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: 0.72 }));
  sign.position.fromArray(wall.point(u, y, depth));
  sign.rotation.y = -Math.atan2(wall.tz, wall.tx);
  parent.add(sign);
}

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
  if (last) return;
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

export function buildHotelGriffon(parent, batch, sides, ring, height, materials) {
  const { stone, trim, glass, clearGlass, frame, dark, joint } = materials;
  const stucco = new THREE.MeshStandardMaterial({ color: '#a59e98', roughness: .92, side: THREE.DoubleSide });
  const metal = new THREE.MeshStandardMaterial({ color: '#625e58', roughness: .56, side: THREE.DoubleSide });
  const black = new THREE.MeshStandardMaterial({ color: '#252627', roughness: .85, side: THREE.DoubleSide });
  const timber = new THREE.MeshStandardMaterial({ color: '#644735', roughness: .58, side: THREE.DoubleSide });
  const lining = new THREE.MeshStandardMaterial({ color: '#dec29e', emissive: '#4f3927', roughness: .9, side: THREE.DoubleSide });
  const entranceGlass = materials.storefrontGlass;
  const front = sides.reduce((best,w) => w.tx > best.tx ? w : best);
  const letteringGroup = new THREE.Group();
  for (const w of sides) {
    const L = w.length;
    if (Math.abs(w.tx) < .8) {
      w.panel(stucco,0,L,-.2,height);
      continue;
    }
    w.panel(stucco,0,L,4.15,height);
    const pitch = (height-4.6)/4;
    for (const y of [4.15,4.46,height-.52,height-.22]) w.box(stone,0,L,y,y+.11,0,.15);
    for (let row=0;row<4;row++) {
      const y = 4.63 + row*pitch;
      for (let i=0; i<5; i++) {
        const mid = (i+.5)*L/5, half = .64;
        w.box(trim,mid-half-.10,mid+half+.10,y+.20,y+.31,0,.16);
        w.panel(glass,mid-half,mid+half,y+.31,y+2.18,.025);
        w.panel(frame,mid-half,mid+half,y+1.34,y+1.39,.04);
        for(let j=0;j<10;j++){
          const pt=(k,outer)=>{const angle=Math.PI*k/10;return w.point(mid+(half+outer)*Math.cos(angle),y+2.18+(.19+outer)*Math.sin(angle),.044)};
          batch.triangle(glass,w.point(mid,y+2.18,.044),pt(j,0),pt(j+1,0));
          batch.quad(trim,pt(j,0),pt(j,.065),pt(j+1,.065),pt(j+1,0));
        }
      }
      if (w===front) fireEscape(w,L*.56,y+.18,pitch,metal,row===3);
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
      w.panel(glass,a+.42,b-.42,.18,2.42,-2.24);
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
      w.panel(entranceGlass,.52,L-.44,.17,3.18,-.59);
      w.panel(stucco,0,L,3.28,4.16,-.66);
    } else {
      w.panel(clearGlass,0,L,.13,4.15,-.64);
    }
    for (const [a,b] of [[0,.52],[L*.275,L*.328],[L*.582,L*.635],[L-.44,L]]) {
      w.box(stucco,a,b,-.17,4.15,-.66,.03);
    }
    for (const [a,b,n] of [[.52,L*.275,3],[L*.328,L*.582,2],[L*.635,L-.44,4]]) {
      w.box(dark,a,b,.02,.21,-.68,-.47);
      w.box(dark,a,b,2.57,2.67,-.68,-.47);
      w.box(dark,a,b,3.19,3.29,-.68,-.47);
      for(let i=0;i<=n;i++) {
        const u=a+(b-a)*i/n;
        w.box(dark,u-.033,u+.033,.16,3.23,-.66,-.44);
      }
    }
    if(w===front) {
      canopy(w,middle,black,metal);
      lettering(letteringGroup,w,'HOTEL GRIFFON',middle,3.16,2.06,2.12,.28);
      lettering(letteringGroup,w,'155',middle,2.94,2.065,.62,.20);
      const a=L*.635,b=L-.34;
      w.box(black,a,b,3.28,4.13,-.66,.16);
      lettering(letteringGroup,w,'PERRY’S',(a+b)/2,3.72,.17,(b-a)*.82,.53);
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
}
