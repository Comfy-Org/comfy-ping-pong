import * as THREE from 'three';

// Port historic district survey §7, p.98: two rolling curtains separated
// by a steel beam, sheet-metal transom, wood lights and a former rail gate.
// Profiles, slat pitch and shading are estimates from the 2015 Morales
// photograph and the March 2026 streetcar shelter view.
export function buildPier35Gates(w,parent,m,glass,concrete,solid,north,south){
  const steel=solid('#979994',.48), dark=solid('#363c40',.64);
  const iron=m.iron;
  const sheet=[],tints=[],indices=[],shade=[],opacity=[];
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
  }
  function track(x,d,top){
    w.box(dark,x-.092,x+.092,.058,top,d-.046,d+.043);
    w.box(steel,x-.074,x+.074,.07,top,d+.041,d+.062);
    for(const side of [-1,1]){
      const u=x+side*.064;
      w.box(iron,u-.012,u+.012,.07,top,d+.062,d+.112);
    }
    w.box(iron,x-.097,x+.097,.059,.355,d+.062,d+.129);
    w.box(steel,x-.113,x+.113,.058,.092,d-.014,d+.153);
    for(let y=.27;y<top-.15;y+=.73){
      const front=d+(y<.35?.129:.062);
      w.box(dark,x-.019,x+.019,y-.019,y+.019,front,front+.012);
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
  threshold(...south,-.39,.78);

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
