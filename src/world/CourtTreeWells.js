import * as THREE from 'three';
import {courtApronSection} from './BocceTerrace.js';

// The six pollarded planes between the Steuart bend and the end of the
// bocce terrace. Keep the existing square well size and trunk coordinates.
export const courtPlane=(x,kind)=>kind==='pollarded' && x>=-390 && x<=-331;

// Estimated recess and cast-iron grate. Follow a quadrant of the square from
// corner to corner with concentric arcs, leaving real gaps above the soil.
export function treeWellCasting(round=false,court=false,segments=96){
  const vertices=[],colors=[];
  const point=(a,r,y)=>[r*Math.cos(a),y,r*Math.sin(a)];
  const square=(a,r,y)=>point(a,r/Math.max(Math.abs(Math.cos(a)),Math.abs(Math.sin(a))),y);
  const tint=new THREE.Color(),clay=new THREE.Color();
  const quad=(color,a,b,c,d)=>{
    tint.set(color);
    for(const v of [a,b,c,a,c,d]){
      vertices.push(...v);
      colors.push(tint.r,tint.g,tint.b);
    }
  };
  const iron='#514f48', edge='#7a776b', recess='#26231e';
  // The three bridges on each quarter casting interrupt the fine
  // slots. Seat a small hex head in a dark socket on the outer bar.
  const bridge=(a,b)=>{
    const profile=[[a,.015],[a+.009,.019],[(a+b)/2,.019],[b-.009,.019],[b,.015]];
    for(const t of [a,b])
      quad(recess,point(t,.435,.005),point(t,.623,.005),point(t,.623,.015),point(t,.435,.015));
    for(let i=1;i<profile.length;i++){
      const [t,h]=profile[i-1],[u,k]=profile[i];
      quad(i===1?edge:i===4?recess:iron,point(t,.435,h),point(u,.435,k),
        point(u,.623,k),point(t,.623,h));
      for(const r of [.435,.623])
        quad(recess,point(t,r,h),point(u,r,k),point(u,r,.01),point(t,r,.01));
    }
    const mid=(a+b)/2;
    const stud=(r,h,j)=>{
      const angle=mid+j*Math.PI/3;
      return [.565*Math.cos(mid)+r*Math.cos(angle),h,.565*Math.sin(mid)+r*Math.sin(angle)];
    };
    for(let j=0;j<6;j++){
      for(const [r,h,s,k,color] of [[.021,.0193,.014,.0193,recess],
        [.014,.0193,.011,.021,edge]]){
        quad(color,stud(r,h,j),stud(s,k,j),stud(s,k,j+1),stud(r,h,j+1));
      }
    }
    for(const j of [0,3])
      quad('#89857a',...[j+3,j+2,j+1,j].map(n=>stud(.011,.021,n)));
  };
  // Work outward from the root flare. Faces are wound upward.
  const quadrant=segments/4,step=Math.PI*2/segments;
  for(let i=0;i<segments;i++){
    const a=i*step,b=(i+1)*step;
    const band=(color,r,h,s,k,inner=point,outer=inner,start=a,end=b)=>{
      quad(color,inner(start,r,h),inner(end,r,h),outer(end,s,k),outer(start,s,k));
    };
    // Shallow ridges of earth under the casting's bevel.
    if(court){
      // Break up the smooth bowl under the root flares. Shallow
      // facets catch light before dropping into shadow under the iron.
      const earth=(t,r,h)=>point(t,r,h+.002*Math.sin(17*t+35*r)+.002*Math.cos(9*t-49*r));
      const soil=(r,h,s,k,color)=>{
        const tone=1+.16*Math.sin(19*a+48*r)+.09*Math.cos(43*a-69*r);
        quad(clay.set(color).multiplyScalar(tone),earth(a,r,h),earth(b,r,h),earth(b,s,k),earth(a,s,k));
      };
      soil(.15,.006,.292,.007,'#392f23');
      soil(.292,.007,.347,.011,'#594332');
      soil(.347,.011,.38,.009,'#4a3b30');
      soil(.38,.009,.404,.006,'#32291f');
    }else{
      band('#302a20',.15,.005,.34,.005);
      band('#574734',.34,.005,.404,.006);
    }
    band(recess,.404,.006,.404,.008);
    band(recess,.404,.005,.644,.005,point,round ? point : square);
    band(edge,.404,.008,.415,.015);
    if(court){
      band(edge,.415,.015,.420,.020);
      band(iron,.420,.020,.430,.020);
      band(recess,.430,.020,.435,.015);
    }else band(iron,.415,.015,.435,.015);
    const sector=quadrant/3;
    const tie=court && (i%sector===0 || i%sector===sector-1);
    if(tie && i%sector===0)bridge(a-step,b);
    if(!tie)for(const radius of [.435,.529]){
      const left=a+.011,right=b-.011,end=radius+.073;
      if(court){
        // The short radial bars roll into the cast rings. Leave a dark
        // slot between them, edged by a fine bevel on the raised face.
        band(edge,radius,.015,radius+.008,.017,point,point,left,right);
        band(iron,radius+.008,.017,end-.008,.017,point,point,left,right);
        band('#393937',end-.008,.017,end,.015,point,point,left,right);
      }else band(iron,radius,.015,end,.015,point,point,left,right);
      for(const angle of [left,right]){
        const wall=(r,h,s,k)=>quad(recess,point(angle,r,.006),point(angle,r,h),point(angle,s,k),point(angle,s,.006));
        if(court){
          wall(radius,.015,radius+.008,.017);
          wall(radius+.008,.017,end-.008,.017);
          wall(end-.008,.017,end,.015);
        }else wall(radius,.015,end,.015);
      }
      if(court){
        // Crown the rings between the slots. Each catches a thin line
        // of light, with a darker return toward the outside of the well.
        band(edge,end,.015,end+.006,.019);
        band(iron,end+.006,.019,end+.016,.019);
        band(recess,end+.016,.019,end+.021,.015);
      }else band(iron,end,.015,end+.021,.015);
    }
    // The four quadrant plates meet on the diagonals. Recess the
    // joint and run a raised lip around the otherwise flat corner web.
    const joint=(i+quadrant/2)%quadrant;
    const lo=joint===0?a+.007:a,hi=joint===quadrant-1?b-.007:b;
    if(round){
      band(iron,.623,.015,.637,.015,point,point,lo,hi);
      band(edge,.637,.015,.643,.019);
      band(recess,.643,.019,.65,.008);
      band('#9b9384',.65,.008,.671,.012);
      band('#786e5e',.671,.012,.68,-.01);
      continue;
    }
    // Continue the slot rhythm into the corners. Leave the joint
    // between castings open and bevel the two sides of each spoke.
    if(court && Math.min(joint,quadrant-1-joint)<4){
      const left=a+.016,right=b-.016;
      band(edge,.623,.015,.632,.019,point,point,lo,hi);
      band(iron,.632,.019,.644,.019,point,point,lo,hi);
      band(iron,.608,.019,.629,.015,square,square,lo,hi);
      for(const [outer,inner] of [[lo,left],[hi,right]]){
        const ridge=THREE.MathUtils.lerp(outer,inner,.62);
        const section=(t,h)=>[point(t,.644,h),square(t,.608,h)];
        const [p,q]=section(outer,.019),[r,s]=section(ridge,.019);
        const [u,v]=section(inner,.015);
        quad(iron,p,q,s,r);
        quad(outer===lo?edge:iron,r,s,v,u);
        quad(recess,u,v,square(inner,.608,.005),point(inner,.644,.005));
      }
      band(recess,.644,.019,.644,.005,point,point,left,right);
      band(recess,.608,.005,.608,.019,square,square,left,right);
    }else band(iron,.623,.015,.629,.015,point,square,lo,hi);
    // The square bevels only need vertices at the four corners.
    if(i%quadrant!==0)continue;
    const frame=(...args)=>band(...args,square,square,a-Math.PI/4,a+Math.PI/4);
    frame(edge,.629,.015,.634,.019);
    frame(iron,.634,.019,.64,.019);
    frame(recess,.64,.019,.644,.015);
    frame(edge,.644,.015,.65,.009);
    if(court){
      frame(recess,.65,.009,.661,.009);
      // Split the stone into long cheeks and mitred corner pieces.
      // Recess the joints without raising the walking surface.
      const stone=([r,h],[t,drop])=>{
        const u=THREE.MathUtils.clamp(t,-r,r);
        return [r*Math.cos(a)-u*Math.sin(a),h-drop,r*Math.sin(a)+u*Math.cos(a)];
      };
      const profile=[[.661,.009],[.674,.018],[.781,.018],[.8,.006],[.8,-.025]];
      const joints=[[-1,0],[-.61,0],[-.605,.006],[-.596,.006],[-.591,0],
        [.591,0],[.596,.006],[.605,.006],[.61,0],[1,0]];
      for(let k=1;k<joints.length;k++){
        const lo=joints[k-1],hi=joints[k];
        const face=k===5 ? '#b6ae9e' : '#aaa18f';
        const course=['#898578',face,'#948d7f','#564f46'];
        for(let j=1;j<profile.length;j++){
          const r=profile[j-1],s=profile[j];
          const color=lo[1] && hi[1] ? recess : course[j-1];
          quad(color,stone(r,lo),stone(r,hi),stone(s,hi),stone(s,lo));
        }
      }
      continue;
    }else{
      // The 30 mm Steuart iron surround has a raised centre bead.
      frame(iron,.65,.009,.655,.016);
      frame(edge,.655,.016,.66,.019);
      frame(edge,.66,.019,.67,.019);
      frame(iron,.67,.019,.68,.016);
      frame(recess,.68,.016,.684,.009);
      frame('#868071',.684,.009,.697,.018);
      frame('#aca391',.697,.018,.781,.018);
    }
    frame('#817a6f',.781,.018,.8,.006);
    frame('#564f46',.8,.006,.8,-.025);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.computeVertexNormals();
  return geo;
}

// Project the lower scaffold onto the sidewalk along the outdoor sun vector.
// Let it soften towards the terrace and die away before the stepped seating.
const sunX=.30/.62,sunZ=-.72/.62;
function treeShade(trees){
  const canvas=document.createElement('canvas');
  const scale=64;
  canvas.width=8*scale*trees.length;canvas.height=8*scale;
  // Store opacity as intensity on black. The darkest cast shadow at
  // a fork wins, so crossing limbs cannot double-darken the pavement.
  const ctx=canvas.getContext('2d',{alpha:false});
  ctx.scale(scale,scale);ctx.translate(2,6.5);
  const intensity=y=>{
    const value=Math.round(174*(1-THREE.MathUtils.smoothstep(y,1.4,6.2)));
    return 'rgb('+value+','+value+','+value+')';
  };
  for(const {x,z,branches,foot,trunk,roots} of trees){
    ctx.save();
    ctx.beginPath();ctx.rect(-2,-6.5,8,8);ctx.clip();
    // Project the same branches as the mesh. Keep the root shadow
    // sharp and broaden the penumbra as the wood rises off the walk.
    const section=courtApronSection(x);
    const project=([a,y,b,r])=>{
      const rise=Math.max(0,y-(section?.low??.024));
      return [a-x+sunX*rise,b-z+sunZ*rise,r];
    };
    ctx.globalCompositeOperation='lighten';
    // The sculpted bole is narrower than the stock tube and flares
    // unevenly. Project its actual faces as one silhouette, keeping one
    // winding so the two sides cannot cancel in the canvas fill.
    const pos=trunk.attributes.position,indices=trunk.index.array;
    const points=Array.from({length:pos.count},(_,i)=>project([pos.getX(i),pos.getY(i),pos.getZ(i)]));
    ctx.beginPath();
    for(let i=0;i<indices.length;i+=3){
      const [ax,az]=points[indices[i]],[bx,bz]=points[indices[i+1]],[cx,cz]=points[indices[i+2]];
      if((bx-ax)*(cz-az)<=(bz-az)*(cx-ax))continue;
      ctx.moveTo(ax,az);ctx.lineTo(bx,bz);ctx.lineTo(cx,cz);ctx.closePath();
    }
    const trunkShade=ctx.createLinearGradient(0,0,6*sunX,6*sunZ);
    for(let y=0;y<=6;y++)trunkShade.addColorStop(y/6,intensity(y));
    ctx.fillStyle=trunkShade;ctx.filter='blur(.85px)';ctx.fill();

    for(const path of branches){
      // Fill one union per limb so bends do not darken from overlapping
      // strokes. Taper each segment to the actual radius at the next node.
      const first=project(path[0]),last=project(path.at(-1));
      const fade=ctx.createLinearGradient(first[0],first[1],last[0],last[1]);
      fade.addColorStop(0,intensity(path[0][1]));
      fade.addColorStop(1,intensity(path.at(-1)[1]));
      const height=path[0][1];
      ctx.filter=height<.6?'blur(.85px)':height<3?'blur(1.4px)':'blur(2px)';
      ctx.fillStyle=fade;
      ctx.beginPath();
      let [a,b,r]=first;
      for(let i=1;i<path.length;i++){
        const [c,d,s]=project(path[i]),len=Math.hypot(c-a,d-b);
        if(len>.0001){
          const nx=(d-b)/len,nz=(a-c)/len;
          ctx.moveTo(a+nx*r,b+nz*r);ctx.lineTo(c+nx*s,d+nz*s);
          ctx.lineTo(c-nx*s,d-nz*s);ctx.lineTo(a-nx*r,b-nz*r);
          ctx.closePath();
        }
        ctx.moveTo(c+s,d);ctx.arc(c,d,s,0,Math.PI*2);
        a=c;b=d;r=s;
      }
      ctx.fill();
    }
    ctx.filter='none';
    ctx.globalCompositeOperation='source-over';
    const end=section?section.rim-z+(section.top-section.low)*sunZ+.18:-5.9;
    for(const fade of [ctx.createLinearGradient(0,end,0,1.4),ctx.createLinearGradient(-1.95,0,5.95,0)]){
      fade.addColorStop(0,'black');fade.addColorStop(.20,'transparent');
      fade.addColorStop(.86,'transparent');fade.addColorStop(1,'black');
      ctx.fillStyle=fade;ctx.fillRect(-2,-6.5,8,8);
    }
    // A narrow joint at the frame and a softer falloff on its shaded
    // edge. Keep the paving visible right up to the stone.
    ctx.save();ctx.rotate(.02);
    for(const [blur,width,alpha] of [[1.75,.046,.32],[.5,.017,.68]]){
      ctx.filter='blur('+blur+'px)';ctx.strokeStyle='rgba(255,255,255,'+alpha+')';
      ctx.lineWidth=width;ctx.strokeRect(-.802,-.802,1.604,1.604);
    }
    // Trace the recessed joints across the bevel on each side.
    ctx.filter='blur(.55px)';ctx.strokeStyle='rgba(255,255,255,.55)';
    ctx.lineWidth=.016;ctx.beginPath();
    for(let i=0;i<4;i++){
      for(const seam of [-.6,.6]){
        ctx.moveTo(.661,seam);ctx.lineTo(.8,seam);
      }
      ctx.rotate(Math.PI/2);
    }
    ctx.stroke();
    // Cast a soft lip shadow just into the recessed iron surround.
    ctx.filter='blur(.65px)';ctx.lineWidth=.021;
    ctx.strokeStyle='rgba(255,255,255,.52)';
    ctx.strokeRect(-.651,-.662,1.31,1.31);
    ctx.restore();
    // Trace the uneven root flare at soil level, including the hollows
    // between the toes. No extra transparent layers over the ironwork.
    ctx.beginPath();
    for(const [a,b] of foot)ctx.lineTo(a,b);
    ctx.closePath();
    // Keep a dark contact edge against the shaded sides of the toes.
    // The sun-facing hollows retain a sliver of visible soil.
    ctx.save();
    ctx.shadowOffsetX=.018*sunX*scale;ctx.shadowOffsetY=.018*sunZ*scale;
    ctx.shadowColor='white';
    ctx.filter='blur(1.15px)';
    ctx.fillStyle='rgba(255,255,255,.82)';ctx.fill();
    ctx.restore();
    ctx.fillStyle='white';ctx.fill();
    for(const [width,blur,alpha] of [[.088,1.78,.49],[.026,.52,.96]]){
      ctx.filter='blur('+blur+'px)';
      ctx.strokeStyle='rgba(255,255,255,'+alpha+')';
      ctx.lineJoin='round';ctx.lineWidth=width;ctx.stroke();
    }
    // Offset the penumbra away from the light. Fade the contact
    // stroke down to the diameter of each root where it enters soil.
    for(const [lift,width,blur,alpha] of [[.54,1.19,1.1,.45],[0,.89,.48,.78]]){
      ctx.beginPath();
      for(const path of roots){
        const edges=[[],[]];
        for(const [i,[a,y,b,r]] of path.entries()){
          const prev=path[Math.max(0,i-1)],next=path[Math.min(i+1,path.length-1)];
          const angle=Math.atan2(next[2]-prev[2],next[0]-prev[0]);
          const offset=lift*Math.max(0,y-.028);
          for(const j of [0,1]){
            const side=(j?1:-1)*width*r;
            edges[j].push([a-x+offset*sunX-side*Math.sin(angle),b-z+offset*sunZ+side*Math.cos(angle)]);
          }
        }
        ctx.moveTo(...edges[0][0]);
        for(const pt of [...edges[0],...edges[1].reverse()])ctx.lineTo(...pt);
        ctx.closePath();
      }
      ctx.filter='blur('+blur+'px)';
      ctx.fillStyle='rgba(255,255,255,'+alpha+')';ctx.fill();
    }
    ctx.restore();ctx.translate(8,0);
  }
  const texture=new THREE.CanvasTexture(canvas);
  texture.anisotropy=4;
  return texture;
}

export function addCourtWells(group,trees){
  if(!trees.length)return;
  const grates=new THREE.InstancedMesh(treeWellCasting(false,true),new THREE.MeshStandardMaterial({
    vertexColors:true,roughness:.83,side:THREE.DoubleSide
  }),trees.length);
  grates.name='Bocce walk tree wells';
  grates.receiveShadow=true;
  const vertices=[],uv=[];
  const pose=new THREE.Matrix4();
  trees.forEach(({x,z},i)=>{
    // Top of the Steuart curb apron, including the junction seam at the last tree.
    grates.setMatrixAt(i,pose.makeRotationY(-.02).setPosition(x,.019,z));
    // The atlas is projected onto a level walk. When the pavement
    // rises, move each ray back towards the sun by the corresponding
    // height. Intersect the sloping rim before sampling the texture.
    const section=courtApronSection(x);
    const profile=u=>{
      const walk=[[z+1.5,.041],[z-1.25,.041]];
      if(!section)return [...walk,[z-6.5,.03]];
      const {toe,rim,low,top,slope}=section;
      const dz=(8*u-2)*slope;
      const rise=top-low;
      const dx=-rise*sunX;
      return [...walk,[toe+dz,low+.006],[rim+dz+dx*slope,top+.006,dx,rise*sunZ]];
    };
    const sides=[profile(0),profile(1)];
    for(let j=1;j<sides[0].length;j++){
      for(const [u,k] of [[0,j],[0,j-1],[1,j-1],[0,j],[1,j-1],[1,j]]){
        const [depth,height,dx=0,dz=0]=sides[u][k];
        vertices.push(x-2+u*8+dx,height,depth);
        uv.push((i+u)/trees.length,(z+1.5-depth-dz)/8);
      }
    }
  });
  const sheet=new THREE.BufferGeometry();
  sheet.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  sheet.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  const shadows=new THREE.Mesh(sheet,new THREE.MeshBasicMaterial({
    color:0x000000,alphaMap:treeShade(trees),transparent:true,opacity:.74,depthWrite:false,toneMapped:false
  }));
  shadows.name='Bocce walk tree shade';
  group.add(grates,shadows);
}
