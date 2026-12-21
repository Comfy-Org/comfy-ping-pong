import * as THREE from 'three';

// Sweep an octagonal tube through the two returns of a passenger door pull.
// The pull projects toward the street but stays behind the masonry face.
function doorPull(w,m,x){
  const bend=.034,r=.016;
  const section=(y,d,angle)=>Array.from({length:8},(_,i)=>{
    const a=i*Math.PI/4,off=r*Math.sin(a);
    return w.point(x+r*Math.cos(a),y+off*Math.cos(angle),d-off*Math.sin(angle));
  });
  const rings=[section(.89,-.264,0)];
  for(const [y,first] of [[.89+bend,0],[1.18-bend,Math.PI/2]]){
    for(let i=0;i<=3;i++){
      const a=first+i*Math.PI/6;
      rings.push(section(y-bend*Math.cos(a),-.207+bend*Math.sin(a),a));
    }
  }
  rings.push(section(1.18,-.264,Math.PI));
  for(let j=1;j<rings.length;j++){
    const a=rings[j-1],b=rings[j];
    for(let i=0;i<8;i++){
      const next=(i+1)%8;
      w.batch.quad(m.lip,a[i],a[next],b[next],b[i]);
    }
  }
  for(const y of [.89,1.18])w.box(m.reveal,x-.023,x+.023,y-.023,y+.023,-.29,-.26);
}

// Three pairs under the three transom lights. The meeting stiles, seals,
// push rails and pull dimensions are estimated from the street elevation.
function passengerDoors(w,m,left,right){
  const pitch=(right-left)/6;
  w.box(m.iron,left,right,.056,.085,-.42,-.252);
  w.box(m.reveal,left,right,2.30,2.38,-.42,-.30);
  for(let j=0;j<=6;j++){
    const x=left+j*pitch;
    w.box(m.iron,Math.max(left,x-.012),Math.min(right,x+.012),.08,2.31,-.394,-.307);
  }
  for(let j=0;j<6;j++){
    const a=left+j*pitch+.008,b=a+pitch-.016;
    const latch=j%2?a+.048:b-.048;
    w.panel(m.iron,a,b,.082,.258,-.36);
    w.box(m.lip,a,b,.091,.242,-.407,-.29);
    w.box(m.trim,a,b,2.21,2.30,-.41,-.286);
    for(const x of [a,b-.096])w.box(m.trim,x,x+.096,.09,2.30,-.42,-.279);
    // Recessed glazing beads and the rail on the inside face of the pair.
    for(const x of [a+.096,b-.11])w.box(m.reveal,x,x+.014,.242,2.21,-.40,-.348);
    w.box(m.lip,a+.048,b-.048,.97,1.02,-.474,-.406);
    for(const x of [a+.048,b-.048])w.box(m.reveal,x-.023,x+.023,.949,1.04,-.49,-.418);
    doorPull(w,m,latch);
  }
}

// Port historic district survey §7, p.98: two rolling curtains separated
// by a steel beam, sheet-metal transom, wood lights and a former rail gate.
// Profiles, slat pitch and shading are estimates from the 2015 Morales
// photograph and the March 2026 streetcar shelter view.
export function buildPier35Gates(w,parent,m,glass,concrete,solid,north,south){
  const steel=solid('#979994',.48), dark=solid('#363c40',.64);
  const iron=m.iron;
  const sheet=[],tints=[],indices=[],shade=[],opacity=[];
  // Shallow hex heads on the guide webs and on the bottom angle.
  function bolt(x,y,d,r){
    const corner=(i,z,scale=1)=>w.point(x+r*scale*Math.cos(i*Math.PI/3),y+r*scale*Math.sin(i*Math.PI/3),z);
    const center=w.point(x,y,d+.012);
    for(let i=0;i<6;i++){
      const a=corner(i,d+.012,.83),b=corner(i+1,d+.012,.83);
      w.batch.quad(dark,corner(i,d),corner(i+1,d),b,a);
      w.batch.triangle(m.lip,center,a,b);
    }
  }
  // One continuous rolled section per curtain. Darken the underside of
  // each interlock and the strips shielded by the tracks and headbox.
  const profile=[[0,0,.38],[.16,.016,.93],[.87,.020,1],[1,0,.38]];
  function curtain(a,b,head,d,count){
    const bottom=.225, pitch=(head-bottom)/count;
    const stations=[a,a+.09,a+.33,b-.33,b-.09,b];
    const light=[.28,.68,1,1,.68,.28];
    for(let i=0;i<count;i++){
      const y=bottom+pitch*i;
      const exposure=(.94+.038*Math.sin(13.7*i+3*a))*
        (1-.48*Math.exp((y-head)/.26)-.35*Math.exp((bottom-y)/.20));
      for(let k=1;k<profile.length;k++){
        // Share vertices along the fold, but leave a hard normal at its edge.
        const start=sheet.length/3;
        for(let j=0;j<stations.length;j++){
          for(let h=k-1;h<=k;h++){
            const [v,offset,brightness]=profile[h];
            sheet.push(...w.point(stations[j],y+pitch*v,d+offset));
            const l=exposure*light[j]*brightness;
            tints.push(l,l,l);
          }
          if(j){
            const q=start+2*j;
            indices.push(q-2,q,q+1,q-2,q+1,q-1);
          }
        }
      }
    }
    // Rubber skirt, rolled bottom angle and its continuous return.
    w.box(dark,a,b,.056,.117,d-.015,d+.042);
    w.box(iron,a,b,.105,bottom,d-.014,d+.054);
    w.box(steel,a,b,.112,.139,d+.05,d+.081);
    w.box(steel,a,b,.209,.231,d+.03,d+.065);
    const intervals=Math.max(1,Math.round((b-a-.56)/.62));
    for(let i=0;i<=intervals;i++)bolt(a+.28+i*(b-a-.56)/intervals,.173,d+.054,.015);
  }
  function track(x,d,top){
    w.box(dark,x-.092,x+.092,.058,top,d-.046,d+.043);
    w.box(steel,x-.074,x+.074,.07,top,d+.041,d+.062);
    for(const side of [-1,1]){
      const u=x+side*.064;
      w.box(iron,u-.012,u+.012,.07,top,d+.062,d+.112);
    }
    // Flared guide shoe with a folded top, twin side ribs and a narrow
    // bearing plate. Keep the nose short of the portico walking limit.
    w.box(iron,x-.097,x+.097,.09,.355,d+.062,d+.129);
    w.box(steel,x-.113,x+.113,.056,.092,d-.014,d+.178);
    for(const side of [-1,1]){
      const u=x+side*.086;
      w.box(steel,u-.011,u+.011,.092,.355,d+.129,d+.154);
    }
    const lip=(side,y,z)=>w.point(x+side*.097,y,d+z);
    w.batch.quad(steel,lip(-1,.355,.154),lip(1,.355,.154),lip(1,.414,.062),lip(-1,.414,.062));
    for(const side of [-1,1])
      w.batch.triangle(iron,lip(side,.355,.154),lip(side,.414,.062),lip(side,.355,.062));
    w.box(iron,x-.075,x+.075,.338,.355,d+.129,d+.154);
    for(const y of [.153,.293])bolt(x,y,d+.129,.023);
    for(let y=.65;y<top-.15;y+=.73)bolt(x,y,d+.062,.019);
    // Contact beneath the bearing plate fades into the wider recess shadow.
    const pad=(u,z,alpha)=>{
      shade.push(...w.point(x+u,.059,d+z));
      opacity.push(.014,.019,.027,alpha);
    };
    const rows=[[.06,.67],[.18,.74],[.24,.32],[.43,0]];
    for(const side of [-1,1])for(let i=1;i<rows.length;i++){
      const [z,a]=rows[i-1],[end,b]=rows[i];
      for(const [l,r,f] of [[0,.116,1],[.116,.31,0]]){
        pad(side*l,z,a);pad(side*r,z,a*f);pad(side*r,end,b*f);
        pad(side*l,z,a);pad(side*r,end,b*f);pad(side*l,end,b);
      }
    }
  }
  // Keep a flush visual sill behind the public walking limit. Fade the
  // contact shade out over the existing pavement without adding floor hits.
  function threshold(left,right,d,reach,split=false){
    const far=split?-2.27:0;
    w.batch.floor(concrete,[[left,d-.12],[right,d-.12],[right,far],[left,far]].map(([x,z])=>{
      const [u,,v]=w.point(x,0,z);return [u,v];
    }),.056);
    const xs=[left,left+.13,left+.55,...(split?[-.46,-.1,0,.1,.46]:[]),right-.55,right-.13,right];
    const rows=[[0,.94],[.045,.78],[.14,.55],[.38,.29],[.75,.08],[1,0]];
    function vertex(i,j){
      const x=xs[i],[t,a]=rows[j];
      const edge=Math.min(x-left,right-x,split?Math.abs(x):Infinity);
      const contact=.68*Math.exp(-edge/.18)*(1-t)**3;
      // Follow the widening arch lining all the way to the wall foot.
      const z=d+t*reach;
      const spread=split?Math.max(0,z+2.47)*.25:0;
      const u=x+Math.sign(x)*spread*Math.max(0,1-Math.min(x-left,right-x)/.55);
      shade.push(...w.point(u,.059,z));
      opacity.push(.014,.019,.027,a+(1-a)*contact);
    }
    for(let i=1;i<xs.length;i++)for(let j=1;j<rows.length;j++){
      vertex(i-1,j-1);vertex(i,j-1);vertex(i,j);
      vertex(i-1,j-1);vertex(i,j);vertex(i-1,j);
    }
  }

  const d=-2.52,head=4.04;
  w.panel(dark,-5.4,5.4,.055,10.93,d-.04);
  curtain(-5.16,-.075,head,d,48);
  curtain(.075,5.16,head,d,48);
  for(const x of [-5.16,0,5.16])track(x,d,head);
  threshold(-5.27,5.27,d,3.20,true);
  // Cover the splayed margins of the arch outside the walkable rectangle.
  for(const sign of [-1,1]){
    const edge=(x,z)=>w.point(sign*x,.056,z);
    w.batch.quad(concrete,edge(5.2,-2.27),edge(5.31,-2.27),edge(5.86,.01),edge(5.2,.01));
  }

  // Broad folded fascia with a projecting drip and a recessed lower edge.
  w.box(dark,-5.26,5.26,3.98,5.09,d-.04,d+.095);
  w.box(steel,-5.24,5.24,4.10,5.06,d+.09,d+.15);
  for(let i=-3;i<=3;i++){
    const x=i*1.49;
    w.panel(m.reveal,x-.009,x+.009,4.12,5.04,d+.156);
  }
  for(const y of [4.09,4.27,4.96,5.05])
    w.box(m.reveal,-5.24,5.24,y,y+.048,d+.14,d+.192);

  const width=5.21,base=5.09,spacing=2*width/14;
  const crown=x=>4.85+5.43*Math.sqrt(Math.max(0,1-(x/5.23)**2));
  for(let j=0;j<14;j++){
    const a=-width+j*spacing,b=a+spacing;
    glass.addPanel(w,[a,b],[base,10.28],{columns:[j,j+1],rows:[0,5],
      head:[crown(a),crown(b)],depth:d+.065,filter:[.44,.48,.50]});
    if(j)w.box(m.frame,a-.04,a+.04,base,crown(a),d+.06,d+.146);
  }
  for(let i=1;i<=5;i++){
    const y=base+i*.94,half=5.23*Math.sqrt(1-((y-4.85)/5.43)**2);
    w.box(m.frame,-half,half,y-.034,y+.034,d+.045,d+.152);
  }

  const [a,b]=north;
  curtain(a+.08,b-.08,7.34,-.42,90);
  for(const x of [a+.085,b-.085])track(x,-.42,7.36);
  w.box(dark,a,b,7.28,7.65,-.44,-.23);
  w.box(steel,a,b,7.37,7.61,-.23,-.164);
  threshold(a,b,-.42,1.03);
  passengerDoors(w,m,...south);
  threshold(...south,-.39,.92);

  function mesh(name,points,colors,size,material,index=null){
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,size));
    if(index)geo.setIndex(index);
    geo.computeVertexNormals();
    const object=new THREE.Mesh(geo,material);
    object.name=name;
    parent.add(object);
  }
  const galvanized=solid('#aaaeae',.52);
  galvanized.vertexColors=true;
  // Reduce the contrast of the individual folds when viewed across the
  // tracks. At walking distance the geometry supplies the normal directly.
  galvanized.onBeforeCompile=shader=>{
    shader.uniforms.gateNormal={value:new THREE.Vector3(-w.tz,0,w.tx)};
    shader.vertexShader='varying float curtainHeight;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\ncurtainHeight=position.y;');
    shader.fragmentShader='varying float curtainHeight; uniform vec3 gateNormal;\n'+
      shader.fragmentShader.replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        float distant=smoothstep(.015,.043,fwidth(curtainHeight));
        normal=normalize(mix(normal,mat3(viewMatrix)*gateNormal,distant));
      `);
  };
  mesh('Pier 35 rolling steel',sheet,tints,3,galvanized,indices);
  const contact=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,
    side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  contact.forceSinglePass=true;
  mesh('Pier 35 gate shade',shade,opacity,4,contact);
}
