import { BoxGeometry, Color, CylinderGeometry, ExtrudeGeometry, Group, InstancedMesh,
  Object3D, Shape, TorusGeometry } from 'three';

// One small batch per primitive and finish. The fixed trim and windows
// ride with the hull. Only the wheel and foam need separate transforms.
function parts(parent, finish) {
  const sets = new Map(), pose = new Object3D(), tint = new Color();
  function part(color,x,y,z,w,h,d,rx = 0,ry = 0,rz = 0,kind = 'box') {
    if (!sets.has(kind)) sets.set(kind,[]);
    pose.position.set(x,y,z);
    pose.scale.set(w,h,d);
    pose.rotation.set(rx,ry,rz);
    pose.updateMatrix();
    sets.get(kind).push([pose.matrix.clone(),color]);
  }
  function build() {
    let last;
    for (const [kind, rows] of sets) {
      const shape = kind === 'post' ? new CylinderGeometry(.5,.5,1,10) :
        kind === 'cone' ? new CylinderGeometry(.08,.5,1,12) :
        kind === 'ring' ? new TorusGeometry(1,.055,6,32) :
        kind === 'hull' ? hull() : new BoxGeometry();
      const mesh = new InstancedMesh(shape,finish,rows.length);
      rows.forEach(([matrix,color],i) => {
        mesh.setMatrixAt(i,matrix);
        mesh.setColorAt(i,tint.set(color));
      });
      parent.add(mesh);
      last = mesh;
    }
    return last;
  }
  return { part, build };
}

function hull() {
  const plan = new Shape();
  plan.moveTo(-3.3,8);
  plan.lineTo(-3.8,5);
  plan.lineTo(-3.8,-5.8);
  plan.quadraticCurveTo(-3.5,-9.6,0,-10);
  plan.quadraticCurveTo(3.5,-9.6,3.8,-5.8);
  plan.lineTo(3.8,5);
  plan.lineTo(3.3,8);
  plan.closePath();
  return new ExtrudeGeometry(plan,{ depth:1,bevelSize:.08,bevelThickness:.08,bevelSegments:1,curveSegments:6 })
    .rotateX(-Math.PI/2);
}

export function paddleFerry(parent, finishes) {
  const root = new Group(), wheel = new Group(), glow = new Group(), foam = new Group();
  root.name = 'River crossing';
  wheel.name = 'Stern wheel';
  glow.name = 'Running lights';
  foam.name = 'Wash';
  root.add(wheel,glow,foam);
  parent.add(root);
  const shell = parts(root,finishes.paint), blades = parts(wheel,finishes.paint);
  const lights = parts(glow,finishes.light), wake = parts(foam,finishes.foam);
  const { part } = shell;
  const white = 0xfff3d8, navy = 0x183848, blue = 0x23667a, red = 0xb43c26, glass = 0x254456;
  part(navy,0,-.5,0,1,1.43,1,0,0,0,'hull');
  part(white,0,.92,0,1.01,.13,1.01,0,0,0,'hull');
  part(blue,0,1.05,0,1,.12,1,0,0,0,'hull');
  function pane(x,y,z,w,h,d) {
    part(glass,x,y,z,w,h,d);
    lights.part(0xffc16b,x,y,z,w+.016,h+.016,d+.016);
  }
  for (let deck = 0; deck < 2; deck++) {
    const y = 1.24+deck*2.52, length = deck ? 10 : 13.5, half = deck ? 2.55 : 2.93;
    part(white,0,y+1.2,.35,half*2,2.4,length);
    part(blue,0,y+.58,.35,half*2+.08,.17,length+.08);
    part(white,0,y+2.4,.25,7.58,.22,deck ? 13.3 : 16.4);
    part(blue,0,y+2.53,.25,7.68,.10,deck ? 13.4 : 16.5);
    for (const side of [-1,1]) {
      for (let i = 0; i < (deck ? 7 : 10); i++)
        pane(side*half,y+1.46,.35+((deck ? 3 : 4.5)-i)*1.31,.06,1.18,1.1);
      for (let i = -2; i <= 2; i++) pane(i*.94,y+1.47,.35+side*length/2,.78,1.15,.055);
      for (let j = -7; j <= 7; j++) {
        const z = .25 + j*(deck ? .9 : 1.1);
        part(white,side*3.59,y+.51,z,.065,1.02,.065);
        if (j%3 === 0) part(white,side*3.59,y+1.2,z,.10,2.4,.10);
      }
      for (const h of [.4,.97]) part(h < .5 ? white : navy,side*3.59,y+h,.25,.08,.08,deck ? 12.7 : 15.5);
      for (const z of [-4.1,4.6]) part(0xef6b36,side*3.66,y+.69,z,.43,.43,.43,0,Math.PI/2,0,'ring');
    }
  }
  part(white,0,7.2,3.4,4,1.84,3.4);
  part(navy,0,8.2,3.4,4.55,.2,3.96);
  for (const x of [-1.36,0,1.36]) pane(x,7.47,5.11,1.16,.87,.06);
  for (const side of [-1,1]) {
    pane(side*2.01,7.47,3.4,.06,.89,2.86);
    part(navy,side*1.87,7.54,-2.95,.7,2.8,.7,0,0,0,'post');
    part(red,side*1.87,8.42,-2.95,.72,.37,.72,0,0,0,'post');
    part(navy,side*1.87,8.99,-2.95,.84,.16,.84,0,0,0,'post');
    lights.part(side > 0 ? 0xff4338 : 0x4affaf,side*2.17,8.4,4.7,.27,.22,.27);
    part(white,side*2.63,1.22,-9.2,.31,.39,3.95);
    part(navy,side*2.63,2.28,-8.76,.18,.18,4.7,.49);
    for (const z of [-5.8,-1.9,2,5.9]) part(navy,side*3.87,.65,z,.32,.32,.32,0,Math.PI/2,0,'ring');
  }
  part(white,0,9.14,3.48,.085,1.94,.085);
  lights.part(white,0,10.16,3.48,.22,.24,.22);
  wheel.position.set(0,1.16,-10.25);
  blades.part(navy,0,0,0,5.52,.31,.31);
  for (let i=0;i<12;i++) {
    const a = i*Math.PI/6;
    blades.part(red,0,1.77*Math.cos(a),1.77*Math.sin(a),4.65,.49,.14,a);
    for (const x of [-2.15,0,2.15]) blades.part(red,x,.88*Math.cos(a),.88*Math.sin(a),.12,1.8,.12,a);
  }
  for (const x of [-2.19,2.19]) blades.part(red,x,0,0,1.45,1.45,1.45,0,Math.PI/2,0,'ring');
  for (const side of [-1,1]) {
    for (let i=0;i<48;i++) {
      const f = i/48, ripple = Math.sin(i*17+side)*.24;
      const fade = .45+Math.sin(i*5.1)*.21;
      wake.part(0xc6ede7,side*(3.35+f*3.6+ripple*f),.065,7-f*25,.075+.19*f,.045,fade+.21,0,-side*.15+ripple*.37);
      wake.part(0xe5fff9,side*(.09+(i*7%17)*.15+ripple),.09,-11.4-f*6,.12+.18*fade,.09,.26+fade,0,-side*.13+ripple);
    }
  }
  for (const batch of [shell,blades,lights,wake]) batch.build();
  // Only use transparent clones in the last stretch of the channel.
  // Keep the normal depth pass and shared, immutable finishes in port.
  const fading = new Map();
  let atEdge = false;
  function fadeTo(amount) {
    if ((amount < 1) !== atEdge) {
      atEdge = !atEdge;
      root.traverse(mesh => {
        if (!mesh.isMesh) return;
        if (!atEdge) {
          mesh.material = mesh.userData.paint;
          return;
        }
        const paint = mesh.material;
        mesh.userData.paint = paint;
        if (!fading.has(paint)) {
          const copy = paint.clone();
          copy.transparent = true;
          fading.set(paint, copy);
        }
        mesh.material = fading.get(paint);
      });
    }
    if (atEdge) for (const [paint, copy] of fading) copy.opacity = paint.opacity * amount;
  }
  return { root, move({ x,z,heading },distance,speed,level,night,fade) {
    fadeTo(fade);
    root.visible = true;
    root.position.set(x,level,z);
    root.rotation.y = heading;
    wheel.rotation.x = distance/1.84;
    foam.visible = speed > 0;
    foam.position.z = Math.sin(distance*3)*.25;
    glow.visible = night > .22;
  } };
}

// All longitudinal boards occupy less than a metre across the path.
// No new physics bodies, and clear passage beside and under the canopy.
export function workSites(parent, sites, grade, paint) {
  const batch = parts(parent,paint);
  for (const { x,z,heading:angle,kind,closed } of sites) {
    const u = Math.sin(angle), v = Math.cos(angle);
    function part(color,t,y,d,l,h,w,shape,tilt = 0) {
      batch.part(color,x+t*u+d*v,grade+y,z+t*v-d*u,w,h,l,tilt,angle,0,shape);
    }
    const black = 0x283339, orange = 0xff6714, white = 0xfff6de, steel = 0x83949c;
    if (kind === 'gate') {
      // The same stripe and rubber feet, turned across one lane. Reserve
      // only 2.6 m laterally so neither foot reaches the pedestrian path.
      for (const side of [-.96,.96]) {
        part(black,0,.07,side,.78,.14,.32);
        part(orange,0,.63,side,.14,1.14,.14);
        part(0xffbd35,0,1.23,side,.18,.18,.18);
      }
      for (const h of [.47,.94]) for (let j=-4;j<=4;j++)
        part(j%2 ? orange : white,0,h,j*.285,.18,.245,.285);
      continue;
    }
    function cone(t) {
      part(black,t,.044,0,.54,.088,.54);
      part(orange,t,.47,0,.45,.85,.45,'cone');
      for (const y of [.44,.69]) {
        const d = .49-(y-.045)*.455;
        part(white,t,y,0,d,.095,d,'post');
      }
    }
    if (kind === 'incident' || kind === 'work') {
      for (const t of (closed || kind === 'work' ? [-2.6,-1.3,0,1.3,2.6] : [-.65,.65])) cone(t);
      if (!closed) continue;
    }
    if (kind === 'scaffold') {
      for (const side of [-.41,.41]) {
        for (const t of [-2.7,0,2.7]) {
          part(black,t,.055,side,.24,.11,.17);
          part(steel,t,2.32,side,.093,4.64,.093,'post');
        }
        for (const h of [2.72,3.25,4.22,4.6]) part(steel,0,h,side,5.5,.075,.075);
        for (const t of [-1.35,1.35]) for (const tilt of [-.75,.75])
          part(steel,t,1.4,side,3.68,.069,.069,'box',tilt);
      }
      part(0x476f66,0,2.87,0,5.7,.23,1.02);
      part(0xba936c,0,3.06,0,5.62,.16,1.04);
    }
    if (kind !== 'incident' && kind !== 'work') { cone(-2.55); cone(2.55); }
    for (const t of [-1.58,1.58]) {
      part(black,t,.07,0,.47,.14,.76);
      part(orange,t,.67,0,.12,1.26,.13);
      part(0xffbd35,t,1.39,0,.19,.18,.19,'post');
    }
    for (const h of [.5,1.06]) {
      part(white,0,h,0,3.68,.25,.1);
      for (let j=-3;j<=3;j++) part(orange,j*.495,h,0,.22,.255,.113,'box',-.23);
    }
  }
  return batch.build();
}

// Gates use one box batch with instance colours. The flow controller
// releases the geometry when a new observation replaces the boards.
export function trafficGates(parent,sites,grade,paint) {
  const mesh = workSites(parent,sites.map(({x,z,angle}) => ({ x,z,heading:angle,kind:'gate' })),grade,paint);
  mesh.name = 'Road barriers';
  mesh.castShadow = true;
  mesh.geometry.addEventListener('dispose',() => mesh.dispose());
  return mesh;
}
