#!/usr/bin/env node
/**
 * Checks the stream's haiku (public/stream/haiku.json): every one is three lines of 5, 7 and 5
 * syllables, and none is there twice.
 *
 *   node scripts/haiku-check.mjs [file]
 *
 * Syllables are counted from the list below, a word at a time: nothing is guessed. A word that
 * isn't in the list fails the check, so a new haiku means adding its new words here, with the
 * count you'd say them with. (Words people say two ways, like "fire", "hour", "every" or
 * "toward", are best left out of a haiku altogether: they aren't in the list on purpose.)
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const SYLLABLES = {
  1: `a air all an and arched are as at back backs ball bare bay be bell bench bends bikes blocks blue boards boats bolts bread break brick
      bridge bright built bulb by came can cap chain chair changed chess clock close count course court courts crab crepes crowd cup curb curls
      dash dawn day deck desk door doors down drain drawn dropped dusk each end face fall falls far fell fills fine fists five flags floors fog
      folds for four from fry game gate gets glass globe go gold grain gray green gulls half has haze hear hedge hem hems here hill hinge hold
      holds hot hum hums hung in is it its just keep keeps kind kiss knees knock know laid lamp lands last lean leaned leaves left leg
      lets light lights like line lines lived locked long look looked looks lunch made mail map men milk more moved nave new next night nine
      nod noon north nose now odds of off old on one out own pane pans part past piers ping place plane planks plate pong put quake rack rain
      red right roll rolled roof room rug said salt same says screen sea seal set shade shaped sheds ship shoots shop shut sign signs since
      sit sits sky sleeves slow small smell so some sound spear spokes spot stage stacked stands stays steam still street strung sun swim
      swings tail tall tea than that the their them then thing things three throw ties time to toy tracks trains trees true turf turn turns
      two up walk was way wears well were what wheel wheeled when while white whole wide will wind with would wrong you pier man line palms they threads through front not scuff thin twins worn`,
  2: `after again against ahead amber arcade around arrives asleep away banner barrel before behind beside bocce buckets building cable cafe cargo
      castings charcoal city closer clover coffee color cooler counted crosses daylight doorway empty enough ferry fitted flowers folding foosball going
      granite griddle hissing holding horses howard hurries hydrant inside island landing lanterns lions little lobby looking loosened mirror
      measured morning mostly never newer oakland office only opal open opens orchid order other outside over paddle painted parcels pencil plaza planted proper
      purpose quiet rally ready rebuilt recast saloon scooters sticker seven shadow sidewalk silver snapping someone something somewhere sprocket steuart
      straightened streetcar table terrace thirty tower tulips twenty under unless very waiting walnut water weathered window winter wooden
      woven`,
  3: `afternoon alcatraz bicycle canopy espresso gallery marketplace nobody overnight pallino photograph pollarded seventeen somebody
      syllables together waterfront`,
  4: `aquarium elevator undercarriage`,
  5: `embarcadero`,
};

/** word → syllables. (An entry ending "?" above is a note to self that it's said two ways: it isn't counted.) */
const COUNT = new Map();
for (const [n, words] of Object.entries(SYLLABLES)) for (const w of words.split(/\s+/)) if (w && !w.endsWith('?')) COUNT.set(w, +n);

export const words = (line) => line.toLowerCase().replace(/[’']/g, '').split(/[^a-z]+/).filter(Boolean);

/** The syllables in a line, or the words it couldn't count. */
export function syllables(line) {
  let n = 0;
  const unknown = [];
  for (const w of words(line)) {
    if (COUNT.has(w)) n += COUNT.get(w);
    else unknown.push(w);
  }
  return { n, unknown };
}

/** Everything wrong with a pool of haiku ({ places: { name: [[l1, l2, l3]…] }, themes: {…}, where: { 'first line': [spot…] } }): [] if it's all sound. */
export function check(pool) {
  const wrong = [];
  const seen = new Map();
  let total = 0;
  for (const kind of ['places', 'themes']) {
    const sets = pool?.[kind];
    if (!sets || typeof sets !== 'object') {
      wrong.push(`no "${kind}"`);
      continue;
    }
    for (const [name, list] of Object.entries(sets)) {
      if (!Array.isArray(list) || !list.length) wrong.push(`${kind}.${name}: empty`);
      for (const [i, h] of (Array.isArray(list) ? list : []).entries()) {
        const at = `${kind}.${name}[${i}]`;
        total++;
        if (!Array.isArray(h) || h.length !== 3 || h.some((l) => typeof l !== 'string' || !l.trim())) {
          wrong.push(`${at}: not three lines`);
          continue;
        }
        const key = h.join(' / ').toLowerCase();
        if (seen.has(key)) wrong.push(`${at}: the same as ${seen.get(key)}`);
        seen.set(key, at);
        h.forEach((line, k) => {
          const { n, unknown } = syllables(line);
          const want = [5, 7, 5][k];
          if (unknown.length) wrong.push(`${at} line ${k + 1} "${line}": can't count ${unknown.map((w) => `"${w}"`).join(', ')}`);
          else if (n !== want) wrong.push(`${at} line ${k + 1} "${line}": ${n} syllables, not ${want}`);
        });
      }
    }
  }
  // "where": the spots a haiku is kept to, by its first line.
  const firsts = Object.values(pool?.places && typeof pool.places === 'object' ? pool.places : {}).flatMap((list) => (Array.isArray(list) ? list : []).map((h) => h?.[0]));
  for (const [first, names] of Object.entries(pool?.where && typeof pool.where === 'object' ? pool.where : {})) {
    const n = firsts.filter((f) => f === first).length;
    if (n !== 1) wrong.push(`where "${first}": ${n ? 'the first line of more than one haiku' : "not the first line of any place's haiku"}`);
    if (!Array.isArray(names) || !names.length || names.some((s) => typeof s !== 'string' || !s.trim())) wrong.push(`where "${first}": no places named`);
  }
  return { wrong, total };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const file = process.argv[2] ?? path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../public/stream/haiku.json');
  const pool = JSON.parse(readFileSync(file, 'utf8'));
  const { wrong, total } = check(pool);
  const count = (set) => Object.entries(set ?? {}).map(([k, v]) => `${k} ${v.length}`).join(', ');
  console.log(`${total} haiku. Places: ${count(pool.places)}. Themes: ${count(pool.themes)}.`);
  console.log(`${Object.keys(pool.where ?? {}).length} of them are kept to a spot.`);
  if (wrong.length) {
    for (const w of wrong) console.log(`  ✗ ${w}`);
    console.log(`${wrong.length} wrong`);
    process.exit(1);
  }
  console.log('All of them are 5-7-5.');
}
