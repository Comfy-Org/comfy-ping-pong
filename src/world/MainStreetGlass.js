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
        vec2 reflectedBay=vec2(reflected.x/3.1,reflected.y/6.1);
        vec2 f=fract(reflectedBay);
        vec2 aa=clamp(fwidth(reflectedBay),vec2(.003),vec2(.2));
        float opening=smoothstep(.22-aa.x,.22+aa.x,f.x)*(1.-smoothstep(.78-aa.x,.78+aa.x,f.x));
        opening*=smoothstep(.34-aa.y,.34+aa.y,f.y)*(1.-smoothstep(.93-aa.y,.93+aa.y,f.y));
        float paneNoise=fract(sin(dot(floor(reflectedBay),vec2(14.73,72.83)))*4382.8);
        // Smoked ribbon windows alternate with warm piers in the reflection.
        // The broad bands continue through the narrower individual openings.
        float ribbon=1.-smoothstep(.27-aa.y,.32+aa.y,f.y);
        vec3 limestone=vec3(.49,.365,.245)*(.94+.08*paneNoise);
        vec3 room=mix(vec3(.17,.197,.205),vec3(.365,.306,.243),paneNoise*paneNoise);
        vec3 adjacent=mix(limestone,room,opening);
        adjacent=mix(adjacent,vec3(.18,.214,.22)+.035*paneNoise,ribbon*.91);
        vec3 sky=mix(vec3(.405,.56,.66),vec3(.24,.435,.59),smoothstep(74.,104.,reflected.y));
        // The stepped silhouette in the blue panes is soft in the walkthrough.
        // Its apparent height and depth are estimated from the nook camera.
        float skyline=81.2+2.1*smoothstep(-6.,-4.,reflected.x)
          +3.1*smoothstep(1.,2.5,reflected.x);
        vec3 silhouette=vec3(.235,.315,.326)+.025*paneNoise;
        sky=mix(sky,silhouette,.72*(1.-smoothstep(skyline-.6,skyline+.6,reflected.y)));
        float roof=76.7;
        vec3 glazing=mix(adjacent,sky,smoothstep(roof-.46,roof+.46,reflected.y));
        glazing*=.85+.15*max(0.,skyFacing);
        // Seventeen floors on the mapped shell, with fine vertical pressure caps.
        vec2 bay=vec2(metric.x/1.54,metric.y/5.);
        vec2 edge=abs(fract(bay+.5)-.5);
        vec2 w=clamp(fwidth(bay),vec2(.001),vec2(.15));
        float frame=1.-smoothstep(.014-w.x,.014+w.x,edge.x);
        float band=1.-smoothstep(.095-w.y,.095+w.y,edge.y);
        vec3 bronze=mix(vec3(.145,.124,.107),glazing,.67);
        vec3 color=mix(mix(glazing,bronze,band),vec3(.20,.185,.164),frame*.49);
        gl_FragColor=vec4(color,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const mesh=new THREE.Mesh(geometry,material);
  mesh.name='211 Main smoked-glass elevation';
  return mesh;
}
