import * as THREE from 'three';

// IMG_0212, looking out through the lobby doors. Debris gathers just inside
// the outer lip and against the glass fins. Leaf size and pile depth are estimates.
export function dressCanopy(paneMaterial, parent, left, fascia, tip, height, width, count) {
  // Outer glass is milkier where grime collects. Retain the existing full-width
  // weathering map, including clear patches visible between deposits.
  paneMaterial.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
      #include <map_fragment>
      float deposit = diffuseColor.a;
      float edgeMist = 1.0 - smoothstep(0.0, 0.55, vMapUv.y);
      float film = (0.14 + 0.21 * edgeMist) * (1.0 - deposit);
      diffuseColor.a += film;
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.69,.75,.73), film);
    `).replace('#include <opaque_fragment>', `
      // Light scatters in the thin water film. Denser dry residues stay
      // olive against the sky instead of washing out to the same pale grey.
      float scatter = smoothstep(.04,.32,deposit)*(1.0-smoothstep(.38,.78,deposit));
      if (!gl_FrontFacing) {
        vec3 eye = inverseTransformDirection(normalize(vViewPosition),viewMatrix);
        float sky = 1.0-smoothstep(-.75,.12,eye.z);
        float backlight = sky*(1.0-smoothstep(.48,.85,deposit));
        diffuseColor.a += (1.0-diffuseColor.a)*.33*backlight;
        outgoingLight += vec3(.64,.73,.76)*(.42+.64*scatter+.24*edgeMist+1.12*backlight);
      }
      #include <opaque_fragment>
    `);
  };

  let seed = 201;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const colors = [], vertices = [];
  const palette = ['#98894b','#89794d','#c0a657','#a68d56','#6e7148','#c8ac6b'].map(c => new THREE.Color(c));
  // Outline of a fallen lobed leaf, running from the petiole to the tip and back.
  const outline = [[-.07,-.46],[-.38,-.38],[-.27,-.17],[-.53,.04],
    [-.24,.08],[-.37,.33],[-.11,.20],[0,.58],[.15,.18],[.37,.26],
    [.26,.06],[.48,-.07],[.29,-.14],[.33,-.36],[.07,-.46]];
  function leaf(x,z,size,angle,lift) {
    const color = palette[Math.floor(random()*palette.length)];
    const cs = Math.cos(angle), sn = Math.sin(angle), curl = .05 + random()*.14;
    const fold = .38 + random()*.59;
    // A twisted blade can show its pale reverse on one side of the midrib.
    // The short petiole and the tip turn with it as the edge dries.
    const twist=Math.sin(angle*3)*.26, bend=Math.cos(angle*5)*.19;
    const vertex = (u,v) => {
      const across=u*fold+bend*v*v;
      const rise=Math.abs(u)*curl + twist*u*v + .15*v*v;
      vertices.push(x+size*(across*cs-v*sn), height+lift+size*rise,
        z+size*(across*sn+v*cs));
      const shade=(u<0 ? .76 : 1.09) + .12*v;
      colors.push(color.r*shade,color.g*shade,color.b*shade);
    };
    for(let i=0;i<outline.length;i++){
      vertex(0,-.16); vertex(...outline[i]); vertex(...outline[(i+1)%outline.length]);
    }
    vertex(-.018,-.42); vertex(.018,-.42); vertex(.048,-.78);
  }
  const pitch = width/count;
  for(let panel=0;panel<count;panel++){
    const origin=left+panel*pitch;
    for(let pile=0;pile<3;pile++){
      const span=.09+random()*.19;
      const cx=.09+random()*(pitch-.18), cz=tip-.072-random()*.075;
      const leaves=5+Math.floor(random()*12);
      for(let n=0;n<leaves;n++){
        const offset=THREE.MathUtils.clamp(cx+(random()-random())*span,.068,pitch-.068);
        leaf(origin+offset,cz-random()*.13,.043+random()*.067,random()*Math.PI*2,.004+random()*.013);
      }
    }
    for(let i=0;i<10;i++){
      leaf(origin+.08+random()*(pitch-.16),fascia+.08+random()*(tip-fascia-.17),
        .034+random()*.057,random()*Math.PI*2,.003);
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  // Both faces read as backlit ochre through the glass.
  const foliage=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}));
  foliage.name='Leaves caught on the Spear entrance canopy';
  parent.add(foliage);
}

// Matt's sidewalk photo shows the shadow on the pier. Cesar Rubio's frontal
// view for Brereton locates the actual metal figures above the glass lip.
export function fitCanopyAddress(parent, left, right, glassY, front, wall, steel) {
  const two = new THREE.Shape();
  two.moveTo(.015,.28);
  two.bezierCurveTo(.025,.405,.23,.419,.251,.302);
  two.bezierCurveTo(.273,.213,.149,.122,.068,.043);
  two.lineTo(.258,.043); two.lineTo(.258,0); two.lineTo(.009,0); two.lineTo(.009,.041);
  two.bezierCurveTo(.103,.144,.22,.225,.211,.291);
  two.bezierCurveTo(.205,.363,.073,.371,.057,.276); two.closePath();
  const zero = new THREE.Shape();
  zero.absellipse(.459,.194,.132,.196,0,Math.PI*2,false,0);
  const hole = new THREE.Path();
  hole.absellipse(.459,.194,.089,.155,0,Math.PI*2,true,0);
  zero.holes.push(hole);
  const one = new THREE.Shape();
  one.moveTo(.665,.297); one.lineTo(.755,.385); one.lineTo(.789,.385);
  one.lineTo(.789,0); one.lineTo(.745,0); one.lineTo(.745,.319); one.lineTo(.688,.266); one.closePath();
  const geometry = new THREE.ExtrudeGeometry([two,zero,one], {
    depth:.026,curveSegments:12,bevelEnabled:true,bevelThickness:.002,bevelSize:.002,bevelSegments:1
  });
  const figures = new THREE.Mesh(geometry, steel);
  figures.position.set(left+.37,glassY+.344,front+.013);
  figures.castShadow=figures.receiveShadow=true;
  parent.add(figures);

  const bolt = new THREE.CylinderGeometry(.022,.022,.049,12);
  const up = new THREE.Vector3(0,1,0);
  function bar(a,b,r) {
    const delta=b.clone().sub(a);
    const link=new THREE.Mesh(new THREE.CylinderGeometry(r,r,delta.length(),10),steel);
    link.position.copy(a).lerp(b,.5);
    link.quaternion.setFromUnitVectors(up,delta.normalize());
    link.castShadow=link.receiveShadow=true;
    parent.add(link);
  }
  for(const x of [left+.13,right-.13]) {
    const lower=new THREE.Vector3(x,glassY+.14,front-.09);
    const upper=new THREE.Vector3(x,glassY+1.42,wall+.321);
    bar(lower,upper,.009);
    // A sleeve and transverse pin at each end catch light along the diagonal.
    for(const [end,other] of [[lower,upper],[upper,lower]]) {
      bar(end,end.clone().lerp(other,.069),.0165);
      const pin=new THREE.Mesh(bolt,steel);
      pin.rotation.z=Math.PI/2;
      pin.position.copy(end);parent.add(pin);
    }
    const foot=new THREE.Mesh(new THREE.BoxGeometry(.085,.12,.054),steel);
    foot.position.set(x,glassY+.10,front-.09);parent.add(foot);
    const plate=new THREE.Mesh(new THREE.BoxGeometry(.11,.14,.032),steel);
    plate.position.set(x,upper.y,wall+.284);parent.add(plate);
  }
}
