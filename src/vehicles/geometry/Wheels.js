import * as THREE from 'three';
import { merge, tint } from './Parts.js';

// The curbside sedan in IMG_0212 has nine narrow cast spokes. Cutting the
// openings from one face preserves the radiused web joining the rim and hub.
export function curbWheelFace(ri, h) {
  const face=new THREE.Shape();
  const circle=(path,x,y,radius,count,dir)=>{
    path.moveTo(x+radius,y);
    for(let j=1;j<count;j++){
      const angle=dir*2*Math.PI*j/count;
      path.lineTo(x+radius*Math.cos(angle),y+radius*Math.sin(angle));
    }
    path.closePath();
  };
  circle(face,0,0,ri-.002,64,1);
  for(let i=0;i<9;i++){
    const angle=2*Math.PI*i/9,cos=Math.cos(angle),sin=Math.sin(angle);
    const turn=(x,y)=>[x*cos-y*sin,x*sin+y*cos];
    const hole=new THREE.Path(),outer=ri-.009;
    hole.moveTo(...turn(-.015,.074));
    hole.quadraticCurveTo(...turn(-.019,.074),...turn(-.023,.081));
    hole.lineTo(...turn(-.067,outer-.014));
    hole.quadraticCurveTo(...turn(-.070,outer-.009),...turn(-.062,outer-.008));
    hole.quadraticCurveTo(...turn(0,outer+.007),...turn(.062,outer-.008));
    hole.quadraticCurveTo(...turn(.070,outer-.009),...turn(.067,outer-.014));
    hole.lineTo(...turn(.023,.081));
    hole.quadraticCurveTo(...turn(.019,.074),...turn(.015,.074));
    hole.closePath();face.holes.push(hole);
  }
  const parts=[];
  for(let i=0;i<5;i++){
    const angle=2*Math.PI*i/5,x=.055*Math.sin(angle),z=.055*Math.cos(angle);
    const seat=new THREE.Path();
    circle(seat,x,-z,.0147,14,-1);
    face.holes.push(seat);
    const pocket=new THREE.CylinderGeometry(.015,.014,.006,18).translate(x,h*.61,z);
    parts.push(tint(pocket,'#343635'));
    const nut=new THREE.CylinderGeometry(.0087,.0095,.012,6).translate(x,h*.64,z);
    parts.push(tint(nut,'#c2c1b9'));
  }
  const casting=new THREE.ExtrudeGeometry(face,{depth:.011,bevelThickness:.002,
    bevelSize:.0018,bevelSegments:1,curveSegments:4,steps:1});
  const pos=casting.attributes.position;
  for(let i=0;i<pos.count;i++){
    const radius=Math.hypot(pos.getX(i),pos.getY(i));
    const shoulder=THREE.MathUtils.smoothstep(radius,.070,ri-.020);
    pos.setZ(i,pos.getZ(i)+.018*shoulder);
  }
  casting.computeVertexNormals();
  // The face rolls gently across each spoke. Smooth the face normals to
  // carry the window highlight along the cast edge without extra triangles.
  const normals=casting.attributes.normal,normal=new THREE.Vector3();
  const pitch=2*Math.PI/9;
  for(let i=0;i<pos.count;i++){
    if(normals.getZ(i)<.93)continue;
    const x=pos.getX(i),y=pos.getY(i),r=Math.hypot(x,y);
    if(r<.070 || r>ri-.008)continue;
    const angle=Math.atan2(y,x),mid=Math.round((angle-Math.PI/2)/pitch-.5)*pitch+pitch/2+Math.PI/2;
    const across=r*Math.sin(angle-mid);
    const width=.014+.006*(1-THREE.MathUtils.smoothstep(r,.08,ri));
    const slope=.25*THREE.MathUtils.clamp(across/width,-1,1);
    normal.set(-.10*x/r-slope*Math.sin(mid),-.10*y/r+slope*Math.cos(mid),1).normalize();
    normals.setXYZ(i,normal.x,normal.y,normal.z);
  }
  parts.push(tint(casting.rotateX(-Math.PI/2).translate(0,h*.63,0),'#e6e8e6'));
  const lip=new THREE.LatheGeometry([[ri-.006,h*.86],[ri-.004,h*.91],
    [ri+.001,h*.91],[ri+.004,h*.86],[ri+.003,h*.80]].map(([x,y])=>new THREE.Vector2(x,y)),64);
  parts.push(tint(lip,'#d2d1ca'));
  for(const [radius,y,height,color] of [[.038,h*.76,.006,'#545653'],[.035,h*.79,.006,'#c3c3bc']]){
    parts.push(tint(new THREE.CylinderGeometry(radius-.001,radius,height,32).translate(0,y,0),color));
  }
  // The cap has a small subdued diagonal mark; the brand isn't legible.
  for(const dz of [-.003,.003]){
    const mark=new THREE.BoxGeometry(.013,.0008,.003).rotateY(-.72);
    parts.push(tint(mark.translate(0,h*.79+.0036,dz),'#898b88'));
  }
  return parts;
}

// The wheel visible between the door pulls has a near-black stamped
// centre. Vent count and dish depth are estimated from the unobstructed arc.
export function pressedSteelFace(radius, halfWidth) {
  // Work in polar sections. Each pressed opening has its own turned-under
  // lip, so no triangle spans the dish or cuts across an adjacent vent.
  const positions=[],indices=[];
  const halfPitch=Math.PI/12, ventRadius=.704, radialSpan=.176;
  const faceHeight=r=>halfWidth*(.59+.32*(1-THREE.MathUtils.smoothstep(r,.32,.66))
    +.18*THREE.MathUtils.smoothstep(r,.78,.97));
  for(let vent=0;vent<12;vent++){
    const sector=2*halfPitch*vent,base=positions.length/3;
    for(let ring=0;ring<3;ring++)for(let i=0;i<16;i++){
      const a=i*Math.PI/8, u=Math.cos(a),v=Math.sin(a);
      const edge=Math.max(Math.abs(u),Math.abs(v));
      const phi=sector+(ring===2?halfPitch/edge:ring===1?.152:.137)*u;
      const r=ventRadius+(ring===2?radialSpan/edge:ring===1?.121:.105)*v;
      positions.push(radius*r*Math.cos(phi),faceHeight(r)-(ring===0?.004:0),radius*r*Math.sin(phi));
    }
    for(let j=0;j<2;j++)for(let i=0;i<16;i++){
      const a=base+16*j+i,b=base+16*j+(i+1)%16;
      indices.push(a,a+16,b+16,a,b+16,b);
    }
  }
  const pressing=new THREE.BufferGeometry();
  pressing.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  pressing.setIndex(indices);pressing.computeVertexNormals();
  const turn=(profile,color)=>tint(new THREE.LatheGeometry(profile.map(([r,h])=>
    new THREE.Vector2(radius*r,h)),96),color);
  const outer=ventRadius+radialSpan,inner=ventRadius-radialSpan;
  const rim=turn([[1.021,.72*halfWidth],[1.021,.82*halfWidth],[1.012,.88*halfWidth],
    [.98,.85*halfWidth],[.95,faceHeight(.95)],[outer-.002,faceHeight(outer)]],'#505253');
  const center=turn([[inner+.002,faceHeight(inner)],[.46,faceHeight(.46)],
    [.34,.92*halfWidth],[.27,.95*halfWidth],[0,.95*halfWidth]],'#454747');
  const parts=[tint(pressing,'#46484a'),rim,center];
  for(let i=0;i<5;i++){
    const angle=i*Math.PI*2/5;
    const lug=new THREE.CylinderGeometry(.009,.012,.014,6);
    parts.push(tint(lug.translate(.050*Math.cos(angle),halfWidth*.98,.050*Math.sin(angle)),'#656665'));
  }
  const hub=new THREE.LatheGeometry([[.036,.89],[.034,1.04],[.027,1.09],[0,1.09]]
    .map(([r,h])=>new THREE.Vector2(r,halfWidth*h)),20);
  parts.push(tint(hub,'#3f4141'));
  return parts;
}

/**
 * The wheel, axis along x with its rim face on +x: a lathed tyre with rounded sidewalls, a dark
 * rim well, a brake disc, cast spokes, a rim lip and a centre cap.
 */
export function wheelGeo(r, tw, { insetRim=false, graphite=false, straightSpokes=false, steel=false }={}) {
  const ri = r * (straightSpokes ? .724 : .68), h = tw / 2;
  const parts = [];
  const shoulder = [
    [ri - 0.01, 0.80], [ri + 0.008, 0.86], [r*0.76, 0.98], [r*0.84, 1.02],
    [r*0.91, 0.97], [r*0.96, 0.86], [r*0.989, 0.68], [r, 0.43],
  ];
  const prof = (insetRim ? [...shoulder.map(([rad, width]) => [rad, -width*h]),
    ...shoulder.slice().reverse().map(([rad, width]) => [rad, width*h])] : [
    [ri - 0.01, -h * 0.8], [r * 0.86, -h], [r * 0.96, -h * 0.86], [r, -h * 0.45],
    [r, h * 0.45], [r * 0.96, h * 0.86], [r * 0.86, h], [ri - 0.01, h * 0.8],
  ]).map(([a, b]) => new THREE.Vector2(a, b));
  parts.push(tint(new THREE.LatheGeometry(prof, insetRim ? 48 : 28), '#151515'));
  const disc = (rad, y, col, seg = 12) => {
    const c = new THREE.CircleGeometry(rad, seg);
    c.rotateX(-Math.PI / 2);
    c.translate(0, y, 0);
    return tint(c, col);
  };
  parts.push(disc(ri, h * 0.1, '#1d1e20'));
  parts.push(disc(ri * 0.78, h * 0.25, steel ? '#212323' : straightSpokes ? '#444744' : '#6d7074', straightSpokes ? 32 : 12));
  parts.push(disc(ri * 0.3, h * 0.3, '#3b3d40', 10));
  if (straightSpokes) {
    for(const radius of [ri*.61,ri*.71]){
      const track=new THREE.RingGeometry(radius-.0012,radius+.0012,40);
      parts.push(tint(track.rotateX(-Math.PI/2).translate(0,h*.25+.0005,0),'#696b66'));
    }
    parts.push(...curbWheelFace(ri,h));
    for(const [radius,offset] of [[r*.80,h*.997],[r*.88,h*1.00]]){
      const bead=new THREE.TorusGeometry(radius,.0012,5,64).rotateX(Math.PI/2);
      // Offsetting the rim below also moves these sidewall ridges back.
      parts.push(tint(bead.translate(0,offset+.004,0),'#1c1c1b'));
    }
  } else if (steel) {
    parts.push(...pressedSteelFace(ri,h));
  } else {
    const ring = new THREE.RingGeometry(ri - 0.022, ri + 0.004, 28, 1);
    ring.rotateX(-Math.PI / 2);
    ring.translate(0, h * 0.82, 0);
    parts.push(tint(ring, graphite ? '#41454a' : '#c3c7cb'));
    const spokeCount = graphite ? 10 : 5;
    for (let spoke = 0; spoke < spokeCount; spoke++) {
      const angle = spoke * Math.PI * 2 / spokeCount;
      for (const side of [-1, 1]) {
        const branch = new THREE.BoxGeometry(r * (graphite ? 0.06 : 0.084), 0.024, ri * 0.84);
        branch.rotateY(side * 0.18).translate(side * ri * 0.11, h * 0.65, ri * 0.57);
        branch.rotateY(angle);
        parts.push(tint(branch, graphite ? '#383d42' : '#bec4c8'));
      }
      const bolt = new THREE.CylinderGeometry(0.012, 0.012, 0.013, 6);
      bolt.translate(0, h * 0.82, ri * 0.25).rotateY(angle);
      parts.push(tint(bolt, '#575c60'));
    }
    const cap = new THREE.CylinderGeometry(r * 0.14, r * 0.16, 0.04, 10);
    cap.translate(0, h * 0.68, 0);
    parts.push(tint(cap, graphite ? '#383b3f' : '#9a9ea3'));
  }
  if (insetRim) {
    // The curb alloy lip almost meets the sidewall. Deeper rims on the
    // other models sit farther back from the shoulder.
    const setback=straightSpokes ? .004 : .023;
    for (const rim of parts.slice(1)) rim.translate(0,-setback,0);
  }
  const g = merge(parts);
  g.rotateZ(-Math.PI / 2);
  return g;
}
