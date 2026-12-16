import * as THREE from 'three';

// IMG_0212, looking out through the lobby doors. Debris gathers just inside
// the outer lip and against the glass fins. Leaf size and pile depth are estimates.
export function dressCanopy(paneMaterial, parent, left, fascia, tip, height, width, count) {
  // Outer glass is milkier where grime collects. Retain the existing full-width
  // weathering map, including clear patches visible between deposits.
  paneMaterial.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', `
      #include <map_fragment>
      float edgeMist = 1.0 - smoothstep(0.02, 0.7, vMapUv.y);
      float film = (0.16 + 0.33 * edgeMist) * (1.0 - diffuseColor.a);
      diffuseColor.a += film;
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.72,0.78,0.77), film);
    `).replace('#include <opaque_fragment>', `
      // Broad, backlit haze is visible from underneath the sun-facing glass.
      if (!gl_FrontFacing) outgoingLight += vec3(0.45,0.52,0.54) * (0.35 + edgeMist);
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
    const vertex = (u,v) => {
      u *= fold;
      vertices.push(x+size*(u*cs-v*sn), height+lift+size*(Math.abs(u)*curl+v*v*.12),
        z+size*(u*sn+v*cs));
      const shade = u < 0 ? .81 : 1;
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
