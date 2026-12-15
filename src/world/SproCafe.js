import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export const SPRO_ENTRY = { x0: -10.08, x1: -8.25 };
export const SPRO_REGISTER = { x: -9.85, z: 2.42 };

export function loadSproChair() {
  return new GLTFLoader().loadAsync('/assets/office/spro_chair.glb').then((model) => model.scene);
}

const finish = (color, roughness = 0.65, options = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, ...options });

// Tileable, real-scale chips for the polished floor and dark cork millwork.
function aggregate(base, chips, density, scale) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 256, 256);
  let seed = 9187;
  const noise = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < density; i++) {
    ctx.fillStyle = chips[Math.floor(noise() * chips.length)];
    const x = noise() * 256,
      y = noise() * 256,
      r = (0.25 + noise()) * scale;
    ctx.beginPath();
    ctx.moveTo(x - r, y);
    ctx.lineTo(x + r * 0.5, y - r * 0.7);
    ctx.lineTo(x + r, y + r * 0.1);
    ctx.lineTo(x, y + r);
    ctx.fill();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

function wordmark() {
  const c = document.createElement('canvas');
  c.width = 768;
  c.height = 200;
  const ctx = c.getContext('2d');
  ctx.fillStyle = ctx.strokeStyle = '#b8313b';
  ctx.font = '500 146px Helvetica Neue, Helvetica, sans-serif';
  for (const [letter, x] of [
    ['S', 48],
    ['P', 215],
    ['R', 373],
  ])
    ctx.fillText(letter, x, 151);
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.arc(621, 97, 79, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(621, 97, 96, -0.89, -0.61);
  ctx.stroke();
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({ map, alphaTest: 0.38 });
}

// The folds have independent normals. Each triangle catches the window light differently.
function folds(vertices, triangles) {
  const geom = new THREE.BufferGeometry();
  geom.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      triangles.flatMap((indices) => indices.flatMap((i) => vertices[i])),
      3,
    ),
  );
  geom.computeVertexNormals();
  return geom;
}

export class SproCafe {
  constructor(lobby, bounds, link, howardDoor, chair) {
    this.lobby = lobby;
    this.group = lobby.group;
    this.bounds = bounds;
    this.link = link;
    this.howardDoor = howardDoor;
    this.chair = chair;
    this.seating = [];
    this.white = finish('#f1eee7', 0.8, { side: THREE.DoubleSide });
    this.pale = finish('#dddcd5', 0.57, { side: THREE.DoubleSide });
    this.bronze = finish('#413c37', 0.35, { metalness: 0.38 });
    this.black = finish('#28282a');
    this.steel = finish('#b4b8b4', 0.27, { metalness: 0.45 });
    this.red = finish('#aa3038');
    this.light = new THREE.MeshBasicMaterial({ color: '#fff4d8' });
    this.cork = finish('#ffffff', 0.89, {
      map: aggregate('#665043', ['#796454', '#504339', '#897360', '#604d40'], 11800, 1.7),
    });
    this.logo = wordmark();
    this.glass = lobby.reflections.glass('spear', {
      color: '#e0e6e2',
      reflectivity: 0.4,
      transparent: true,
      opacity: 0.105,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
  }
  build() {
    this.room();
    this.storefront();
    this.bar();
    this.backBar();
    this.tables();
    this.placeChairs();
  }
  box(w, h, d, mat, x, y, z, cast = true) {
    return this.lobby._box(w, h, d, mat, x, y, z, { cast });
  }
  mesh(geometry, material, x = 0, y = 0, z = 0) {
    const m = new THREE.Mesh(geometry, material);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    this.group.add(m);
    return m;
  }
  panel(w, h, mat, x, y, z, angle = 0) {
    const m = this.mesh(new THREE.PlaneGeometry(w, h), mat, x, y, z);
    m.rotation.y = angle;
    return m;
  }
  cylinder(rTop, rBase, height, mat, x, bottom, z) {
    return this.mesh(new THREE.CylinderGeometry(rTop, rBase, height, 16), mat, x, bottom + height / 2, z);
  }
  block(x0, x1, z0, z1, top, name) {
    this.lobby.colliders.push({ minX: x0, maxX: x1, minZ: z0, maxZ: z1, top, name });
  }
  room() {
    const { minX, maxX, minZ, maxZ, h } = this.bounds;
    const width = maxX - minX,
      depth = maxZ - minZ,
      x = (minX + maxX) / 2,
      z = (minZ + maxZ) / 2;
    const floor = aggregate('#c5c2b7', ['#a49f94', '#e9e5d9', '#b0aba2', '#dedbd3'], 9100, 1.0);
    floor.repeat.set(width / 1.3, depth / 1.3);
    this.lobby._flat(width, depth, finish('#ffffff', 0.8, { map: floor }), x, z, 0.009);
    this.box(width, 0.06, depth, this.black, x, h - 0.05, z, false);
    this.box(width, h, 0.08, this.white, x, 0, minZ, false);
    const wall = (a, b, y, top) => this.box(0.08, top - y, b - a, this.white, maxX, y, (a + b) / 2, false);
    wall(minZ, this.link.z0, 0, h);
    wall(this.link.z1, maxZ, 0, h);
    // The lobby supplies the glass transom over this opening.
    // Exposed dark ceiling outside the sculptural soffit.
    for (let at = minZ + 1; at < maxZ; at += 2.1) {
      // The ribs disappear into the enclosed return above the counter.
      const end = at > 1 && at < 5.3 ? -9.77 : maxX;
      this.box(end-minX, .15, .12, this.black, (minX+end)/2, h-.24, at, false);
    }
    this.box(.14,.13,depth-.3,this.bronze,-12.7,h-.32,z,false);
    for (const [lo,hi] of [[minZ+.15,1.0],[5.3,maxZ-.15]]) {
      this.box(.14,.13,hi-lo,this.bronze,-7.25,h-.32,(lo+hi)/2,false);
    }
    for (const [lx, lz] of [
      [-10.4, 5.38],
      [-9.35, -4.2],
    ]) {
      const light = new THREE.PointLight('#fff6e8', 10, 13, 1.55);
      light.position.set(lx, 2.78, lz);
      this.group.add(light);
    }
  }
  storefront() {
    const { minX, maxX, minZ, maxZ, h } = this.bounds,
      front = maxZ,
      side = minX;
    const { x0, x1 } = SPRO_ENTRY,
      mid = (x0 + x1) / 2,
      d = this.howardDoor;
    const transom = 2.48;
    // Head and sill align through both façades, with open leaves at the two entries.
    const facade = (alongSpear, start, end, a, b, mullions) => {
      const point = (u) => (alongSpear ? [u, front] : [side, u]);
      const pane = (u, v, lo, hi) => {
        const [x, z] = point((u + v) / 2);
        this.panel(v - u, hi - lo, this.glass, x, (hi + lo) / 2, z, alongSpear ? 0 : -Math.PI / 2);
      };
      const beam = (u, v, lo, height, width) => {
        const [x, z] = point((u + v) / 2);
        this.box(alongSpear ? v - u : width, height, alongSpear ? width : v - u, this.bronze, x, lo, z, false);
      };
      pane(start, a, 0, h);
      pane(b, end, 0, h);
      pane(a, b, transom, h);
      for (const u of [start, a, b, ...mullions, end]) beam(u - 0.029, u + 0.029, 0, h, 0.1);
      beam(start, end, transom - 0.055, 0.15, 0.13);
      beam(start, a, 0.05, 0.06, 0.09);
      beam(b, end, 0.05, 0.06, 0.09);
      for (const [u, v] of [
        [start, a],
        [b, end],
      ])
        beam(u, v, 0.89, 0.055, 0.09);
      // A leaf folded back beside the jamb keeps the pedestrian path clear.
      const length = (b - a) / 2 - 0.04;
      for (const [hinge, dir] of [
        [a, 1],
        [b, -1],
      ]) {
        const [hx, hz] = point(hinge + dir * 0.015);
        const leaf = new THREE.Group();
        leaf.position.set(hx, 0, hz);
        leaf.rotation.y = alongSpear ? (Math.PI / 2) * dir : 0;
        const u = alongSpear ? dir : 1;
        const panel = new THREE.Mesh(new THREE.PlaneGeometry(length, transom - 0.08), this.glass);
        panel.position.set((u * length) / 2, transom / 2, 0);
        leaf.add(panel);
        const bar = (w, height, px, y, pz) =>
          this.lobby._box(w, height, 0.038, this.bronze, px, y, pz, { parent: leaf, cast: false });
        for (const y of [0.035, transom - 0.08]) bar(length, 0.046, (u * length) / 2, y, 0);
        bar(0.035, transom - 0.08, u * length, 0.035, 0);
        bar(0.028, 0.49, u * (length - 0.09), 0.86, 0.055);
        this.group.add(leaf);
      }
    };
    facade(true, minX, maxX, x0, x1, [-11.5, -7.23]);
    facade(false, minZ, maxZ, d.z0, d.z1, [-8.75, -2.35, 1.65, 4.75, 7.2]);
    this.panel(2.72, 0.74, this.logo, mid, 2.77, front + 0.09);
    this.lobby._flat(x1 - x0 - 0.05, 0.85, this.black, mid, front - 0.45, 0.014);
    // Two recessed circular lights in the brick reveal over the entry.
    for (const x of [mid - 1.6, mid + 1.6]) this.cylinder(0.075, 0.075, 0.025, this.light, x, h - 0.11, front + 0.22);
  }

  bar() {
    // The counter points toward Spear. The soffit follows its outline, then
    // flares up to the ceiling in a small number of broad triangular folds.
    const plan = [
      [-11.52, 2.68],
      [-8.72, 1.1],
      [-8.04, -2.15],
      [-8.01, -5.85],
      [-10.6, -5.85],
      [-11.1, -2.94],
    ];
    const corners = plan.length;
    const lower = plan.map(([x, z]) => [x + 0.14, 0.055, z - 0.08]);
    const upper = plan.map(([x, z]) => [x, 1.025, z]);
    const heights = [4.51, 3.98, 4.44, 4.38, 4.46, 4.12];
    const rim = plan.map(([x, z], i) => [x + (x < -10.5 ? -0.68 : 0.61), heights[i], z + (z > 0 ? 1.04 : -0.35)]);
    const underside = plan.map(([x, z]) => [x + (x < -10.5 ? -0.28 : 0.31), 2.9, z + (z > 0 ? 0.52 : -0.18)]);
    // The upper fold almost meets the right end of the lobby header in
    // IMG_0211; only a triangular patch of the open ceiling shows on the left.
    // The rim and lip positions are estimated from that transom sightline.
    rim[0]=[-9.72,4.40,5.16];
    rim[1]=[-6.48,4.53,1.61];
    underside[0]=[-11.45,3.16,4.71];
    const soffit = finish('#f2e5ce', .57, {side:THREE.DoubleSide, emissive:'#70655b', emissiveIntensity:.31});
    const shadedFold = finish('#e2d5c1', .63, {side:THREE.DoubleSide, emissive:'#68594d', emissiveIntensity:.29});
    const wrap = (bottom, top, openFront = false) => {
      const points = [...bottom, ...top];
      const faces = [];
      for (let i = 0; i < corners; i++) {
        if (openFront && i === 0) continue;
        const j = (i + 1) % corners;
        faces.push([i, j, j + corners], [i, j + corners, i + corners]);
      }
      const cap = THREE.ShapeUtils.triangulateShape(
        top.map((p) => new THREE.Vector2(p[0], p[2])),
        [],
      );
      faces.push(...cap.map((tri) => tri.map((i) => i + corners)), ...cap.map((tri) => [...tri].reverse()));
      return folds(points, faces);
    };
    this.mesh(wrap(lower, upper), this.white).castShadow = true;
    this.mesh(wrap(underside, rim, true), soffit).castShadow = true;
    const crease = (a, b, t, offset) => [
      a[0] + t * (b[0] - a[0]),
      a[1] + t * (b[1] - a[1]),
      a[2] + t * (b[2] - a[2]) + offset,
    ];
    const lip = crease(underside[0], underside[1], 0.38, -0.09);
    const ridge = crease(rim[0], rim[1], 0.68, 0.12);
    const foldLeft=crease(underside[0],rim[0],.59,.08);
    const foldRight=crease(underside[1],rim[1],.14,.04);
    const face=[underside[0],lip,underside[1],foldRight,rim[1],ridge,rim[0],foldLeft];
    this.mesh(folds(face,[[7,3,4],[7,4,5],[7,5,6]]),soffit).castShadow=true;
    this.mesh(folds(face,[[0,1,7],[1,3,7],[1,2,3]]),shadedFold).castShadow=true;
    // Fit narrow collider slices to the changing width of the counter.
    for (let z = -5.85; z < 2.68; z += 0.22) {
      const end = Math.min(z + 0.22, 2.68),
        mid = (z + end) / 2;
      const hits = [];
      plan.forEach(([x0, z0], i) => {
        const [x1, z1] = plan[(i + 1) % corners];
        if ((z0 <= mid && z1 > mid) || (z1 <= mid && z0 > mid)) hits.push(x0 + ((x1 - x0) * (mid - z0)) / (z1 - z0));
      });
      if (hits.length === 2) this.block(Math.min(...hits), Math.max(...hits), z, end, 1.025, 'service counter');
    }
    for (const z of [-3.35, -1.84, 0.23]) this.cylinder(0.075, 0.075, 0.018, this.light, -9.63, 2.883, z);
    // Individual espresso taps, drain grate, and cups on the point of the bar.
    this.box(0.52, 0.016, 0.88, this.steel, -10.61, 1.031, 0.55, false);
    for (let i = 0; i < 10; i++) this.box(0.43, 0.006, 0.015, this.black, -10.61, 1.049, 0.19 + i * 0.079, false);
    for (const z of [0.38, 0.72]) {
      this.cylinder(0.033, 0.046, 0.38, this.steel, -10.36, 1.035, z);
      this.box(0.2, 0.055, 0.062, this.steel, -10.43, 1.368, z);
      this.cylinder(0.023, 0.017, 0.074, this.black, -10.52, 1.302, z);
      this.cylinder(0.05, 0.037, 0.08, this.white, -10.52, 1.058, z);
    }
    const register = this.box(0.28, 0.23, 0.038, this.black, -9.5, 1.09, 1.29, false);
    register.rotation.x = -0.2;
    this.box(0.13, 0.09, 0.12, this.steel, -9.5, 1.025, 1.29, false);
    this.counterDisplay();
  }

  // Front counter seen through the lobby glass in IMG_0211. The products
  // and dimensions are estimated against the register and espresso taps.
  counterDisplay() {
    const x=-10.55,z=1.37,width=.88,depth=.36,base=1.027,top=1.55;
    const lip=finish('#474844',.39,{metalness:.24});
    const tray=finish('#d1ccc0',.50);
    this.box(depth,.042,width,lip,x,base,z,false);
    for(const end of [-1,1]){
      for(const side of [-1,1]){
        this.box(.013,top-base,.014,this.steel,x+side*(depth/2-.007),base,z+end*(width/2-.007),false);
      }
      this.panel(depth-.018,top-base-.045,this.glass,x,(base+top+.039)/2,z+end*width/2);
      this.box(depth,.018,.018,lip,x,top-.018,z+end*(width/2-.009),false);
    }
    this.panel(width-.02,top-base-.045,this.glass,x+depth/2,(base+top+.039)/2,z,Math.PI/2);
    for(const y of [base+.046,1.259,1.403,top-.013]){
      this.box(depth-.016,.009,width-.016,this.glass,x,y,z,false);
      this.box(.012,.016,width,lip,x+depth/2,y-.004,z,false);
    }
    // Colored drinks behind the low rail with a bright ring of aluminum on top.
    const cans=['#485a58','#aaa63c','#e0993c','#c46a44','#b6b5a4','#b34e44'].map(c=>finish(c,.35));
    for(let i=0;i<10;i++){
      const cz=z-.373+i*.082;
      this.cylinder(.030,.030,.094,cans[i%cans.length],x+.072,1.086,cz);
      this.cylinder(.028,.030,.008,this.steel,x+.072,1.180,cz);
    }
    // Keep clear strips of glass between the trays and the end posts.
    for(const [y,n] of [[1.269,3],[1.414,2]]){
      for(let i=0;i<n;i++){
        const cz=z-.25+i*.244;
        this.box(.17,.008,.182,tray,x,y,cz,false);
        const pastry=this.mesh(new THREE.SphereGeometry(1,12,7),this.cork,x,y+.033,cz);
        pastry.scale.set(.061,.033,.065);
      }
    }
    const paper=finish('#e0d6c4',.74);
    for(const [sx,sz,count] of [[x-.24,z+.47,6],[x-.33,z+.37,4]]){
      this.cylinder(.046,.035,.097,paper,sx,base,sz);
      for(let i=0;i<count;i++)this.cylinder(.048,.046,.012,this.white,sx,base+.093+.012*i,sz);
    }
    // The red packages stand upright to the right of the case in IMG_0211.
    const c=document.createElement('canvas');c.width=128;c.height=224;
    const pen=c.getContext('2d');
    pen.fillStyle='#43554a';pen.fillRect(0,0,128,224);
    pen.fillStyle='#a23c38';pen.fillRect(0,78,128,146);
    pen.fillStyle='#ece7d4';pen.font='600 21px Helvetica, sans-serif';
    pen.textAlign='center';pen.fillText('S P R O',64,126,108);
    pen.fillRect(23,158,82,28);
    pen.fillStyle='#a49e8f';pen.fillRect(30,166,52,2);pen.fillRect(30,174,38,2);
    const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
    const label=finish('#eee6d9',.8,{map}),paperSeam=finish('#bab29e',.77);
    for(const cz of [.23,.40,.57]){
      this.box(.083,.205,.146,paperSeam,-10.09,base,cz,false);
      this.panel(.145,.201,label,-10.047,base+.105,cz,Math.PI/2);
      this.box(.063,.035,.142,paper,-10.094,base+.205,cz,false);
      this.box(.018,.013,.152,paperSeam,-10.103,base+.239,cz,false);
    }
    const urnX=-10.91,urnZ=.04;
    this.cylinder(.10,.11,.045,this.black,urnX,base,urnZ);
    this.cylinder(.095,.090,.25,this.steel,urnX,base+.045,urnZ);
    this.cylinder(.090,.099,.037,this.black,urnX,base+.295,urnZ);
    this.box(.066,.026,.047,this.black,urnX+.099,base+.084,urnZ,false);
    for(let i=0;i<7;i++){
      this.cylinder(.047,.043,.016,this.red,urnX,base+.096+i*.015,urnZ+.173);
    }
    this.cylinder(.044,.030,.099,this.red,urnX,base,urnZ+.173);
  }
  backBar() {
    const { minZ, maxX } = this.bounds;
    const z = minZ + 0.36;
    this.box(5.1, 0.88, 0.65, this.white, -10.55, 0, z);
    this.box(5.16, 0.05, 0.69, this.pale, -10.55, 0.88, z);
    this.block(-13.13, -7.97, minZ, minZ + 0.71, 0.93, 'back counter');
    this.panel(2.45, 0.64, this.logo, -10.34, 2.33, minZ + 0.065);
    // Low grinders and the glass-fronted display keep the bar's silhouette clear.
    for (const x of [-12.61, -12.12]) {
      this.box(0.22, 0.37, 0.25, this.black, x, 0.93, z);
      this.cylinder(0.125, 0.078, 0.21, this.bronze, x, 1.3, z);
      this.cylinder(0.13, 0.13, 0.022, this.black, x, 1.51, z);
    }
    const cx = -9.0;
    for (const y of [0.94, 1.2, 1.46]) this.box(0.88, 0.025, 0.47, this.steel, cx, y, z, false);
    for (const dx of [-0.43, 0.43])
      for (const dz of [-0.225, 0.225]) this.box(0.019, 0.51, 0.019, this.bronze, cx + dx, 0.955, z + dz, false);
    this.panel(0.85, 0.47, this.glass, cx, 1.2, z + 0.227);
    for (const y of [0.99, 1.25])
      for (const dx of [-0.25, 0, 0.25]) {
        const roll = this.mesh(new THREE.SphereGeometry(0.075, 10, 6), this.cork, cx + dx, y, z + 0.06);
        roll.scale.set(1, 0.52, 0.77);
      }
    // Floating cork merchandise shelves on the return wall.
    for (const y of [1.16, 1.66, 2.16]) {
      this.box(0.38, 0.065, 2.85, this.cork, maxX - 0.22, y, -7.68);
      for (let k = 0; k < 4; k++) {
        const stock = this.box(
          0.1,
          0.18,
          0.12,
          k % 3 === 0 ? this.red : this.white,
          maxX - 0.21,
          y + 0.065,
          -8.73 + k * 0.34,
          false,
        );
        stock.rotation.z = 0.09;
      }
    }
    // The pass-through is set into the long white wall, with a stainless ledge.
    this.box(0.08, 1.0, 2.6, this.bronze, maxX - 0.055, 1.05, -2.8, false);
    this.box(0.31, 0.055, 2.7, this.steel, maxX - 0.16, 1.02, -2.8, false);
    this.box(0.09, 0.036, 2.63, this.light, maxX - 0.12, 2.03, -2.8, false);
    // Stacked saucers and paper cups at the pick-up end.
    for (let i = 0; i < 5; i++) {
      this.cylinder(0.097, 0.073, 0.012, this.white, -8.5, 1.027 + i * 0.015, -3.71);
      this.cylinder(0.057, 0.037, 0.11, this.pale, -8.55, 1.027 + i * 0.028, -4.06);
    }
    this.lobby._person(-7.68, -1.12, -Math.PI / 2, '#eee9dd');
  }

  tables() {
    // Front dining tables and the cork banquette along the wall beside the lobby link.
    const table = (x, z, width, depth) => {
      this.box(width, 0.048, depth, this.cork, x, 0.715, z);
      for (const offset of width > 1.05 ? [-width * 0.28, width * 0.28] : [0]) {
        this.cylinder(0.046, 0.056, 0.68, this.white, x + offset, 0.035, z);
        this.cylinder(0.21, 0.22, 0.035, this.white, x + offset, 0, z);
      }
      this.cylinder(0.046, 0.032, 0.085, this.white, x + 0.18, 0.763, z - 0.12);
      this.cylinder(0.04, 0.04, 0.003, this.cork, x + 0.18, 0.848, z - 0.12);
      this.block(x - width / 2, x + width / 2, z - depth / 2, z + depth / 2, 0.77, 'café table');
    };
    const chair = (x, z, yaw, stool = false) => {
      this.block(x - 0.21, x + 0.21, z - 0.22, z + 0.22, stool ? 1.08 : 0.8, 'café chair');
      this.seating.push({ x, z, yaw, stool, collider: this.lobby.colliders.at(-1) });
    };
    this.box(0.58, 0.43, 3.48, this.cork, -6.66, 0, 6.0);
    this.box(0.15, 0.52, 3.48, this.cork, -6.45, 0.43, 6.0);
    this.block(-6.95, -6.38, 4.26, 7.74, 0.95, 'cork banquette');
    for (const z of [4.98, 6.88]) {
      table(-7.3, z, 0.75, 0.77);
      chair(-8.06, z, Math.PI / 2);
    }
    for (const z of [4.63, 6.64]) {
      table(-12.51, z, 0.75, 0.67);
      chair(-12.57, z + 0.61, Math.PI);
      chair(-12.57, z - 0.61, 0);
    }
    this.box(0.34, 0.045, 3.55, this.cork, -11.33, 1.031, -1.88);
    for (const z of [-3.2, -2.21, -1.22, -0.3]) chair(-11.86, z, Math.PI / 2, true);
    this.block(-11.5, -11.16, -3.655, -0.105, 1.08, 'counter ledge');
  }

  placeChairs() {
    if (!this.chair) {
      // A missing optional prop should still leave the café usable.
      // No chair at all: no invisible one to bump into either.
      for (const p of this.seating) if (!this.lobby._prop('cafe_chair.glb', p.x, p.z, p.yaw, false)) this.lobby.colliders.splice(this.lobby.colliders.indexOf(p.collider), 1);
      return;
    }
    const matrix = new THREE.Object3D();
    this.chair.updateMatrixWorld(true);
    this.chair.traverse((part) => {
      if (!part.isMesh) return;
      const legs = part.name === 'frame';
      const seats = new THREE.InstancedMesh(part.geometry, part.material, this.seating.length);
      this.seating.forEach(({ x, z, yaw, stool }, i) => {
        const rise = stool ? 0.29 : 0;
        matrix.position.set(x, legs ? 0 : rise, z);
        matrix.rotation.set(0, yaw, 0);
        matrix.scale.set(1, legs ? 1 + rise / 0.449 : 1, 1);
        matrix.updateMatrix();
        seats.setMatrixAt(i, matrix.matrix.clone().multiply(part.matrixWorld));
      });
      seats.name = 'SPRO chair ' + part.name;
      seats.castShadow = seats.receiveShadow = true;
      seats.computeBoundingSphere();
      this.group.add(seats);
    });
  }
}
