import { unzipSync } from 'three/addons/libs/fflate.module.js';

import { text, fields, message } from './protobuf.mjs';
export { text, fields, message };

export const seconds = s => s.split(':').reduce((n, v) => 60 * n + Number(v), 0);
export function table(bytes, names) {
  const zip = unzipSync(bytes, { filter: f => names.some(n => f.name === n + '.txt') && f.originalSize < 64000000 });
  // Read columns by name, skipping unrelated rows for the smaller rail subset.
  function* rows(name, keep = () => true) {
    if (!zip[name + '.txt']) return;
    const csv = text.decode(zip[name + '.txt']);
    const split = s => s.replace(/\r$/, '').split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map(v => v.replace(/^"|"$/g, ''));
    const lines = csv.matchAll(/[^\n]+/g);
    const header = split(lines.next().value[0]);
    for (const [line] of lines) {
      if (!keep(line)) continue;
      const values = split(line);
      yield Object.fromEntries(header.map((key, i) => [key, values[i]]));
    }
  }
  return rows;
}
