import * as THREE from 'three';

// A shared draw call for recessed glass across a group of curtain walls.
// Nearby reflected buildings use their footprint bounds and roof heights.
// The floor grid, blinds and ceiling lights stay in the facade's local coordinates.
export class CurtainWallGlazing {
  constructor(buildings, { waterLevel } = {}) {
    this.waterLevel = waterLevel;
    this.buildings = buildings;
    this.positions = [];
    this.cells = [];
    this.normals = [];
    this.shadeBays = [];
    this.glassFinishes = [];
    this.indices = [];
  }

  addWall(w, bays, base, cap, pitch, shadeBank) {
    const firstRow = Math.round(base / pitch);
    this.addPanel(w, [0,w.length], [base,cap], {
      columns: [0,bays*5], rows: [firstRow,firstRow+(cap-base)/pitch], shadeBank,
    });
  }

  // A recessed ribbon or storefront can share the tower material and draw call.
  // Cell coordinates stay continuous across adjacent bays at different depths.
  addPanel(w, span, heights, {columns, rows, depth = -.34, shadeBank, filter = [1,1,1], interiorGlow = 0, head}) {
    const start = this.positions.length / 3;
    for (const [i,j] of [[0,0],[1,0],[1,1],[0,1]]) {
      this.positions.push(...w.point(span[i],j && head ? head[i] : heights[j],depth));
      this.cells.push(columns[i],rows[j]);
      this.shadeBays.push(...(shadeBank ?? [0,0,0]));
      this.glassFinishes.push(...filter,interiorGlow);
      this.normals.push(-w.tz, 0, w.tx);
    }
    this.indices.push(start,start+1,start+2,start,start+2,start+3);
  }

  finish(parent,name='Tower curtain glass') {
    if (!this.indices.length) return;
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.positions,3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(this.normals,3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(this.cells,2));
    geometry.setAttribute('shadeBank', new THREE.Float32BufferAttribute(this.shadeBays,3));
    geometry.setAttribute('glassFinish', new THREE.Float32BufferAttribute(this.glassFinishes,4));
    geometry.setIndex(this.indices);
    const material = new THREE.ShaderMaterial({
      side: THREE.DoubleSide, fog: true,
      defines: { BUILDING_COUNT: this.buildings.length, ...(this.waterLevel == null ? {} : { WATERFRONT: 1 }) },
      uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
        waterLevel: { value: this.waterLevel ?? 0 },
        footprint: { value: this.buildings.map(b => new THREE.Vector4(b.min.x,b.min.z,b.max.x,b.max.z)) },
        roofHeight: { value: this.buildings.map(b => b.max.y) },
      },
      vertexShader: vertex, fragmentShader: fragment,
    });
    const mesh = new THREE.Mesh(geometry,material);
    mesh.name = name;
    parent.add(mesh);
  }
}

const vertex = /* glsl */ `
#include <fog_pars_vertex>
varying vec3 world;
varying vec3 face;
varying vec2 cell;
varying vec3 cornerShades;
varying vec4 finishColor;
attribute vec3 shadeBank;
attribute vec4 glassFinish;
void main() {
  cornerShades = shadeBank;
  finishColor = glassFinish;
  world = (modelMatrix * vec4(position,1.)).xyz;
  face = normalize(mat3(modelMatrix) * normal);
  cell = uv;
  vec4 mvPosition = viewMatrix * vec4(world,1.);
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;

const fragment = /* glsl */ `
#include <common>
#include <fog_pars_fragment>
uniform vec4 footprint[BUILDING_COUNT];
uniform float roofHeight[BUILDING_COUNT];
#ifdef WATERFRONT
uniform float waterLevel;
#endif
varying vec3 world;
varying vec3 face;
varying vec2 cell;
varying vec3 cornerShades;
varying vec4 finishColor;

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * vec3(.1031,.1030,.0973));
  q += dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}

// Filter a repeated line as its projected width approaches one pixel.
float band(float coordinate, float width) {
  float pixel = max(fwidth(coordinate),.002);
  float detail = 1.-smoothstep(width-pixel*.5,width+pixel*.5,abs(fract(coordinate+.5)-.5));
  return mix(detail,2.*width,smoothstep(.25,.75,pixel));
}

vec3 skyline(vec3 direction) {
  vec3 sky = mix(vec3(.33,.53,.75),vec3(.14,.36,.69),smoothstep(0.,.85,direction.y));
  vec3 origin = world + face*1.8;
  vec3 inv = 1. / (mix(vec3(-1.),vec3(1.),step(vec3(0.),direction))*max(abs(direction),vec3(.0001)));
  float nearest = 450.;
  vec3 hitNormal = vec3(0.);
  for(int i=0;i<BUILDING_COUNT;i++) {
    vec3 a = (vec3(footprint[i].x,0.,footprint[i].y)-origin)*inv;
    vec3 b = (vec3(footprint[i].z,roofHeight[i],footprint[i].w)-origin)*inv;
    vec3 lo=min(a,b), hi=max(a,b);
    float enter=max(lo.x,max(lo.y,lo.z));
    if(enter>.2 && enter<nearest && enter<min(hi.x,min(hi.y,hi.z))) {
      nearest=enter;
      hitNormal=step(vec3(enter-.0001),lo);
    }
  }
  vec3 hit=origin+direction*nearest;
  float u=mix(hit.x,hit.z,hitNormal.x);
  float structure=max(band(u/7.5,.068),band(hit.y/3.95,.085));
  vec3 reflected=mix(vec3(.07,.12,.17),vec3(.55,.62,.65),structure);
  float sun=clamp(dot(direction,normalize(vec3(-.30,.62,.72))),0.,1.);
  sky+=vec3(1.15,.85,.42)*pow(sun,24.);
  #ifdef WATERFRONT
  if(direction.y<-.001) {
    float toWater=(waterLevel-origin.y)/direction.y;
    if(toWater>0. && toWater<nearest) {
      vec2 p=origin.xz+toWater*direction.xz;
      float phase=dot(p,vec2(.39,1.21))+1.4*sin(p.x*.26);
      float resolved=1.-smoothstep(.3,2.4,fwidth(phase));
      return vec3(.075,.19,.24)+vec3(.026)*sin(phase)*resolved;
    }
  }
  #endif
  return nearest<450. ? reflected : sky;
}

void main() {
  vec3 viewRay=normalize(world-cameraPosition);
  vec3 tangent=vec3(face.z,0.,-face.x);
  vec2 id=floor(cell), local=fract(cell);
  vec2 room=vec2(floor(id.x/5.),id.y) + floor(face.xz*6.+.5)*19.;
  float pane=hash(id+room), suite=hash(room);
  // Small differences in mounting angle break a reflected line at a pane seam.
  vec2 bend=(local-.5)*vec2(.013,.009);
  vec3 n=normalize(face + tangent*((pane-.5)*.023+bend.x) + vec3(0.,(hash(id+13.)-.5)*.018+bend.y,0.));
  vec3 direction=reflect(viewRay,n);
  vec3 reflected=skyline(direction);
  float grazing=pow(1.-abs(dot(viewRay,n)),3.);
  vec3 tint=mix(vec3(.15,.31,.51),vec3(.24,.43,.64),pane);
  float strength=.48+.18*suite+.30*grazing;
  vec3 color=reflected*tint*strength + vec3(.009,.018,.026);

  // Looking up reveals a ceiling behind the top of each pane. Project onto
  // that plane so a row of lights moves in perspective as the viewer walks.
  float depth=(1.-local.y)*3.82/max(viewRay.y,.03);
  float along=dot(viewRay,tangent);
  vec2 ceiling=vec2(cell.x*1.73+along*depth,depth*abs(dot(viewRay,face)));
  float roomDepth=3.8+suite*2.;
  float inside=1.-smoothstep(roomDepth-.15,roomDepth+.15,ceiling.y);
  float facing=abs(face.x);
  color *= 1.-inside*(.22+.22*facing);
  vec2 grid=ceiling/vec2(3.7,3.5);
  vec2 distanceToLamp=abs(fract(grid)-.5);
  vec2 aa=max(fwidth(grid)*.5,vec2(.006));
  vec2 lamp=1.-smoothstep(vec2(.10,.044)-aa,vec2(.10,.044)+aa,distanceToLamp);
  color+=vec3(1.1,.81,.48)*lamp.x*lamp.y*inside*step(.86-.10*facing,hash(room+8.))*
    (1.-smoothstep(.18,.50,max(aa.x,aa.y)));

  float shade=hash(room+vec2(11.,3.));
  float drop=step(.84,shade)*(.12+.75*hash(vec2(floor(id.x/2.),id.y)+room));
  if(cell.x<cornerShades.x && world.y>cornerShades.y && world.y<cornerShades.z) drop=max(drop,.78+.17*pane);
  float blind=smoothstep(1.-drop,1.-drop+.02,local.y);
  color=mix(color,vec3(.28,.36,.43)*(.60+.32*pane)+reflected*.09,blind*.74);
  // A warmly lit room behind the lower glazing remains visible face-on.
  color *= finishColor.rgb;
  color += vec3(.56,.28,.06)*finishColor.a*(.55+.45*pane)*(1.-grazing);
  gl_FragColor=vec4(color,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;
