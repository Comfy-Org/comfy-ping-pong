import * as THREE from 'three';

// Rincon Park, OLIN's view along the sculpture trail and MBH Architects'
// terrace approach. Widths, reveals and joint intervals are photo estimates.
// Positive offsets face the lawn on the gravel arc, then on the return.
export function walkSection(path,spacing){
  const curve=new THREE.CatmullRomCurve3(path.map(([x,z])=>new THREE.Vector3(x,0,z)));
  const length=curve.getLength(), count=Math.ceil(length/spacing);
  return Array.from({length:count+1},(_,i)=>{
    const t=i/count, p=curve.getPointAt(t), tangent=curve.getTangentAt(t);
    return {s:length*t,offset:w=>[p.x+tangent.z*w,p.z-tangent.x*w]};
  });
}

// Trim the descending walk against the inland edge of the promenade.
// Skew the last few courses gradually so the curb and the walking plane
// share one flush seam across the full width of the oblique junction.
export function meetPromenade(path,previous,halfWidth){
  const [start,end]=path;
  const axis=new THREE.Vector2(...end).sub(new THREE.Vector2(...start));
  const length=axis.length();
  axis.normalize();
  const normal=new THREE.Vector2(axis.y,-axis.x);
  const shore=new THREE.Vector2(...end).sub(new THREE.Vector2(...previous)).normalize();
  const inland=new THREE.Vector2(-shore.y,shore.x);
  const retreat=w=>(halfWidth-normal.dot(inland)*w)/-axis.dot(inland);
  const distance=length-retreat(0);
  const n=Math.ceil(distance/1.33);
  const rows=Array.from({length:n+1},(_,i)=>{
    const s=distance*i/n;
    const blend=Math.max(0,1-(distance-s)/7);
    const offset=w=>{
      const along=s-blend*(retreat(w)-retreat(0));
      return [start[0]+axis.x*along+normal.x*w,start[1]+axis.y*along+normal.y*w];
    };
    return {s,offset};
  });
  const remaining=(x,z)=>(x-end[0])*inland.x+(z-end[1])*inland.y-halfWidth;
  return {rows,remaining};
}

// Small contact gradients share one draw call. Each row follows the same
// cross section and grade as the underlying pavement.
function contactShade(){
  const positions=[],colors=[],indices=[];
  function band(points){
    const first=positions.length/3;
    for(const [point,alpha] of points){
      positions.push(...point);
      colors.push(.014,.018,.028,alpha);
    }
    indices.push(first,first+1,first+2,first,first+2,first+3);
  }
  function finish(parent){
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,4));
    geo.setIndex(indices);
    const mat=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,
      side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
    mat.forceSinglePass=true;
    const shade=new THREE.Mesh(geo,mat);
    shade.name='Rincon Park paving contact shadows';
    parent.add(shade);
  }
  return {band,finish};
}

export function parkPaving(batch,ground,stone){
  const shade=contactShade();
  const tone=color=>{
    const mat=stone.clone();
    mat.color.set(color);
    return mat;
  };
  const slabs=['#c1ad92','#c4b096','#beab92'].map(tone);
  const bevel=tone('#dfc9a9'),riser=tone('#88755f'),joint=tone('#594f44');

  function pave(rows,material,height,half,options={}){
    const {start=0,end=0,city=.18,lawn=.18,scored=true}=options;
    const first=rows.findIndex(row=>row.s>=start);
    const last=rows.findLastIndex(row=>row.s<=rows.at(-1).s-end);
    const point=(row,w,h=0)=>{
      const [x,z]=row.offset(w);
      return [x,height(x,z)+h,z];
    };
    for(let i=1;i<rows.length;i++){
      const a=rows[i-1],b=rows[i];
      ground.floor(material,[a.offset(-half),a.offset(half),b.offset(half),b.offset(-half)],height);
      if(i<=first || i>last)continue;
      // A short reveal runs across each slab, square to the local tangent.
      function seam(left,right,h){
        const x=point(a,left,h),y=point(a,right,h);
        const advance=(p,w)=>point(b,w,h).map((v,k)=>p[k]+(v-p[k])*.015/(b.s-a.s));
        batch.quad(joint,x,y,advance(y,right),advance(x,left));
      }
      if(scored && i%2===0)seam(-half,half,.0025);
      for(const sign of [-1,1]){
        const width=sign===1?lawn:city;
        if(!width)continue;
        const rise=width>.25 ? .063 : .038;
        const edge=(row,w,h)=>point(row,sign*(half+w),h);
        function face(mat,l,h,r,k){
          batch.quad(mat,edge(a,l,h),edge(b,l,h),edge(b,r,k),edge(a,r,k));
        }
        face(riser,0,-.018,0,rise-.012);
        face(bevel,0,rise-.012,.012,rise);
        face(slabs[i%3],.012,rise,width-.012,rise);
        face(riser,width-.012,rise,width,rise-.014);
        face(riser,width,rise-.014,width,-.068);
        // Finish the exposed ends where the coping stops at a landing.
        function cap(row){
          batch.quad(riser,edge(row,0,-.05),edge(row,width,-.05),
            edge(row,width,rise-.012),edge(row,0,rise-.012));
        }
        if(i===first+1)cap(a);
        if(i===last)cap(b);
        seam(sign*(half+.012),sign*(half+width-.012),rise+.002);
        const strip=(near,far,opacity)=>{
          const foot=(row,d)=>edge(row,-d,.001);
          shade.band([[foot(a,near),opacity],[foot(b,near),opacity],[foot(b,far),0],[foot(a,far),0]]);
        };
        strip(0,.074,.38);
        strip(0,width>.25 ? .19 : .13,.20);
        if(!scored && sign===1 && i>=10 && i<=rows.length-5){
          // Shade from the continuous tussock border falls across the gravel.
          const reach=row=>.72+.25*Math.sin(row.s*.15)+.19*Math.sin(row.s*1.5);
          shade.band([[edge(a,0,.001),.42],[edge(b,0,.001),.42],
            [edge(b,-reach(b),.001),0],[edge(a,-reach(a),.001),0]]);
          // Tapered tufts break up the penumbra along the open side.
          for(let j=0;j<5;j++){
            const t=(j+.18)/5;
            const r=reach(a)*(1-t)+reach(b)*t;
            const at=(f,w)=>{
              const left=edge(a,-w,.001),right=edge(b,-w,.001);
              return left.map((v,k)=>v+f*(right[k]-v));
            };
            const tip=r*(.75+.32*Math.cos(i*21+j*7));
            shade.band([[at(t,0),.24],[at(t+.13,0),.24],
              [at(t+.18,tip),0],[at(t+.14,tip),0]]);
          }
        }
      }
    }
  }
  return {pave,finish:shade.finish};
}
