import * as THREE from 'three';

/**
 * Interior mapping for building windows: behind each pane the shader traces the view ray into a
 * box-shaped room (floor, ceiling, side walls, back wall) and shades whatever it hits, so the
 * rooms have depth and shift with parallax as you walk past. No extra geometry: it runs on the
 * facade's own quads, using their UVs (in facade tiles) to find the window cells.
 *
 * `win` describes the window grid of one texture tile:
 *   cells    windows per tile (x, y)
 *   size     one cell, in metres (x, y)
 *   rect     the glass within a cell, as fractions [u0, v0, u1, v1] (v from the bottom)
 *   mull     panes across/up the glass (mullions between them)
 *   pad      how far the room extends past the glass: [sideways, below the sill, above the head] m
 *   depth    room depth, m
 *   lit      fraction of rooms with the lights on
 */
/**
 * How lit the windows are after dark, 0 by day to 1 at twilight (stream/Daylight.js, on the stream
 * only). Shared by every facade with rooms behind its windows.
 */
export const WINDOW_LIGHT = { value: 0 };

export function withInteriors(material, win) {
  const { cells = [1, 1], size, rect, mull = [1, 1], pad = [0.5, 0.8, 0.6], depth = 4.5, lit = 0.45, seed = 0 } = win;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      uCells: { value: new THREE.Vector2(...cells) },
      uCellSize: { value: new THREE.Vector2(...size) },
      uWin: { value: new THREE.Vector4(...rect) },
      uMull: { value: new THREE.Vector2(...mull) },
      uPad: { value: new THREE.Vector3(...pad) },
      uDepth: { value: depth },
      uLit: { value: lit },
      uSeed: { value: seed },
      uNight: WINDOW_LIGHT,
    });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWPos;\nvarying vec3 vWNor;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvWNor = normalize(mat3(modelMatrix) * objectNormal);');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${FRAG_HEAD}`)
      .replace('#include <map_fragment>', `#include <map_fragment>\n${FRAG_ROOM}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.12, winK);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, 0.25, winK);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += winEmit;');
  };
  material.customProgramCacheKey = () => `interiors-${cells}-${size}-${rect}-${mull}-${pad}-${depth}-${lit}`;
  return material;
}

const FRAG_HEAD = /* glsl */ `
varying vec3 vWPos;
varying vec3 vWNor;
uniform vec2 uCells;
uniform vec2 uCellSize;
uniform vec4 uWin;
uniform vec2 uMull;
uniform vec3 uPad;
uniform float uDepth;
uniform float uLit;
uniform float uSeed;
uniform float uNight;
float iHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
`;

const FRAG_ROOM = /* glsl */ `
float winK = 0.0;
vec3 winEmit = vec3(0.0);
{
  vec2 cu = vMapUv * uCells;
  vec2 f = fract(cu);
  vec2 wf = (f - uWin.xy) / (uWin.zw - uWin.xy); // 0…1 across the glass
  if (wf.x > 0.0 && wf.x < 1.0 && wf.y > 0.0 && wf.y < 1.0) {
    vec3 N = normalize(vWNor);
    // Rooms differ per window, and per face (faces of one building share UVs).
    vec2 cid = floor(cu) + floor(N.xz * 7.0 + 0.5) * 17.0 + uSeed;
    float r1 = iHash(cid);
    float r2 = iHash(cid + 3.7);
    float r3 = iHash(cid + 9.1);
    vec3 T = vec3(N.z, 0.0, -N.x); // the facade's u direction, seen from outside
    vec3 V = normalize(vWPos - cameraPosition);
    vec3 d = vec3(dot(V, T), V.y, -dot(V, N));
    d = sign(d) * max(abs(d), vec3(1e-4));
    vec2 wsz = (uWin.zw - uWin.xy) * uCellSize; // the glass in metres
    vec3 o = vec3(wf * wsz, 0.0);
    vec3 lo = vec3(-uPad.x, -uPad.y, 0.0);
    vec3 hi = vec3(wsz.x + uPad.x, wsz.y + uPad.z, uDepth * (0.75 + 0.5 * r3));
    vec3 tt = (mix(lo, hi, step(0.0, d)) - o) / d;
    float t = min(min(tt.x, tt.y), tt.z);
    vec3 h = o + d * t;
    float fy = h.y - lo.y; // height above the room's floor
    vec3 wallC = mix(vec3(0.80, 0.77, 0.70), vec3(0.66, 0.70, 0.74), r1);
    vec3 col;
    float on = step(1.0 - uLit, r2);
    if (t == tt.z) {
      col = wallC * 0.92;
      // Desks and chairs along the back wall, a picture or a screen above.
      if (fy > 0.7 && fy < 0.78) col = vec3(0.35, 0.28, 0.22);
      else if (fy < 0.7 && fract(h.x * 0.8 + r3) < 0.35) col *= 0.45;
      else if (fy > 1.25 && fy < 1.8 && abs(fract(h.x * 0.35 + r1) - 0.5) < 0.12) col = mix(vec3(0.15, 0.17, 0.2), vec3(0.55, 0.4, 0.3), r3);
    } else if (t == tt.y) {
      if (d.y < 0.0) col = mix(vec3(0.36, 0.30, 0.25), vec3(0.45, 0.45, 0.47), r3); // the floor
      else {
        col = vec3(0.9, 0.89, 0.86); // the ceiling, with light panels
        if (fract(h.x * 0.45 + 0.2) < 0.45 && fract(h.z * 0.4) < 0.3) col = mix(vec3(0.8), vec3(2.2, 2.1, 1.9), on);
      }
    } else {
      col = wallC * 0.78;
    }
    col *= 1.0 - 0.5 * clamp(h.z / uDepth, 0.0, 1.0);
    col *= mix(0.18, 0.55, on); // rooms are dim from outside by day
    // Blinds part-way down in some windows.
    float blind = step(0.72, r3) * (0.15 + 0.6 * r1);
    bool blinds = wf.y > 1.0 - blind;
    if (blinds) col = vec3(0.62, 0.6, 0.55) * (0.85 + 0.15 * step(0.5, fract(wf.y * wsz.y * 12.0))) * mix(0.55, 0.8, on);
    // The glass: tinted, reflecting the sky more at grazing angles.
    float fres = pow(1.0 - abs(dot(V, N)), 4.0);
    vec3 R = reflect(V, N);
    vec3 sky = mix(vec3(0.55, 0.6, 0.64), vec3(0.62, 0.74, 0.88), clamp(R.y * 2.0 + 0.4, 0.0, 1.0));
    vec3 glass = mix(col * vec3(0.8, 0.87, 0.92), sky * 0.8, 0.18 + 0.7 * fres);
    // Mullions between the panes.
    vec2 mf = fract(wf * uMull);
    vec2 mw = 0.035 / (wsz / uMull);
    float bar = 0.0;
    if (uMull.x > 1.0 && (mf.x < mw.x || mf.x > 1.0 - mw.x)) bar = 1.0;
    if (uMull.y > 1.0 && (mf.y < mw.y || mf.y > 1.0 - mw.y)) bar = 1.0;
    diffuseColor.rgb = mix(glass, vec3(0.13, 0.14, 0.15), bar);
    winK = 1.0 - bar;
    winEmit = col * (blinds ? 0.15 : 0.3) * on * (1.0 - bar) * (1.0 - fres);
    // After dark: the rooms with their lights on glow warm, and the blinds glow softly with them.
    float lit = mix(on, 0.82, step(0.9, r1));
    vec3 warm = mix(vec3(1.0, 0.70, 0.36), vec3(1.0, 0.84, 0.58), r3);
    winEmit += warm * uNight * lit * (blinds ? 0.45 : 0.95) * (1.0 - bar) * (1.0 - 0.6 * fres);
  }
}
`;
