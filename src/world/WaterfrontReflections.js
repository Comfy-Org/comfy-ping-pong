import * as THREE from 'three';

export function uprightReflection([x,z],[xx,zz],bottom,top,color){
  return {origin:[x,bottom,z],along:[xx,bottom,zz],edge:[x,top,z],color};
}

// A sloping ferry ramp is a parallelogram, so use its two in-plane coordinate
// gradients. Grouping by pier keeps distant faces out of the per-fragment loop.
export function waterfrontReflectionUniforms(groups){
  const bounds=[],ranges=[],planes=[],across=[],up=[],colors=[];
  const equation=(axis,origin)=>new THREE.Vector4(axis.x,axis.y,axis.z,-axis.dot(origin));
  for(const {faces,distance} of groups){
    const box=new THREE.Box2(),first=planes.length;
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
        box.expandByPoint(new THREE.Vector2(point.x,point.z));
    }
    box.expandByScalar(distance);
    bounds.push(new THREE.Vector4(box.min.x,box.min.y,box.max.x,box.max.y));
    ranges.push(new THREE.Vector3(first,planes.length,distance));
  }
  return {
    reflectionBounds:{value:bounds},reflectionRanges:{value:ranges},reflectionPlanes:{value:planes},
    reflectionAcross:{value:across},reflectionUp:{value:up},reflectionColors:{value:colors},
  };
}

export const waterfrontReflectionShader=/* glsl */ `
uniform vec4 reflectionBounds[REFLECTION_GROUPS];
uniform vec3 reflectionRanges[REFLECTION_GROUPS];
uniform vec4 reflectionPlanes[REFLECTION_FACES],reflectionAcross[REFLECTION_FACES],reflectionUp[REFLECTION_FACES];
uniform vec3 reflectionColors[REFLECTION_FACES];
vec3 waterfrontReflection(vec3 surface,vec3 viewRay,vec3 normal,vec3 water){
  vec3 ray=reflect(viewRay,normal);
  vec3 color=water;
  float nearest=1e5,weight=0.;
  for(int group=0;group<REFLECTION_GROUPS;group++){
    vec4 bounds=reflectionBounds[group];
    if(any(lessThan(surface.xz,bounds.xy)) || any(greaterThan(surface.xz,bounds.zw)))continue;
    vec3 range=reflectionRanges[group];
    for(int i=int(range.x);i<int(range.y);i++){
      vec4 plane=reflectionPlanes[i];
      float denom=dot(ray,plane.xyz);
      if(abs(denom)<.001)continue;
      float t=-dot(vec4(surface,1.),plane)/denom;
      if(t<0. || t>=min(nearest,range.z))continue;
      vec4 hit=vec4(surface+t*ray,1.);
      vec2 uv=vec2(dot(hit,reflectionAcross[i]),dot(hit,reflectionUp[i]));
      if(any(lessThan(uv,vec2(0.))) || any(greaterThan(uv,vec2(1.))))continue;
      nearest=t;
      weight=1.-smoothstep(range.z*.6,range.z,t);
      color=reflectionColors[i];
    }
  }
  float fresnel=.28+.44*pow(1.-clamp(dot(-viewRay,normal),0.,1.),2.);
  return mix(water,color,weight*fresnel);
}`;
