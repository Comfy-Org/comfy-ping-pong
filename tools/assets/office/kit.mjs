/**
 * A kit for building props out of code instead of generating them: shapes in metres, coloured
 * per part, written out as a small GLB. See build_drinks_fridge.mjs for one made with it.
 *
 *   const p = prop('drinks_fridge');
 *   p.add('gloss', '#0b0c0e', box(0.6, 0.04, 0.5, 0.004).translate(0, 1.78, 0));
 *   await p.save('public/assets/office/drinks_fridge.glb', { size: [0.6, 1.8, 0.6] });
 *
 * A prop comes out as one mesh per finish it uses (matte, satin, gloss, metal, glass, glow), with
 * the colours stored on the corners of the triangles. A piece that has to move by itself (a door)
 * is a part(): its own node, with its own mesh per finish. That's what keeps it cheap to draw: every
 * mesh of every copy in the room is drawn separately, twice where it casts a shadow, however
 * small it is.
 *
 * Conventions, the same as the generated props: metres, Y up, the front facing +Z, the origin on
 * the floor under the middle (save() moves it there).
 */
import { writeFileSync } from 'node:fs';
import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js';
import { mergeGeometries, mergeVertices, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';

export { THREE };

/** How a surface takes the light. A part's colour is its own; its finish is one of these. */
export const FINISHES = {
  matte: { roughness: 0.85 },
  satin: { roughness: 0.5 },
  gloss: { roughness: 0.2, metalness: 0.1 },
  metal: { roughness: 0.35, metalness: 1 },
  glass: { roughness: 0.06, transparent: true, opacity: 0.2, depthWrite: false },
  // (Office.js turns up anything called led_glow.)
  glow: { name: 'led_glow', roughness: 0.6, emissive: '#ffffff', emissiveIntensity: 2 },
};

const v2 = (points) => points.map(([x, y]) => new THREE.Vector2(x, y));

/** A box about the origin, its edges cut off `bevel` wide so they catch the light. */
export function box(w, h, d, bevel = 0) {
  const b = Math.min(bevel, w / 2.2, h / 2.2, d / 2.2);
  if (!(b > 0)) return new THREE.BoxGeometry(w, h, d);
  const [x, y] = [w / 2, h / 2];
  const outline = new THREE.Shape(v2([[-x + b, -y], [x - b, -y], [x, -y + b], [x, y - b], [x - b, y], [-x + b, y], [-x, y - b], [-x, -y + b]]));
  return new THREE.ExtrudeGeometry(outline, { depth: d - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 1 }).translate(0, 0, -d / 2 + b);
}

/** A box given by its corners rather than its size and middle. */
export function span([x0, y0, z0], [x1, y1, z1], bevel = 0) {
  return box(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0), bevel).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
}

/**
 * The outline of a rectangle with rounded corners, anticlockwise from the low-x, low-y one.
 * `r` is one radius or four: [low-x low-y, high-x low-y, high-x high-y, low-x high-y].
 */
export function roundRect(x0, y0, x1, y1, r = 0, steps = 4) {
  const radii = Array.isArray(r) ? r : [r, r, r, r];
  const corners = [[x0, y0, Math.PI], [x1, y0, Math.PI * 1.5], [x1, y1, 0], [x0, y1, Math.PI / 2]];
  const points = [];
  corners.forEach(([x, y, from], i) => {
    const q = radii[i];
    if (!(q > 0)) return points.push([x, y]);
    const [cx, cy] = [x + (i === 0 || i === 3 ? q : -q), y + (i < 2 ? q : -q)];
    for (let k = 0; k <= steps; k++) {
      const a = from + (k / steps) * (Math.PI / 2);
      points.push([cx + Math.cos(a) * q, cy + Math.sin(a) * q]);
    }
  });
  return points;
}

/** A closed outline in (x, y), drawn out along z from z0 to z1, its end edges cut off `bevel` wide. */
export function extrude(points, z0, z1, bevel = 0, steps = 1) {
  const depth = Math.abs(z1 - z0) - 2 * bevel;
  const geo = new THREE.ExtrudeGeometry(new THREE.Shape(v2(points)), { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: steps });
  return geo.translate(0, 0, Math.min(z0, z1) + bevel);
}

/** A closed outline in (x, z), as seen from above, stood up from y0 to y1. */
export function column(points, y0, y1, bevel = 0, steps = 1) {
  return extrude(points.map(([x, z]) => [x, -z]), y0, y1, bevel, steps).rotateX(-Math.PI / 2);
}

/** A closed outline in (z, y), as seen from the side, drawn out along x from x0 to x1. */
export function profile(points, x0, x1, bevel = 0, steps = 1) {
  return extrude(points, -Math.max(x0, x1), -Math.min(x0, x1), bevel, steps).rotateY(-Math.PI / 2);
}

/** An upright cylinder standing on y = 0 (`r` at the bottom, `top` at the top if it tapers). */
export function cyl(r, h, sides = 12, top = r) {
  return new THREE.CylinderGeometry(top, r, h, sides).translate(0, h / 2, 0);
}

/** A round bar from one point to another. */
export function rod(a, b, r, sides = 6) {
  const [from, to] = [new THREE.Vector3(...a), new THREE.Vector3(...b)];
  const along = to.clone().sub(from);
  const geo = new THREE.CylinderGeometry(r, r, along.length(), sides);
  geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), along.clone().normalize()));
  return geo.translate(...from.add(to).multiplyScalar(0.5).toArray());
}

/** A round hose or cable curving smoothly through a list of points. */
export function tube(points, r, sides = 6, steps = 24) {
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((q) => new THREE.Vector3(...q))), steps, r, sides);
}

/** A flat disc lying on y = 0, facing up. */
export function disc(r, sides = 12) {
  return new THREE.CircleGeometry(r, sides).rotateX(-Math.PI / 2);
}

/** A profile of [radius, height] points turned about the upright axis. */
export function lathe(profile, sides = 12) {
  return new THREE.LatheGeometry(v2(profile), sides);
}

/** The solid stretched round a set of corners [x, y, z]: a tapering leg from its eight. */
export function hull(corners) {
  return new ConvexGeometry(corners.map((q) => new THREE.Vector3(...q)));
}

/**
 * A curved panel `thick` through: a chair's back, a visor. `at(u, v)` gives the point [x, y, z]
 * in the middle of its thickness for u and v from 0 to 1, and it's made of `cols` by `rows`
 * flat pieces. Its front is the side that u-then-v turns anticlockwise on.
 */
export function sheet(at, cols, rows, thick) {
  const grid = [];
  for (let i = 0; i <= cols; i++) grid.push(Array.from({ length: rows + 1 }, (_, j) => new THREE.Vector3(...at(i / cols, j / rows))));
  const [du, dv] = [new THREE.Vector3(), new THREE.Vector3()];
  const faces = [[], []]; // the front's corners, and the back's
  for (let i = 0; i <= cols; i++) {
    for (const side of faces) side.push([]);
    for (let j = 0; j <= rows; j++) {
      du.subVectors(grid[Math.min(i + 1, cols)][j], grid[Math.max(i - 1, 0)][j]);
      dv.subVectors(grid[i][Math.min(j + 1, rows)], grid[i][Math.max(j - 1, 0)]);
      const out = du.cross(dv).normalize().multiplyScalar(thick / 2);
      faces[0][i].push(grid[i][j].clone().add(out));
      faces[1][i].push(grid[i][j].clone().sub(out));
    }
  }
  const [front, back] = faces;
  const corners = [];
  const quad = (a, b, c, d) => corners.push(a, b, c, a, c, d);
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      quad(front[i][j], front[i + 1][j], front[i + 1][j + 1], front[i][j + 1]);
      quad(back[i][j], back[i][j + 1], back[i + 1][j + 1], back[i + 1][j]);
    }
    // The bottom edge and the top one.
    quad(front[i][0], back[i][0], back[i + 1][0], front[i + 1][0]);
    quad(front[i][rows], front[i + 1][rows], back[i + 1][rows], back[i][rows]);
  }
  for (let j = 0; j < rows; j++) {
    quad(front[0][j], front[0][j + 1], back[0][j + 1], back[0][j]);
    quad(front[cols][j], back[cols][j], back[cols][j + 1], front[cols][j + 1]);
  }
  return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(corners.flatMap((q) => q.toArray()), 3));
}

/** Where to put something modelled at the origin: turned about Y (degrees), then X, then moved. */
export function place([x, y, z], turn = 0, tip = 0) {
  const rad = THREE.MathUtils.degToRad;
  return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rad(tip), rad(turn), 0, 'YXZ')), new THREE.Vector3(1, 1, 1));
}

/** A repeatable random number source (0 to 1): the same prop comes out of the same script every time. */
export function random(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Without the zero-area triangles that bevelling leaves at sharp corners (they have no normal). */
function solid(geo) {
  const p = geo.attributes.position.array;
  const [a, b, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const keep = [];
  for (let i = 0; i < p.length; i += 9) {
    a.fromArray(p, i);
    b.fromArray(p, i + 3).sub(a);
    c.fromArray(p, i + 6).sub(a);
    if (b.cross(c).length() > 1e-10) for (let k = 0; k < 9; k++) keep.push(p[i + k]);
  }
  return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(keep, 3));
}

/**
 * A prop under construction. `finishes` adds to FINISHES, or changes them, for this prop:
 * { glass: { opacity: 0.3 } }.
 */
export function prop(name, finishes = {}) {
  const colour = new THREE.Color();
  // The prop itself, then any parts that move: each a name, where it turns about, and its shapes by finish.
  const pieces = [{ name, pivot: [0, 0, 0], shapes: {} }];
  const adder = (piece) =>
    function add(finish, hex, geo, { crease = 35, at, shade } = {}) {
      if (at) geo.applyMatrix4(at);
      if (!FINISHES[finish] && !finishes[finish]) throw new Error(`${name}: no finish called ${finish}`);
      const g = toCreasedNormals(solid(geo.index ? geo.toNonIndexed() : geo), THREE.MathUtils.degToRad(crease));
      const n = g.attributes.position.count;
      const rgb = new Float32Array(n * 3);
      colour.set(hex);
      for (let i = 0; i < n; i++) {
        colour.toArray(rgb, i * 3);
        if (shade) {
          const pos = g.attributes.position;
          const light = shade(pos.getX(i), pos.getY(i), pos.getZ(i));
          rgb[i * 3] *= light;
          rgb[i * 3 + 1] *= light;
          rgb[i * 3 + 2] *= light;
        }
      }
      g.setAttribute('color', new THREE.BufferAttribute(rgb, 3));
      (piece.shapes[finish] ??= []).push(g);
      return this;
    };
  return {
    /**
     * Add a shape. Faces meeting at less than `crease` degrees are shaded as one curved surface
     * (so a 12-sided cylinder looks round), sharper ones as an edge. `at` (see place()) moves it
     * from where it was modelled to where it goes. Optional shade(x, y, z) scales the linear vertex colour.
     */
    add: adder(pieces[0]),

    /**
     * A piece that moves by itself: a door, a drawer, something to pick up. It's written as its
     * own node called `part`, with `pivot` ([x, y, z]) as its origin, so the game can find it by
     * name and turn it there. Add shapes to it as to the prop, placed where they are when it's
     * shut: part('door', hinge).add(...).
     */
    part(part, pivot = [0, 0, 0]) {
      const piece = { name: part, pivot, shapes: {} };
      pieces.push(piece);
      return { add: adder(piece) };
    },

    /**
     * Write the GLB. `size` ([x, y, z] in metres) is what it's meant to measure: a prop that has
     * a place in the layout already has to keep its footprint, so it's an error if it doesn't.
     */
    async save(out, { size } = {}) {
      const root = new THREE.Group();
      let triangles = 0;
      let meshes = 0;
      const materials = {};
      const material = (finish) => {
        if (materials[finish]) return materials[finish];
        const { emissive, ...look } = { name: finish, ...FINISHES[finish], ...finishes[finish] };
        const made = new THREE.MeshStandardMaterial({ ...look, vertexColors: true });
        if (emissive) made.emissive.set(emissive);
        return (materials[finish] = made);
      };
      pieces.forEach((piece, i) => {
        const node = i ? new THREE.Group() : root;
        node.name = piece.name;
        if (i) root.add(node).children.at(-1).position.set(...piece.pivot);
        for (const [finish, list] of Object.entries(piece.shapes)) {
          const geo = mergeVertices(mergeGeometries(list), 1e-5);
          if (i) geo.translate(...piece.pivot.map((v) => -v));
          pack(geo);
          const mesh = new THREE.Mesh(geo, material(finish));
          mesh.name = mesh.material.name;
          node.add(mesh);
          triangles += geo.index.count / 3;
          meshes++;
        }
      });
      // The origin goes on the floor, under the middle.
      const bounds = new THREE.Box3().setFromObject(root);
      const mid = bounds.getCenter(new THREE.Vector3());
      for (const o of root.children) {
        if (o.isMesh) o.geometry.translate(-mid.x, -bounds.min.y, -mid.z);
        else o.position.sub(new THREE.Vector3(mid.x, bounds.min.y, mid.z));
      }
      const got = bounds.getSize(new THREE.Vector3()).toArray();
      if (size && got.some((v, i) => Math.abs(v - size[i]) > 0.002)) {
        throw new Error(`${name} measures ${got.map((v) => v.toFixed(3)).join(' x ')} m, not ${size.join(' x ')}`);
      }

      // GLTFExporter wants a browser's FileReader for binary output.
      globalThis.FileReader ??= class {
        readAsArrayBuffer(blob) {
          blob.arrayBuffer().then((b) => ((this.result = b), this.onloadend?.()));
        }
      };
      const glb = await new GLTFExporter().parseAsync(root, { binary: true });
      writeFileSync(out, Buffer.from(glb));
      console.log(`${out}: ${got.map((v) => v.toFixed(3)).join(' x ')} m (w, h, d), ${triangles} triangles, ${meshes} meshes, ${(glb.byteLength / 1024).toFixed(0)} KB`);
    },
  };
}

/**
 * Store normals and colours in fewer bytes than three.js works in: 16 bits a number, not 32.
 * (8 would do for the normals, but then they're not quite unit length and the exporter says so
 * every time; and it isn't enough for dark colours, which glTF keeps linear.)
 */
function pack(geo) {
  const { normal, color } = geo.attributes;
  geo.setAttribute('normal', new THREE.BufferAttribute(Int16Array.from(normal.array, (v) => Math.round(v * 32767)), 3, true));
  geo.setAttribute('color', new THREE.BufferAttribute(Uint16Array.from(color.array, (v) => Math.round(THREE.MathUtils.clamp(v, 0, 1) * 65535)), 3, true));
}
