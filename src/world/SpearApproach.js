// Strada's Spear courtyard elevation (201Spear0264) shows three rows of
// stepped windows above a ribbon, a deep parapet and a solid garden wall.
// Heights, recesses and subdivision of the shaded shop bays are estimates.
// All dimensions are in the existing Spear frame, in metres.
import * as THREE from 'three';

export const gardenWing = { id: 1550628440, height: 21.95, parapet: 1.77 };

export function spearApproach({ group, box, stone, brick, brickTile, display, reflections, piers, front, east, back, height, dark, soffit }) {
  const bronze = new THREE.MeshStandardMaterial({ color: '#39312d', metalness: .4, roughness: .46 });
  const recess = new THREE.MeshStandardMaterial({ color: '#343230', roughness: .88 });
  const shade = new THREE.MeshStandardMaterial({ color: '#8a8075', roughness: .95 });
  const ribbon = reflections.glass('spearCourt', { color: '#292521', reflectivity: .35 });
  // The return faces away from the main sun. Give the clay the warm
  // reflected daylight seen across the court, retaining the brick bond.
  const clay = brick.clone();
  clay.emissiveMap = brick.map;
  clay.emissive.set('#948679');
  const masonry = (...args) => {
    const part = stone(...args);
    part.material = clay;
  };
  const bedMap = new THREE.TextureLoader().load(new URL('./textures/pier-23-shrubs.webp', import.meta.url).href);
  bedMap.colorSpace = THREE.SRGBColorSpace;
  const green = new THREE.MeshBasicMaterial({ map: bedMap, color: '#8ca86e',
    alphaTest: .4, side: THREE.DoubleSide });
  // A planted strip runs behind the benches and repeats inside the roof
  // parapet. The leaves stay within the recess and off the public path.
  function planting(a,b,x,y,scale) {
    const count = Math.ceil((b-a)/(.33*scale));
    for (let j=0; j<count; j++) {
      const h = scale*(.79+.13*Math.cos(5.4*j));
      const g = new THREE.PlaneGeometry((b-a)/count*2.7,h);
      const uv = g.attributes.uv;
      for (let k=0; k<uv.count; k++) uv.setX(k,(uv.getX(k)+j%2)/2);
      const leaves = new THREE.Mesh(g,green);
      leaves.rotation.y = Math.PI/2+.34*Math.sin(7*j);
      leaves.position.set(x,y+h*.43,a+(b-a)*(j+.5)/count);
      group.add(leaves);
    }
  }
  // Root the roof planting on the lowered deck behind the folded coping.
  planting(back+2.5,front-2,east-2.18,gardenWing.height-.67,1.75);
  planting(back+3.1,front-2.9,east-4.24,gardenWing.height-.67,2.07);

  // Keep the wall on its original line behind the bench pockets.
  // The two intermediate piers line up beneath every third window
  // above the ribbon. Avoid a sliver of glazing at the alley end.
  const edges = [back, -11.83, -3.14, front];
  const sill = 5.64, head = height - .39;
  const side = (z0, z1, bottom, top, inset, depth, material) =>
    box(depth, top-bottom, z1-z0, material, east-inset-depth/2, bottom, (z0+z1)/2);
  masonry(.54, sill-4.33, front-back, east-.34, 4.33, (front+back)/2);
  // Preserve the panel UVs for the shadow under the beam and beside
  // the piers. The merged vertices are in world space, so the adjoining
  // wall and pier courses meet without stretching the texture.
  const shaded = clay.clone();
  shaded.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec2 opening;\n' + shader.vertexShader.replace(
      '#include <uv_vertex>', `#include <uv_vertex>
        opening = uv;
        vMapUv = position.zy / ${brickTile};
        vEmissiveMapUv = vMapUv;`);
    shader.fragmentShader = 'varying vec2 opening;\n' + shader.fragmentShader.replace(
      '#include <opaque_fragment>', `
        vec2 gap = min(opening,1.-opening);
        float light = smoothstep(0.,.088,min(gap.x,1.35*gap.y));
        // Warm reflected light over the opening, tapering back into
        // shadow at the planted ledge and underneath the lintel.
        float bounce = smoothstep(.0,.40,opening.y)*(1.-smoothstep(.69,1.,opening.y));
        outgoingLight *= mix(.28,1.09,light) * (1.+.52*bounce);
        outgoingLight += vec3(.055,.041,.026)*light*bounce;
        #include <opaque_fragment>`);
  };
  for (let i=0; i<edges.length; i++) {
    const z = edges[i], end = i === 0 || i === edges.length-1;
    const w = end ? .96 : .65;
    const center = i===0 ? z+w/2 : end ? z-w/2 : z;
    masonry(.81, height, w, east-.315, 0, center);
    if (!i) continue;
    const a = edges[i-1] + (i===1 ? .96 : .325), b = z - (end ? .96 : .325);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(b-a,4.33),shaded);
    face.rotation.y = Math.PI/2;
    face.position.set(east-.43,4.33/2,(a+b)/2);
    face.castShadow = true;
    group.add(face);
    // Deep brick returns close the pocket behind the window band.
    for (const edge of [a,b])
      side(edge-.032,edge+.032,sill,head,.11,.48,recess);
    side(a,b,sill,head,.46,.06,ribbon);
    side(a,b,sill,sill+.11,.055,.49,bronze);
    masonry(.58,height-head,b-a,east-.36,head,(a+b)/2);
    side(a,b,head-.07,head,.07,.49,recess);
    side(a,b,4.28,4.33,.065,.51,soffit);
    const panes = Math.round((b-a)/2.1);
    for (let j=0; j<=panes; j++) {
      const u = a+(b-a)*j/panes;
      side(u-.035,u+.035,sill,head,.33,.19,bronze);
    }
    masonry(.45,.285,b-a,east-.225,0,(a+b)/2);
    side(a,b,.285,.345,0,.105,soffit);
    side(a,b,.285,.296,.105,.32,recess);
    planting(a+.1,b-.1,east-.255,.29,.83);
  }

  // The original shop texture repeated across the piers. Fit the frames
  // between them and give each window its own reveals, plinth and transom.
  // The display backs are closed. No additional interiors or entrances.
  const drops = [1.12,.68,1.87,.84];
  for (let i=0; i<piers.length-1; i++) {
    const left = piers[i]+.63, right = piers[i+1]-.63;
    const span = right-left, center = (left+right)/2;
    const strip = (x0,x1,y0,y1,d0,d1,mat) =>
      box(x1-x0,y1-y0,d1-d0,mat,(x0+x1)/2,y0,front+(d0+d1)/2);
    const panes = Math.max(2,Math.round(span/1.55));
    const depth = Math.min(1.64,span*.445);
    strip(left,right,0,4.59,-depth-.08,-depth,recess);
    for (const x of [left,right]) strip(x-.05,x+.05,0,4.59,-depth,-.11,shade);
    strip(left,right,.125,.17,-depth,-.11,shade);
    strip(left,right,4.32,4.41,-depth,.43,soffit);
    stone(span,.19,.41,center,4.41,front+.23);
    strip(left,right,0,.16,-.14,.04,bronze);
    strip(left,right,3.23,3.37,-.19,.025,dark);
    strip(left,right,3.37,4.32,-.16,-.11,ribbon);
    strip(left,right,4.235,4.32,-.14,.055,bronze);
    for (let j=0; j<=panes; j++) {
      const x = left+span*j/panes;
      strip(x-.036,x+.036,.16,4.32,-.16,.01,bronze);
      if (j===panes) break;
      const end = left+span*(j+1)/panes;
      // A single reflective surface avoids a second, reversed reflection.
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(end-x-.07,3.07),display);
      pane.position.set((x+end)/2,1.695,front-.095);
      group.add(pane);
      const drop = drops[i];
      strip(x+.01,end-.01,3.23-drop,3.27,-.44,-.42,shade);
      strip(x+.01,end-.01,3.20-drop,3.23-drop,-.45,-.4,bronze);
    }
  }
  return clay;
}
