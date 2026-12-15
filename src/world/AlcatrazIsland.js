// Shoreline and building outlines © OpenStreetMap contributors, coast way 295140461.
// Ground heights are USGS 3DEP bare-earth elevations on a 12 m triangular grid.
// The NPS gives heights of 95 ft for the lighthouse and 94 ft for the tank.
// Other roof heights are estimated. Ground colors and planting belts were sampled
// from USGS Imagery Only. Individual mapped trees also follow OpenStreetMap.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { distantBayMesh } from './DistantBay.js';
import survey from './data/alcatraz.json';

const seaLevel = -2.2;
const roofHeights = {
  'Main Prison': 15, 'Administration Block': 12, 'Dining Hall': 11,
  'Building 64': 16, 'New Industries Building': 9, 'Model Industries Building': 13,
  Powerhouse: 10, Quartermaster: 9, 'Electric Shop': 6, 'Former Military Chapel': 9,
  'Sally Port': 7,
};

function groundGeometry(project) {
  const { points, triangles } = survey;
  const positions = [], colors = [];
  const color = new THREE.Color();
  for (let i = 0; i < points.length; i += 3) {
    const [east, north, h] = [points[i], points[i + 1], points[i + 2]];
    const [x, z] = project([east, north]);
    positions.push(x, seaLevel + h, z);
    const hex = survey.groundColors.slice(i * 2, i * 2 + 6);
    color.setHex(parseInt(hex, 16)).toArray(colors, i);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(triangles);
  geometry.computeVertexNormals();
  return geometry.toNonIndexed();
}

export function buildAlcatrazIsland(project) {
  const parts = [groundGeometry(project)];
  function addPart(shape, color) {
    const geometry = shape.index ? shape.toNonIndexed() : shape;
    geometry.deleteAttribute('uv');
    const rgb = new THREE.Color(color);
    const colors = new Float32Array(geometry.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) rgb.toArray(colors, i);
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    parts.push(geometry);
  }

  for (const [east, north, grade, radius] of survey.crowns) {
    const [x, z] = project([east, north]);
    const crown = new THREE.IcosahedronGeometry(1, 0);
    const turn = Math.sin(east + north);
    crown.scale(radius, radius * .84, radius * .88).rotateY(turn * 3);
    addPart(crown.translate(x, seaLevel + grade + radius * .88, z),
      turn > 0 ? '#5b6545' : '#495a41');
  }

  for (const { name, outline, grade } of survey.buildings) {
    const ring = outline.map(point => project(point));
    const base = seaLevel + grade;
    const x = ring.reduce((sum, p) => sum + p[0], 0) / ring.length;
    const z = ring.reduce((sum, p) => sum + p[1], 0) / ring.length;
    function cylinder(bottom, top, r0, r1, color, dx = 0, dz = 0) {
      const g = new THREE.CylinderGeometry(r1, r0, top - bottom, 12);
      addPart(g.translate(x + dx, base + (top + bottom) / 2, z + dz), color);
    }
    if (name === 'Alcatraz Island Lighthouse') {
      cylinder(-1, 24, 2.85, 1.55, '#ece4ca');
      cylinder(24, 24.8, 2.12, 2.12, '#655f52');
      cylinder(24.8, 27.7, 1.45, 1.45, '#6b7371');
      cylinder(27.7, 28.96, 1.69, .12, '#5d655e');
    } else if (name === 'Water Tower') {
      for (let i = 0; i < 6; i++) {
        const a = i * Math.PI / 3;
        cylinder(-2, 17, .48, .38, '#988e7f', 5.55 * Math.cos(a), 5.55 * Math.sin(a));
      }
      cylinder(14, 17.5, 2.1, 6.65, '#ae9e89');
      cylinder(17.5, 26.7, 6.65, 6.65, '#c6b6a0');
      cylinder(26.7, 28.65, 6.8, .4, '#978f82');
    } else if (name === 'chimney') {
      cylinder(-2, 28, 1.6, 1.15, '#a59a89');
    } else if (name === "Warden's House") {
      for (let j = 0; j < ring.length; j++) {
        const [ax, az] = ring[j], [bx, bz] = ring[(j + 1) % ring.length];
        const wall = new THREE.BoxGeometry(Math.hypot(bx - ax, bz - az), 7, .7);
        addPart(wall.rotateY(-Math.atan2(bz - az, bx - ax))
          .translate((ax + bx) / 2, base + 2.5, (az + bz) / 2), '#bdad96');
      }
    } else {
      const height = roofHeights[name];
      const footprint = new THREE.Shape(ring.map(([px, pz]) => new THREE.Vector2(px - x, z - pz)));
      const walls = new THREE.ExtrudeGeometry(footprint, { depth: height + 8, bevelEnabled: false });
      addPart(walls.rotateX(-Math.PI / 2).translate(x, base - 8, z), '#d6c8aa');
      // The cellhouse has tall, regularly spaced windows visible against its pale walls.
      if (name === 'Main Prison' || name === 'Building 64') {
        for (let j = 0; j < ring.length; j++) {
          const [ax, az] = ring[j], [bx, bz] = ring[(j + 1) % ring.length];
          const length = Math.hypot(bx - ax, bz - az);
          const count = Math.floor(length / 5);
          for (let n = 0; n < count; n++) {
            const t = (n + .5) / count;
            const sash = new THREE.BoxGeometry(2.15, height * .51, .75);
            addPart(sash.rotateY(-Math.atan2(bz - az, bx - ax)).translate(
              ax + (bx - ax) * t, base + height * .54, az + (bz - az) * t
            ), '#827d70');
          }
        }
      }
    }
  }
  return distantBayMesh(mergeGeometries(parts), 'Alcatraz Island');
}
