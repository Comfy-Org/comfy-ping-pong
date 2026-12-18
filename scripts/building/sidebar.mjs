/**
 * Writing what's building into the stream panel's settings (dist/stream/sidebar.json: the page
 * reads it every few seconds; src/stream/Sidebar.js says what's in it).
 *
 * Only two things in the file are ever changed: "label" and "status", inside "building". The file
 * is the host's, edited by hand while the stream is live, so the rest of it is left exactly as it
 * was, to the letter: the support card, the notice, the spacing, anything else in "building" (a
 * title the host has given is the host's word, and the page shows that first). The two values are
 * changed where they stand in the text; nothing is read in and written out again.
 *
 *   - a file that isn't there, or isn't settings (not JSON, not an object): left alone
 *   - "building": { "auto": false }: left alone (the host is saying what's building by hand)
 *   - written to a file beside it, then moved over it: a page that's reading sees the old
 *     file or the new, never half of one
 *   - if the file changed between being read and being written (the host saved an edit in that
 *     moment): left alone this time
 *
 * Nothing here knows what may be said: the caller has checked (status.mjs, settle).
 */
import { promises as fs } from 'node:fs';
import path from 'node:path';

const isObject = (v) => !!v && typeof v === 'object' && !Array.isArray(v);

/** Where a JSON value that begins at `i` ends (the index after it). Strings, numbers, words, objects, arrays. */
function endOf(text, i) {
  const c = text[i];
  if (c === '"') {
    for (let k = i + 1; k < text.length; k++) {
      if (text[k] === '\\') k++;
      else if (text[k] === '"') return k + 1;
    }
    return -1;
  }
  if (c === '{' || c === '[') {
    let depth = 0;
    for (let k = i; k < text.length; k++) {
      const ch = text[k];
      if (ch === '"') {
        k = endOf(text, k) - 1;
        if (k < 0) return -1;
      } else if (ch === '{' || ch === '[') depth++;
      else if (ch === '}' || ch === ']') {
        if (--depth === 0) return k + 1;
      }
    }
    return -1;
  }
  const m = /^[^,}\]\s]+/.exec(text.slice(i));
  return m ? i + m[0].length : -1;
}

/** The members of the object that begins at `open` ('{'): [{ key, at (where the value begins), end }], and where the object ends. null if it can't be read. */
function members(text, open) {
  const out = [];
  let i = open + 1;
  for (;;) {
    while (/\s|,/.test(text[i] ?? '')) i++;
    if (text[i] === '}') return { list: out, close: i };
    if (text[i] !== '"') return null;
    const keyEnd = endOf(text, i);
    if (keyEnd < 0) return null;
    let key;
    try {
      key = JSON.parse(text.slice(i, keyEnd));
    } catch {
      return null;
    }
    i = keyEnd;
    while (/\s/.test(text[i] ?? '')) i++;
    if (text[i] !== ':') return null;
    i++;
    while (/\s/.test(text[i] ?? '')) i++;
    const end = endOf(text, i);
    if (end < 0) return null;
    out.push({ key, at: i, end });
    i = end;
  }
}

/**
 * The file's text with "label" and "status" in "building" changed to these, and not a character
 * else. null if the text isn't settings, or says to leave it alone; the same text if there's
 * nothing to change.
 */
export function patch(text, { label, status }) {
  let was;
  try {
    was = JSON.parse(text);
  } catch {
    return null;
  }
  if (!isObject(was)) return null;
  if (was.building !== undefined && !isObject(was.building)) return null;
  if (was.building?.auto === false) return null;
  const want = { label, status };
  if (was.building && was.building.label === label && was.building.status === status) return text;
  const top = members(text, text.indexOf('{'));
  if (!top) return null;
  let out = text;
  const b = top.list.find((m) => m.key === 'building');
  if (!b) {
    // No "building" yet: it's put in before the closing brace, on a line of its own.
    const body = `"building": { "label": ${JSON.stringify(label)}, "status": ${JSON.stringify(status)} }`;
    const before = text.slice(0, top.close).replace(/\s+$/, '');
    out = `${before}${top.list.length ? ',' : ''}\n  ${body}\n${text.slice(top.close)}`;
  } else {
    const inner = members(text, b.at);
    if (!inner) return null;
    // (Last first, so the places found earlier in the text are still where they were.)
    const edits = [];
    const missing = [];
    for (const key of ['label', 'status']) {
      const m = inner.list.find((x) => x.key === key);
      if (m) edits.push([m.at, m.end, JSON.stringify(want[key])]);
      else missing.push(`"${key}": ${JSON.stringify(want[key])}`);
    }
    if (missing.length) {
      // (After what's there already, so what's there keeps its place.)
      const last = inner.list.at(-1);
      if (last) edits.push([last.end, last.end, `, ${missing.join(', ')}`]);
      else edits.push([b.at + 1, inner.close, ` ${missing.join(', ')} `]);
    }
    for (const [from, to, value] of edits.sort((x, y) => y[0] - x[0])) out = out.slice(0, from) + value + out.slice(to);
  }
  // What comes of it is the settings as they were, with those two changed, or it isn't written.
  let now;
  try {
    now = JSON.parse(out);
  } catch {
    return null;
  }
  const expect = { ...was, building: { ...(was.building ?? {}), label, status } };
  return JSON.stringify(now) === JSON.stringify(expect) ? out : null;
}

/**
 * Changes "label" and "status" in the file, as above. Resolves 'written', 'same' (they were that
 * already), 'left' (the file says to leave it, or changed meanwhile), 'missing' or 'unreadable'.
 */
export async function write(file, building) {
  let text;
  try {
    text = await fs.readFile(file, 'utf8');
  } catch (e) {
    return e?.code === 'ENOENT' ? 'missing' : 'unreadable';
  }
  const next = patch(text, building);
  if (next === null) {
    try {
      const was = JSON.parse(text);
      return isObject(was) && was.building?.auto === false ? 'left' : 'unreadable';
    } catch {
      return 'unreadable';
    }
  }
  if (next === text) return 'same';
  const tmp = path.join(path.dirname(file), `.${path.basename(file)}.${process.pid}.tmp`);
  try {
    const fh = await fs.open(tmp, 'w', 0o644);
    try {
      await fh.writeFile(next);
      await fh.sync();
    } finally {
      await fh.close();
    }
    // (The host may have saved an edit of their own while this was being worked out: theirs stands.)
    if ((await fs.readFile(file, 'utf8')) !== text) {
      await fs.rm(tmp, { force: true });
      return 'left';
    }
    await fs.rename(tmp, file);
    return 'written';
  } catch (e) {
    await fs.rm(tmp, { force: true }).catch(() => {});
    throw e;
  }
}

/** What "building" says in the file now: { label, status } ('' for what isn't there), or null if the file can't be read. */
export async function read(file) {
  try {
    const was = JSON.parse(await fs.readFile(file, 'utf8'));
    if (!isObject(was)) return null;
    const b = isObject(was.building) ? was.building : {};
    return { label: typeof b.label === 'string' ? b.label : '', status: typeof b.status === 'string' ? b.status : '', auto: b.auto !== false };
  } catch {
    return null;
  }
}
