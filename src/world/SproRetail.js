import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Tim D Coy's merchandise-wall view shows three floating cork shelves. Sizes
// and shelf spacing are estimated against the kettle, carafe and folded shirts.
export function buildSproRetail(cafe) {
  const rack=new THREE.Group();
  rack.rotation.y=-Math.PI/2;
  rack.position.set(cafe.bounds.maxX-.045,0,-7.68);
  cafe.group.add(rack);
  const bottom=1.13,middle=1.55,top=1.99;
  const cream=new THREE.MeshStandardMaterial({color:'#ecdcc0',roughness:.78,side:THREE.DoubleSide});
  const graphite=new THREE.MeshStandardMaterial({color:'#3d4547',roughness:.50});
  const kraft=new THREE.MeshStandardMaterial({color:'#bb9d7d',roughness:.76});
  const glass=new THREE.MeshPhongMaterial({color:'#d5ded9',transparent:true,opacity:.26,
    shininess:92,side:THREE.DoubleSide,depthWrite:false});

  function add(geometry,material,x,y,z) {
    const mesh=new THREE.Mesh(geometry,material);
    mesh.position.set(x,y,z);rack.add(mesh);return mesh;
  }
  const box=(w,h,d,mat,x,y,z)=>add(new THREE.BoxGeometry(w,h,d),mat,x,y,z);
  function turn(profile,mat,x,y,z) {
    return add(new THREE.LatheGeometry(profile.map(([r,h])=>new THREE.Vector2(r,h)),18),mat,x,y,z);
  }
  function wire(points,radius,mat,x,y,z) {
    const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
    return add(new THREE.TubeGeometry(curve,14,radius,7,false),mat,x,y,z);
  }
  // Scale the speckle in metres on each face so the narrow exposed edges
  // carry the same grain as the top of the shelf.
  for(const y of [bottom,middle,top]){
    const shelf=box(2.85,.065,.37,cafe.cork,0,y-.0325,.185),g=shelf.geometry;
    const normals=g.getAttribute('normal'),pos=g.getAttribute('position'),uv=g.getAttribute('uv');
    for(let i=0;i<uv.count;i++){
      const u=Math.abs(normals.getX(i))>.5 ? pos.getZ(i) : pos.getX(i);
      const v=Math.abs(normals.getY(i))>.5 ? pos.getZ(i) : pos.getY(i);
      uv.setXY(i,u*2.4,v*2.4);
    }
  }
  cafe.block(cafe.bounds.maxX-.415,cafe.bounds.maxX,-9.105,-6.255,top,'SPRO retail shelves');

  // Two pour-over cones, a gooseneck kettle and the clear glass server.
  for(const x of [-1.22,-1.055]){
    turn([[0,0],[.049,0],[.058,.008],[.031,.015],[.027,.031],
      [.076,.119],[.074,.122],[.026,.038],[.013,.026]],cafe.bronze,x,middle,.23);
  }
  const kx=.12;
  turn([[0,0],[.137,0],[.139,.024],[.132,.03],[0,.03]],graphite,kx,middle,.21);
  turn([[.085,.032],[.10,.049],[.09,.105],[.059,.218],[.060,.257],
    [.055,.264],[.036,.265],[.034,.273],[0,.273]],graphite,kx,middle,.21);
  turn([[.024,.271],[.025,.280],[.018,.286],[0,.286]],kraft,kx,middle,.21);
  wire([[-.078,.085,0],[-.13,.101,0],[-.159,.177,0],[-.19,.250,0],[-.217,.268,0]],
    .010,graphite,kx,middle,.21);
  wire([[.061,.220,0],[.102,.224,0],[.135,.215,0],[.157,.178,0],[.182,.107,0]],
    .017,kraft,kx,middle,.21);
  wire([[.10,.015,0],[.23,.010,-.011],[.31,.033,-.052],[.38,.017,-.022],[.27,.008,0]],
    .005,cafe.black,kx,middle,.21);
  const cx=.73;
  turn([[0,.004],[.086,.004],[.096,.013],[.093,.047],[.06,.120],[.067,.147],
    [.071,.153],[.068,.155],[.061,.147]],glass,cx,middle,.21);
  wire([[.059,.129,0],[.111,.129,0],[.125,.091,0],[.109,.052,0],[.087,.037,0]],
    .006,glass,cx,middle,.21);

  // Folded cloth, a low cap and two cream books on the bottom shelf.
  for(const [x,y,mat,angle] of [[-.71,0,cream,.05],[-.68,.029,graphite,-.045],
    [-.27,0,graphite,.035],[-.29,.029,cafe.red,-.055]]){
    const fold=add(new RoundedBoxGeometry(.34,.036,.23,2,.014),mat,x,bottom+.019+y,.21);
    fold.rotation.y=angle;
  }
  const cap=add(new THREE.SphereGeometry(1,18,9,0,2*Math.PI,0,Math.PI/2),cafe.bronze,.27,bottom,.19);
  cap.scale.set(.105,.113,.10);
  const bill=add(new THREE.SphereGeometry(1,16,6),cafe.bronze,.26,bottom+.009,.286);
  bill.scale.set(.108,.010,.093);
  for(let i=0;i<2;i++)box(.35,.032,.221,cream,.91,bottom+.017+i*.034,.21).rotation.y=.018*i;
  for(const x of [.83,.97])turn([[.055,0],[.053,.104],[.050,.105],[.052,.008]],glass,x,bottom+.068,.19);

  // An open book leans back on the top shelf. Four narrow cartons stand
  // beside it. Only the blocks of printed color resolve in the source.
  for(const side of [-1,1]){
    const page=box(.165,.225,.014,cream,-.12+.082*side,top+.120,.15);
    page.rotation.set(-.40,-side*.135,0);
    const print=box(.107,.110,.003,side<0?graphite:kraft,-.12+.082*side,top+.129,.162);
    print.rotation.copy(page.rotation);
  }
  for(let i=0;i<4;i++){
    const x=.53+i*.083;
    box(.080,.219,.074,cream,x,top+.1095,.13);
    box(.077,.095,.003,i%2?kraft:cafe.red,x,top+.049,.168);
  }
  // The pale folded forms on the three levels have a high central spine.
  const paper=new THREE.BufferGeometry();
  paper.setAttribute('position',new THREE.Float32BufferAttribute([
    -.13,0,.059,-.055,.026,-.045,.025,.143,-.018,
    -.13,0,.059,.025,.143,-.018,-.026,.063,.087,
    -.026,.063,.087,.025,.143,-.018,.097,.105,.012,
    -.026,.063,.087,.097,.105,.012,.108,0,.071,
  ],3));paper.computeVertexNormals();
  for(const [x,y] of [[-1.12,bottom],[-.69,middle],[-.96,top]])add(paper,cream,x,y,.20);
}
