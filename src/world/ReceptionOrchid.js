import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const point = (x, y, z) => new THREE.Vector3(x, y, z);
const up = point(0, 1, 0);
const tau = 2 * Math.PI;

// The white ceramic has staggered, scooped facets that catch the lobby light.
function ceramicVase() {
  const positions = [];
  const triangle = (a, b, c) => positions.push(...a, ...b, ...c);
  const profile = [[0,.111],[.018,.126],[.064,.148],[.12,.169],[.18,.178],
    [.241,.172],[.296,.154],[.348,.127],[.362,.124]];
  const sectors = 12;
  function rimPoint(row, column) {
    const [y, radius] = profile[row];
    const angle = (column + (row % 2) * .22) * tau / sectors;
    return [radius * Math.cos(angle), y, radius * Math.sin(angle)];
  }
  for (let row = 0; row < profile.length - 1; row++) {
    for (let i = 0; i < sectors; i++) {
      const a = rimPoint(row, i), b = rimPoint(row, i + 1);
      const c = rimPoint(row + 1, i + 1), d = rimPoint(row + 1, i);
      // Short bevels surround a gently tilted four-sided face, so the
      // rows read as thumb impressions instead of a triangulated surface.
      const center = a.map((v,k) => (v+b[k]+c[k]+d[k])*.25);
      const rim = [a,d,c,b];
      const face = rim.map((corner,k) => corner.map((value,axis) => {
        const v = center[axis] + (value-center[axis])*.74;
        return axis === 1 ? v : v * (k<2 ? .971 : .992);
      }));
      triangle(face[0],face[1],face[2]);
      triangle(face[0],face[2],face[3]);
      for (let k=0; k<4; k++) {
        const next=(k+1)%4;
        triangle(rim[k],rim[next],face[next]);
        triangle(rim[k],face[next],face[k]);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  // Rounded clay softens the change in normal across each hand-pressed facet.
  const normals = geometry.getAttribute('normal');
  const facet = new THREE.Vector3(), radial = new THREE.Vector3();
  for (let i = 0; i < normals.count; i++) {
    facet.fromBufferAttribute(normals,i);
    radial.set(positions[i*3],0,positions[i*3+2]).normalize();
    radial.y = facet.y;
    facet.lerp(radial.normalize(),.63).normalize();
    normals.setXYZ(i,facet.x,facet.y,facet.z);
  }
  return geometry;
}

// Curved across the midrib as well as along its length. Shared by sepals,
// broad round petals and the bent, fleshy leaves at the base of the plant.
function blade(origin, axis, side, normal, halfWidth, cup, bend) {
  const positions = [], colours = [], indices = [];
  const sections = 9, strips = 4;
  const petal = axis.length() < .09;
  for (let i = 0; i <= sections; i++) {
    const t = i / sections;
    const bow = Math.sin(Math.PI*t);
    // Round the far shoulders while keeping a pinched throat at the stem.
    const width = Math.pow(bow, petal ? .55 : .58) * halfWidth * (.66+.60*t);
    for (let j=0; j<=strips; j++) {
      const edge = j*2/strips-1;
      const p = origin.clone().addScaledVector(axis,t).addScaledVector(side,edge*width);
      const rim = edge*edge;
      const ripple=petal ? rim*bow*.0017*Math.sin(13*t+2*edge+.4) : 0;
      p.addScaledVector(normal,bend*t*t + cup*bow*(1-rim) - rim*cup*t*.28+ripple);
      positions.push(p.x,p.y,p.z);
      const throat = petal ? (1-t)**2 : 0;
      const light = petal ? .96 + .04*rim : .77 + .19*(1-rim) + .04*t;
      colours.push(light, light*(1-.12*throat), light*(1-.54*throat));
      if (i && j) {
        const k=i*(strips+1)+j, prev=k-strips-1;
        indices.push(prev-1,k-1,k,prev-1,k,prev);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colours,3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export function receptionOrchid(ornamentFinish) {
  const plant = new THREE.Group();
  plant.name = 'Reception moth orchids';
  const pot = new THREE.Mesh(ceramicVase(),
    new THREE.MeshStandardMaterial({color:'#edece2',emissive:'#41413e',roughness:.42}));
  plant.add(pot);
  const greenery = [], flowers = [], ornaments = [];
  function add(geometry, color, pieces = greenery) {
    const buffer = geometry.index ? geometry.toNonIndexed() : geometry;
    if (buffer !== geometry) geometry.dispose();
    buffer.deleteAttribute('uv');
    const tint = new THREE.Color(color);
    const modulation = buffer.getAttribute('color');
    if (modulation) {
      for (let i=0; i<modulation.count; i++) {
        modulation.setXYZ(i,modulation.getX(i)*tint.r,modulation.getY(i)*tint.g,modulation.getZ(i)*tint.b);
      }
    } else {
      const colors = new Float32Array(buffer.attributes.position.count*3);
      for (let i=0; i<colors.length; i+=3) tint.toArray(colors,i);
      buffer.setAttribute('color',new THREE.BufferAttribute(colors,3));
    }
    pieces.push(buffer);
  }
  function oval(center, x, y, z, color, pieces = greenery) {
    const geometry = new THREE.SphereGeometry(1, 9, 6);
    geometry.scale(x,y,z).translate(center.x, center.y, center.z);
    add(geometry,color,pieces);
  }
  function stem(curve, radius, color, segments) {
    add(new THREE.TubeGeometry(curve, segments, radius, 5, false), color);
  }
  function blossom(center, facing, size) {
    const right = up.clone().cross(facing).normalize();
    const vertical = facing.clone().cross(right).normalize();
    // Three narrow sepals sit behind a pair of much broader lateral petals.
    for (const [angle, length, width, tint] of [
      [0,.041,.016,'#eee9d6'],[2.36,.038,.015,'#e1ddc9'],[-2.36,.038,.015,'#e8e3d1'],
      [-1.04,.052,.036,'#fffaf0'],[1.04,.052,.036,'#fcfaed']]) {
      const axis = vertical.clone().multiplyScalar(Math.cos(angle)).addScaledVector(right,Math.sin(angle));
      const side = facing.clone().cross(axis).normalize();
      add(blade(center,axis.multiplyScalar(length * size),side,facing,width * size,.010,.003),tint,flowers);
    }
    oval(center.clone().addScaledVector(facing,.009),.006,.006,.008,'#dcc469',flowers);
    const lip = center.clone().addScaledVector(facing,.013).addScaledVector(vertical,-.006);
    add(blade(lip,vertical.clone().multiplyScalar(-.014),right,facing,.007,.005,.009),'#d7b05b',flowers);
    for(const side of [-1,1]){
      const axis=vertical.clone().multiplyScalar(-.012).addScaledVector(right,side*.010);
      add(blade(lip,axis,right,facing,.005,.003,.007),'#f6e8ae',flowers);
    }
  }

  oval(point(0,.350,0),.121,.014,.121,'#493d2a');
  for (let i = 0; i < 12; i++) {
    const angle = i * 2.4;
    const radial = point(Math.cos(angle),0,Math.sin(angle));
    const base = radial.clone().multiplyScalar(.032); base.y = .352;
    const axis = radial.clone().multiplyScalar(.14 + (i%4)*.019);
    axis.y = .19 + (i%3)*.027;
    add(blade(base, axis, radial.clone().cross(up), up, .049, .022, -.095 + (i%3)*.024),
      ['#385222','#46612d','#2c4725'][i%3]);
  }
  const sprays = [[-.36,.98,-.12],[-.25,1.0,.09],[-.12,.985,.19],
    [.16,.985,-.16],[.28,1.0,-.01],[.34,.976,.16]];
  for (const [index, [x,y,z]] of sprays.entries()) {
    const start = point(x*.18,.35,z*.18);
    const curve = new THREE.CubicBezierCurve3(start,point(x*.18,.67,z*.22),
      point(x*.53,y+.074,z*.6),point(x,y-.055,z));
    stem(curve,.0038,'#655c37',17);
    const stake = point(x*.29,.75,z*.29);
    stem(new THREE.LineCurve3(start,stake),.0024,'#423528',1);
    // Small wire loops carry the metallic ornaments visible between the sprays.
    const node = curve.getPoint(.54 + (index%3)*.084);
    const drop = [.083,.197,.071,.262,.108,.176][index];
    const centre = node.clone().add(point(.012,-drop,.009));
    const radius = [.024,.020,.023,.019,.022,.024][index];
    const cap = centre.clone().add(point(0,radius+.003,0));
    stem(new THREE.LineCurve3(node, cap), .00085, '#9f8960', 1);
    oval(cap,.0055,.005,.0055,'#ae9c73',ornaments);
    oval(centre,radius,radius*1.045,radius,['#b29a62','#777974','#c0b595'][index%3],ornaments);
    // The inner flowers overlap near the crown; smaller blooms and pale
    // closed buds tip forward at the ends of the arching sprays.
    for (let j=0; j<6; j++) {
      const t=.63+j*.068;
      const node=curve.getPoint(t);
      const side=j%2 ? -1 : 1;
      const face=point(x*2.2+side*.47,.21-j*.056,z*3.6+side*.68).normalize();
      const center=node.clone().addScaledVector(face,.022);
      stem(new THREE.LineCurve3(node,center),.0025,'#6b7646',1);
      blossom(center,face,1.10-j*.047);
    }
    const tip=curve.getPoint(.997),tangent=curve.getTangent(.997);
    const bud=tip.clone().addScaledVector(tangent,.015);
    stem(new THREE.LineCurve3(tip,bud),.0021,'#7a8053',1);
    oval(bud,.010,.012,.009,'#b6bc7b');
    const outer=bud.clone().addScaledVector(tangent,.021);
    stem(new THREE.LineCurve3(bud,outer),.0016,'#798052',1);
    oval(outer,.006,.007,.006,'#9ca461');
  }
  for (const [x,y,z,col] of [[.085,.392,.046,'#959d90'],[-.063,.368,.084,'#a77d54'],
    [-.072,.435,-.047,'#b5b5a9']]) {
    oval(point(x,y,z),.027,.028,.027,col,ornaments);
  }
  const ornamentsMesh = new THREE.Mesh(mergeGeometries(ornaments), ornamentFinish);
  plant.add(ornamentsMesh);
  ornaments.forEach(part => part.dispose());
  // Ivory petals transmit a little of the lobby light from behind the blooms.
  for (const [pieces,emissive] of [[greenery,'#11170b'],[flowers,'#736e60']]) {
    const geometry = mergeGeometries(pieces);
    for (const part of pieces) part.dispose();
    plant.add(new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({
      vertexColors:true, side:THREE.DoubleSide, roughness:pieces===flowers ? .57 : .42, emissive
    })));
  }
  for (const mesh of plant.children) mesh.castShadow = mesh.receiveShadow = true;
  return plant;
}
