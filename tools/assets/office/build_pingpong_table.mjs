// Folding table in the 0:28 walkthrough frame. Keep the existing playing
// dimensions and separate net. Undercarriage dimensions are photo estimates.
import { THREE, box, prop, rod, span } from './kit.mjs';

const table=prop('pingpong_table',{surface:{roughness:.56},hardware:{metalness:.30,roughness:.48}});
const ply='#222426', enamel='#242627', rubber='#222324', nickel='#a6a7a2';
const halfWidth=.7625, halfLength=1.37, top=.76;
const metal=(a,b,r,color=nickel)=>table.add('hardware',color,rod(a,b,r,12),{crease:65});

// All stencil geometry shares the enamel batch. Local X runs along the end
// rail and local Y up the face. The crest and lettering are traced by eye.
function makerMark(y,z,width,side) {
  const ink='#e9e8df';
  const at=new THREE.Matrix4().makeRotationY(side>0?0:Math.PI);
  at.scale(new THREE.Vector3(width,width,width));
  at.setPosition(0,y,z);
  const face=points=>{
    const shape=new THREE.Shape(points.map(([x,h])=>new THREE.Vector2(x-.5,h)));
    table.add('satin',ink,new THREE.ShapeGeometry(shape),{at});
  };
  face([[.0,0],[.071,.14],[.157,0],[.112,0],[.07,.071],[.042,0]]);
  face([[.17,.115],[.213,.115],[.213,.038],[.20,.012],[.178,0],[.133,0],[.126,.030],[.163,.030],[.17,.041]]);
  for(const x of [.314,.495]){
    const ring=new THREE.RingGeometry(.047,.078,28).scale(1,.78,1).translate(x-.5,.058,0);
    table.add('satin',ink,ring,{at});
  }
  face([[.598,.115],[.635,.115],[.635,.030],[.730,.030],[.730,0],[.598,0]]);
  face([[.744,0],[.815,.115],[.856,.115],[.928,0],[.886,0],[.835,.083],[.783,0]]);
  face([[.79,.027],[.805,.051],[.862,.051],[.876,.027]]);
}

for(const side of [-1,1]){
  const end=side*halfLength;
  const halfCenter=side*(halfLength/2+.0005);
  table.add('surface','#3f5362',box(halfWidth*2,.022,halfLength-.001,.001)
    .translate(0,top-.011,halfCenter));
  // Lines are flush to within a tenth of a millimetre; the two top halves
  // divide at the existing net and carry the narrow longitudinal centre line.
  for(const [x,width] of [[-halfWidth+.009,.018],[0,.003],[halfWidth-.009,.018]])
    table.add('surface','#e9e8de',box(width,.0001,halfLength-.002)
      .translate(x,top+.00004,halfCenter));
  table.add('surface','#e9e8de',box(2*halfWidth-.036,.0001,.018)
    .translate(0,top+.00005,end-side*.009));
  const apronZ=side*(halfLength-.016);
  table.add('satin',ply,box(2*halfWidth-.004,.042,.030,.002).translate(0,.721,apronZ));
  makerMark(.702,apronZ+side*.016,.185,side);
  for(const x of [-.744,.744])
    table.add('satin',ply,box(.032,.043,halfLength-.035,.002).translate(x,.721,halfCenter));
  const legZ=side*1.18, innerZ=side*.32;
  for(const x of [-.601,.601]){
    table.add('satin',enamel,box(.031,.688,.034,.002).translate(x,.360,legZ));
    table.add('satin',rubber,box(.036,.023,.040,.003).translate(x,.0115,legZ));
    table.add('satin',enamel,box(.018,.028,.66,.002).translate(x,.385,side*.86));
    metal([x,.395,side*.66],[x,.687,side*.40],.005,'#80483f');
    metal([x-.019,.399,legZ],[x+.019,.399,legZ],.008);
  }
  table.add('satin',enamel,box(1.194,.104,.022,.002).translate(0,.563,legZ));
  makerMark(.538,legZ+side*.012,.383,side);
  // The inner carriage carries the wheels while the outer legs rest directly
  // on the floor. Red folding stays are visible below the right corner.
  for(const x of [-.489,.489]){
    table.add('satin',enamel,box(.038,.560,.049,.003).translate(x,.424,innerZ));
    table.add('satin',enamel,box(.046,.042,.295,.002).translate(x,.137,innerZ));
    for(const offset of [-.109,.109]){
      const z=innerZ+offset;
      table.add('hardware',nickel,span([x-.021,.067,z-.021],[x+.021,.116,z+.019],.003));
      metal([x-.019,.048,z],[x+.019,.048,z],.047,rubber);
      metal([x-.021,.048,z],[x+.021,.048,z],.012);
    }
  }
  table.add('satin',enamel,box(.985,.036,.038,.002).translate(0,.274,innerZ));
}
await table.save(process.argv[2] ?? 'public/assets/office/pingpong_table.glb',{size:[1.525,.76,2.74]});
