import * as THREE from 'three';
import islands from './data/bay-islands.json';
import northBay from './data/north-bay-terrain.json';

// Preserve angular size and parallax beyond the street camera's far plane.
// Terrain and steel use the same monotone depth curve so they occlude in order.
export const bayProjection = /* glsl */ `
  vec4 projectBay(vec4 eye) {
    vec4 clip = projectionMatrix * eye;
    float farPlane = projectionMatrix[3][2] / (projectionMatrix[2][2]+1.);
    float start = farPlane*.86;
    float z = -eye.z;
    if (z > start) {
      float range = farPlane*.13;
      float excess = z-start;
      float depth = start + range*excess/(range+excess);
      clip.z = clip.w * (-projectionMatrix[2][2] + projectionMatrix[3][2]/depth);
    }
    return clip;
  }`;

// OSM shoreline from bayview.json, with bare-earth elevations sampled at 36 m
// from Mapzen Terrain Tiles (2026-12-14, registry.opendata.aws/terrain-tiles/).
// Points are east/north of the same 201 Spear origin as the bridge, then height
// above sea level. Shoreline samples include the low causeway to Treasure Island.
export function buildBayIslands(project) {
  const {points,triangles}=islands;
  const geometry=new THREE.BufferGeometry();
  const positions=new Float32Array(points.length);
  const colors=new Float32Array(points.length);
  const beach=new THREE.Color('#898e83'), trees=new THREE.Color('#526d63');
  const c=new THREE.Color();
  for(let i=0;i<points.length;i+=3){
    const e=points[i],n=points[i+1],h=points[i+2];
    const [x,z]=project([e,n]);
    const cover=THREE.MathUtils.smoothstep(h,1,12);
    // The elevation product is bare earth. Approximate the wooded ridge as
    // irregular groups of crowns; leave the beach and level fill at grade.
    const crowns=cover*(7+2.2*Math.sin(e*.055)+1.8*Math.sin(n*.082+e*.035));
    positions.set([x,h+crowns-2.2,z],i);
    const variation=.95+.035*Math.sin(e*.042+n*.013)+.025*Math.cos(n*.066);
    c.copy(beach).lerp(trees,cover).multiplyScalar(variation).toArray(colors,i);
  }
  geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
  geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));
  geometry.setIndex(triangles);
  geometry.computeVertexNormals();
  return distantBayMesh(geometry,'Yerba Buena and Treasure islands');
}

export function surveyedTerrainGeometry(project, survey) {
  const { points, triangles, groundColors } = survey;
  const positions = [], colors = [];
  const color = new THREE.Color();
  for (let i = 0; i < points.length; i += 3) {
    const [east, north, h] = [points[i], points[i + 1], points[i + 2]];
    const [x, z] = project([east, north]);
    positions.push(x, h - 2.2, z);
    const hex = groundColors.slice(i * 2, i * 2 + 6);
    color.setHex(parseInt(hex, 16)).toArray(colors, i);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(triangles);
  geometry.computeVertexNormals();
  return geometry;
}

// USGS 3DEP at 30 m on Angel Island and 120 m across coastal Marin.
// Vertex colors sample the USGS Imagery Only mosaic. Angel Island's shoreline
// and 240 m summit follow the OSM coast and peak in bayview.json.
export function buildNorthBayTerrain(project) {
  return distantBayMesh(surveyedTerrainGeometry(project, northBay), 'Angel Island and Marin ridges', 14500);
}

export function hasNorthBayTerrain(peak) {
  return northBay.peaks.some(([east, north]) => peak.e === east && peak.n === north);
}

export function distantBayMesh(geometry,name,hazeDistance=6800){
  const material=new THREE.ShaderMaterial({
    vertexColors:true,
    uniforms:{hazeDistance:{value:hazeDistance}},
    vertexShader:`
      varying vec3 finish;
      uniform float hazeDistance;
      ${bayProjection}
      void main(){
        vec4 eye=modelViewMatrix*vec4(position,1.);
        float sun=max(0.,dot(normal,normalize(vec3(-.30,.62,.72))));
        vec3 shaded=color*(.81+.27*sun);
        finish=mix(shaded,vec3(.52,.61,.68),1.-exp(-length(eye.xyz)/hazeDistance));
        gl_Position=projectBay(eye);
      }`,
    fragmentShader:`
      varying vec3 finish;
      void main(){
        gl_FragColor=vec4(finish,1.);
        #include <colorspace_fragment>
      }`,
  });
  const mesh=new THREE.Mesh(geometry,material);
  mesh.name=name;
  mesh.frustumCulled=false;
  return mesh;
}
