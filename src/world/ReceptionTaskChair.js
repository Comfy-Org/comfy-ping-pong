import * as THREE from 'three';
import { contactPatches } from './CycleGeometry.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Matt's IMG_0214, glass-door end of the desk. Local +Z is the front.
// Seat, arm and back heights are estimated at 0.47, 0.67 and 1.10 m.
export function receptionChair(steel) {
  const chair = new THREE.Group();
  const grain=new THREE.TextureLoader().load(new URL('./textures/reception-chair-hide.webp',import.meta.url).href);
  grain.wrapS=grain.wrapT=THREE.RepeatWrapping;grain.anisotropy=4;
  const hide = new THREE.MeshStandardMaterial({color:'#29282c',roughness:.57,roughnessMap:grain,
    bumpMap:grain,bumpScale:.00032,envMapIntensity:.62});
  const welt = new THREE.MeshStandardMaterial({color:'#252423', roughness:.65});
  const frame = new THREE.MeshStandardMaterial({color:'#292b2b', roughness:.52});
  const tire = new THREE.MeshStandardMaterial({color:'#272725', roughness:.91});
  function mesh(geometry, material, x, y, z) {
    const part = new THREE.Mesh(geometry, material);
    part.position.set(x,y,z);
    part.castShadow = part.receiveShadow = true;
    chair.add(part);
    return part;
  }
  function rod(a,b,r,material) {
    const start=new THREE.Vector3(...a), end=new THREE.Vector3(...b);
    const axis=end.clone().sub(start), mid=start.add(end).multiplyScalar(.5);
    const part=mesh(new THREE.CylinderGeometry(r,r,axis.length(),10),material,mid.x,mid.y,mid.z);
    part.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),axis.normalize());
  }
  mesh(new THREE.CylinderGeometry(.036,.041,.18,16),frame,0,.28,0);
  mesh(new THREE.CylinderGeometry(.023,.025,.16,16),steel,0,.18,0);
  mesh(new THREE.CylinderGeometry(.052,.044,.056,16),steel,0,.118,0);
  // The bright ridge divides a polished upper face from the shaded, almost
  // vertical cheek. A short shoulder turns down over each twin caster.
  function castSpoke() {
    const positions=[];
    const stations=[[.027,.029,.111,.167],[.088,.023,.103,.147],
      [.242,.015,.082,.107],[.278,.012,.078,.101],[.284,.010,.066,.097]];
    const rings=stations.map(([z,w,low,high])=>[
      [-w,low,z],[-w,high-.014,z],[-.002,high,z],[w,high-.020,z],[w,low,z],
    ]);
    for(let k=1;k<rings.length;k++){
      for(let j=0;j<5;j++){
        const next=(j+1)%5;
        positions.push(...rings[k-1][j],...rings[k][j],...rings[k][next],
          ...rings[k-1][j],...rings[k][next],...rings[k-1][next]);
      }
    }
    const end=rings[rings.length-1];
    for(let j=1;j<4;j++) positions.push(...end[0],...end[j+1],...end[j]);
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    geometry.computeVertexNormals();
    return geometry;
  }
  const leg=castSpoke();
  const casterProfile=[[0,-.008],[.026,-.008],[.031,-.006],[.032,-.003],
    [.032,.003],[.031,.006],[.026,.008],[0,.008]].map(([r,y])=>new THREE.Vector2(r,y));
  const contacts=[[0,0,.25,.20]];
  for(let i=0;i<5;i++){
    const a=i*2*Math.PI/5+.28, dx=Math.sin(a), dz=Math.cos(a);
    contacts.push([dx*.281,dz*.281+.011,.043,.031]);
    // Flat die-cast spokes arch down towards a small swivelling twin wheel.
    mesh(leg,steel,0,0,0).rotation.y=a;
    rod([dx*.281,.089,dz*.281],[dx*.281,.048,dz*.281],.010,steel);
    const fork=mesh(new RoundedBoxGeometry(.023,.040,.046,2,.008),frame,
      dx*.281,.050,dz*.281+.011);
    fork.rotation.y=a;
    for(const side of [-1,1]){
      const wheel=mesh(new THREE.LatheGeometry(casterProfile,18),tire,
        dx*.281+dz*side*.011,.034,dz*.281-dx*side*.011+.011);
      wheel.rotation.order='YXZ';wheel.rotation.y=a;wheel.rotation.z=Math.PI/2;
    }
  }
  const shade=contactPatches(contacts);
  shade.position.y=.005;
  mesh(new RoundedBoxGeometry(.35,.075,.32,2,.024),frame,0,.366,-.018);
  rod([.037,.343,-.075],[.178,.333,.015],.008,steel);
  const lever=mesh(new RoundedBoxGeometry(.098,.018,.045,2,.008),frame,.19,.333,.017);
  lever.rotation.y=-.18;
  // Loft the pad from its underside to the dished top. Rings across the
  // top carry the depression beneath the sitter and the small side folds.
  const seatVertices=[],seatUV=[],seatFaces=[],seatEdge=[];
  const seatRings=[[.001,-.044],[.91,-.044],[.976,-.035],[1,-.014],[1,.009],
    [.98,.030],[.93,.042],[.82,.045],[.64,.045],[.44,.045],[.24,.045],[.001,.045]];
  const samples=64;
  for(let row=0;row<seatRings.length;row++){
    const [radius,y]=seatRings[row];
    for(let i=0;i<samples;i++){
      const angle=i*2*Math.PI/samples,dx=Math.cos(angle),dz=Math.sin(angle);
      const x=.25*radius*Math.sign(dx)*Math.abs(dx)**.40;
      const z=.222*radius*Math.sign(dz)*Math.abs(dz)**.40;
      const top=THREE.MathUtils.smoothstep(y,.006,.04);
      const hollow=Math.exp(-((x/.16)**2+((z+.03)/.15)**2));
      const fold=Math.exp(-(((Math.abs(x)-.19)/.045)**2))*Math.cos(59*z+16*Math.abs(x));
      const h=y+top*(-.018*hollow+.0026*fold);
      seatVertices.push(x,h,z);seatUV.push(x/.042,z/.042);
      if(row===4)seatEdge.push(new THREE.Vector3(x,h,z));
      if(row>0){
        const k=row*samples+i,n=row*samples+(i+1)%samples;
        seatFaces.push(k-samples,k,n,k-samples,n,n-samples);
      }
    }
  }
  for(let i=1;i<samples-1;i++){
    const last=(seatRings.length-1)*samples;
    seatFaces.push(0,i,i+1,last,last+i+1,last+i);
  }
  const padGeometry=new THREE.BufferGeometry();
  padGeometry.setAttribute('position',new THREE.Float32BufferAttribute(seatVertices,3));
  padGeometry.setAttribute('uv',new THREE.Float32BufferAttribute(seatUV,2));
  padGeometry.setIndex(seatFaces);padGeometry.computeVertexNormals();
  const cushion=mesh(padGeometry,hide,0,.441,.012);
  const lowerWelt=mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(seatEdge,true),
    samples,.002,4,true),welt,0,.441,.012);
  cushion.rotation.x=lowerWelt.rotation.x=.033;
  for(const side of [-1,1]){
    const column=mesh(new RoundedBoxGeometry(.042,.25,.061,2,.009),frame,side*.226,.498,-.094);
    column.rotation.z=-side*.13;
    mesh(new RoundedBoxGeometry(.033,.091,.044,2,.007),frame,side*.241,.619,-.094);
    const pad=mesh(new RoundedBoxGeometry(.063,.042,.243,3,.020),frame,side*.243,.658,-.017);
    pad.rotation.x=.045;
  }
  // Continuous upholstered surface. The front bows around the sitter and
  // gathers at the lumbar curve, with a narrow piped seam around the edge.
  const nx=48,ny=32,pos=[],uv=[],idx=[];
  function point(u,v,back=false){
    const corner=Math.max(0,(v-.84)/.16);
    const half=.223+.022*Math.sin(v*Math.PI)-.025*corner*corner;
    const x=u*half;
    const y=.475+.636*v-.025*Math.abs(u)**4*corner*corner;
    const sweep=-.145-.115*v+.072*u*u;
    const padding=.039+.029*Math.sin(v*Math.PI);
    // Both panels tuck into the middle seam. Diagonal gathers spread
    // toward the shoulders and disappear into the smoother rolled top.
    const t=Math.abs(u);
    const tuck=.012*Math.exp(-((u/.048)**2));
    const taper=.19+.43*v+(u<0?.06:-.04)*Math.sin(v*Math.PI);
    const groove=(center,width)=>Math.exp(-(((t-center)/width)**2));
    const inner=.016*groove(taper-.09,.095)-.020*groove(taper,.058);
    const outer=.012*groove(taper+.17,.085)-.015*groove(taper+.27,.071);
    const fold=(inner+outer)*Math.sin(Math.PI*v)**.72-tuck;
    return [x,y,back?sweep-.028:sweep+padding+fold];
  }
  for(const back of [false,true]){
    const start=pos.length/3;
    for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
      const pt=point(2*i/nx-1,j/ny,back);
      pos.push(...pt);uv.push(pt[0]/.042,pt[1]/.042);
      if(i && j){
        const d=start+j*(nx+1)+i,c=d-1,b=d-nx-1,a=b-1;
        if(back)idx.push(a,d,b,a,c,d);else idx.push(a,b,d,a,d,c);
      }
    }
  }
  const layer=(nx+1)*(ny+1),outline=[];
  for(let i=0;i<=nx;i++)outline.push(i);
  for(let j=1;j<=ny;j++)outline.push(j*(nx+1)+nx);
  for(let i=nx-1;i>=0;i--)outline.push(ny*(nx+1)+i);
  for(let j=ny-1;j>0;j--)outline.push(j*(nx+1));
  for(let k=0;k<outline.length;k++){
    const a=outline[k],b=outline[(k+1)%outline.length];
    idx.push(a,a+layer,b+layer,a,b+layer,b);
  }
  const back=new THREE.BufferGeometry();
  back.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  back.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  back.setIndex(idx);back.computeVertexNormals();mesh(back,hide,0,0,0);
  const crease=[];
  for(let j=0;j<=ny;j++){
    const [x,y,z]=point(0,j/ny);
    crease.push(new THREE.Vector3(x,y,z+.0006));
  }
  mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(crease),ny,.0014,4,false),welt,0,0,0);
  const seam=outline.map(i=>new THREE.Vector3(...pos.slice(i*3,i*3+3)));
  mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(seam,true),88,.0035,5,true),welt,0,0,0);
  // A folded length of red and ivory fabric hangs over the far side of
  // the back in IMG_0214. The attachment disappears behind the upholstery.
  const stripe=document.createElement('canvas');stripe.width=256;stripe.height=8;
  const print=stripe.getContext('2d');print.fillStyle='#bd343a';print.fillRect(0,0,256,8);
  for(const [start,width] of [[0,28],[62,17],[141,37],[235,21]]){
    print.fillStyle='#f0e5d5';print.fillRect(start,0,width,8);
  }
  const pattern=new THREE.CanvasTexture(stripe);pattern.colorSpace=THREE.SRGBColorSpace;
  pattern.wrapS=THREE.RepeatWrapping;pattern.anisotropy=4;
  const cloth=new THREE.MeshStandardMaterial({map:pattern,roughness:.91,side:THREE.DoubleSide});
  const drape=[],weave=[],triangles=[];
  const folds=24,rows=14;
  for(let j=0;j<=rows;j++){
    const v=j/rows,spread=THREE.MathUtils.smoothstep(v,0,.83);
    for(let k=0;k<=folds;k++){
      const u=k/folds,pleat=Math.sin((u*2.8+.14*v)*2*Math.PI);
      const hem=THREE.MathUtils.smoothstep(v,.79,1);
      const width=.026+.142*spread-.026*hem;
      const x=-.223-.009*v+(u-.45)*width;
      const y=.788-.258*v+hem*(.022*u+.016*Math.cos(2*Math.PI*u+.4));
      const z=-.266-.016*v+.020*pleat*spread+.017*hem;
      drape.push(x,y,z);weave.push(u+.08*v+.04*hem,v);
      if(j && k){const d=j*(folds+1)+k,b=d-folds-1;triangles.push(b-1,b,d,b-1,d,d-1);}
    }
  }
  const fabric=new THREE.BufferGeometry();
  fabric.setAttribute('position',new THREE.Float32BufferAttribute(drape,3));
  fabric.setAttribute('uv',new THREE.Float32BufferAttribute(weave,2));
  fabric.setIndex(triangles);fabric.computeVertexNormals();mesh(fabric,cloth,0,0,0);
  const strapPath=new THREE.CatmullRomCurve3([new THREE.Vector3(-.17,1.033,-.248),
    new THREE.Vector3(-.193,.94,-.279),new THREE.Vector3(-.222,.785,-.264)]);
  const strap=[],faces=[];
  for(let j=0;j<=8;j++){
    const {x,y,z}=strapPath.getPoint(j/8);
    strap.push(x-.009,y,z,x+.009,y,z+.003);
    if(j){const k=2*j;faces.push(k-2,k,k+1,k-2,k+1,k-1);}
  }
  const ribbon=new THREE.BufferGeometry();
  ribbon.setAttribute('position',new THREE.Float32BufferAttribute(strap,3));
  ribbon.setIndex(faces);ribbon.computeVertexNormals();
  const webbing=new THREE.MeshStandardMaterial({color:'#282722',side:THREE.DoubleSide,roughness:.93});
  mesh(ribbon,webbing,0,0,0);
  return {chair,shade,hide};
}
