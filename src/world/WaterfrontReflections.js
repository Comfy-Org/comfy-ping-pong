import * as THREE from 'three';

// Project a reflected ray onto each nearby parallelogram. Precompute the two
// in-plane coordinate gradients once, including for non-orthogonal ramp faces.
export function waterfrontReflectionUniforms(faces){
  const bounds=new THREE.Box2(),planes=[],across=[],up=[],colors=[];
  function equation(axis,origin){return new THREE.Vector4(axis.x,axis.y,axis.z,-axis.dot(origin));}
  for(const {origin,along,edge,color} of faces){
    const a=new THREE.Vector3(...origin);
    const u=new THREE.Vector3(...along).sub(a),v=new THREE.Vector3(...edge).sub(a);
    const normal=u.clone().cross(v).normalize();
    const du=v.clone().cross(normal),dv=normal.clone().cross(u);
    planes.push(equation(normal,a));
    across.push(equation(du.multiplyScalar(1/du.dot(u)),a));
    up.push(equation(dv.multiplyScalar(1/dv.dot(v)),a));
    colors.push(new THREE.Color(color));
    for(const point of [a,a.clone().add(u),a.clone().add(v),a.clone().add(u).add(v)])
      bounds.expandByPoint(new THREE.Vector2(point.x,point.z));
  }
  bounds.expandByScalar(50);
  return {
    reflectionBounds:{value:new THREE.Vector4(bounds.min.x,bounds.min.y,bounds.max.x,bounds.max.y)},
    reflectionPlanes:{value:planes},reflectionAcross:{value:across},reflectionUp:{value:up},reflectionColors:{value:colors},
  };
}

export const waterfrontReflectionShader=/* glsl */ `
uniform vec4 reflectionBounds;
uniform vec4 reflectionPlanes[REFLECTION_FACES],reflectionAcross[REFLECTION_FACES],reflectionUp[REFLECTION_FACES];
uniform vec3 reflectionColors[REFLECTION_FACES];
vec3 waterfrontReflection(vec3 surface,vec3 viewRay,vec2 slope,vec3 water){
  if(any(lessThan(surface.xz,reflectionBounds.xy)) || any(greaterThan(surface.xz,reflectionBounds.zw)))return water;
  vec3 ray=reflect(viewRay,normalize(vec3(slope.x,1.,slope.y)));
  vec3 color=water;
  float nearest=110.;
  for(int i=0;i<REFLECTION_FACES;i++){
    vec4 plane=reflectionPlanes[i];
    float denom=dot(ray,plane.xyz);
    if(abs(denom)<.001)continue;
    float t=-dot(vec4(surface,1.),plane)/denom;
    if(t<0. || t>=nearest)continue;
    vec4 hit=vec4(surface+t*ray,1.);
    vec2 uv=vec2(dot(hit,reflectionAcross[i]),dot(hit,reflectionUp[i]));
    if(any(lessThan(uv,vec2(0.))) || any(greaterThan(uv,vec2(1.))))continue;
    nearest=t;
    color=reflectionColors[i];
  }
  float fresnel=.36+.42*pow(1.-clamp(-viewRay.y,0.,1.),2.);
  return mix(water,color,fresnel*(1.-smoothstep(80.,110.,nearest)));
}`;
