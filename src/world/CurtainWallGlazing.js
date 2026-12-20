import * as THREE from 'three';

// A shared draw call for recessed glass across a group of curtain walls.
// Nearby reflected buildings use their footprint bounds and roof heights.
// The floor grid, blinds and ceiling lights stay in the facade's local coordinates.
export class CurtainWallGlazing {
  constructor(buildings, { waterLevel, steelSash = false, backingMap } = {}) {
    this.waterLevel = waterLevel;
    this.steelSash = steelSash;
    this.backingMap = backingMap;
    if (backingMap) this.backingUVs = [];
    this.buildings = buildings;
    this.positions = [];
    this.cells = [];
    this.normals = [];
    this.shadeBays = [];
    this.glassFinishes = [];
    this.indices = [];
    this.daylightOpenings = [];
  }

  addWall(w, bays, base, cap, pitch, shadeBank) {
    const firstRow = Math.round(base / pitch);
    this.addPanel(w, [0,w.length], [base,cap], {
      columns: [0,bays*5], rows: [firstRow,firstRow+(cap-base)/pitch], shadeBank,
    });
  }

  // A recessed ribbon or storefront can share the tower material and draw call.
  // Cell coordinates stay continuous across adjacent bays at different depths.
  addPanel(w, span, heights, {columns, rows, depth = -.34, shadeBank, blindDrop = -1, filter = [1,1,1], interiorGlow = 0, head, backingRect}) {
    const start = this.positions.length / 3;
    for (const [i,j] of [[0,0],[1,0],[1,1],[0,1]]) {
      this.positions.push(...w.point(span[i],j && head ? head[i] : heights[j],depth));
      this.cells.push(columns[i],rows[j]);
      // Optional UV rectangle [left, bottom, right, top] for an interior
      // display. Ordinary panes in the same batch have no backing.
      if (this.backingMap) this.backingUVs.push(backingRect?.[2*i] ?? -1, backingRect?.[2*j+1] ?? -1);
      this.shadeBays.push(...(shadeBank ?? [0,0,0]),blindDrop);
      this.glassFinishes.push(...filter,interiorGlow);
      this.normals.push(-w.tz, 0, w.tx);
    }
    this.indices.push(start,start+1,start+2,start,start+2,start+3);
  }

  // A second window visible through a corner admits light along a different
  // ray from the sky reflected on the near pane. Store its real sill and jambs.
  addDaylightOpening(w, left, right, sill, head, columns, rows, depth) {
    const [x,,z] = w.point(left,sill,depth);
    this.daylightOpenings.push({
      frame: new THREE.Vector4(x,z,w.tx,w.tz),
      bounds: new THREE.Vector4(right-left,sill,head,columns),
      rows,
    });
  }

  finish(parent,name='Tower curtain glass') {
    if (!this.indices.length) return;
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.positions,3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(this.normals,3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(this.cells,2));
    geometry.setAttribute('shadeBank', new THREE.Float32BufferAttribute(this.shadeBays,4));
    geometry.setAttribute('glassFinish', new THREE.Float32BufferAttribute(this.glassFinishes,4));
    if (this.backingMap) geometry.setAttribute('backingUV', new THREE.Float32BufferAttribute(this.backingUVs,2));
    geometry.setIndex(this.indices);
    const material = new THREE.ShaderMaterial({
      side: THREE.DoubleSide, fog: true,
      defines: { BUILDING_COUNT: this.buildings.length, DAYLIGHT_OPENINGS: this.daylightOpenings.length,
        ...(this.backingMap ? { BACKING_MAP: 1 } : {}),
        ...(this.steelSash ? { STEEL_SASH: 1 } : {}),
        ...(this.waterLevel == null ? {} : { WATERFRONT: 1 }) },
      uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
        ...(this.backingMap ? { backingMap: { value: this.backingMap } } : {}),
        waterLevel: { value: this.waterLevel ?? 0 },
        footprint: { value: this.buildings.map(b => new THREE.Vector4(b.min.x,b.min.z,b.max.x,b.max.z)) },
        roofHeight: { value: this.buildings.map(b => b.max.y) },
        openingFrame: { value: this.daylightOpenings.map(o => o.frame) },
        openingBounds: { value: this.daylightOpenings.map(o => o.bounds) },
        openingRows: { value: this.daylightOpenings.map(o => o.rows) },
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
varying vec4 cornerShades;
varying vec4 finishColor;
#ifdef BACKING_MAP
attribute vec2 backingUV;
varying vec2 displayUV;
#endif
attribute vec4 shadeBank;
attribute vec4 glassFinish;
void main() {
  #ifdef BACKING_MAP
  displayUV = backingUV;
  #endif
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
#ifdef BACKING_MAP
uniform sampler2D backingMap;
varying vec2 displayUV;
#endif
uniform vec4 footprint[BUILDING_COUNT];
uniform float roofHeight[BUILDING_COUNT];
#if DAYLIGHT_OPENINGS > 0
uniform vec4 openingFrame[DAYLIGHT_OPENINGS];
uniform vec4 openingBounds[DAYLIGHT_OPENINGS];
uniform float openingRows[DAYLIGHT_OPENINGS];
#endif
#ifdef WATERFRONT
uniform float waterLevel;
#endif
varying vec3 world;
varying vec3 face;
varying vec2 cell;
varying vec4 cornerShades;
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
      vec3 water=vec3(.075,.19,.24)+vec3(.026)*sin(phase)*resolved;
      // Distant water picks up the sky at the horizon. Ease the cutoff
      // so a small change in the pane angle does not switch a whole light.
      return mix(water,nearest<450. ? reflected : sky,smoothstep(nearest*.25,nearest,toWater));
    }
  }
  #endif
  return nearest<450. ? reflected : sky;
}

#if DAYLIGHT_OPENINGS > 0
float transmittedDaylight(vec3 ray) {
  float light=0.;
  for(int i=0;i<DAYLIGHT_OPENINGS;i++) {
    vec4 frame=openingFrame[i], box=openingBounds[i];
    vec2 tangent=frame.zw, outward=vec2(-tangent.y,tangent.x);
    float distance=dot(frame.xy-world.xz,outward)/max(dot(ray.xz,outward),.001);
    vec3 hit=world+ray*clamp(distance,0.,32.);
    vec2 uv=vec2(dot(hit.xz-frame.xy,tangent)/box.x,(hit.y-box.y)/(box.z-box.y));
    vec2 aa=clamp(fwidth(uv),vec2(.001),vec2(.08));
    vec2 opening=smoothstep(-aa,aa,uv)*(1.-smoothstep(1.-aa,1.+aa,uv));
    float sash=max(band(uv.x*box.w,.022),band(uv.y*openingRows[i],.028));
    float visible=step(.1,dot(ray.xz,outward))*step(.35,distance)*(1.-smoothstep(7.,24.,distance));
    // The cross-light is strongest in the unobstructed central part of the
    // opening. Both recessed heads and sills are dim in the ferry view.
    float litBand=smoothstep(.03,.30,uv.y)*(1.-smoothstep(.54,.85,uv.y));
    light=max(light,visible*opening.x*opening.y*(1.-sash)*litBand);
  }
  return light;
}
#endif

void main() {
  vec3 viewRay=normalize(world-cameraPosition);
  vec3 tangent=vec3(face.z,0.,-face.x);
  vec2 id=floor(cell), local=fract(cell);
  vec2 room=vec2(floor(id.x/5.),id.y) + floor(face.xz*6.+.5)*19.;
  float pane=hash(id+room), suite=hash(room);
  // Small differences in mounting angle break a reflected line at a pane seam.
  vec2 bend=(local-.5)*vec2(.013,.009);
  vec3 tilt=tangent*((pane-.5)*.023+bend.x) + vec3(0.,(hash(id+13.)-.5)*.018+bend.y,0.);
  #ifdef STEEL_SASH
  tilt*=.32;
  #endif
  vec3 n=normalize(face+tilt);
  vec3 direction=reflect(viewRay,n);
  vec3 reflected=skyline(direction);
  float grazing=pow(1.-abs(dot(viewRay,n)),3.);
  #ifdef STEEL_SASH
  // Dark steel-sash glass: the sky and water span many lights, while each
  // small pane varies slightly in angle and the nearer jamb shades its edge.
  float edge=min(min(local.x,1.-local.x),min(local.y,1.-local.y));
  float reveal=mix(.73,1.,smoothstep(0.,.13,edge));
  float reflection=mix(.14,.235,pane)+.20*grazing;
  vec3 color=(reflected*reflection+vec3(.003,.006,.008))*finishColor.rgb*reveal;
  #else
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
  if(cornerShades.w>=0.)drop=cornerShades.w;
  float blind=smoothstep(1.-drop,1.-drop+.02,local.y);
  vec3 cloth=vec3(.28,.36,.43)*(.60+.32*pane);
  if(cornerShades.w>=0.)cloth=vec3(.49,.56,.62)*(.85+.15*pane);
  color=mix(color,cloth+reflected*.09,blind*.74);
  // A warmly lit room behind the lower glazing remains visible face-on.
  color *= finishColor.rgb;
  color += vec3(.56,.28,.06)*finishColor.a*(.55+.45*pane)*(1.-grazing);
  #endif
  #if DAYLIGHT_OPENINGS > 0
  color+=vec3(.24,.35,.39)*finishColor.rgb*transmittedDaylight(viewRay)*(1.-grazing);
  #endif
  #ifdef BACKING_MAP
  // Retain street reflections over the display, especially at grazing angles.
  vec4 backing=texture2D(backingMap,displayUV);
  color=mix(color,backing.rgb,backing.a*step(0.,displayUV.x)*(1.-grazing));
  #endif
  gl_FragColor=vec4(color,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;
