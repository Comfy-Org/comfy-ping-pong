import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const up = new THREE.Vector3(0, 1, 0);
const vector = coords => new THREE.Vector3(...coords);
const silver = '#aeb5b8', black = '#222327', rubber = '#242329';
const white = '#e5e4dd', red = '#ae3243';

// Accumulate tubing, wheels and small fittings by surface finish. The two
// bicycles and their rack share three draw calls, including the wheel spokes.
class BicycleGeometry {
  parts = new Map();
  transform = new THREE.Matrix4();

  add(finish, color, geometry) {
    geometry.applyMatrix4(this.transform);
    const buffer = geometry.index ? geometry.toNonIndexed() : geometry;
    if (buffer !== geometry) geometry.dispose();
    buffer.deleteAttribute('uv');
    const rgb = new THREE.Color(color);
    const colors = new Float32Array(buffer.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) rgb.toArray(colors,i);
    buffer.setAttribute('color',new THREE.BufferAttribute(colors,3));
    if (!this.parts.has(finish)) this.parts.set(finish,[]);
    this.parts.get(finish).push(buffer);
  }

  tube(a,b,radius,color,finish='paint',sides=8) {
    const start = vector(a), end = vector(b);
    const axis = end.clone().sub(start);
    const midpoint = start.add(end).multiplyScalar(.5);
    const geometry = new THREE.CylinderGeometry(radius,radius,axis.length(),sides);
    geometry.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up,axis.normalize()));
    this.add(finish,color,geometry.translate(midpoint.x,midpoint.y,midpoint.z));
  }

  bend(points,radius,color,finish='paint') {
    const curve = new THREE.CatmullRomCurve3(points.map(vector));
    this.add(finish,color,new THREE.TubeGeometry(curve,points.length * 3,radius,8,false));
  }

  ring(x,y,z,radius,gauge,color,finish) {
    const geometry = new THREE.TorusGeometry(radius,gauge,7,48);
    this.add(finish,color,geometry.translate(x,y,z));
  }

  oval(center,dimensions,color) {
    const geometry = new THREE.SphereGeometry(1,14,8);
    this.add('rubber',color,geometry.scale(...dimensions).translate(...center));
  }

  finish(environment) {
    const group = new THREE.Group();
    group.name = 'Spear bicycle parking';
    for (const [finish,parts] of this.parts) {
      const metal = finish === 'metal';
      const material = new THREE.MeshStandardMaterial({
        vertexColors:true, metalness:metal ? .69 : .08,
        roughness:{metal:.32,paint:.38,rubber:.85}[finish],
        envMap:environment,envMapIntensity:metal ? 1 : .36,
      });
      const mesh = new THREE.Mesh(mergeGeometries(parts),material);
      for (const part of parts) part.dispose();
      mesh.castShadow = mesh.receiveShadow = true;
      group.add(mesh);
    }
    return group;
  }
}

function wheel(batch,x,radius,tire,spokes) {
  const rim = radius-2*tire-.006;
  batch.ring(x,radius,0,radius-tire,tire,rubber,'rubber');
  batch.ring(x,radius,0,rim,.009,silver,'metal');
  batch.tube([x,radius,-.048],[x,radius,.048],.019,silver,'metal');
  for (let i=0;i<spokes;i++) {
    const a = i*2*Math.PI/spokes;
    const side = i%2 ? -1 : 1;
    const hubAngle = a + side*.67;
    batch.tube([x+.018*Math.cos(hubAngle),radius+.018*Math.sin(hubAngle),side*.035],
      [x+rim*Math.cos(a),radius+rim*Math.sin(a),0],.0017,'#849095','metal',4);
  }
}

function drivetrain(batch,rear,axleY,crank) {
  const [x,y] = crank;
  batch.ring(x,y,.064,.080,.008,silver,'metal');
  batch.ring(rear,axleY,.056,.037,.007,'#717475','metal');
  batch.tube([rear,axleY,.043],[rear,axleY,.073],.047,'#838582','metal',16);
  batch.tube([rear,axleY,.066],[rear-.022,axleY-.083,.071],.016,black);
  batch.ring(rear-.022,axleY-.083,.071,.018,.006,black,'metal');
  for (const side of [-1,1]) {
    batch.tube([x,y+side*.078,.065],[rear,axleY+side*.036,.057],.004,black,'metal');
    const pedal = [x+side*.082,y+side*.122,side*.081];
    batch.tube([x,y,side*.054],pedal,.010,'#64686a','metal');
    batch.tube(pedal,[pedal[0],pedal[1],side*.144],.016,black,'rubber');
  }
}

function bicycle(batch,compact) {
  const radius = compact ? .225 : .345;
  const rear = compact ? -.448 : -.498, front = compact ? .456 : .50;
  const crank = [rear+.414,.285,0];
  const seat = [compact ? -.19 : -.22, compact ? .54 : .763,0];
  const head = [compact ? .32 : .348,compact ? .55 : .838,0];
  const crown = [compact ? .352 : .386,head[1]-.115,0];
  const frame = compact ? '#333638' : white;
  wheel(batch,rear,radius,compact ? .026 : .015,compact ? 20 : 28);
  wheel(batch,front,radius,compact ? .026 : .015,compact ? 20 : 28);
  batch.tube(crank,seat,.019,frame);
  batch.tube(crank,crown,.026,frame);
  if (!compact) batch.tube(seat,head,.016,frame);
  batch.tube(crown,head,.022,compact ? black : red);
  for (const side of [-1,1]) {
    const dropout = [rear,radius,side*.064];
    batch.tube(crank,dropout,.011,frame);
    batch.tube(seat,dropout,.0095,frame);
    if (!compact) {
      const stripeEnd = vector(seat).lerp(vector(dropout),.42).toArray();
      batch.tube(seat,stripeEnd,.0101,'#b95862');
    }
    batch.tube([front,radius,side*.048],crown,.013,black);
  }
  const saddleX = seat[0]-.038;
  batch.tube(seat,[saddleX,.936,0],.014,black);
  batch.oval([saddleX-.025,.953,0],[.088,.029,.069],black);
  batch.oval([saddleX+.045,.954,0],[.081,.018,.035],black);
  drivetrain(batch,rear,radius,crank);
  const bar = [compact ? .33 : .42,compact ? 1.027 : .936,0];
  batch.tube(head,[head[0]-.012,bar[1]-.03,0],.016,compact ? silver : black,'metal');
  batch.tube([head[0]-.012,bar[1]-.03,0],bar,.015,black);
  batch.tube([bar[0],bar[1],-.205],[bar[0],bar[1],.205],.011,silver,'metal');
  for (const side of [-1,1]) {
    const z = side*.203;
    if (compact) {
      batch.tube([bar[0],bar[1],z*.56],[bar[0]-.015,bar[1],z*1.28],.017,black,'rubber');
    } else {
      batch.bend([[bar[0],bar[1],z*.63],[bar[0]+.02,bar[1],z],
        [bar[0]+.072,bar[1]-.055,z],[bar[0]+.048,bar[1]-.112,z],
        [bar[0]-.025,bar[1]-.115,z]],.015,red,'rubber');
    }
    const hoodX = bar[0] + (compact ? -.006 : .049);
    batch.oval([hoodX,bar[1]-.008,z],[.026,.023,.014],black);
    batch.bend([[hoodX,bar[1]-.013,z],[hoodX+.017,bar[1]-.037,z],
      [hoodX+.009,bar[1]-.076,z]],.005,'#434749','metal');
    batch.bend([[bar[0]+.012,bar[1]-.017,z*.81],[bar[0]+.06,bar[1]-.092,z*.68],
      [head[0]+.04,crown[1]-.008,side*.027]],.003,black,'rubber');
  }
  if (!compact) {
    // U-lock carried on the down tube, with its crossbar above the crank.
    batch.bend([[.089,.495,-.043],[.050,.586,-.043],[.047,.616,-.043],
      [.068,.634,-.043],[.094,.624,-.043],[.144,.529,-.043]],.009,black,'rubber');
    batch.tube([.073,.488,-.043],[.162,.539,-.043],.015,black,'rubber');
    batch.tube(head,[head[0]-.095,head[1]-.011,0],.017,red);
    batch.tube(crown,[crown[0]-.064,crown[1]-.069,0],.027,red);
  }
}

// Small ellipses at the tire and foot contacts ground the parked bikes even
// on renderers with shadow maps disabled. All patches share a single mesh.
function contactPatches(points) {
  const positions = [], colors = [], indices = [];
  for (const [x,z,rx,rz] of points) {
    const center = positions.length / 3;
    positions.push(x,.002,z);
    colors.push(.08,.08,.08,.38);
    for (let i=0; i<16; i++) {
      const angle = i*Math.PI/8;
      positions.push(x+rx*Math.cos(angle),.002,z+rz*Math.sin(angle));
      colors.push(.08,.08,.08,0);
      indices.push(center,center+1+(i+1)%16,center+1+i);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors,4));
  geometry.setIndex(indices);
  return new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({
    vertexColors:true,transparent:true,depthWrite:false,
  }));
}

export function addBicycleParking(parent,colliders,x,z,environment) {
  const batch = new BicycleGeometry();
  // A galvanized curved stand with splayed bolt plates, seen in IMG_0212.
  batch.bend([[-.35,.016,0],[-.419,.24,0],[-.404,.56,0],[-.25,.771,0],
    [0,.848,0],[.25,.771,0],[.404,.56,0],[.419,.24,0],[.35,.016,0]],
    .025,'#a4aaa9','metal');
  for (const offset of [-.35,.35]) {
    batch.add('metal',silver,new THREE.BoxGeometry(.15,.014,.09).translate(offset,.008,0));
    for (const side of [-1,1]) {
      batch.tube([offset+side*.056,.014,0],[offset+side*.056,.023,0],.012,silver,'metal',6);
    }
  }
  function lean(compact,along,away,angle) {
    const lean = new THREE.Matrix4().makeRotationX(angle);
    batch.transform.makeTranslation(along,.005,away).multiply(lean);
    bicycle(batch,compact);
  }
  lean(false,.18,-.17,.10);
  lean(true,-.46,.18,-.09);
  const group = batch.finish(environment);
  group.add(contactPatches([[-.318,-.17,.14,.065],[.68,-.17,.14,.065],
    [-.908,.18,.11,.065],[-.004,.18,.11,.065],[-.35,0,.13,.075],[.35,0,.13,.075]]));
  group.position.set(x,0,z);
  parent.add(group);
  colliders.push({name:'Parked bicycles',minX:x-1.15,maxX:x+1.03,
    minZ:z-.30,maxZ:z+.38,top:1.06});
}
