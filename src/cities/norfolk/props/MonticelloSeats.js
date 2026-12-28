import { BoxGeometry, CylinderGeometry, InstancedMesh, Matrix4, Shape, ShapeGeometry } from 'three';
import { FRONTAGE, walkMetal } from '../materials.js';
import { STREET } from '../landmarks/Podium.js';
import { section } from './Bench.js';
import { casting } from './Casting.js';

const { tires, slate, recess, silver, sky } = FRONTAGE;
const length = 2.12, leg = 0.84, setback = 0.31;

// Curved steel straps run up the back, round the seat and under the
// front rail. The end frames carry the feet and a rolled armrest.
function seat(pieces) {
  const strap = new Shape();
  strap.moveTo(-0.222, 0.89);
  strap.lineTo(-0.16, 0.547);
  strap.quadraticCurveTo(-0.145, 0.452, -0.047, 0.45);
  strap.lineTo(0.172, 0.465);
  strap.quadraticCurveTo(0.24, 0.465, 0.223, 0.382);
  strap.lineTo(0.199, 0.382);
  strap.quadraticCurveTo(0.212, 0.444, 0.168, 0.44);
  strap.lineTo(-0.048, 0.425);
  strap.quadraticCurveTo(-0.164, 0.422, -0.183, 0.55);
  strap.lineTo(-0.246, 0.89);
  strap.closePath();
  const rib = section(strap, 0.032);
  for (let i = 0; i <= 32; i++) pieces.push([rib.clone().translate((i / 32 - 0.5) * length, 0, 0), tires]);

  for (const [y, z, r] of [[0.883, -0.233, 0.032], [0.568, -0.197, 0.026],
    [0.398, -0.064, 0.036], [0.4, 0.188, 0.028]]) {
    pieces.push([new CylinderGeometry(r, r, length + 0.07, 10).rotateZ(Math.PI / 2).translate(0, y, z), slate]);
  }
  const foot = new Shape();
  foot.moveTo(-0.177, 0.025);
  foot.lineTo(-0.11, 0.437);
  foot.lineTo(0.19, 0.437);
  foot.lineTo(0.217, 0.025);
  foot.lineTo(0.16, 0.025);
  foot.bezierCurveTo(0.162, 0.47, -0.053, 0.47, -0.118, 0.025);
  foot.closePath();
  for (const x of [-leg, leg]) {
    pieces.push([section(foot, 0.065).translate(x, 0, 0), tires]);
    for (const z of [-0.142, 0.176]) {
      pieces.push([new BoxGeometry(0.18, 0.03, 0.115).translate(x, 0.015, z), slate]);
      for (const dx of [-0.063, 0.063]) {
        pieces.push([new CylinderGeometry(0.013, 0.013, 0.015, 6).translate(x + dx, 0.035, z), silver]);
      }
    }
  }
  const arm = new Shape();
  arm.moveTo(-0.2, 0.68);
  arm.bezierCurveTo(-0.04, 0.59, 0.255, 0.792, 0.198, 0.592);
  arm.lineTo(0.139, 0.397);
  arm.lineTo(0.103, 0.4);
  arm.lineTo(0.159, 0.592);
  arm.bezierCurveTo(0.201, 0.722, -0.04, 0.55, -0.2, 0.645);
  arm.closePath();
  for (const x of [-1.06, 0, 1.06]) pieces.push([section(arm, 0.05).translate(x, 0, 0), recess]);
}

// Etched reeds below a flight of gulls. The cuts sit in the middle
// of the windbreak glass and read through it from either platform edge.
function etching(pieces, pitch) {
  function cut(shape, x, y, tone) {
    const g = new ShapeGeometry(shape, 6).translate(x, y, -setback);
    const back = g.clone();
    const index = back.index.array;
    for (let i = 0; i < index.length; i += 3) [index[i], index[i + 2]] = [index[i + 2], index[i]];
    back.computeVertexNormals();
    pieces.push([g, tone], [back, tone]);
  }
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * pitch / 4 + (i === 0 ? 0.05 : i === 3 ? -0.05 : 0);
    for (let j = -3; j <= 3; j++) {
      const h = 0.37 + 0.19 * Math.sin(i * 1.7 + j * 2);
      const blade = new Shape();
      blade.moveTo(-0.027, 0);
      blade.quadraticCurveTo(-0.028, h * 0.72, j * 0.032, h);
      blade.quadraticCurveTo(0.049, h * 0.46, 0.027, 0);
      blade.closePath();
      cut(blade, x + j * 0.049, 0.411, j % 2 ? sky : silver);
    }
    const bird = new Shape();
    bird.moveTo(-0.253, 0.126);
    bird.quadraticCurveTo(-0.105, 0.117, 0, 0.029);
    bird.quadraticCurveTo(0.075, 0.18, 0.25, 0.224);
    bird.quadraticCurveTo(0.13, 0.149, 0.007, -0.044);
    bird.quadraticCurveTo(-0.115, 0.062, -0.253, 0.126);
    cut(bird, x, [1.71, 1.96, 2.12, 1.84][i], silver);
  }
}

export function stationSeats(platform, shadows, at, start, end, rise) {
  const pitch = (end - start) / 4, pieces = [];
  seat(pieces);
  etching(pieces, pitch);
  const seats = new InstancedMesh(casting(pieces), walkMetal(), 2);
  seats.name = 'Monticello slatted seats and etched screens';
  seats.castShadow = seats.receiveShadow = true;
  // Stagger the benches with the screens. Local +Z points into the
  // aisle. Shear along the island so the glass stays on the post line.
  for (const [i, side] of [-1, 1].entries()) {
    const z = start + (1.5 + i) * pitch;
    const [x] = at(side * (1.36 - setback), z);
    const y = STREET + rise + 0.006;
    const shear = at(0, z + 1)[0] - at(0, z)[0];
    seats.setMatrixAt(i, new Matrix4().set(
      side * shear, 0, -side, x,
      0, 1, 0, y,
      side, 0, 0, z,
      0, 0, 0, 1));
    shadows.pad(x, y, z, length - 0.18, 0.32, -side * Math.PI / 2, 0.29, 0.58);
    platform.colliders.push({ name: 'bench', minX: x - 0.27, maxX: x + 0.27,
      minZ: z - length / 2 - 0.036, maxZ: z + length / 2 + 0.036 });
  }
  platform.paving.add(seats);
}
