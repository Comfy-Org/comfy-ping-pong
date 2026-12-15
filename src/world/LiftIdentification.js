import * as THREE from 'three';

// Dimensions estimated from the 201 Spear lift-hall photograph.
const width = .165, height = .228, thickness = .014, bracket = .023;

function letterMask(letter) {
  const canvas = document.createElement('canvas');
  canvas.width = 144;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, 144, 192);
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 13;
  ctx.lineJoin = ctx.lineCap = 'round';
  const outlines = {
    A: 'M42 135 L72 56 L102 135 M52 110 H92',
    B: 'M49 135 V56 H78 C103 56 103 93 78 93 H49 M49 93 H80 C108 93 108 135 79 135 H49',
    C: 'M97 66 C44 17 27 169 97 126',
    D: 'M48 135 V56 H65 C112 56 112 135 65 135 Z',
    E: 'M96 56 H49 V135 H96 M49 94 H86',
    F: 'M51 135 V56 H97 M51 94 H87',
  };
  ctx.stroke(new Path2D(outlines[letter]));
  return new THREE.CanvasTexture(canvas);
}

// Project only the nearby sign into its own brushed header. The room probe
// supplies the distant reflections. As the viewer passes, the reflected sign
// can change sides or fall outside the steel altogether.
function signReflection(mask, center) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { mask: { value: mask }, center: { value: center },
      size: { value: new THREE.Vector2(width,height) }, halfDepth: { value: thickness/2 } },
    vertexShader: `
      varying vec3 surface;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.);
        surface = world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }`,
    fragmentShader: `
      uniform sampler2D mask;
      uniform vec3 center;
      uniform vec2 size;
      uniform float halfDepth;
      varying vec3 surface;
      void main() {
        vec3 ray = reflect(normalize(surface - cameraPosition), vec3(1.,0.,0.));
        if (abs(ray.z) < .001) discard;
        float travel = (center.z - sign(ray.z)*halfDepth - surface.z)/ray.z;
        if (travel <= 0.) discard;
        vec2 uv = (surface.xy + travel*ray.xy - center.xy)/size;
        uv.x *= -sign(ray.z);
        uv += .5;
        vec2 edge = min(uv,1.-uv);
        float grazing = 1.-abs(ray.x);
        float blur = clamp(travel * .20,.014,.13);
        float coverage = smoothstep(-blur,blur,min(edge.x,edge.y));
        if (coverage == 0.) discard;
        float glyph = textureLod(mask,uv,clamp(log2(1.+96.*blur),1.,4.5)).g;
        float opacity = mix(.08,.53,pow(grazing,3.));
        gl_FragColor = vec4(mix(vec3(.71,.69,.64),vec3(.18),glyph),coverage*opacity);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

export class LiftIdentification {
  constructor(probe, steel) {
    this.probe = probe;
    this.steel = steel;
    this.acrylic = new THREE.MeshStandardMaterial({color:'#e6e2db',emissive:'#afa9a1',roughness:.43});
  }

  add(lobby, letter, wallX, side, z, headWidth) {
    const y = 2.53;
    const x = wallX + side*(bracket + width/2);
    lobby._box(bracket,.265,.037,this.steel,wallX+side*bracket/2,y-.1325,z,{cast:false});
    lobby._box(width,height,thickness,this.acrylic,x,y-height/2,z,{cast:false});
    const mask = letterMask(letter);
    const lettering = this.probe.apply(new THREE.MeshStandardMaterial({
      color:'#64625d',emissive:'#383732',metalness:.66,roughness:.29,alphaMap:mask,alphaTest:.4,
    }), {strength:.70,normalWeight:.46,blur:2});
    for (const direction of [-1,1]) {
      const face = new THREE.Mesh(new THREE.PlaneGeometry(width,height),lettering);
      face.position.set(x,y,z+direction*(thickness/2+.0005));
      face.rotation.y = direction > 0 ? 0 : Math.PI;
      lobby.group.add(face);
    }
    const reflection = new THREE.Mesh(new THREE.PlaneGeometry(headWidth,.42),
      signReflection(mask,new THREE.Vector3(x,y,z)));
    reflection.rotation.y = side*Math.PI/2;
    reflection.position.set(wallX+side*.001,y,z);
    lobby.group.add(reflection);
  }
}
