// Jeff Brees' Crab Topiary (2003). Proportions estimated from the Port's
// catalog and the plaza photographs by Michael Rivera and besopha.
import * as THREE from 'three';

export const benchRadius=2.76;
const tau=2*Math.PI;
export function crabBedRing(radius){
  return Array.from({length:8},(_,i)=>{
    const angle=tau*(i+.5)/8;
    return [radius*Math.cos(angle),radius*Math.sin(angle)];
  });
}

export function buildCrabTopiary(batch,w,solid,parent,environment){
  const p=(x,y,d)=>w.point(x,y,d);
  const iron=solid('#454949',.42),bronze=solid('#656456',.40),stud=solid('#8e9385',.38);
  for(const m of [iron,bronze,stud]){
    m.metalness=.51;m.envMap=environment;m.envMapIntensity=.81;
  }
  const boards=['#794835','#895139','#704433'].map(c=>solid(c)),corners=solid('#393838');
  const woodgrain=new THREE.TextureLoader().load(new URL('./textures/marina-cut-timbers.webp',import.meta.url).href);
  woodgrain.colorSpace=THREE.SRGBColorSpace;woodgrain.wrapS=woodgrain.wrapT=THREE.RepeatWrapping;
  woodgrain.repeat.set(.5,1.3);woodgrain.anisotropy=4;
  for(const mat of boards){mat.map=woodgrain;mat.userData.wallTiling=true;mat.userData.wallBasis=[w.tx,w.tz];mat.color.multiplyScalar(2.25);}
  const soil=solid('#52603b'),stem=solid('#506243');
  const leaves=['#58602f','#737840','#a2a856','#507437','#996756','#898155'].map(c=>solid(c));
  const petals=['#e6e3ce','#cb5953','#e39198','#c33c45'].map(c=>solid(c));
  let seed=39;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  function ringSection(mat,r0,y0,r1,y1){
    const lo=crabBedRing(r0),hi=crabBedRing(r1);
    for(let i=0;i<8;i++){
      const j=(i+1)%8;
      batch.quad(mat,p(lo[i][0],y0,lo[i][1]),p(lo[j][0],y0,lo[j][1]),
        p(hi[j][0],y1,hi[j][1]),p(hi[i][0],y1,hi[i][1]));
    }
  }
  function surface(mat,radius,y){
    batch.floor(mat,crabBedRing(radius).map(([x,d])=>{const [u,,v]=p(x,y,d);return [u,v];}),y);
  }
  // Outer cantilevered bench, raised flower trough, and separate timber pedestal.
  ringSection(corners,2.18,.065,2.18,.41);
  for(let i=0;i<3;i++){
    const r=2.31+i*.15;
    ringSection(boards[i],r,.46,r+.14,.46);
    ringSection(boards[2],r+.14,.39,r+.14,.46);
  }
  for(let i=0;i<3;i++)ringSection(boards[i],2.26,.40+i*.12,2.26,.513+i*.12);
  ringSection(boards[1],2.26,.76,2.14,.76);surface(soil,2.18,.714);
  const pedestal=.97;
  w.box(boards[0],-pedestal,pedestal,.71,1.43,-.79,.79);
  w.box(boards[2],-1.03,1.03,1.42,1.53,-.84,.84);
  for(let y=.83;y<1.40;y+=.145)w.box(boards[2],-.95,.95,y,y+.009,.79,.795);
  for(const x of [-.96,.96])w.box(corners,x-.035,x+.035,.72,1.42,.788,.80);
  for(const x of [-.94,.94])for(const d of [-.76,.76])w.box(corners,x-.04,x+.04,.71,1.43,d-.04,d+.04);

  function rosette(mat,x,y,d,r){
    for(let j=0;j<6;j++){
      const a=j*tau/6,cs=Math.cos(a),sn=Math.sin(a);
      batch.quad(mat,p(x,y,d),p(x+r*(.48*cs-.23*sn),y+r*.39,d+r*(.48*sn+.23*cs)),
        p(x+r*cs,y+r*.54,d+r*sn),p(x+r*(.48*cs+.23*sn),y+r*.31,d+r*(.48*sn-.23*cs)));
    }
  }
  for(let i=0;i<310;i++){
    const a=random()*tau,r=1.1+random()*.96,x=r*Math.cos(a),d=r*Math.sin(a);
    rosette(stem,x,.72,d,.11+random()*.095);
    if(i%3!==0)rosette(petals[Math.floor(random()*4)],x,.815+random()*.06,d,.044+random()*.035);
  }
  // Sweep oval cross sections along each forged limb. The arms flare on
  // approach to the hinged jaws, then end in separate, flattened curved tips.
  const parts=new Map();
  function limb(mat,knots){
    if(!parts.has(mat))parts.set(mat,{vertices:[],indices:[]});
    const {vertices,indices}=parts.get(mat);
    const curve=new THREE.CatmullRomCurve3(knots.map(([x,y,d])=>new THREE.Vector3(x,y,d)),false,'centripetal');
    const count=5*(knots.length-1),sides=14,base=vertices.length/3;
    for(let i=0;i<=count;i++){
      const t=i/count,q=curve.getPoint(t),axis=curve.getTangent(t);
      const normal=new THREE.Vector3(-axis.y,axis.x,0).normalize(),across=axis.clone().cross(normal).normalize();
      const j=Math.min(knots.length-2,Math.floor(i/5)),f=i/5-j;
      const width=THREE.MathUtils.lerp(knots[j][3],knots[j+1][3],f),thick=THREE.MathUtils.lerp(knots[j][4],knots[j+1][4],f);
      const ring=Array.from({length:sides},(_,k)=>{
        const v=q.clone().addScaledVector(normal,width*Math.cos(tau*k/sides)).addScaledVector(across,thick*Math.sin(tau*k/sides));
        return p(v.x,v.y,v.z);
      });
      for(const vertex of ring)vertices.push(...vertex);
      const at=base+i*sides;
      if(i>0)for(let k=0;k<sides;k++){
        const next=(k+1)%sides;
        indices.push(at-sides+k,at-sides+next,at+k,at-sides+next,at+next,at+k);
      }
      if(i===0 || i===count)for(let k=1;k<sides-1;k++){
        if(i===0)indices.push(at,at+k+1,at+k);else indices.push(at,at+k,at+k+1);
      }
    }
  }
  for(const side of [-1,1]){
    for(let j=0;j<4;j++){
      const d=-.72+j*.45,reach=1.48-j*.16;
      limb(iron,[[side*.59,2.95,d,.17,.14],[side*reach,2.62,d-.04,.12,.10],
        [side*(reach+.04),2.56,d+.03,.13,.10],[side*(.66+j*.10),1.52,d*.66+.18,.038,.043]]);
    }
    // One claw is higher and turns farther in over the shell than the other.
    const rise=side<0?.77:0;
    const arm=(x,y,d,r,b)=>{
      // The high claw tilts inward and toward the plaza, revealing its broad studded face.
      const tilt=side<0?Math.max(0,y-3.85)*.47:0;
      return [side*x+tilt,y,d+tilt*1.10,r,b];
    };
    limb(bronze,[arm(.61,2.69,0,.16,.16),arm(1.27,2.91+rise*.4,.06,.11,.12),
      arm(1.63,3.18+rise*.65,.02,.21,.14),arm(1.82,3.75+rise,.10,.068,.10)]);
    limb(iron,[arm(1.78,3.60+rise,.1,.11,.1),arm(1.78,3.98+rise,.12,.255,.15),
      arm(1.54,4.29+rise,.19,.30,.165),arm(1.38,4.37+rise,.21,.165,.14)]);
    limb(bronze,[arm(1.52,4.32+rise,.21,.18,.143),arm(1.22,4.42+rise,.24,.13,.12),
      arm(.93,4.39+rise,.27,.079,.09),arm(side<0?.40:.66,4.22+rise,.30,.008,.012)]);
    limb(iron,[arm(1.69,4.07+rise,.17,.16,.13),arm(1.39,4.12+rise,.23,.117,.10),
      arm(1.12,4.10+rise,.24,.074,.064),arm(side<0?.63:.87,3.89+rise,.30,.008,.012)]);
    for(let j=0;j<11;j++){
      const y=3.84+random()*.41,x=1.82-(y-3.84)*.56+(random()-.5)*.19;
      limb(stud,[arm(x,y+rise,.296,.028,.032),arm(x-.006,y+rise+.022,.354,.047,.042),arm(x-.014,y+rise+.043,.369,.018,.020)]);
    }
    limb(bronze,[arm(.34,3.17,.47,.076,.075),arm(.42,3.40,.62,.046,.043),arm(.53,3.47,.68,.051,.052)]);
    limb(iron,[arm(.51,3.46,.68,.043,.043),arm(.55,3.50,.70,.063,.061),arm(.59,3.51,.71,.014,.018)]);
  }
  for(const [mat,{vertices,indices}] of parts){
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geo.setIndex(indices);
    geo.computeVertexNormals();const mesh=new THREE.Mesh(geo,mat);
    mesh.name='Crab Topiary · metalwork';mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);
  }
  const shell=(a,b)=>{
    const lump=1+.124*Math.sin(4*a+2*b)*Math.cos(b)+.069*Math.cos(6*b-2*a);
    return [.93*lump*Math.cos(b)*Math.cos(a),2.94+.65*lump*Math.sin(b),.68*lump*Math.cos(b)*Math.sin(a)];
  };
  for(let j=0;j<12;j++)for(let k=0;k<24;k++){
    const a=tau*k/24,b=(j/12-.5)*Math.PI;
    batch.quad(soil,p(...shell(a,b)),p(...shell(a+tau/24,b)),p(...shell(a+tau/24,b+Math.PI/12)),p(...shell(a,b+Math.PI/12)));
  }
  for(let i=0;i<1150;i++){
    const a=i*2.399963,b=Math.asin(1-2*(i+.5)/1150),[x,y,d]=shell(a,b);
    const center=new THREE.Vector3(x,y,d),normal=new THREE.Vector3(x,(y-2.94)*1.8,d*1.7).normalize();
    const u=new THREE.Vector3(-Math.sin(a),0,Math.cos(a)),v=normal.clone().cross(u).normalize();
    const r=.048+.043*random(),leaf=leaves[Math.min(leaves.length-1,Math.floor((.5+.30*Math.sin(4*a+3*b)+.20*random())*leaves.length))];
    const tip=(angle,len,out)=>{
      const q=center.clone().addScaledVector(u,len*Math.cos(angle)).addScaledVector(v,len*Math.sin(angle)).addScaledVector(normal,out);
      return p(q.x,q.y,q.z);
    };
    for(let j=0;j<6;j++){
      const theta=a+j*tau/6;
      batch.quad(leaf,tip(theta,0,.015),tip(theta-.37,r*.66,r*.39),tip(theta,r,r*.52),tip(theta+.37,r*.66,r*.39));
    }
  }
}
