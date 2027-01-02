import { gunzipSync } from 'node:zlib';
import { fields, message, text } from './protobuf.mjs';
import { clipPath } from '../../src/cities/shared/Clip.js';
import { normalizeTraffic, tilePoint } from '../../src/cities/shared/LiveTrafficData.js';

export const byteLimit = 2 * 1024 * 1024;
const publicRoad = /^(motorway|international road|major road|secondary road|connecting road|major local road|local road|minor local road)$/i;
const packed = bytes => fields(bytes, { packed:true });
const signed = n => (n >>> 1) ^ -(n & 1);
function value(bytes) {
  const [[key,val]] = fields(bytes,{ doubles:true });
  if (key === 1) return text.decode(val);
  if (key === 7) return val === 1 ? true : val === 0 ? false : null;
  return key === 6 ? signed(val) : val;
}

function* lines(bytes, project) {
  const commands = packed(bytes);
  let x = 0, y = 0, last;
  for (let i = 0; i < commands.length;) {
    const cmd = commands[i++], id = cmd & 7, count = cmd >>> 3;
    if (!count || id !== 1 && id !== 2 || count * 2 > commands.length - i) throw Error();
    for (let j = 0; j < count; j++) {
      x += signed(commands[i++]);
      y += signed(commands[i++]);
      const p = project(x, y);
      if (id === 2) {
        if (!last) throw Error();
        yield [last, p];
      }
      last = p;
    }
  }
}

// No source IDs, names, absolute positions or raw bytes survive decoding.
// Retain line order for matching the direction of travel on each side.
export function decodeTraffic(bytes, tile, { project, boundary }) {
  if (bytes[0] === 31 && bytes[1] === 139) bytes = gunzipSync(bytes, { maxOutputLength:byteLimit });
  if (bytes.length > byteLimit) throw Error();
  let found = false, records = 0;
  const segments = [];
  for (const [tag,data] of fields(bytes)) {
    if (tag !== 3) continue;
    const layer = fields(data);
    const name = text.decode(layer.find(([k]) => k === 1)?.[1]);
    if (name === 'empty') { found = true; continue; }
    if (name !== 'Traffic flow') continue;
    found = true;
    const extent = layer.find(([k]) => k === 5)?.[1] ?? 4096;
    if (!(extent > 0)) throw Error();
    const keys = [], values = [];
    for (const [k,v] of layer) {
      if (k === 3) keys.push(text.decode(v));
      if (k === 4) values.push(value(v));
    }
    const point = (u,v) => tilePoint(tile,extent,u,v,project);
    for (const [k,feature] of layer) {
      if (k !== 2) continue;
      records++;
      const f = message(feature);
      if (f[3] !== 2 || !f[2] || !f[4]) continue;
      const tags = packed(f[2]), properties = Object.create(null);
      for (let i = 0; i < tags.length; i += 2) {
        if (keys[tags[i]] == null || values[tags[i+1]] === undefined) throw Error();
        properties[keys[tags[i]]] = values[tags[i+1]];
      }
      const { road_type:road, traffic_road_coverage:coverage } = properties;
      if (!publicRoad.test(road) || !['full','one_side'].includes(coverage) ||
          properties.bridge || properties.tunnel || Number(properties.layer)) continue;
      const row = normalizeTraffic(properties);
      if (!row) continue;
      for (const path of lines(f[4], point)) {
        for (const part of clipPath(path, boundary)) {
          for (let i = 1; i < part.length; i++) {
            segments.push({ ...row, coverage, line:[...part[i-1], ...part[i]] });
          }
        }
      }
    }
  }
  if (!found) throw Error();
  return { records, segments };
}
