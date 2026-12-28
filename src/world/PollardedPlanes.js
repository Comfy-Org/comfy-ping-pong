import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {addCourtWells,courtPlane} from './CourtTreeWells.js';
import {branchGeometry} from './EntranceTree.js';

// Fine shoots grow alternately along a crooked leader. One tapered mesh
// serves the whole row; the silhouettes stay visible against the windows.
const shootNodes=[[0,0,0],[.22,.23,.04],[.49,.37,-.03],[.68,.65,-.08],[.84,.88,-.035]];
function winterShoot(){
  const pieces=[];
  const append=(a,b,r0,r1)=>{
    const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b);
    const delta=end.clone().sub(start);
    const tube=new THREE.CylinderGeometry(r1,r0,delta.length(),5,1,true);
    tube.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize()));
    const mid=start.lerp(end,.5);tube.translate(mid.x,mid.y,mid.z);pieces.push(tube);
  };
  const nodes=shootNodes;
  for(let i=1;i<nodes.length;i++){
    append(nodes[i-1],nodes[i],.019-.003*(i-1),.019-.003*i);
    const [x,y,z]=nodes[i],side=i%2 ? 1 : -1;
    const joint=[x+.025,y+.23,z+side*.21];
    append(nodes[i],joint,.011,.007);
    append(joint,[x+.12,y+.49,z+side*.35],.007,.002);
    if(i<4)append(joint,[x-.065,y+.36,z+side*.37],.006,.002);
  }
  const mesh=mergeGeometries(pieces);
  for(const g of pieces)g.dispose();
  return mesh;
}

// Short pendulous fruit stalks are visible against the light upper windows.
// The stem starts at the third node of the shared winter shoot.
function winterFruit(){
  const stalk=new THREE.CylinderGeometry(.004,.004,.132,4,1,true).translate(0,-.066,0);
  const ball=new THREE.SphereGeometry(.027,6,4).translate(0,-.141,0);
  const geometry=mergeGeometries([stalk,ball]);
  stalk.dispose();ball.dispose();
  return geometry;
}

// Twist the root ridges into the bole. Keep the feet inside the casting
// and record the actual soil-line outline for the contact shadow.
function shapeCourtTrunk(wood,x,z,tree){
  const {position:pos,uv}=wood.attributes;
  const stride=wood.parameters.radialSegments+1;
  const tone=wood.userData.tone=new Float32Array(pos.count);
  const foot=tree.foot=[];
  tree.trunk=wood;
  for(let i=0;i<pos.count;i++){
    const dx=pos.getX(i)-x,dz=pos.getZ(i)-z;
    const y=pos.getY(i);
    const a=Math.atan2(dz,dx);
    const t=1-THREE.MathUtils.smoothstep(y,.02,.86);
    // Rotate the buttresses independently of the near-uniform street
    // spacing. Each ridge winds into the trunk above its broad foot.
    const phase=5*a+x*1.81+2.3*y+.74*Math.sin(2*a-z)+.33*Math.sin(3*a+x);
    const ridge=(.5+.5*Math.cos(phase))**3;
    const groove=Math.sin(8*a+x+1.6*y+.5*Math.sin(3*y+z));
    const taper=1-THREE.MathUtils.smoothstep(y,.85,2.44);
    const k=1+t*(.16*ridge-.09)+taper*(.054*groove-.052);
    // Pull the lower rings down towards the soil. Form the spreading
    // toes from the trunk surface itself so the bark and normals flow
    // through the hollows without separate cones piercing the trunk.
    const h=y-.31*(y+.07)*(1-THREE.MathUtils.smoothstep(y,.03,.57));
    const flare=1-THREE.MathUtils.smoothstep(h,.018,.36+.09*Math.cos(a*2+x));
    const reach=.346+.031*Math.sin(a*3+x)+.012*Math.cos(2*a-z);
    const lobe=(.5+.5*Math.cos(phase))**1.6;
    const toe=THREE.MathUtils.lerp(.242+.014*groove,reach,lobe);
    const scale=flare>0 ? THREE.MathUtils.lerp(k,toe/Math.hypot(dx,dz),flare) : k;
    // Shallow longitudinal folds above the flare catch the light between
    // the pale plates. Fade out before the axis bends into the first fork.
    const bole=THREE.MathUtils.smoothstep(h,.16,.57)*(1-THREE.MathUtils.smoothstep(h,1.55,2.08));
    const fold=(.5+.5*Math.cos(9*a+z+.82*Math.sin(3*h+a*2)+1.8*h))**4;
    const relief=scale*(1+bole*(.014*groove-.036*fold));
    pos.setXYZ(i,x+dx*relief,h,z+dz*relief);
    // Smaller plates on the exposed trunk. Keep an integer repeat
    // around each ring so the bark joins across the UV seam.
    const grain=Math.sin(3*a+x+1.1*y);
    uv.setXY(i,3*uv.getX(i)+x*.137+.064*grain,uv.getY(i)*2.84+z*.71+.085*Math.cos(phase));
    tone[i]=1+t*(.64*ridge-.29)+taper*(.14*groove+.11*grain)
      +bole*(.28+.18*grain+.21*groove-.55*fold);
    if(i>=stride && h>=.026 && pos.getY(i-stride)<.026){
      const u=(.026-pos.getY(i-stride))/(h-pos.getY(i-stride));
      foot[i%stride]=[THREE.MathUtils.lerp(pos.getX(i-stride),pos.getX(i),u)-x,
        THREE.MathUtils.lerp(pos.getZ(i-stride),pos.getZ(i),u)-z];
    }
  }
  wood.computeVertexNormals();
  // The UV wrap duplicates a column. Blend the two sides of the seam.
  const normal=wood.attributes.normal,n=new THREE.Vector3(),m=new THREE.Vector3();
  for(let i=0;i<pos.count;i+=stride){
    const j=i+stride-1;
    n.fromBufferAttribute(normal,i).add(m.fromBufferAttribute(normal,j)).normalize();
    normal.setXYZ(i,n.x,n.y,n.z);normal.setXYZ(j,n.x,n.y,n.z);
  }
}

// Follow the hollows of each individual flare. The short surface roots
// start inside the bole and taper below the soil before the iron ring.
// Their centre lines also drive the contact mask in CourtTreeWells.
function courtRoots(tree,stem){
  const {x,z,foot}=tree;
  const outline=foot.slice(0,-1); // duplicated UV seam
  const radii=outline.map(([u,v])=>Math.hypot(u,v));
  tree.roots=[];
  for(const [i,r] of radii.entries()){
    if(r>.27 || r>=radii.at(i-1) || r>radii[(i+1)%radii.length])continue;
    const angle=Math.atan2(outline[i][1],outline[i][0]);
    const twist=Math.sin(4*angle+x*.81);
    const reach=.36+.027*Math.cos(x+7*angle);
    const size=.86+.16*Math.sin(5*angle+z);
    const node=(d,t,h,radius)=>[x+d*Math.cos(angle+t),h,z+d*Math.sin(angle+t),radius*size];
    // Splay into the soil at different lengths. Bury the ends so only
    // the broad upper ridges emerge, even on the low side of the well.
    const path=[node(r-.085,0,.19,.06),node(r-.024,.02*twist,.099,.059),
      node(r+.034,.10*twist,.049,.042),node(reach-.035,.23*twist,.022,.027),
      node(reach,.26*twist,.009,.013)];
    const root=stem(path,8,true);
    const pos=root.attributes.position,normal=root.attributes.normal;
    const tone=root.userData.tone=new Float32Array(pos.count);
    for(let j=0;j<pos.count;j++){
      const lift=THREE.MathUtils.smoothstep(pos.getY(j),.025,.105);
      tone[j]=.62+.38*lift+.53*Math.max(0,normal.getY(j));
    }
    tree.roots.push(path);
  }
}

// Shallow, healed cuts below the first fork. Sample the fluted trunk at
// the attachment so the rolled bark disappears into the wood on all sides.
// Cut size and placement are estimates, varied independently of street RNG.
function cutCollar(trunk,height,angle,size){
  const {position,normal}=trunk.attributes;
  const outward=new THREE.Vector3(Math.cos(angle),0,Math.sin(angle));
  const n=new THREE.Vector3();
  let best=Infinity,index=0;
  for(let i=0;i<position.count;i++){
    const cost=Math.abs(position.getY(i)-height)+.32*(1-n.fromBufferAttribute(normal,i).dot(outward));
    if(cost<best){best=cost;index=i}
  }
  const origin=new THREE.Vector3().fromBufferAttribute(position,index);
  n.fromBufferAttribute(normal,index);
  const right=new THREE.Vector3().crossVectors(new THREE.Vector3(0,1,0),n).normalize();
  const up=new THREE.Vector3().crossVectors(n,right);
  const profile=[[1.38,-.76,.73],[1,.14,.95],[.73,.41,1.28],[.56,.32,.72],[.42,.13,.34],[0,.10,.48]];
  const sides=15,vertices=[],uv=[],indices=[],tone=[];
  for(const [j,[r,d,light]] of profile.entries()){
    for(let i=0;i<sides;i++){
      const a=2*Math.PI*i/sides;
      const radius=r*size*(1+.12*Math.sin(3*a+angle)+.065*Math.cos(5*a));
      const u=radius*Math.cos(a),v=radius*Math.sin(a);
      const point=origin.clone().addScaledVector(right,u+.16*v)
        .addScaledVector(up,v*1.29).addScaledVector(n,size*d-.12*v);
      vertices.push(...point.toArray());tone.push(light);
      uv.push(u*1.35+angle,v*1.35+height);
      const k=j*sides+i,l=j*sides+(i+1)%sides;
      if(j)indices.push(k-sides,l-sides,k);
      if(j && r)indices.push(l-sides,l,k);
    }
  }
  const collar=new THREE.BufferGeometry();
  collar.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  collar.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  collar.setIndex(indices);collar.computeVertexNormals();
  collar.userData={court:true,tone};
  return collar;
}

// Dead.rabbit's bocce-court photo, April 2021. The curb trees fork below
// the green row across Steuart, then spread into old knuckles and bare shoots.
export class PollardedPlanes {
  constructor() {
    this.stems = [];
    this.twigs = [];
    this.crowns = [];
    this.courtTrees = [];
  }

  add(x,z,random,variation,limb) {
    const sprays=[],fruit=[],branches=[];
    const court=courtPlane(x,'pollarded');
    this.crowns.push({x,z,sprays,fruit,court});
    const addShoot=(p,yaw,roll,size)=>{
      if(court){
        // Break up the matching fans at the cut ends without advancing
        // the random sequence used by the other street trees.
        const phase=x*.82+sprays.length*2.4;
        roll+=.16*Math.sin(phase);
        size*=1+.15*Math.cos(phase*1.17);
      }
      const rotation=new THREE.Quaternion().setFromEuler(new THREE.Euler(0,-yaw,roll,'YXZ'));
      const pose=new THREE.Matrix4().compose(p,rotation,new THREE.Vector3(size,size,size));
      sprays.push(pose);
      if(court && p.y<4.4){
        // Project the low whips along with their supporting forks.
        branches.push(shootNodes.map((node,j)=>{
          const tip=new THREE.Vector3(...node).applyMatrix4(pose);
          return [...tip.toArray(),size*(.019-.003*j)];
        }));
      }
      if(court && sprays.length%3===1){
        const knot=new THREE.Vector3(...shootNodes[3]).applyMatrix4(pose);
        fruit.push(new THREE.Matrix4().makeScale(1,.84+.21*size,1).setPosition(knot));
      }
    };
    const lean=(random()-.5)*.7;
    const fork=new THREE.Vector3(x+(random()-.5)*.35,3+random(),z);
    fork.x+=(variation()-.5)*.82;
    fork.z+=(variation()-.5)*.47;
    fork.y-=.45+variation()*.50;
    const radius=.21+variation()*.055;
    const stem=(path,sides,projectSurface=false)=>{
      const wood=branchGeometry(path,sides);
      if(court){
        // Give the paving the same curved elbows as the wood. Sample
        // between control points only on the limbs that reach the walk.
        if(!projectSurface && path[0][1]<6){
          const samples=[];
          for(let j=0;j<path.length-1;j++){
            samples.push(path[j]);
            const mid=wood.parameters.path.getPoint((j+.5)/(path.length-1));
            samples.push([...mid.toArray(),(path[j][3]+path[j+1][3])*.5]);
          }
          samples.push(path.at(-1));
          branches.push(samples);
        }
        wood.userData.court=true;
      }
      this.stems.push(wood);
      return wood;
    };
    const tree={x,z,branches};
    if(court)this.courtTrees.push(tree);
    else stem([[x,-.025,z,radius*1.36],
      [x+.025,.26,z,radius],[x+(fork.x-x)*.27,1.25,z+.035,radius*.87],
      [...fork.toArray(),radius*.78]],9);

    const start=random()*Math.PI, leaders=[];
    const axis=new THREE.Vector3(Math.cos(start),0,Math.sin(start));
    // The April court view shows a crooked upright and a much lower
    // side arm. Alternate their handedness without changing the street RNG.
    const upright=Math.sin(x*1.37)>0 ? 1 : -1;
    for(const side of [-1,1]){
      const crotch=fork.clone().addScaledVector(axis,side*(.52+.48*variation()));
      crotch.y+=.94+.53*variation();
      if(court){
        const reach=side===upright ? -.24 : .26;
        crotch.addScaledVector(axis,side*reach);
        crotch.y+=side===upright ? .14 : -.15;
      }
      const knee=fork.clone().lerp(crotch,.49);
      knee.x+=lean*.36;
      const end=crotch.clone().addScaledVector(axis,side*.43);
      end.y+=.56+.46*variation();
      leaders.push(end);
      if(court){
        // In the court view the old horizontal limbs spread below
        // the upright leaders. Fit an unequal pair to each existing fork.
        // Lengths and pollard head sizes are estimates against the lamps.
        const phase=x*1.71+side*2.3;
        const reach=1.86+.44*Math.sin(phase);
        const yaw=start+(side>0?0:Math.PI)+.85+.35*Math.cos(phase);
        const offset=(p,angle,d,h)=>p.clone().add(new THREE.Vector3(d*Math.cos(angle),h,d*Math.sin(angle)));
        // The ends dip below the shoulder before turning up. Stagger
        // the low fans so the view through them stays open along Steuart.
        const drop=.24+.14*Math.cos(phase);
        const sweep=offset(crotch,yaw-.26,.52,-drop*.65);
        const spur=offset(crotch,yaw,reach*.68,-drop);
        const tip=offset(spur,yaw+.38,reach*.43,.37+.23*Math.cos(phase));
        const knuckle=offset(tip,yaw+.24,.16,.19);
        const arm=stem([[...crotch.toArray(),.104],[...sweep.toArray(),.076],
          [...spur.toArray(),.065],[...tip.toArray(),.087],[...knuckle.toArray(),.036]],9);
        // Crooked secondary forks carry short fans across the windows.
        for(const turn of [-1,1]){
          const angle=yaw+turn*(.71+.18*Math.sin(phase));
          const base=turn<0?spur:tip;
          const bend=offset(base,angle,.57,.12+turn*.18);
          const outer=offset(bend,angle-.33*turn,.51,.30+.21*Math.sin(phase));
          stem([[...base.toArray(),.052],[...bend.toArray(),.039],[...outer.toArray(),.018]],5);
          addShoot(bend,angle+turn*.86,-.58,.89);
          addShoot(outer,angle,-.33,1.12);
          addShoot(outer,angle-turn*.68,.23,.77);
          // The short silver fans project nearly sideways against
          // the dark row beyond Steuart. Keep an open space below.
          const crook=offset(outer,angle+.48*turn,.39+.11*Math.sin(phase),-.07);
          const twig=offset(crook,angle+.21*turn,.34,.19);
          stem([[...outer.toArray(),.021],[...crook.toArray(),.016],[...twig.toArray(),.009]],5);
          addShoot(crook,angle+.57*turn,-.48,.73);
          addShoot(twig,angle-.27*turn,.18,.63+.13*Math.cos(phase));
        }
        addShoot(knuckle,yaw,-.31,1.26);
        addShoot(knuckle,yaw+.71,.57,1.15);
        addShoot(tip,yaw-.42,.18,1.02);
        // Attach the short lower fans directly to the curved wood.
        // One upright whip rises from the old cut above each fan.
        const curve=arm.parameters.path;
        // In the view from the lawn, lateral shoots fan out below
        // the taller crowns. Stagger the low tips above the public walk.
        const fan=curve.getPoint(.48+.13*Math.cos(phase));
        const bearing=yaw-1.04+.45*Math.sin(phase);
        const joint=offset(fan,bearing,.42,-.21);
        joint.y=Math.max(2.94,joint.y);
        const twig=offset(joint,bearing-.38,.51+.19*Math.cos(phase),.08);
        const bud=offset(twig,bearing+.18,.38,.24);
        stem([[...fan.toArray(),.041],[...joint.toArray(),.029],
          [...twig.toArray(),.023],[...bud.toArray(),.013]],6);
        addShoot(joint,bearing+.84,-.73,.78);
        addShoot(twig,bearing-.68,-.91,.73);
        addShoot(bud,bearing,-.52,.89+.19*Math.cos(phase));
        addShoot(bud,bearing+.94,.11,.67);
        for(let j=0;j<3;j++){
          const bud=curve.getPoint(.30+j*.09);
          addShoot(bud,yaw+(j%2 ? .92 : -.83),-.85+.14*Math.cos(phase+j),.71+.1*j);
        }
        addShoot(spur,yaw+.36,.59,1.16+.24*Math.sin(phase));
        if(side===upright){
          knee.addScaledVector(axis,-.14*side);
          knee.z+=.14*Math.sin(phase);
          // Let each bole drift towards its fork gradually. Keep the
          // lower bend inside the existing collision square.
          const sway=.055*Math.sin(x*1.37);
          const neck=new THREE.Vector3(x+THREE.MathUtils.clamp((fork.x-x)*.28+sway,-.10,.10),
            1.72,z+(fork.z-z)*.29);
          const waist=radius*(.69+.045*Math.cos(x));
          const shoulder=fork.clone().lerp(neck,.32);
          const path=[[x,-.07,z,radius*1.34],[x+.005,.038,z,radius*1.22],
            [x+.012,.115,z,radius*1.11],[x+.019,.188,z,radius*1.05],
            [x+.025,.26,z,radius],[x+.03,.39,z+.006,radius*.97],
            [x+.017,.59,z+.014,radius*.9],[x+sway*.6,.93,z+.017,radius*.81],
            [x+sway,1.25,z+.012,waist*1.06],[...neck.toArray(),waist],
            [...shoulder.toArray(),waist*1.08],
            [...fork.toArray(),waist*1.25],[...knee.toArray(),radius*.61],
            [...crotch.toArray(),radius*.73],[...crotch.clone().lerp(end,.29).toArray(),radius*.50],
            [...end.toArray(),radius*.42]];
          const trunk=stem(path,36,true);
          shapeCourtTrunk(trunk,x,z,tree);
          courtRoots(tree,stem);

          // In the lawn view several young stems rise from below
          // the pollard head, breaking up the space between the forks.
          // Estimate the spread against the lamp posts along the curb.
          const origin=shoulder.clone().lerp(fork,.16+.15*Math.sin(phase));
          const aim=(sway>0 ? 0 : Math.PI)+.32*Math.sin(phase);
          const heel=offset(origin,aim,.17,.14);
          const shoot=offset(heel,aim-.37,.28,.15+.09*Math.cos(x));
          const split=offset(shoot,aim+.36,.38,.39+.12*Math.sin(x));
          const whip=offset(split,aim-.45,.32+.2*Math.cos(x),.63);
          stem([[...origin.toArray(),.061],[...heel.toArray(),.056],
            [...shoot.toArray(),.031],[...split.toArray(),.024],[...whip.toArray(),.012]],6);
          addShoot(whip,aim,.43,1.04+.24*Math.sin(x));
          addShoot(split,aim+.81,.16,.78);
          if(Math.cos(phase)>0)addShoot(shoot,aim-.51,-.35,.68);
          this.stems.push(cutCollar(trunk,fork.y-.45-.22*Math.sin(x),-1.57+.87*Math.cos(x*2),.082+.019*Math.cos(x)));
          if(Math.sin(x)>.1)this.stems.push(cutCollar(trunk,1.33+.19*Math.cos(x),.36+x,.058));
          // Smaller healed branch bases on the walk side, at unequal
          // intervals below the older pollard cuts.
          const height=1.16+.30*Math.sin(phase);
          const bearing=-1.54+.87*Math.sin(x*.73);
          this.stems.push(cutCollar(trunk,height,bearing,.042+.014*Math.cos(x)));
          if(Math.cos(x)<0)this.stems.push(cutCollar(trunk,height+.21,bearing-.44,.031));
        }else{
          // Sweep out of the collar almost horizontally, then turn up.
          knee.y=fork.y+.26+.08*Math.cos(phase);
          knee.addScaledVector(axis,.045*side);
          // Sweep the lower fork up from inside the swollen collar.
          const join=fork.clone().lerp(new THREE.Vector3(x,1.72,z),.21);
          const heel=fork.clone().lerp(knee,.44);
          heel.y-=.107;
          const turn=knee.clone().lerp(crotch,.46).addScaledVector(axis,.093*side);
          const lateral=stem([[...join.toArray(),radius*.58],[...fork.toArray(),radius*.69],
            [...heel.toArray(),radius*.57],[...knee.toArray(),radius*.47],[...turn.toArray(),radius*.42],
            [...crotch.toArray(),radius*.57],[...crotch.clone().lerp(end,.32).toArray(),radius*.44],
            [...end.toArray(),radius*.39]],12);
          // A low, outward fork below the main fan, staggered along
          // the row like the silhouettes against the windows from court.
          const base=lateral.parameters.path.getPoint(.51+.07*Math.cos(x));
          const out=yaw-1.72+.32*Math.sin(x);
          const elbow=offset(base,out,.42,.17);
          const stop=offset(elbow,out+.34,.72+.18*Math.cos(x),.07);
          const up=offset(stop,out-.26,.38,.39);
          stem([[...base.toArray(),.066],[...elbow.toArray(),.048],
            [...stop.toArray(),.032],[...up.toArray(),.016]],7);
          addShoot(elbow,out-.96,.19,.86);
          addShoot(stop,out+.89,-.64,.91);
          addShoot(up,out,-.21,1.02);
          addShoot(up,out-.79,.48,.77);
        }
      }else{
        stem([[...fork.toArray(),radius*(side>0?.70:.55)],
          [...knee.toArray(),radius*.60],[...crotch.toArray(),radius*.51],[...end.toArray(),radius*.39]],8);
      }
    }
    for(let i=0;i<7;i++){
      const angle=start+i*Math.PI*2/7+random()*.6;
      const dx=Math.cos(angle),dz=Math.sin(angle),spread=4.4*(.5+random()*.5);
      const base=leaders[dx*axis.x+dz*axis.z>0?1:0];
      const elbow=base.clone().add(new THREE.Vector3(dx*spread*.46,.36+random()*.75,dz*spread*.46));
      const tip=new THREE.Vector3(x+dx*spread,fork.y+3.45+random()*1.65,z+dz*spread);
      const bend=elbow.clone().lerp(tip,.39);
      bend.x-=dz*(.25+.4*variation());
      bend.z+=dx*(.22+.25*variation());
      if(court){
        // In the court view a few upright leaders rise above broad,
        // swept elbows. Pull alternate heads inward to break the ring
        // of evenly spaced fans. Distances are estimates from the lamps.
        const phase=x*.63+i*2.40;
        const reach=.64+.26*Math.sin(phase);
        tip.x=x+dx*spread*reach;
        tip.z=z+dz*spread*reach;
        tip.y=Math.max(base.y+1.55,tip.y+.58*Math.cos(phase)-.36);
        elbow.lerp(base,.24);
        bend.lerp(tip,.36);
        // Keep the upper scaffold climbing through the bend, including
        // on the short leaders that used to double back on the elbow.
        elbow.y=Math.min(elbow.y,tip.y-.54);
        bend.y=THREE.MathUtils.lerp(elbow.y,tip.y,.34);
        bend.x=THREE.MathUtils.lerp(bend.x,elbow.x,.17);
        bend.z=THREE.MathUtils.lerp(bend.z,elbow.z,.17);
        // Carry the inner sprays on alternating side forks. Short
        // spurs fill the gap above the crook without widening the tree.
        const yaw=angle+(i%2 ? 1 : -1)*(1.52+.46*Math.sin(phase));
        const spur=elbow.clone().lerp(base,.34);
        spur.y+=.56+.21*Math.cos(phase);
        const out=spur.clone().add(new THREE.Vector3(.58*Math.cos(yaw),.28,.58*Math.sin(yaw)));
        const bud=out.clone().add(new THREE.Vector3(.23*Math.cos(yaw-.48),.44,.23*Math.sin(yaw-.48)));
        stem([[...elbow.toArray(),.038],[...spur.toArray(),.032],
          [...out.toArray(),.022],[...bud.toArray(),.012]],6);
        addShoot(out,yaw+.63,-.67,.82);
        addShoot(bud,yaw-.56,-.27,1.06);
      }else bend.y-=.35;
      const head=tip.clone().lerp(bend,.08),girth=(.078+.037*variation())*(court ? .78 : 1);
      // The old heading cuts flare just below a cluster of thinner shoots.
      const collar=tip.clone().lerp(bend,.18);
      stem([[...base.toArray(),girth],[...elbow.toArray(),girth*.89],
        [...bend.toArray(),girth*.70],[...collar.toArray(),girth*.88],[...head.toArray(),girth*1.19],[...tip.toArray(),girth*.71]],7);

      const sideYaw=angle+(i%2===0?1:-1)*(.62+.46*variation());
      const outward=new THREE.Vector3(Math.cos(sideYaw),0,Math.sin(sideYaw));
      const crook=bend.clone().addScaledVector(outward,.82+.55*variation());
      crook.y+=.20+.42*variation();
      const spur=crook.clone().addScaledVector(outward,.60+.51*variation());
      spur.y+=.38+.76*variation();
      stem([[...bend.toArray(),girth*.64],[...crook.toArray(),.053],
        [...spur.toArray(),.037]],5);
      // Lower lateral sprays project across the green canopy as seen from
      // the courts. Keep the gaps below the main fork and between crowns.
      addShoot(crook,sideYaw+.61,-.38,1.12);
      addShoot(spur,sideYaw-.46,-.20,1.37);
      for(const turn of [-.48,.37]){
        const end=spur.clone().add(new THREE.Vector3(Math.cos(sideYaw+turn)*.89,
          .50+.58*variation(),Math.sin(sideYaw+turn)*.89));
        limb(this.twigs,spur,end,.028);
      }
      const taper=court ? .66 : 1;
      for(let j=0;j<5;j++){
        const theta=angle+j*1.9+(variation()-.5)*.7,lift=1+random(),reach=.68+.24*j;
        const sx=Math.cos(theta),sz=Math.sin(theta);
        const run=court ? reach*(.64+.17*Math.sin(x+i*3+j)) : reach;
        const knot=tip.clone().add(new THREE.Vector3(sx*run,.65+lift*.3,sz*run));
        const end=knot.clone().add(new THREE.Vector3(sx*.55+dx*.25,lift,sz*.55+dz*.25));
        limb(this.twigs,tip,knot,.052*taper);
        const bend=knot.clone().lerp(end,.57);
        bend.x+=sz*(variation()-.5)*.46;
        bend.z-=sx*(variation()-.5)*.46;
        limb(this.twigs,knot,bend,.035*taper);
        limb(this.twigs,bend,end,.024*taper);
        const bud=end.clone().add(new THREE.Vector3(-sz*.32,.65+variation()*.35,sx*.32));
        limb(this.twigs,end,bud,.013*taper);
        limb(this.twigs,end,end.clone().add(new THREE.Vector3(Math.cos(theta+.72)*.51,
          .56,Math.sin(theta+.72)*.51)),.021*taper);
        const lateral=knot.clone().add(new THREE.Vector3(Math.cos(theta-.83)*.82,
          .56+variation()*.47,Math.sin(theta-.83)*.82));
        if(court && j%2){
          // Stagger short outer sprays across the taller leaders. They
          // share the existing winter shoot geometry and distance cutoff.
          addShoot(bend,theta+1.27,.11+.16*Math.sin(i+x),.80);
          addShoot(end,theta-.83,.07,.94);
        }
        addShoot(lateral,theta-.41,-.14,.94+.095*j);
        if(j%2===0)addShoot(end,theta+.44,.25,.92+.10*j);
        limb(this.twigs,knot,lateral,.029*taper);
        limb(this.twigs,lateral,lateral.clone().add(new THREE.Vector3(sx*.45,.56,sz*.45)),.015*taper);
      }
    }
  }

  finish(group,baseBark,batch) {
    if(!this.stems.length)return;
    addCourtWells(group,this.courtTrees);
    const bark=baseBark.clone();
    const plates=new THREE.TextureLoader().load(new URL('./textures/steuart-plane-bark.webp',import.meta.url).href);
    plates.colorSpace=THREE.SRGBColorSpace;plates.wrapS=plates.wrapT=THREE.RepeatWrapping;plates.anisotropy=4;
    bark.map=plates;bark.bumpMap=plates;bark.bumpScale=.0028;bark.emissive.set('#252827');
    const geometry=mergeGeometries(this.stems);
    // Occlusion rises a short way up the collar, strongest at soil level.
    const colors=new Float32Array(3*geometry.attributes.position.count).fill(1);
    let offset=0;
    for(const stem of this.stems){
      const pos=stem.attributes.position;
      if(stem.userData.court){
        // Cool, exposed plates stand out against the green row behind.
        // Darken the underside of the bent limbs and the soil line.
        const normal=stem.attributes.normal;
        for(let i=0;i<pos.count;i++){
          const lift=THREE.MathUtils.smoothstep(pos.getY(i),.022,.36);
          const exposed=THREE.MathUtils.smoothstep(pos.getY(i),1.6,3.6);
          const light=(.36+1.15*lift+.51*exposed)*(1+.35*Math.min(0,normal.getY(i)))*(stem.userData.tone?.[i]??1);
          const j=offset+3*i;
          colors[j]=light*.93;
          colors[j+1]=light*1.08;
          colors[j+2]=light*1.22;
        }
      }
      offset+=3*pos.count;
    }
    bark.vertexColors=true;
    geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));
    const stems=new THREE.Mesh(geometry,bark);
    stems.name='Steuart pollarded plane trees';
    stems.castShadow=stems.receiveShadow=true;
    group.add(stems);
    const shootBark=new THREE.MeshStandardMaterial({color:'#6d6a61',roughness:.97});
    batch(new THREE.CylinderGeometry(.63,1,1,5),shootBark,this.twigs);
    const shoot=winterShoot(),pods=winterFruit();
    const husk=new THREE.MeshStandardMaterial({color:'#503c2b',roughness:1});
    // Cull fine wood in sections of four trees. Their meters-wide scaffolds
    // remain in the original merged mesh at every viewing distance.
    for(let i=0;i<this.crowns.length;i+=4){
      const row=this.crowns.slice(i,i+4);
      const count=row.reduce((total,crown)=>total+crown.sprays.length,0);
      const detail=new THREE.InstancedMesh(shoot,shootBark,count);
      const center=new THREE.Vector3((row[0].x+row.at(-1).x)/2,5,(row[0].z+row.at(-1).z)/2);
      const local=new THREE.Matrix4().makeTranslation(-center.x,-center.y,-center.z);
      // Match the pale new growth to the bark beneath it. Keep the
      // existing material and draw call for rows spanning the cutoff.
      const light=new THREE.Color();
      let k=0;
      for(const {court,sprays} of row){
        for(const pose of sprays){
          detail.setMatrixAt(k,pose.premultiply(local));
          if(court){
            const v=2.1+.32*Math.sin(k*1.7);
            detail.setColorAt(k,light.setRGB(v,v*1.1,v*1.35));
          }
          k++;
        }
      }
      detail.computeBoundingSphere();
      const fruit=row.flatMap(crown=>crown.fruit);
      if(fruit.length){
        const podsInRow=new THREE.InstancedMesh(pods,husk,fruit.length);
        podsInRow.name='Court plane seed heads';
        fruit.forEach((pose,k)=>podsInRow.setMatrixAt(k,pose.premultiply(local)));
        detail.add(podsInRow);
      }
      const lod=new THREE.LOD();lod.name='Steuart winter shoots';lod.position.copy(center);
      lod.addLevel(detail,0);lod.addLevel(new THREE.Group(),95,.12);group.add(lod);
    }
  }
}
