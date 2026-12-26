/**
 * What a pack's words may say (schema.js holds every title, note, hint and label to this).
 *
 * The game is broadcast, and what's found on its streets is for anybody: so a pack names no brand,
 * no real person, nothing indoors or upstairs, and no number that could be a door's or a plate's.
 * It describes what's there ("The Great Dome", "Reflecting Pool"), and never quotes a sign.
 *
 * These rules are written here on their own account, apart from the stream's two
 * (stream/Discreet.js and scripts/building/safe.mjs), so that a hole in one isn't a hole in all
 * three; tests/missions.test.mjs holds every pack that ships to those two as well, and to the
 * names in each city's map data. A list can't know every brand or every name: it's a net under
 * whoever writes a pack, not instead of them reading it.
 *
 * Nothing here needs a browser, or anything of the game.
 */

/** "Pier 7", "Piers 7 and 9": the only numbers that are ever said (San Francisco's piers are their numbers). */
const PIER_NUMBERS = /\bpiers?\s+\d{1,2}(?!\d)(?:\s*(?:,|and|&)\s*(?:piers?\s+)?\d{1,2}(?!\d))*/gi;
/** Letters, spaces and a little punctuation: no @, #, /, quote marks, or a trade mark's sign. */
const PLAIN = /^[A-Za-zÀ-ÿ0-9 &·,.'’\-–—:;()!?]+$/;

/** What's never said, and what each is. The first that's found is the one that's reported. */
const NEVER = [
  // Indoors and upstairs: an office and its rooms, a floor, the way up, somebody's home.
  ['indoors or upstairs', /\boffices?\b|\bworkspaces?\b|\bworkstations?\b|\bcubicles?\b|\bco-?working\b|\bconference\b|\bmeeting\s+rooms?\b|\bboard\s?rooms?\b|\bbreak\s?rooms?\b|\bdesks?\b|\bsuites?\b|\bfloors?\b|\bstoreys?\b|\bupstairs\b|\bdownstairs\b|\bpenthouses?\b|\bmezzanines?\b|\belevators?\b|\bstairwells?\b|\bcorridors?\b|\bhallways?\b|\breception(?:ist)?\b|\btenants?\b|\broof\s?tops?\b|\broof\s+(?:deck|terrace|garden)s?\b|\bstaff\s+only\b|\bmembers\s+only\b|\bemployees?\b|\bapartments?\b|\bcondos?\b|\bresidences?\b|\bbedrooms?\b/i],
  // A door's number, a plate, an address, or anything that carries one.
  ['a number or an address', /\baddress(?:es)?\b|\b(?:door|street|house|building|unit|room)\s+(?:numbers?|no\.?)\b|\bnumbers?\b|\b(?:number|licen[cs]e)\s+plates?\b|\bplates?\b|\bzip\s?codes?\b|\bpostcodes?\b/i],
  // A sign's words, or anything written: a pack says what a thing is, not what it reads.
  ['lettering', /\bsigns?\s+(?:says?|reads?)\b|\b(?:it|that)\s+(?:says|reads)\b|\bspell(?:s|ed)?\s+out\b|\blogos?\b|\bbadges?\b|\bbrands?\b|\btrade\s?marks?\b|\bslogans?\b|\bbillboards?\b/i],
  // A person: by a title, or one of the names the two cities' maps are full of.
  ['a real person', /\b(?:mr|mrs|ms|dr|gen|adm|capt|col|sen|gov|rev)\.?\s+[A-Z]|\b(?:general|admiral|president|mayor|senator|governor|captain|colonel|reverend|king|queen|prince|princess|saint)\s+[A-Z][a-z]+|\bmac\s?arthur\b|\bchrysler\b|\bfarragut\b|\bwainwright\b|\bperry\b|\broper\b|\bboush\b|\bgranby\b|\bharry\s+bridges\b|\brudy\b|\bfolger\b|\bmatt(?:hew)?\b|\bmiller\b/i],
  // A brand, a company, or a venue that trades under its name.
  ['a brand', /\binc\b\.?|\bllc\b|\bltd\b\.?|\bcorp\b\.?|\b& co\b\.?|\bcompany\b|\bfranchise\b|\bcomfy\b|\bspro\b|\bnauticus\b|\bnorva\b|\bscope\b|\bwaterside\s+district\b|\bexploratorium\b|\bmarriott\b|\bwyndham\b|\bhilton\b|\bhyatt\b|\bsheraton\b|\bgreyhound\b|\bpopeyes\b|\bstarbucks\b|\bmc\s?donald'?s\b|\bsubway\b|\bwells\s+fargo\b|\bat\s?&\s?t\b|\bverizon\b|\bymca\b|\bgoogle\b|\bapple\b|\bamazon\b|\buber\b|\blyft\b|\btesla\b|\bcoca[\s-]?cola\b|\bpepsi\b|\bnike\b|\bdisney\b|\btwitch\b|\byoutube\b/i],
  // Something of whoever's running it, or somewhere else on the internet.
  ['a private detail', /\bhttps?\b|\bwww\b|\.(?:com|net|org|io|ai|dev|tv|gg)\b|\bpasswords?\b|\bcredentials?\b|\bapi[\s-]?keys?\b|\bemails?\b|\bphone\b/i],
];

/**
 * What's wrong with a piece of text a pack would show: [{ why, found }], empty if nothing is.
 * (Every rule that's broken is listed once, so a pack's author sees them all at one go.)
 */
export function lint(text) {
  const s = String(text ?? '');
  const out = [];
  if (!s.trim()) return [{ why: 'nothing to say', found: '' }];
  if (!PLAIN.test(s)) out.push({ why: 'a character that is never shown', found: s.replace(/[A-Za-zÀ-ÿ0-9 &·,.'’\-–—:;()!?]+/g, '').slice(0, 8) });
  const digit = /\d+/.exec(s.replace(PIER_NUMBERS, ' '));
  if (digit) out.push({ why: "a number that isn't a pier's", found: digit[0] });
  for (const [why, test] of NEVER) {
    const m = test.exec(s);
    if (m) out.push({ why, found: m[0].trim() });
  }
  return out;
}

/** May it be shown? */
export const clean = (text) => lint(text).length === 0;
