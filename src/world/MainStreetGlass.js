import * as THREE from 'three';

// The 201 Spear reception sightline crosses the northeast elevation of 211 Main.
// SF Planning's 211 Main survey describes alternating smoked glass and bronze
// aluminum. Bay spacing and reflection depth are estimated from the office film.
export function mainStreetGlass({pos,uv,axis,sky}) {
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geometry.setAttribute('faceAxis',new THREE.Float32BufferAttribute(axis,2));
  geometry.setAttribute('exposure',new THREE.Float32BufferAttribute(sky,1));
  const material=new THREE.ShaderMaterial({
    side:THREE.DoubleSide,
    vertexShader:`
      attribute vec2 faceAxis;
      attribute float exposure;
      varying vec2 metric, tangent;
      varying vec3 world;
      varying float skyFacing;
      void main(){
        metric=uv; tangent=faceAxis; skyFacing=exposure;
        world=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:`
      varying vec2 metric, tangent;
      varying vec3 world;
      varying float skyFacing;
      void main(){
        vec3 ray=normalize(world-cameraPosition);
        vec2 axis=normalize(tangent);
        float incidence=max(.28,abs(dot(ray.xz,vec2(-axis.y,axis.x))));
        // Project the reflected sky and neighboring ribbon windows behind the
        // glazing. Their parallax differs from that of the metal on the surface.
        vec2 reflected=metric+vec2(dot(ray.xz,axis),ray.y)*(41./incidence);
        // Slightly different pane angles shift the reflected grid at the mullions.
        vec2 pane=floor(metric/vec2(1.54,5.));
        vec2 tilt=fract(sin(vec2(dot(pane,vec2(19.37,7.63)),dot(pane,vec2(3.51,43.7))))*1542.31)-.5;
        reflected+=tilt*vec2(.31,.23);
        vec2 reflectedBay=vec2(reflected.x/2.75,reflected.y/4.4);
        vec2 f=fract(reflectedBay);
        vec2 aa=clamp(fwidth(reflectedBay),vec2(.003),vec2(.2));
        float opening=smoothstep(.12-aa.x,.12+aa.x,f.x)*(1.-smoothstep(.90-aa.x,.90+aa.x,f.x));
        opening*=smoothstep(.26-aa.y,.26+aa.y,f.y)*(1.-smoothstep(.92-aa.y,.92+aa.y,f.y));
        float paneNoise=fract(sin(dot(floor(reflectedBay),vec2(14.73,72.83)))*4382.8);
        vec3 adjacent=mix(vec3(.43,.30,.20),vec3(.16,.19,.20)+paneNoise*.045,opening);
        vec3 sky=mix(vec3(.41,.55,.61),vec3(.23,.41,.54),smoothstep(73.,105.,reflected.y));
        float roof=79.5;
        vec3 glazing=mix(adjacent,sky,smoothstep(roof-.30,roof+.30,reflected.y));
        glazing*=.85+.15*max(0.,skyFacing);
        // Seventeen floors on the mapped shell, with fine vertical pressure caps.
        vec2 bay=vec2(metric.x/1.54,metric.y/5.);
        vec2 edge=abs(fract(bay+.5)-.5);
        vec2 w=clamp(fwidth(bay),vec2(.001),vec2(.15));
        float frame=1.-smoothstep(.014-w.x,.014+w.x,edge.x);
        float band=1.-smoothstep(.095-w.y,.095+w.y,edge.y);
        vec3 bronze=mix(vec3(.145,.124,.107),glazing,.44);
        vec3 color=mix(mix(glazing,bronze,band),vec3(.20,.185,.164),frame*.72);
        gl_FragColor=vec4(color,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const mesh=new THREE.Mesh(geometry,material);
  mesh.name='211 Main smoked-glass elevation';
  return mesh;
}
