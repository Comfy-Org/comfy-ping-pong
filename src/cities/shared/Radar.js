import { clamp, minute } from './EnvironmentData.js';
import { usable } from './SkyAirData.js';

// IEM N0Q palette, index 1 = -32 dBZ, increments of 0.5 dBZ.
// https://mesonet.agron.iastate.edu/docs/nexrad_mosaic/n0q_ramp.png
const palette = [
  0x000000, 0x84708e, 0x84708e, 0x85728c, 0x86748a, 0x86748a, 0x877688, 0x887886, 0x887886, 0x897a84,
  0x8a7c83, 0x8a7c83, 0x8b7e81, 0x8c807f, 0x8c807f, 0x8d827d, 0x8e847b, 0x8e847b, 0x8f867a, 0x908878,
  0x908878, 0x918a76, 0x928c74, 0x959052, 0x979356, 0x9a965a, 0x9c995f, 0x9f9c63, 0xa29f67, 0xa4a26c,
  0xa7a570, 0xa9a875, 0xacab79, 0xafae7d, 0xb1b182, 0xb6b78b, 0xb9ba8f, 0xbcbd93, 0xbec098, 0xc1c39c,
  0xc3c7a1, 0xc7caa5, 0xcacda9, 0xccd0ae, 0xd2d4b3, 0xcfd2b3, 0xc9ccb3, 0xc5c9b3, 0xc2c7b3, 0xbfc3b3,
  0xbcc0b3, 0xb8bdb3, 0xb5bab3, 0xb2b8b3, 0xafb5b3, 0xacb2b3, 0xa9afb3, 0xa3aab3, 0x9fa7b3, 0x9ca4b3,
  0x99a1b3, 0x969fb3, 0x939cb3, 0x9099b3, 0x939ab4, 0x8f97b3, 0x8b94b2, 0x8791b1, 0x7f8baf, 0x7b88ae,
  0x7785ad, 0x7382ab, 0x6f7faa, 0x6b7ca9, 0x6678a8, 0x6275a7, 0x5e72a6, 0x5a6fa5, 0x566ca3, 0x4e66a1,
  0x4a63a0, 0x46609f, 0x425d9e, 0x405a9d, 0x4260a1, 0x4467a5, 0x476ea9, 0x4975ad, 0x4c7cb1, 0x4e83b5,
  0x508aba, 0x5598c2, 0x589ec7, 0x5aa5cb, 0x5daccf, 0x5fb3d4, 0x61bad8, 0x64c1dc, 0x66c9e0, 0x69d0e4,
  0x6ed6e8, 0x67d6d7, 0x58d6b2, 0x51d6a1, 0x4ad68f, 0x42d67d, 0x3bd66c, 0x34d65a, 0x11d517, 0x11d116,
  0x10cd16, 0x10c815, 0x10c315, 0x0fbb14, 0x0fb613, 0x0eb213, 0x0eae13, 0x0eaa13, 0x0da512, 0x0da112,
  0x0d9d11, 0x0c9811, 0x0c9410, 0x0c9010, 0x0b870f, 0x0b830e, 0x0a7f0e, 0x0a7b0d, 0x0a760d, 0x09720c,
  0x096e0c, 0x096a0b, 0x08650b, 0x08610a, 0x095d09, 0x317208, 0x457c08, 0x5a8707, 0x6e9107, 0x839c06,
  0x97a706, 0xacb105, 0xc0bc05, 0xd6c704, 0xead204, 0xffe200, 0xffd800, 0xffd300, 0xffce00, 0xffc900,
  0xffc300, 0xffbf00, 0xffba00, 0xffb500, 0xffb000, 0xffab00, 0xffa600, 0xffa100, 0xff9800, 0xff9300,
  0xff8e00, 0xff8900, 0xff8400, 0xff7f00, 0xff0000, 0xf80000, 0xf10000, 0xea0000, 0xe30000, 0xd50000,
  0xcd0000, 0xc50000, 0xbe0000, 0xb70000, 0xb00000, 0xa90000, 0xa20000, 0x9a0000, 0x930000, 0x8c0000,
  0x7e0000, 0x770000, 0x700000, 0xffffff, 0xfff5ff, 0xffeaff, 0xffdfff, 0xffd4ff, 0xffc9ff, 0xffbdff,
  0xffb2ff, 0xff9cff, 0xff91ff, 0xff74ff, 0xfc6afd, 0xf95ffa, 0xf655f7, 0xf34af4, 0xf03ff1, 0xed35ef,
  0xea2aec, 0xe71fe9, 0xe10be3, 0xb100ff, 0xab00fc, 0xa300f7, 0x9a00f4, 0x9200ef, 0x8700ea, 0x8200e8,
  0x7800e2, 0x7100dd, 0x6800db, 0x05ecf0, 0x05ecf0, 0x05ecf0, 0x05dde0, 0x05dde0, 0x05dde0, 0x05cdd0,
  0x05cdd0, 0x04bcbf, 0x04bcbf, 0x04bcbf, 0x04adaf, 0x04adaf, 0x049d9f, 0x049d9f, 0x049d9f, 0x038d8f,
  0x038d8f, 0x038d8f, 0x037d7f, 0x037d7f, 0x036e6f, 0x036e6f, 0x036e6f, 0x025e5f, 0x025e5f, 0x024e4f,
  0x024e4f, 0x024e4f, 0x023e3f, 0x023e3f, 0x023e3f, 0x012f2f,
];
const colors = new Map(palette.map((rgb,i) => [rgb, (i-65)/2]));
export function reflectivity(r,g,b,a) {
  if (!a || !(r+g+b)) return 0;
  const rgb = r*65536 + g*256 + b;
  if (colors.has(rgb)) return colors.get(rgb);
  // Permit small channel rounding errors, not arbitrary tile backgrounds.
  let best = 100, dbz = 0;
  for (let i=1;i<palette.length;i++) {
    const c = palette[i];
    const d = (r-(c>>16))**2 + (g-((c>>8)&255))**2 + (b-(c&255))**2;
    if (d < best) { best=d; dbz=(i-65)/2; }
  }
  if (colors.size < 4096) colors.set(rgb, dbz);
  return dbz;
}

export function radarTiles({latitude,longitude}, zoom = 9) {
  const lat = latitude * Math.PI / 180, n = 2**zoom;
  const x = n * (longitude+180)/360, y = n * (1-Math.asinh(Math.tan(lat))/Math.PI)/2;
  const km = 40075.017 * Math.cos(lat) / n;
  if (km < 38) return radarTiles({latitude,longitude}, zoom-1);
  const tiles = [];
  for (let i=Math.floor(x-18.5/km); i<=x+18.5/km; i++)
    for (let j=Math.floor(y-18.5/km); j<=y+18.5/km; j++)
      tiles.push({ id: [zoom,i,j].join('/'), x: x-i, y: y-j, km });
  return tiles;
}

// A kilometre per cell. X increases east, rows increase south. Preserve
// narrow bands with a peak sample rather than averaging away the echo.
export const size = 37;
const centre = (size-1)/2;
export function tileGrid(tile, image) {
  const grid = Array(size*size).fill(null);
  for (let y=0; y<image.height; y++) for (let x=0; x<image.width; x++) {
    const i = centre + Math.round(((x+.5)/image.width-tile.x)*tile.km);
    const j = centre + Math.round(((y+.5)/image.height-tile.y)*tile.km);
    if (i<0 || i>=size || j<0 || j>=size) continue;
    const k = 4*(y*image.width+x), p = j*size+i, c = image.data;
    grid[p] = Math.max(grid[p] ?? 0, reflectivity(c[k],c[k+1],c[k+2],c[k+3]));
  }
  return grid;
}

// Estimate translation by normalized cross-correlation of strong echoes.
// Require a distinct match and comparable coverage in successive frames.
export function radarMotion(before, grid, elapsed) {
  if (!before || !Number.isFinite(elapsed) || elapsed < 2*minute || elapsed > 12*minute) return null;
  const cells = [];
  let power = 0, nextPower = 0;
  for (let k=0;k<grid.length;k++) {
    const a = Math.max(0,before[k]-12), b = Math.max(0,grid[k]-12);
    if (a) cells.push([k%size,Math.floor(k/size),a]);
    power += a*a;
    nextPower += b*b;
  }
  if (cells.length < 8 || Math.min(power,nextPower) < 600) return null;
  // At a five minute cadence, snapping to a cell quantizes the speed
  // in 12 km/h jumps. Fit the peak between adjacent correlation scores.
  const scores = new Float64Array(13*13);
  const index = (x,y) => (y+6)*13+x+6;
  let best=0, shift;
  for (let dx=-6;dx<=6;dx++) for (let dy=-6;dy<=6;dy++) {
    let total=0;
    for (const [x,y,a] of cells) if (x+dx>=0 && x+dx<size && y+dy>=0 && y+dy<size)
      total += a * Math.max(0,grid[(y+dy)*size+x+dx]-12);
    const score = total / Math.sqrt(power*nextPower);
    scores[index(dx,dy)] = score;
    if (score > best) { best=score; shift=[dx,dy]; }
  }
  if (best <= .55) return null;
  const [x,y] = shift;
  for (let dx=-6;dx<=6;dx++) for (let dy=-6;dy<=6;dy++) {
    if (Math.abs(dx-x)<=1 && Math.abs(dy-y)<=1) continue;
    if (best-scores[index(dx,dy)] <= .012) return null;
  }
  const peak = index(x,y);
  function refine(value,step) {
    if (Math.abs(value)===6) return value;
    const left=scores[peak-step], right=scores[peak+step];
    const curvature=2*best-left-right;
    if (curvature<.006) return null;
    return value + .5*(right-left)/curvature;
  }
  const vector=[refine(x,1),refine(y,13)];
  return vector.includes(null) ? null : vector.map(v => v*3600000/elapsed);
}

export function radarWeather(data, now, base, drift = base.wind) {
  if (!usable(data, now, 30) || !Array.isArray(data.grid) || data.grid.length !== size*size ||
      !data.grid.every(v => Number.isFinite(v) && v >= 0 && v <= 90) ||
      (data.motion != null && !(Array.isArray(data.motion) && data.motion.length === 2 &&
        data.motion.every(Number.isFinite)))) return base;
  const angle = base.bearing * Math.PI / 180;
  const [east,south] = data.motion ?? [-Math.sin(angle)*drift,Math.cos(angle)*drift];
  const hours = clamp((now-data.sourceAt)/3600000,0,.2);
  const offset = [east*hours,south*hours];
  const echo = echoAt(data.grid,-offset[0],-offset[1]);
  return { ...base, offset, rain:Math.max(base.rain,echo**1.35),
    cloud:Math.max(base.cloud, Math.min(1,Math.sqrt(echo)*1.23)) };
}

// Both the rain at the observer and the sky use the same normalized
// bilinear sample. Outside the scan we have no evidence of precipitation.
function cell(grid, x, y) {
  if (x<0 || x>=size || y<0 || y>=size) return 0;
  return clamp((grid[y*size+x]-9)/37);
}

function echoAt(grid, east, south) {
  const x=centre+east, y=centre+south, i=Math.floor(x), j=Math.floor(y);
  const a=x-i, b=y-j;
  return (cell(grid,i,j)*(1-a)+cell(grid,i+1,j)*a)*(1-b)
       + (cell(grid,i,j+1)*(1-a)+cell(grid,i+1,j+1)*a)*b;
}

// Polar lookup for the cloud base and the intervening rain beneath it.
// Each column follows a bearing clockwise from north, sampled every
// half kilometre. RG retain the last displayed field, BA the incoming one.
// The observer's first kilometre is already covered by street rain.
export const bearings = 192;
export function projectEcho(pixels, grid, offset, blend) {
  for (let i=0;i<bearings;i++) {
    const angle=2*Math.PI*i/bearings, dx=Math.sin(angle), dy=-Math.cos(angle);
    let curtain=0;
    for (let j=0;j<size;j++) {
      const k=4*(j*bearings+i), km=j*.5;
      const echo=grid ? echoAt(grid,dx*km-offset[0],dy*km-offset[1]) : 0;
      // Accumulate optical depth along the sightline. A single weak
      // return should not obscure the skyline like a broad storm.
      if (km>1) curtain += (1-curtain)*.34*echo*echo;
      pixels[k]=Math.round(pixels[k]*(1-blend)+pixels[k+2]*blend);
      pixels[k+1]=Math.round(pixels[k+1]*(1-blend)+pixels[k+3]*blend);
      pixels[k+2]=Math.round(255*echo*clamp(18-km));
      pixels[k+3]=Math.round(255*curtain);
    }
  }
}

// Match the sky texture at the light source without a GPU readback.
export function beamEcho(pixels, bearing, km, blend, channel = 0) {
  const u=(bearing/(2*Math.PI)+1)*bearings, v=clamp(km*2,0,size-1);
  const x=Math.floor(u), y=Math.floor(v), a=u-x, b=v-y;
  function sample(i,j) {
    const k=4*(Math.min(size-1,j)*bearings+i%bearings)+channel;
    return (pixels[k]*(1-blend)+pixels[k+2]*blend)/255;
  }
  return (sample(x,y)*(1-a)+sample(x+1,y)*a)*(1-b)
       + (sample(x,y+1)*(1-a)+sample(x+1,y+1)*a)*b;
}
