import * as THREE from 'three';
import { clippedStandardCrown } from './EntrancePlanters.js';
import { buildSproRetail } from './SproRetail.js';
import { buildSproPickup } from './SproPickup.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export const SPRO_ENTRY = { x0: -10.08, x1: -8.25 };
export const SPRO_REGISTER = { x: -9.85, z: 2.42 };

export function loadSproChair() {
  return new GLTFLoader().loadAsync('/assets/office/spro_chair.glb').then((model) => model.scene);
}

const finish = (color, roughness = 0.65, options = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, ...options });

// Low baked pieces behind the case glass. The photographs resolve the crust
// and the shape on the tray, but not the individual products or their labels.
function bakedPiece(seed,oblong) {
  const geometry=new THREE.SphereGeometry(1,18,9);
  const pos=geometry.getAttribute('position');
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    const grain=.5+.5*Math.sin(9*x+11*z+seed)*Math.cos(7*z-4*y+seed);
    const ridge=.5+.5*Math.cos(15*(oblong ? z+.21*x : x-.33*z)+seed);
    const edge=.95+.06*grain;
    const sx=oblong ? Math.sign(x)*Math.pow(Math.abs(x),.61) : x;
    const sz=oblong ? Math.sign(z)*Math.pow(Math.abs(z),.66) : z;
    pos.setXYZ(i,edge*sx,Math.max(-.36,y*(.78+.16*ridge+.13*grain)),edge*sz);
  }
  geometry.computeVertexNormals();
  return geometry;
}

// Four folded corners, an inset side gusset and a pinched top. The broad
// printed face points towards the lobby. Width and depth are estimated.
function coffeePouch(tilt) {
  const positions=[], uvs=[];
  const rings=[
    [0,.067,.035,.014], [.021,.073,.044,.021], [.159,.072,.040,.013],
    [.201,.068,.022,.006], [.227,.070,.003,.002], [.235,.070,.003,.002],
  ].map(([y,half,depth,inset])=>{
    const ring=[[depth,-half],[depth+.003,0],[depth,half],[inset,half-.006],
      [-depth,half],[-depth,-half],[inset,-half+.006]];
    return ring.map(([x,z])=>[x,y+(y/.235)**3*z*tilt,z]);
  });
  for(let i=0;i<rings.length-1;i++)for(let j=0;j<7;j++){
    const k=(j+1)%7;
    // On the gussets sample the unprinted margin on the same bag.
    const [u0,u1]=j===0?[1,.5]:j===1?[.5,0]:[.014,.075];
    const v0=rings[i][1][1]/.235,v1=rings[i+1][1][1]/.235;
    for(const [pos,u,v] of [[rings[i][j],u0,v0],[rings[i+1][j],u0,v1],[rings[i][k],u1,v0],
      [rings[i][k],u1,v0],[rings[i+1][j],u0,v1],[rings[i+1][k],u1,v1]]){
      positions.push(...pos);uvs.push(u,v);
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
  geo.computeVertexNormals();return geo;
}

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

// Face outlines from the architect's Spear storefront view. The sign stands
// proud of the transom, with red faces, pale illuminated returns and a raised dot.
function storefrontLetters(cafe,mid,front){
  const s=new THREE.Shape();
  s.moveTo(47,36);s.bezierCurveTo(46,46,40,50,29,50);s.lineTo(17,50);
  s.bezierCurveTo(6,50,0,45,0,36);s.bezierCurveTo(0,27,6,23,17,22);
  s.lineTo(32,20);s.bezierCurveTo(40,19,41,16,40,12);
  s.bezierCurveTo(39,8,36,7,30,7);s.lineTo(18,7);
  s.bezierCurveTo(11,7,8,10,8,14);s.lineTo(0,14);
  s.bezierCurveTo(1,4,7,0,18,0);s.lineTo(31,0);
  s.bezierCurveTo(42,0,48,5,48,14);s.bezierCurveTo(48,23,43,27,32,28);
  s.lineTo(17,30);s.bezierCurveTo(10,31,8,32,8,36);
  s.bezierCurveTo(8,40,12,43,18,43);s.lineTo(29,43);
  s.bezierCurveTo(35,43,39,40,39,36);s.closePath();
  const bowl=leg=>{
    const shape=new THREE.Shape();shape.moveTo(0,0);shape.lineTo(8,0);shape.lineTo(8,16);
    shape.lineTo(leg ? 27 : 30,16);
    if(leg){shape.lineTo(40,0);shape.lineTo(50,0);shape.lineTo(36,17);}
    shape.bezierCurveTo(52,19,51,50,32,50);shape.lineTo(0,50);shape.closePath();
    const counter=new THREE.Path();counter.moveTo(8,24);counter.lineTo(31,24);
    counter.bezierCurveTo(42,24,43,42,31,42);counter.lineTo(8,42);counter.closePath();
    shape.holes.push(counter);return shape;
  };
  const ring=new THREE.Shape(),hole=new THREE.Path(),dot=new THREE.Shape();
  ring.absarc(0,0,37,0,Math.PI*2,false);hole.absarc(0,0,29,0,Math.PI*2,true);
  ring.holes.push(hole);dot.absellipse(0,0,4.8,3.2,0,Math.PI*2,false,-.8);
  const red=finish('#b53c3d',.42,{emissive:'#922d34',emissiveIntensity:.55});
  const edge=finish('#ded4c3',.41,{emissive:'#ffe8d3',emissiveIntensity:.59});
  const unit=.0081;
  for(const [letter,x,y] of [[s,-136,0],[bowl(false),-73,0],[bowl(true),-9,0],
    [ring,98,23],[dot,129,55]]){
    const returns=new THREE.ExtrudeGeometry(letter,{depth:2.8,bevelEnabled:true,
      bevelSize:.96,bevelThickness:.60,bevelSegments:2,curveSegments:10});
    const face=new THREE.ShapeGeometry(letter,14);
    for(const [geometry,mat,depth] of [[returns,edge,0],[face,red,3.43]]){
      geometry.scale(unit,unit,unit);
      cafe.mesh(geometry,mat,mid+x*unit,2.52+y*unit,front+.108+depth*unit);
    }
  }
  for(const dx of [-.91,-.38,.15,.77]){
    cafe.box(.021,.087,.068,cafe.bronze,mid+dx,2.57,front+.076,false);
  }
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
    this.entranceCeiling();
    this.storefront();
    this.bar();
    this.backBar();
    this.tables();
    this.placeChairs();
  }
  box(w, h, d, mat, x, y, z, cast = true) {
    const mesh=this.lobby._box(w,h,d,mat,x,y,z,{cast});
    if(mat===this.cork) this.fitCorkGrain(mesh.geometry);
    return mesh;
  }
  fitCorkGrain(geometry) {
    // Project by face in metres. A long wall panel, tabletop and exposed
    // shelf edge should all show the same size of compressed cork chip.
    const {normal,position,uv}=geometry.attributes;
    for(let i=0;i<uv.count;i++) {
      const u=Math.abs(normal.getX(i))>.5 ? position.getZ(i) : position.getX(i);
      const v=Math.abs(normal.getY(i))>.5 ? position.getZ(i) : position.getY(i);
      uv.setXY(i,u*2.4,v*2.4);
    }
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
      [-9.35, -6.2],
    ]) {
      const light = new THREE.PointLight('#fff6e8', 10, 13, 1.55);
      light.position.set(lx, 2.78, lz);
      this.group.add(light);
    }
  }
  // The Spear elevation and interior hero view show a rectangular duct with
  // an offset, three slim pipes and a braced support in front of the white hood.
  // Approximate their sections and stop at the enclosed return.
  entranceCeiling(){
    const duct=finish('#68655f',.66,{metalness:.20});
    const joint=finish('#817f78',.54,{metalness:.28});
    const frame=finish('#514e49',.68),pipe=finish('#76736a',.49,{metalness:.32});
    const run=(from,to,r,mat)=>{
      const a=new THREE.Vector3(...from),b=new THREE.Vector3(...to);
      const delta=b.clone().sub(a),mid=a.clone().lerp(b,.5);
      const geometry=new THREE.CylinderGeometry(r,r,delta.length(),8);
      const mesh=this.mesh(geometry,mat,mid.x,mid.y,mid.z);
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());
    };
    const z0=5.36,z1=8.58,cy=4.035,dx=-8.62;
    this.box(.50,.24,z1-z0,duct,dx,cy,(z0+z1)/2,false);
    this.box(.76,.24,.41,duct,dx+.63,cy,z0+.205,false);
    for(const z of [z0+.02,6.39,7.47,z1-.02])
      this.box(.515,.25,.022,joint,dx,cy-.005,z,false);
    for(const z of [5.76,7.76]){
      this.box(.64,.031,.053,frame,dx,cy-.037,z,false);
      for(const side of [-1,1])run([dx+side*.292,cy-.035,z],[dx+side*.292,4.56,z],.008,frame);
    }
    for(let i=0;i<3;i++){
      const x=dx-.35-i*.071, r=i===0 ? .018 : .012;
      const y=4.12+i*.026;
      run([x,y,8.65],[x,y,5.35],r,pipe);
      for(const z of [6.67,7.94])run([x,y,z-.015],[x,y,z+.015],r+.004,joint);
    }
    // Looking through the lobby transom, a second short bay is exposed
    // above the sloping hood. Only its outer frame shows above the fold.
    // Depth and hanger spacing are estimated from that narrow sightline.
    const rail=finish('#4f4d49',.65,{metalness:.20});
    const hanger=finish('#66635e',.58,{metalness:.25});
    for(const x of [-8.46,-7.57]){
      this.box(.037,.030,1.78,rail,x,4.477,4.43,false);
      this.box(.061,.008,1.78,rail,x,4.470,4.43,false);
      for(const z of [3.74,4.85])run([x,4.48,z],[x,4.55,z],.007,hanger);
    }
    for(const z of [3.54,4.28,5.07]){
      this.box(.94,.021,.029,rail,-8.015,4.456,z,false);
    }
    run([-8.45,4.472,4.97],[-7.58,4.54,4.36],.009,hanger);
    const left=-11.72,right=-10.15;
    for(const z of [5.72,7.91]){
      this.box(right-left,.042,.046,frame,(left+right)/2,4.12,z,false);
      run([left,4.12,z],[left,4.55,z],.013,frame);
      run([right,4.12,z],[right,4.55,z],.013,frame);
      run([left,4.12,z],[left+.38,4.54,z],.019,frame);
      run([right-.38,4.54,z],[right,4.12,z],.014,frame);
    }
  }

  storefront() {
    const { minX, maxX, minZ, maxZ, h } = this.bounds,
      front = maxZ,
      side = minX;
    const { x0, x1 } = SPRO_ENTRY,
      mid = (x0 + x1) / 2,
      d = this.howardDoor;
    // The corner pier fills the first 1.70 m of the interior width on Spear.
    // Locate fixtures from the visible brick arrises rather than the room box.
    const revealLeft=minX+1.70, bayWidth=maxX-revealLeft;
    const posts=[revealLeft+.21*bayWidth,revealLeft+.80*bayWidth];
    const displayStart=.45, displayEnd=6.65, displayMid=(displayStart+displayEnd)/2;
    const transom = 2.48;
    const header=finish('#62594f',.42,{metalness:.29,emissive:'#24201a'});
    // Pick up the Howard plane trees outside. Keep the street visible
    // from inside and leave the open door leaves on the clear finish.
    const howardGlass = this.lobby.howardProbe.apply(new THREE.MeshStandardMaterial({
      color:'#201d1c', transparent:true, opacity:.54, side:THREE.DoubleSide,
      depthWrite:false, forceSinglePass:true,
    }), {strength:.79,normalWeight:.57,blur:.54,backOpacity:.16});
    // Head and sill align through both façades, with open leaves at the two entries.
    const facade = (alongSpear, start, end, a, b, mullions) => {
      const point = (u) => (alongSpear ? [u, front] : [side, u]);
      const pane = (u, v, lo, hi) => {
        const [x, z] = point((u + v) / 2);
        this.panel(v - u, hi - lo, alongSpear ? this.glass : howardGlass, x, (hi + lo) / 2, z, alongSpear ? 0 : -Math.PI / 2);
      };
      const beam = (u, v, lo, height, width, material=this.bronze) => {
        const [x, z] = point((u + v) / 2);
        this.box(alongSpear ? v - u : width, height, alongSpear ? width : v - u, material, x, lo, z, false);
      };
      pane(start, a, 0, h);
      pane(b, end, 0, h);
      pane(a, b, transom, h);
      for(const u of [start,...mullions,end])beam(u-.029,u+.029,0,h,.10);
      // On Spear the two door jambs stop at the transom. The upper pane spans
      // the lettering, with only a fine vertical glass joint behind the R.
      for(const u of [a,b])beam(u-.023,u+.023,0,alongSpear ? transom : h,.092);
      if(alongSpear){
        beam(mid-.004,mid+.004,transom+.16,h-transom-.16,.014);
        beam(start,end,transom-.095,.26,.14,header);
      }else beam(start,end,transom-.055,.15,.13);
      beam(start, a, 0.05, 0.06, 0.09);
      beam(b, end, 0.05, 0.06, 0.09);
      for (const [u, v] of [
        [start, a],
        [b, end],
      ]) {
        if(!alongSpear && u===b){
          beam(u,displayStart,.89,.055,.09);
          beam(displayEnd,v,.89,.055,.09);
        }else beam(u,v,.89,.055,.09);
      }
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
    facade(true, minX, maxX, x0, x1, posts);
    facade(false, minZ, maxZ, d.z0, d.z1, [-8.75, -2.35, 1.65, 4.75, 7.2]);
    storefrontLetters(this,mid,front);
    // Fit the landing to the brick reveal. Sett size, apron depth and the
    // recessed strip at the sill are estimates from the architect's front view.
    const surface=(url,width,depth,tileW,tileD,x,z,y,roughness,bump)=>{
      const map=new THREE.TextureLoader().load(url);
      map.colorSpace=THREE.SRGBColorSpace;map.wrapS=map.wrapT=THREE.RepeatWrapping;
      map.repeat.set(width/tileW,depth/tileD);map.anisotropy=8;
      return this.lobby._flat(width,depth,finish('#ffffff',roughness,{map,bumpMap:map,bumpScale:bump}),x,z,y);
    };
    surface(new URL('./textures/spro-entrance-setts.webp',import.meta.url).href,
      bayWidth,1.30,1.30,.59,(revealLeft+maxX)/2,front+.65,.004,.89,.0015);
    surface(new URL('./textures/spro-door-mat.webp',import.meta.url).href,
      x1-x0-.045,.85,.153,.153,mid,front-.45,.014,.91,.0007);
    this.box(x1-x0-.012,.010,.059,this.steel,mid,.004,front-.014,false);
    // Between the Howard brick piers the photograph shows an uninterrupted
    // display window and a shallow paved apron. Depth is estimated at 1.05 m.
    const apron=surface(new URL('./textures/spro-entrance-setts.webp',import.meta.url).href,
      displayEnd-displayStart,1.05,1.30,.59,side-.525,displayMid,.004,.89,.0015);
    apron.rotateZ(Math.PI/2);
    this.displayPlanter(side-.47,displayStart+.48);
    // Both external views show two lamps recessed between the brick reveals.
    const lining=finish('#c2bbae',.59,{metalness:.16,emissive:'#655e55',emissiveIntensity:.37});
    const bezel=finish('#afa697',.36,{metalness:.53,side:THREE.DoubleSide});
    const profile=[[.122,.006],[.122,-.003],[.109,-.006],[.096,-.003],[.079,.018]]
      .map(([radius,y])=>new THREE.Vector2(radius,y));
    const rim=new THREE.LatheGeometry(profile,24);
    const diffuser=new THREE.CylinderGeometry(.078,.078,.004,20);
    const soffit=(x,z,yaw,width,depth,lights)=>{
      const group=new THREE.Group();
      group.position.set(x,h-.113,z);
      group.rotation.y=yaw;
      this.group.add(group);
      const plate=new THREE.Shape();
      plate.moveTo(.012,0);plate.lineTo(width-.012,0);
      plate.lineTo(width-.012,depth);plate.lineTo(.012,depth);plate.closePath();
      for(const pos of lights){
        const opening=new THREE.Path();opening.absarc(pos,depth*.48,.116,0,2*Math.PI,true);
        plate.holes.push(opening);
        for(const [geometry,material,height] of [[rim,bezel,0],[diffuser,this.light,.018]]){
          const lamp=new THREE.Mesh(geometry,material);
          lamp.position.set(pos,height,depth*.48);
          group.add(lamp);
        }
      }
      group.add(new THREE.Mesh(new THREE.ShapeGeometry(plate,16).rotateX(Math.PI/2),lining));
      this.lobby._box(width,.032,.025,header,width/2,0,depth,{parent:group,cast:false});
    };
    soffit(revealLeft,front,0,bayWidth,.65,posts.map(x=>x-revealLeft));
    const displayWidth=displayEnd-displayStart;
    soffit(side,displayStart,-Math.PI/2,displayWidth,.66,[.19*displayWidth,.81*displayWidth]);
  }

  // Polished, round-shouldered pot beside the Howard display. Dimensions
  // and the branching beneath the clipped crown are estimated from the bay.
  displayPlanter(x,z){
    const glaze=finish('#504944',.26,{metalness:.36,envMap:this.lobby.reflections.environment('spear')});
    const profile=[[.23,.007],[.28,.024],[.34,.13],[.40,.34],[.41,.47],
      [.405,.55],[.38,.64],[.34,.70],[.32,.71],[.30,.70],[.30,.65]];
    this.mesh(new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r,y)),32),glaze,x,0,z);
    this.cylinder(.302,.302,.01,finish('#39342d'),x,.65,z);
    const stem=this.cylinder(.043,.057,.34,finish('#61513e',.85),x,.65,z);
    stem.rotation.x=.07;
    const crown=clippedStandardCrown();
    crown.position.set(x,.85,z+.011);
    crown.scale.set(1.15,.80,1.16);
    this.group.add(crown);
    this.block(x-.36,x+.36,z-.36,z+.36,.69,'Howard display planter');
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
    // IMG_0211 places the display nearly between the lobby door pulls.
    // The front of the counter reaches farther towards Spear than the canopy.
    const counterPlan=plan.map(p=>[...p]);
    counterPlan[0]=[-11.30,3.48];
    const lower = counterPlan.map(([x, z]) => [x + 0.14, 0.055, z - 0.08]);
    const upper = counterPlan.map(([x, z]) => [x, 1.025, z]);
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
    this.mesh(wrap(lower, upper, true), this.white).castShadow = true;
    this.chilledDisplay(lower,upper);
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
    for (let z = -5.85; z < counterPlan[0][1]; z += 0.22) {
      const end = Math.min(z + 0.22, counterPlan[0][1]),
        mid = (z + end) / 2;
      const hits = [];
      counterPlan.forEach(([x0, z0], i) => {
        const [x1, z1] = counterPlan[(i + 1) % corners];
        if ((z0 <= mid && z1 > mid) || (z1 <= mid && z0 > mid)) hits.push(x0 + ((x1 - x0) * (mid - z0)) / (z1 - z0));
      });
      if (hits.length === 2) this.block(Math.min(...hits), Math.max(...hits), z, end, 1.025, 'service counter');
    }
    // Slim recessed diffuser along the level edge visible in the architect's bar view.
    for (let i=1;i<3;i++) {
      const [ax,ay,az]=underside[i], [bx,,bz]=underside[i+1];
      const length=Math.hypot(bx-ax,bz-az), yaw=Math.atan2(bx-ax,bz-az);
      for(const [mat,width,y] of [[this.bronze,.036,ay-.015],[this.light,.017,ay-.018]]) {
        const strip=this.box(width,.003,length,mat,(ax+bx)/2-.12,y,(az+bz)/2,false);
        strip.rotation.y=yaw;
      }
    }
    // Individual espresso taps, drain grate, and cups on the point of the bar.
    this.box(0.52, 0.016, 0.88, this.steel, -10.61, 1.031, 0.55, false);
    for (let i = 0; i < 10; i++) this.box(0.43, 0.006, 0.015, this.black, -10.61, 1.049, 0.19 + i * 0.079, false);
    for (const z of [0.38, 0.72]) {
      this.cylinder(0.033, 0.046, 0.38, this.steel, -10.36, 1.035, z);
      this.box(0.2, 0.055, 0.062, this.steel, -10.43, 1.368, z);
      this.cylinder(0.023, 0.017, 0.074, this.black, -10.52, 1.302, z);
      this.cylinder(0.05, 0.037, 0.08, this.white, -10.52, 1.058, z);
    }
    this.registerTerminal(-9.5,1.025,1.29);
    this.counterDisplay(upper[0],upper[1]);
  }

  // The charcoal customer-facing back and raked profile can be seen through
  // the pastry case. The concealed pivot and footprint are estimated.
  registerTerminal(x,y,z){
    const stand=new THREE.Group();
    stand.position.set(x,y,z);stand.rotation.y=.94;this.group.add(stand);
    const graphite=finish('#353537',.39,{metalness:.24});
    const rear=finish('#343539',.42,{metalness:.19,
      envMap:this.lobby.reflections.environment('spear'),envMapIntensity:.40});
    const fit=(geometry,mat,px,py,pz)=>{
      const part=new THREE.Mesh(geometry,mat);part.position.set(px,py,pz);
      part.receiveShadow=true;stand.add(part);return part;
    };
    fit(new RoundedBoxGeometry(.189,.016,.159,2,.006),graphite,0,.008,0);
    const neck=fit(new RoundedBoxGeometry(.082,.148,.024,2,.008),graphite,0,.079,-.019);
    neck.rotation.x=-.28;
    const pivot=fit(new THREE.CylinderGeometry(.019,.019,.118,12),this.black,0,.147,-.036);
    pivot.rotation.z=Math.PI/2;
    const display=fit(new RoundedBoxGeometry(.283,.205,.026,3,.009),rear,0,.201,-.011);
    display.rotation.x=.205;
    // Recess the dark screen within the staff-side bezel.
    const face=new THREE.Mesh(new RoundedBoxGeometry(.263,.184,.003,2,.003),
      finish('#171c21',.23,{metalness:.25}));
    face.position.z=-.013;display.add(face);
  }

  // Matt's corridor photo shows a black, internally lit drinks shelf set
  // into the white counter directly below the glass pastry case.
  chilledDisplay(lower,upper) {
    const [a,b]=upper, length=Math.hypot(b[0]-a[0],b[2]-a[2]);
    const nx=(a[2]-b[2])/length, nz=(b[0]-a[0])/length;
    const lo=.12,hi=.53,sill=.60,head=.96,depth=.21;
    const point=(u,y,inset=0)=>{
      const level=(y-lower[0][1])/(a[1]-lower[0][1]);
      const x=THREE.MathUtils.lerp(lower[0][0],a[0],level);
      const z=THREE.MathUtils.lerp(lower[0][2],a[2],level);
      return [x+(b[0]-a[0])*u-inset*nx,y,z+(b[2]-a[2])*u-inset*nz];
    };
    const quad=(mat,a,b,c,d)=>this.mesh(folds([a,b,c,d],[[0,1,2],[0,2,3]]),mat);
    const face=(mat,u,v,y,h,inset=0)=>quad(mat,point(u,y,inset),point(v,y,inset),point(v,h,inset),point(u,h,inset));
    const base=lower[0][1], top=a[1];
    face(this.white,0,lo,base,top);
    face(this.white,hi,1,base,top);
    face(this.white,lo,hi,base,sill);
    face(this.white,lo,hi,head,top);
    const liner=finish('#292d2c',.50,{side:THREE.DoubleSide});
    face(liner,lo,hi,sill,head,depth);
    for(const u of [lo,hi]) quad(liner,point(u,sill),point(u,sill,depth),point(u,head,depth),point(u,head));
    for(const y of [sill,head]) quad(liner,point(lo,y),point(hi,y),point(hi,y,depth),point(lo,y,depth));
    face(liner,lo,hi,sill,sill+.028);
    face(liner,lo,hi,head-.025,head);
    face(this.light,lo+.012,hi-.012,head-.040,head-.027,.026);
    const colors=['#3d6b62','#789677','#aaa355','#d08136','#b36848'].map(color=>finish(color,.39));
    for(let i=0;i<10;i++){
      const [x,,z]=point(lo+.024+i*.026,sill,.102);
      this.cylinder(.037,.037,.139,colors[Math.floor(i/2)],x,sill+.009,z);
      this.cylinder(.034,.037,.006,this.steel,x,sill+.148,z);
      this.cylinder(.034,.035,.005,this.steel,x,sill+.007,z);
      const tab=this.cylinder(.008,.008,.0017,liner,x+.005,sill+.154,z);
      tab.scale.z=.62;
      // Sparse pale marks break up the can sleeves at the shelf edge.
      const mark=new THREE.CylinderGeometry(.0374,.0374,.032,4,1,true,1.18+(i%3)*.10,.65);
      this.mesh(mark,this.pale,x,sill+.087,z);
    }
    for(const u of [hi-.085,hi-.040]){
      const [x,,z]=point(u,sill,.094);
      this.cylinder(.051,.040,.075,this.cork,x,sill+.009,z);
      this.cylinder(.053,.050,.025,this.pale,x,sill+.084,z);
      this.cylinder(.055,.054,.006,this.white,x,sill+.109,z);
      this.cylinder(.048,.052,.006,this.pale,x,sill+.115,z);
    }
  }

  // Front counter seen through the lobby glass in IMG_0211. The products
  // and dimensions are estimated against the register and espresso taps.
  counterDisplay(frontStart,frontEnd) {
    const x=-11.04,z=2.63,width=.88,depth=.36,base=1.027,top=1.55;
    const lip=finish('#474844',.39,{metalness:.24});
    const tray=finish('#afa69a',.48), paper=finish('#e0d6c4',.74);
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
    const baked=finish('#ffffff',.84,{map:aggregate('#c39a70',['#956742','#ddbd93','#b2845d'],2300,3.2)});
    // Two separated low pieces and a pale tent card on the upper shelf.
    // The middle tier is mostly clear in Matt's December corridor view.
    for(const [i,cz] of [z+.20,z-.10].entries()){
      const y=1.408;
      this.box(.152,.005,.174,tray,x,y,cz,false);
      this.box(.143,.0015,.162,paper,x,y+.005,cz,false);
      const pastry=this.mesh(bakedPiece(i+2,i===0),baked,x,y+.015,cz);
      pastry.scale.set(.046,.022,i===0 ? .071 : .048);
    }
    const tent=this.box(.0015,.038,.055,paper,x-.044,1.409,z+.071,false);
    tent.rotation.z=-.21;
    const redSleeve=finish('#ab594e',.74);
    for(let i=0;i<2;i++){
      const packet=this.box(.057,.009,.084,redSleeve,x-.035,1.264+.010*i,z-.32,false);
      packet.rotation.y=.10-.22*i;
    }
    // Shallow brushed trays remain visible through the lower glass. The
    // folded rim catches a narrow highlight against the dark shelf edge.
    for(const cz of [z+.22,z-.15]){
      this.box(.19,.008,.262,tray,x,base+.051,cz,false);
      for(const end of [-1,1])
        this.box(.19,.012,.004,tray,x,base+.059,cz+end*.129,false);
      for(const side of [-1,1])
        this.box(.004,.012,.258,tray,x+side*.093,base+.059,cz,false);
    }
    for(const [sx,sz,count] of [[x-.09,z-.49,6],[x-.07,z-.59,4]]){
      this.cylinder(.046,.035,.097,paper,sx,base,sz);
      for(let i=0;i<count;i++)this.cylinder(.048,.046,.012,this.white,sx,base+.093+.012*i,sz);
    }
    // Milk jug and pump bottles gathered at the point to the left of the case.
    // Fit their heights to the lowest glass shelf in the corridor photograph.
    const jugX=-11.23,jugZ=3.30;
    const jug=this.cylinder(.055,.064,.126,this.white,jugX,base,jugZ);
    jug.scale.z=.76;
    const shoulder=this.cylinder(.025,.055,.040,this.white,jugX,base+.126,jugZ);
    shoulder.scale.z=.76;
    this.cylinder(.025,.025,.011,this.pale,jugX,base+.166,jugZ);
    const handle=new THREE.TorusGeometry(.026,.006,6,16);
    const grip=this.mesh(handle,this.white,jugX,base+.128,jugZ-.045);
    grip.rotation.y=Math.PI/2;grip.scale.y=1.22;
    const amber=finish('#744936',.30), cream=finish('#b4a986',.46);
    const bottles=[[-11.25,3.17],[-11.16,3.18],[-11.23,3.078],[-11.14,3.105]];
    for(const [i,[bx,bz]] of bottles.entries()){
      const bottle=i%2 ? amber : cream;
      const neck=base+.183;
      this.cylinder(.031,.032,.154,bottle,bx,base,bz);
      this.cylinder(.016,.031,.029,bottle,bx,base+.154,bz);
      this.cylinder(.018,.018,.019,this.white,bx,neck,bz);
      this.cylinder(.006,.007,.029,this.steel,bx,neck+.019,bz);
      this.box(.042,.009,.014,this.white,bx+.010,neck+.046,bz,false);
      this.cylinder(.032,.032,.069,paper,bx,base+.044,bz);
    }
    // The red packages stand upright to the right of the case in IMG_0211.
    const c=document.createElement('canvas');c.width=128;c.height=224;
    const pen=c.getContext('2d');
    pen.fillStyle='#43554a';pen.fillRect(0,0,128,224);
    pen.fillStyle='#a23c38';pen.fillRect(0,78,128,146);
    pen.fillStyle='#ece7d4';pen.font='700 27px Helvetica, sans-serif';
    pen.textAlign='center';pen.fillText('spro',64,122,93);
    pen.fillRect(23,158,82,28);
    pen.fillStyle='#a49e8f';pen.fillRect(30,166,52,2);pen.fillRect(30,174,38,2);
    const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
    const label=finish('#eee6d9',.73,{map,side:THREE.DoubleSide});
    // IMG_0211: the bag bottoms sit below the main worktop on a shallow
    // stepped shelf next to the chilled display. Fit it to the sloped face.
    const dx=frontEnd[0]-frontStart[0],dz=frontEnd[2]-frontStart[2];
    const length=Math.hypot(dx,dz),nx=-dz/length,nz=dx/length;
    const yaw=-Math.atan2(nz,nx),shelfY=.824;
    const at=(t,out)=>[frontStart[0]+t*dx+nx*out,frontStart[2]+t*dz+nz*out];
    const [sx,sz]=at(.784,.067);
    for(const [y,h,w,d,offset] of [[shelfY-.103,.052,.639,.143,-.011],[shelfY-.050,.050,.663,.165,0]]){
      const shelf=this.box(d,h,w,paper,sx+nx*offset,y,sz+nz*offset,false);
      shelf.rotation.y=yaw;
    }
    for(const [i,t] of [.729,.784,.839].entries()){
      const [bx,bz]=at(t,.086);
      const pack=this.mesh(coffeePouch([.078,-.055,.045][i]),label,bx,shelfY,bz);
      pack.rotation.y=yaw+[-.04,.065,-.07][i];
      pack.scale.y=1.10;
    }
    // Short sections follow the diagonal edge without blocking the aisle
    // between the register and the glass doors.
    for(let j=0;j<5;j++){
      const t=.784+((j+.5)/5-.5)*.663/length;
      const [bx,bz]=at(t,.083);
      this.block(bx-.087,bx+.087,bz-.087,bz+.087,shelfY,'coffee display ledge');
    }
    this.airpotAndCups(-10.72,base,1.28);
  }

  // The corridor photograph resolves a black lower shroud, brushed upper
  // sleeve and raised grips. The roughly 44 cm height is estimated from the case.
  airpotAndCups(x,base,z){
    const polymer=finish('#242324',.39),lid=finish('#313031',.31);
    const sleeve=finish('#c0bbb1',.255,{metalness:.74,
      envMap:this.lobby.reflections.environment('spear'),envMapIntensity:.7});
    const shell=(mat,profile,cx=x,cz=z)=>{
      return this.mesh(new THREE.LatheGeometry(profile.map(([y,r])=>new THREE.Vector2(r,y)),36),mat,cx,base,cz);
    };
    shell(polymer,[[0,.059],[.012,.064],[.03,.069],[.063,.071],[.095,.080],
      [.176,.086],[.206,.087],[.211,.083]]);
    shell(sleeve,[[.204,.083],[.208,.088],[.214,.089],[.372,.089],[.38,.087]]);
    shell(lid,[[.375,.086],[.379,.091],[.398,.091],[.409,.085],[.414,.067],[.414,0]]);
    const grip=(pts,r)=>{
      const curve=new THREE.CatmullRomCurve3(pts.map(([dx,y,dz])=>new THREE.Vector3(dx,y,dz)));
      this.mesh(new THREE.TubeGeometry(curve,16,r,7,false),polymer,x,base,z);
    };
    for(const side of [-1,1])grip([[0,.386,side*.081],[0,.415,side*.086],
      [0,.434,side*.082],[0,.435,side*.059],[0,.413,side*.048]],.0055);
    shell(polymer,[[.414,.045],[.424,.044],[.429,.033],[.430,0]]);
    this.box(.048,.018,.029,lid,x+.078,base+.070,z,false);
    this.cylinder(.010,.010,.025,polymer,x+.092,base+.050,z);
    // The irregular red steps in the photo sit above an unprinted sleeve.
    const holder=finish('#d3bca6',.78), rim=finish('#c59584',.62);
    const cupX=x+.012,cupZ=z+.163;
    shell(holder,[[0,.031],[.012,.035],[.177,.046],[.181,.046],[.183,.042]],cupX,cupZ);
    const print=document.createElement('canvas');print.width=256;print.height=64;
    const ink=print.getContext('2d');ink.fillStyle='#ae3b36';ink.fillRect(0,0,256,64);
    for(let i=0;i<6;i++){
      ink.save();ink.translate(19+43*i,23+8*Math.sin(i*1.8));ink.rotate(-.24+.13*(i%4));
      ink.fillStyle='#edc6ad';ink.fillRect(-4,-2.5,8,5);ink.fillRect(-5,6,12,1.8);ink.restore();
    }
    const printMap=new THREE.CanvasTexture(print);printMap.colorSpace=THREE.SRGBColorSpace;
    const printed=finish('#ffffff',.72,{map:printMap});
    for(let i=0;i<9;i++){
      const y=.157+.018*i,dx=-.0015*i,dz=.0028*i;
      shell(printed,[[y,.031],[y+.024,.039],[y+.051,.043]],cupX+dx,cupZ+dz);
      shell(rim,[[y+.049,.043],[y+.052,.044],[y+.054,.042],[y+.054,.040]],cupX+dx,cupZ+dz);
    }
    this.cylinder(.039,.037,.002,polymer,cupX-.012,base+.337,cupZ+.022);
  }
  backBar() {
    const { minZ } = this.bounds;
    const z = minZ + 0.56;
    buildSproPickup(this);
    // Espresso equipment on the short prep counter to the left of the hatch.
    this.box(1.55,.88,.65,this.white,-12.73,0,z);
    this.box(1.59,.05,.69,this.pale,-12.73,.88,z);
    this.block(-13.53,-11.93,minZ,minZ+.91,.93,'back counter');
    for (const x of [-12.98,-12.48]) {
      this.box(.22,.37,.25,this.black,x,.93,z);
      this.cylinder(.125,.078,.21,this.bronze,x,1.30,z);
      this.cylinder(.13,.13,.022,this.black,x,1.51,z);
    }
    buildSproRetail(this);
    // Stacked saucers and paper cups at the pick-up end.
    for (let i = 0; i < 5; i++) {
      this.cylinder(0.097, 0.073, 0.012, this.white, -8.5, 1.027 + i * 0.015, -3.71);
      this.cylinder(0.057, 0.037, 0.11, this.pale, -8.55, 1.027 + i * 0.028, -4.06);
    }
    this.lobby._person(-7.68, -1.12, -Math.PI / 2, '#eee9dd');
  }

  tables() {
    // Front dining tables and the cork banquette along the wall beside the lobby link.
    const pedestal = new THREE.LatheGeometry([
      [0,0],[.213,0],[.22,.006],[.217,.014],[.093,.030],
      [.065,.037],[.050,.050],[.046,.067],[.046,.715],
    ].map(([radius,height])=>new THREE.Vector2(radius,height)),24);
    const table = (x, z, width, depth) => {
      this.box(width, 0.048, depth, this.cork, x, 0.715, z);
      for (const offset of width > 1.05 ? [-width * 0.28, width * 0.28] : [0]) {
        this.mesh(pedestal,this.white,x+offset,0,z);
      }
      this.cylinder(0.046, 0.032, 0.085, this.white, x + 0.18, 0.763, z - 0.12);
      this.cylinder(0.04, 0.04, 0.003, this.cork, x + 0.18, 0.848, z - 0.12);
      this.block(x - width / 2, x + width / 2, z - depth / 2, z + depth / 2, 0.77, 'café table');
    };
    const chair = (x, z, yaw, stool = false) => {
      this.block(x - 0.21, x + 0.21, z - 0.22, z + 0.22, stool ? 1.08 : 0.8, 'café chair');
      this.seating.push({ x, z, yaw, stool, collider: this.lobby.colliders.at(-1) });
    };
    // The architect's banquette view places the white cupboard at the end
    // nearest the lobby. Niche height and cupboard width are photo estimates.
    const rear=-6.39, start=4.26, end=7.74, top=2.34;
    const cabinetEnd=5.54, cabinetStart=start+.07;
    const seatRun=end-cabinetEnd,seatMid=(cabinetEnd+end)/2;
    const stained=finish('#524940',.65);
    this.box(.42,.32,seatRun,this.bronze,-6.62,0,seatMid);
    this.box(.58,.11,seatRun,this.cork,-6.66,.32,seatMid);
    this.box(.065,top-.43,end-start,stained,rear,.43,6);
    const backrest=this.box(.08,1.23,end-start-.08,this.cork,-6.50,.415,6);
    backrest.rotation.z=-.095;
    // Broad, low-contrast horizontal boards above the inclined cork back.
    const boardHeight=(top-1.64)/4;
    for(let row=0;row<4;row++){
      this.box(.025,boardHeight-.002,end-start-.08,stained,rear-.043,1.64+row*boardHeight,6);
    }
    for(const z of [start+.035,end-.035]) this.box(.53,top,.07,this.white,-6.63,0,z);
    this.box(.55,.10,end-start,this.white,-6.64,top,6);
    this.box(.016,.008,end-start-.75,this.light,-6.67,top-.01,6);
    this.block(-6.95,-6.38,start,end,.95,'cork banquette');
    const cabinetWidth=cabinetEnd-cabinetStart, cabinetMid=(cabinetStart+cabinetEnd)/2;
    this.box(.46,.06,cabinetWidth-.02,this.pale,-6.625,0,cabinetMid);
    this.box(.50,.61,cabinetWidth,this.pale,-6.65,.06,cabinetMid);
    this.box(.54,.028,cabinetWidth+.014,this.white,-6.655,.67,cabinetMid);
    const doorWidth=cabinetWidth/4;
    for(let i=0;i<4;i++){
      const z=cabinetStart+doorWidth*(i+.5);
      this.box(.022,.597,doorWidth-.004,this.white,-6.91,.065,z);
      this.box(.006,.014,.049,this.black,-6.923,.640,z+(i%2?-1:1)*(doorWidth/2-.04));
    }
    for (const z of [5.51, 6.95]) {
      table(-7.3, z, 0.75, 0.77);
      chair(-8.06, z, Math.PI / 2);
    }
    for (const z of [4.63, 6.64]) {
      table(-12.51, z, 0.75, 0.67);
      chair(-12.57, z + 0.61, Math.PI);
      chair(-12.57, z - 0.61, 0);
    }
    // In both street and banquette photographs the Spear ledges stop at
    // the door jambs. Each has a pale pedestal below its thin cork top.
    const front=this.bounds.maxZ;
    for(const [left,right] of [[this.bounds.minX+1.78,SPRO_ENTRY.x0-.11],
      [SPRO_ENTRY.x1+.11,this.bounds.maxX-.12]]){
      const mid=(left+right)/2, width=right-left;
      this.box(width,.049,.34,this.cork,mid,1.014,front-.22);
      this.cylinder(.045,.060,1.005,this.white,mid,.009,front-.20);
      this.block(left,right,front-.39,front-.05,1.063,'Spear window counter');
      for(const side of [-1,1])chair(mid+side*width*.245,front-.76,0,true);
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
    // The high version of the perforated red chair has a square foot rail.
    const stools=this.seating.filter(p=>p.stool);
    const rails=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),
      this.chair.getObjectByName('frame')?.material ?? this.red,stools.length*4);
    let index=0;
    for(const {x,z,yaw} of stools){
      for(let side=0;side<4;side++){
        const angle=yaw+Math.PI/2*side;
        matrix.position.set(x+.183*Math.sin(angle),.274,z+.183*Math.cos(angle));
        matrix.rotation.set(0,angle,0);
        matrix.scale.set(.382,.022,.019);
        matrix.updateMatrix();
        rails.setMatrixAt(index++,matrix.matrix);
      }
    }
    rails.name='SPRO stool foot rails';
    rails.receiveShadow=rails.castShadow=true;
    this.group.add(rails);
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
