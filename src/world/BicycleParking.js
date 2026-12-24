import * as THREE from 'three';
import { CycleGeometry, contactPatches } from './CycleGeometry.js';

const vector = coords => new THREE.Vector3(...coords);
const silver = '#aeb5b8', black = '#222327', rubber = '#242329';
const white = '#e5e4dd', red = '#ae3243';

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

// The compact bike in IMG_0212 has two staggered rows of shoulder knobs.
// Seat each block in the rounded casing and batch it with the tire rubber.
function compactTread(batch,x,radius) {
  const pitch=2*Math.PI/36;
  for (const side of [-1,1]) {
    for (let i=0;i<36;i++) {
      const angle=(i+(side>0 ? .5 : 0))*pitch;
      const block=new THREE.BoxGeometry(.017,.007,.012);
      block.rotateY(side*.38).rotateX(side*.48).translate(0,radius-.003,side*.014);
      batch.add('rubber','#343437',block.rotateZ(angle).translate(x,radius,0));
    }
  }
}

function drivetrain(batch,rear,axleY,crank,compact) {
  const [x,y] = crank;
  batch.ring(x,y,.064,.080,.008,silver,'metal');
  if (!compact) {
    // The exposed crank on the white road bike has a second chainring and
    // a silver spider. The bolt circle is estimated against the pedal.
    batch.ring(x,y,.055,.061,.005,'#8e918e','metal');
    for(let i=0;i<5;i++){
      const a=2*Math.PI*i/5+.29, dx=Math.cos(a),dy=Math.sin(a);
      batch.tube([x+.017*dx,y+.017*dy,.064],[x+.071*dx,y+.071*dy,.064],.0075,silver,'metal');
      batch.tube([x+.061*dx,y+.061*dy,.069],[x+.061*dx,y+.061*dy,.073],.005,'#676965','metal',8);
    }
    batch.tube([x,y,.052],[x,y,.076],.022,silver,'metal');
  }
  batch.ring(rear,axleY,.056,.037,.007,'#717475','metal');
  // The rear sprockets taper out to the derailleur cage. The lower chain
  // returns via its jockey wheel, clear of the chainstay and the spokes.
  for(let i=0;i<5;i++){
    const z=.041+i*.005;
    batch.tube([rear,axleY,z],[rear,axleY,z+.003],.049-i*.0048,'#96938a','metal',16);
  }
  const upper=[rear+.011,axleY-.052,.068],lower=[rear-.031,axleY-.120,.071];
  batch.tube([rear,axleY,.066],upper,.012,black);
  for(const [cx,cy,cz] of [upper,lower]){
    batch.ring(cx,cy,cz,.016,.004,black,'rubber');
    batch.tube([cx,cy,cz-.009],[cx,cy,cz+.010],.005,silver,'metal',8);
  }
  for(const dz of [-.007,.007]){
    batch.tube([upper[0],upper[1],upper[2]+dz],[lower[0],lower[1],lower[2]+dz],.005,black,'metal');
  }
  const chain='#514e46';
  batch.tube([x,y+.078,.065],[rear,axleY+.037,.057],.003,chain,'metal',5);
  batch.bend([[rear-.032,axleY-.017,.057],[rear-.022,axleY-.034,.061],
    [upper[0]+.015,upper[1]+.003,.066],[upper[0]+.013,upper[1]-.010,.068],
    [lower[0]-.015,lower[1]+.006,.071],[lower[0]-.014,lower[1]-.009,.071],
    [lower[0],lower[1]-.017,.071]],.003,chain,'metal');
  batch.tube([lower[0],lower[1]-.017,.071],[x,y-.078,.065],.003,chain,'metal',5);
  for (const side of [-1,1]) {
    const pedal = [x+side*(compact ? .082 : .009),y+side*(compact ? .122 : .158),side*.081];
    if(compact)batch.tube([x,y,side*.054],pedal,.010,'#64686a','metal');
    else {
      const base=vector([x,y,side*.067]),axis=vector(pedal).sub(base);
      const arm=new THREE.LatheGeometry([[.013,0],[.017,.09],[.011,.68],[.012,.92],[.009,1]]
        .map(([r,t])=>new THREE.Vector2(r,t*axis.length())),12);
      arm.scale(1,1,.58).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),axis.normalize()));
      batch.add('metal','#c9ccc4',arm.translate(base.x,base.y,base.z));
    }
    batch.tube(pedal,[pedal[0],pedal[1],side*.146],.009,silver,'metal');
    for(const end of [-1,1]){
      const inner=side*.096,outer=side*.164;
      batch.tube([pedal[0]+end*.042,pedal[1],inner],[pedal[0]+end*.042,pedal[1],outer],.006,black,'rubber',4);
      batch.tube([pedal[0]-.043,pedal[1],end===1?outer:inner],
        [pedal[0]+.043,pedal[1],end===1?outer:inner],.006,black,'rubber',4);
    }
  }
}

// IMG_0212, the road bike on the near side of the stand. The down tube
// widens in profile at the head tube and narrows across the frame.
function roadDownTube(batch, crank, crown) {
  const direction = vector(crown).sub(vector(crank));
  const length = direction.length();
  const orientation = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0), direction.normalize());
  const offset = vector(crank);
  const profile = [[.0,.022],[.09,.031],[.70,.037],[.91,.038],[1,.025]];
  const form = new THREE.LatheGeometry(profile.map(([t,r])=>new THREE.Vector2(r,t*length)),16);
  form.scale(1,1,.77).applyQuaternion(orientation).translate(offset.x,offset.y,offset.z);
  batch.add('paint',white,form);
}

function wrappedDrop(batch, bar, side) {
  const z=side*.203;
  const controls=[[bar[0],bar[1],z*.31],[bar[0],bar[1],z*.66],
    [bar[0]+.02,bar[1],z],[bar[0]+.072,bar[1]-.055,z],
    [bar[0]+.048,bar[1]-.112,z],[bar[0]-.025,bar[1]-.115,z]];
  const centerline = new THREE.CatmullRomCurve3(controls.map(vector));
  batch.add('rubber','#c54d5c',new THREE.TubeGeometry(centerline,40,.015,10,false));
  // The overlapping tape edge spirals continuously from the top to the plug.
  const samples=96, turns=16, basis=centerline.computeFrenetFrames(samples,false);
  const seam=[];
  for(let i=0;i<=samples;i++){
    const a=side*2*Math.PI*turns*i/samples;
    seam.push(centerline.getPointAt(i/samples)
      .addScaledVector(basis.normals[i],.0149*Math.cos(a))
      .addScaledVector(basis.binormals[i],.0149*Math.sin(a)));
  }
  batch.add('rubber','#a94553',new THREE.TubeGeometry(new THREE.CatmullRomCurve3(seam),samples,.0011,4,false));
  batch.tube([bar[0]-.03,bar[1]-.115,z],controls.at(-1),.0155,'#47484a','rubber');
  batch.tube([bar[0],bar[1],z*.275],controls[0],.0155,black,'rubber');
}

function roadFrontBrake(batch, front, radius, crown, bar) {
  const x=crown[0]+.028, y=2*radius-.021;
  // Arms straddle the wheel. The cable housing ends at the barrel adjuster.
  for(const side of [-1,1]){
    batch.bend([[x,y+.035,side*.012],[x+.010,y+.023,side*.030],
      [x+.009,y-.009,side*.038],[x+.015,y-.031,side*.029]],.006,'#474b4a','metal');
    batch.tube([x+.017,y-.029,side*.026],[x+.053,y-.020,side*.026],.006,black,'rubber');
  }
  batch.tube([x-.021,y+.028,0],[x+.016,y+.028,0],.008,silver,'metal');
  batch.bend([[bar[0]+.049,bar[1]-.018,-.193],[front+.096,.886,-.122],
    [front+.089,.781,-.065],[x+.011,y+.054,-.032]],.0032,black,'rubber');
  batch.tube([x+.011,y+.044,-.032],[x+.011,y+.056,-.032],.005,silver,'metal');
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
  if (compact) batch.tube(crank,crown,.026,frame);
  else roadDownTube(batch,crank,crown);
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
  for(const side of [-1,1]){
    batch.bend([[saddleX+.062,.94,side*.017],[saddleX+.010,.921,side*.021],
      [saddleX-.041,.921,side*.022],[saddleX-.069,.938,side*.039]],.0035,silver,'metal');
  }
  drivetrain(batch,rear,radius,crank,compact);
  const bar = [compact ? .33 : .42,compact ? 1.027 : .936,0];
  batch.tube(head,[head[0]-.012,bar[1]-.03,0],.016,compact ? silver : black,'metal');
  batch.tube([head[0]-.012,bar[1]-.03,0],bar,.015,black);
  batch.tube([bar[0],bar[1],-.205],[bar[0],bar[1],.205],.011,silver,'metal');
  if (!compact) {
    // Exposed aluminium at the middle of the red wrap, with the short
    // four-bolt face plate visible from the lobby side of the bike.
    batch.tube([bar[0],bar[1],-.021],[bar[0],bar[1],.021],.0175,'#999f9e','metal',14);
    for(const z of [-.014,.014]){
      for(const dy of [-.010,.010]){
        batch.tube([bar[0]+.009,bar[1]+dy,z],[bar[0]+.019,bar[1]+dy,z],.0035,silver,'metal',6);
      }
    }
  }
  for (const side of [-1,1]) {
    const z = side*.203;
    if (compact) {
      batch.tube([bar[0],bar[1],z*.56],[bar[0]-.015,bar[1],z*1.28],.017,black,'rubber');
    } else {
      wrappedDrop(batch,bar,side);
    }
    const hoodX = bar[0] + (compact ? -.006 : .049);
    batch.oval([hoodX,bar[1]-.008,z],[.026,.023,.014],black);
    batch.bend([[hoodX,bar[1]-.013,z],[hoodX+.017,bar[1]-.037,z],
      [hoodX+.009,bar[1]-.076,z]],.005,'#434749','metal');
    if (compact || side>0) batch.bend([[bar[0]+.012,bar[1]-.017,z*.81],[bar[0]+.06,bar[1]-.092,z*.68],
      [head[0]+.04,crown[1]-.008,side*.027]],.003,black,'rubber');
  }
  if(compact){
    for(const x of [rear,front]) compactTread(batch,x,radius);
    for(const side of [-1,1]){
      batch.bend([[saddleX-.034,.973,side*.040],[saddleX-.023,.965,side*.061],
        [saddleX-.015,.952,side*.068]],.0045,'#d8d7ce','rubber');
    }
    // IMG_0212: a long pale reflector hangs on the little rear wheel,
    // with a red rear light just below the saddle on the exposed post.
    batch.add('paint','#deded2',new THREE.BoxGeometry(.019,.116,.010)
      .rotateZ(-.10).translate(rear-.090,radius-.037,-.019));
    batch.tube([saddleX+.009,.811,0],[saddleX-.028,.811,0],.014,black);
    batch.oval([saddleX-.039,.815,0],[.014,.022,.026],'#973a31');
    batch.tube([head[0]-.010,.878,0],[head[0]-.010,.914,0],.017,'#d7d6d0','paint');
  }else{
    // A red band above each dark fork blade and a pale rear brake bridge.
    for(const side of [-1,1]){
      const axle=vector([front,radius,side*.048]),fork=vector(crown);
      batch.tube(axle.clone().lerp(fork,.67).toArray(),axle.lerp(fork,.88).toArray(),.014,red);
    }
    roadFrontBrake(batch,front,radius,crown,bar);
    // Thin red lining on the top tube in the doorway photograph. The end
    // stops short of the socket at the seat; the small print is unresolved.
    for(const side of [-1,1]){
      const line=t=>vector(seat).lerp(vector(head),t).add(vector([0,.013,side*.008])).toArray();
      batch.tube(line(.17),line(.79),.0024,'#ad6069','paint',5);
    }
    // The pale band at the bottom of the seat tube carries the front
    // derailleur. Its folded cage straddles the upper chain just aft of the crank.
    const mount=t=>vector(crank).lerp(vector(seat),t).toArray();
    batch.tube(mount(.18),mount(.23),.021,'#b8bcb5','metal',12);
    batch.tube(mount(.205),[crank[0]-.051,crank[1]+.099,.049],.007,'#797e79','metal',8);
    for(const depth of [.055,.073]){
      batch.bend([[crank[0]-.074,crank[1]+.086,depth],[crank[0]-.051,crank[1]+.096,depth],
        [crank[0]-.018,crank[1]+.092,depth],[crank[0]+.005,crank[1]+.077,depth]],.0045,silver,'metal');
    }
    batch.tube([crank[0]-.072,crank[1]+.085,.055],[crank[0]-.072,crank[1]+.085,.073],.0045,silver,'metal');
    batch.bend([[head[0]+.016,head[1]-.022,-.021],[head[0]-.071,head[1]+.108,-.074],
      [bar[0]-.032,bar[1]+.063,-.154],[bar[0]+.011,bar[1]+.006,-.188]],.0024,black,'rubber');
    const postTop=vector([saddleX,.936,0]),postBase=vector(seat);
    batch.tube(postBase.clone().lerp(postTop,.31).toArray(),postBase.clone().lerp(postTop,.43).toArray(),
      .0146,'#e3e2dd','paint');
    batch.tube(seat,postBase.clone().lerp(postTop,.09).toArray(),.020,'#585c58','metal');
    const brakeX=rear+.108,brakeY=radius*1.91;
    batch.tube([brakeX,brakeY,-.039],[brakeX,brakeY,.039],.009,'#b6b6ae','metal');
    for(const side of [-1,1])
      batch.tube([brakeX,brakeY,side*.029],[brakeX-.012,brakeY-.052,side*.024],.005,black,'metal');
    // Seen from the lobby, the shackle crosses the white tube nearly level.
    // It wraps both the tube and the galvanized stand behind it.
    batch.bend([[.044,.58,-.061],[.27,.58,-.061],[.342,.58,-.035],
      [.368,.58,.041],[.342,.58,.124],[.27,.58,.148],[.044,.58,.148]],
      .0075,black,'rubber');
    batch.add('rubber','#393a3b',new THREE.BoxGeometry(.030,.036,.238)
      .translate(.045,.58,.043));
    batch.tube([.045,.58,-.077],[.045,.58,-.082],.011,silver,'metal');
    batch.tube(head,[head[0]-.095,head[1]-.011,0],.017,red);
    batch.tube(crown,[crown[0]-.064,crown[1]-.069,0],.027,red);
  }
  return [rear,front];
}

// IMG_0212 resolves a broad galvanized face and a narrow chamfer around the
// arch. Each end bends outward before flattening onto a bolted shoe.
function rackArch() {
  const curve=new THREE.CatmullRomCurve3([
    [-.314,.021],[-.363,.065],[-.408,.149],[-.442,.324],[-.421,.532],[-.316,.709],
    [-.158,.814],[0,.845],[.158,.814],[.316,.709],[.421,.532],[.442,.324],
    [.408,.149],[.363,.065],[.314,.021],
  ].map(([x,y])=>new THREE.Vector3(x,y,0)));
  const section=[[-.020,-.027],[-.015,-.032],[.015,-.032],[.020,-.027],
    [.020,.027],[.015,.032],[-.015,.032],[-.020,.027]];
  const positions=[],indices=[],steps=48;
  const rings=Array.from({length:steps+1},(_,i)=>{
    const center=curve.getPointAt(i/steps),dir=curve.getTangentAt(i/steps);
    return section.map(([across,z])=>{
      const x=center.x-dir.y*across,y=center.y+dir.x*across;
      if(i===0 || i===steps)return [x+(.014-y)*dir.x/dir.y,.014,z];
      return [x,y,z];
    });
  });
  // Split the eight longitudinal faces at their bevels, but share normals
  // along the curve so a highlight tracks continuously over the crown.
  for(let j=0;j<section.length;j++){
    const start=positions.length/3,next=(j+1)%section.length;
    for(let i=0;i<=steps;i++){
      positions.push(...rings[i][j],...rings[i][next]);
      if(i===steps)continue;
      const k=start+2*i;
      indices.push(k,k+1,k+2,k+1,k+3,k+2);
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setIndex(indices);geo.computeVertexNormals();
  return geo;
}

export function addBicycleParking(parent,colliders,x,z,environment) {
  const batch = new CycleGeometry();
  batch.add('metal','#bec2be',rackArch());
  const contacts=[[0,0,.64,.27,.20]];
  for(const offset of [-.318,.318]){
    contacts.push([offset,0,.18,.105,.68]);
    batch.add('metal',silver,new THREE.BoxGeometry(.158,.013,.092).translate(offset,.008,0));
    for(const x of [offset-.056,offset+.056]){
      batch.tube([x,.014,0],[x,.018,0],.016,'#82898a','metal',14);
      batch.tube([x,.018,0],[x,.025,0],.010,silver,'metal',6);
    }
  }
  function lean(compact,along,away,angle) {
    const lean = new THREE.Matrix4().makeRotationX(angle);
    batch.transform.makeTranslation(along,.005,away).multiply(lean);
    for(const axle of bicycle(batch,compact)){
      const x=along+axle;
      contacts.push([x,away,.23,.12,.29],[x,away,.117,.052,.66],[x,away,.06,.024,.88]);
    }
  }
  lean(false,.18,-.17,.10);
  lean(true,-.46,.18,-.09);
  const group = batch.finish('Spear bicycle parking',environment);
  group.add(contactPatches(contacts));
  group.position.set(x,0,z);
  parent.add(group);
  colliders.push({name:'Parked bicycles',minX:x-1.15,maxX:x+1.03,
    minZ:z-.30,maxZ:z+.38,top:1.06});
}
