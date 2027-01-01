/**
 * Writing what's building (and "queue" for "Building next") into the stream panel's settings
 * (dist/stream/sidebar.json: the page reads it every few seconds; src/stream/Sidebar.js says what's in it).
 *
 * Only the targeted keys are changed where they stand in the text; everything else (support card,
 * notice, spacing, host edits) is left untouched.
 */
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { agentLabel } from '../../src/stream/AgentLabel.js';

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
    const body = `"building": { "label": ${JSON.stringify(label)}, "status": ${JSON.stringify(status)} }`;
    const before = text.slice(0, top.close).replace(/\s+$/, '');
    out = `${before}${top.list.length ? ',' : ''}\n  ${body}\n${text.slice(top.close)}`;
  } else {
    const inner = members(text, b.at);
    if (!inner) return null;
    const edits = [];
    const missing = [];
    for (const key of ['label', 'status']) {
      const m = inner.list.find((x) => x.key === key);
      if (m) edits.push([m.at, m.end, JSON.stringify(want[key])]);
      else missing.push(`"${key}": ${JSON.stringify(want[key])}`);
    }
    if (missing.length) {
      const last = inner.list.at(-1);
      if (last) edits.push([last.end, last.end, `, ${missing.join(', ')}`]);
      else edits.push([b.at + 1, inner.close, ` ${missing.join(', ')} `]);
    }
    for (const [from, to, value] of edits.sort((x, y) => y[0] - x[0])) out = out.slice(0, from) + value + out.slice(to);
  }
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
 * The file's text with top-level "queue" changed to `queue` (an array of strings), preserving
 * support, notice, building, and all other keys untouched.
 */
export function patchQueue(text, queue) {
  if (!Array.isArray(queue) || !queue.every((q) => typeof q === 'string')) return null;
  let was;
  try {
    was = JSON.parse(text);
  } catch {
    return null;
  }
  if (!isObject(was)) return null;
  if (Array.isArray(was.queue) && JSON.stringify(was.queue) === JSON.stringify(queue)) return text;
  const top = members(text, text.indexOf('{'));
  if (!top) return null;
  const serialized = JSON.stringify(queue);
  let out = text;
  const q = top.list.find((m) => m.key === 'queue');
  if (q) {
    out = text.slice(0, q.at) + serialized + text.slice(q.end);
  } else {
    const before = text.slice(0, top.close).replace(/\s+$/, '');
    out = `${before}${top.list.length ? ',' : ''}\n  "queue": ${serialized}\n${text.slice(top.close)}`;
  }
  let now;
  try {
    now = JSON.parse(out);
  } catch {
    return null;
  }
  const expect = { ...was, queue };
  return JSON.stringify(now) === JSON.stringify(expect) ? out : null;
}

// A guard restore or queue-only write can carry older copy forward.
// Change only visible strings, preserving URLs, other host settings and
// the original formatting. Never rewrite the entire settings document.
function viewerCopy(text) {
  if (!text || !/codex|the AI agent|\\u/i.test(text)) return text;
  const root = members(text, text.indexOf('{'));
  const edits = [];
  function change({ at, end }) {
    const value = JSON.parse(text.slice(at, end));
    const next = Array.isArray(value) ? value.map(agentLabel) : agentLabel(value);
    if (JSON.stringify(next) !== JSON.stringify(value)) edits.push([at, end, JSON.stringify(next)]);
  }
  for (const field of root.list) {
    if (['notice', 'announcement', 'queue'].includes(field.key)) change(field);
    if (['building', 'support'].includes(field.key) && text[field.at] === '{') {
      for (const part of members(text, field.at).list) {
        if (['title', 'label', 'status'].includes(part.key)) change(part);
      }
    }
  }
  for (const [a, b, value] of edits.reverse()) text = text.slice(0, a) + value + text.slice(b);
  return text;
}

async function atomicWrite(file, transform, city) {
  let text;
  try {
    text = await fs.readFile(file, 'utf8');
  } catch (e) {
    return e?.code === 'ENOENT' ? 'missing' : 'unreadable';
  }
  const patched = transform(text);
  const next = city === 'norfolk' ? viewerCopy(patched) : patched;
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

/**
 * Changes "label" and "status" in the file, as above. Resolves 'written', 'same', 'left', 'missing' or 'unreadable'.
 */
export async function write(file, building, city = 'sf') {
  return atomicWrite(file, (text) => patch(text, building), city);
}

/**
 * Changes top-level "queue" in the file, preserving support, notice, and building.
 * Resolves 'written', 'same', 'left', 'missing' or 'unreadable'.
 */
export async function writeQueue(file, queue, city = 'sf') {
  return atomicWrite(file, (text) => patchQueue(text, queue), city);
}

/** What "building" and "queue" say in the file now, or null if the file can't be read. */
export async function read(file) {
  try {
    const was = JSON.parse(await fs.readFile(file, "utf8"));
    if (!isObject(was)) return null;
    const b = isObject(was.building) ? was.building : {};
    return {
      label: typeof b.label === "string" ? b.label : "",
      status: typeof b.status === "string" ? b.status : "",
      auto: b.auto !== false,
    };
  } catch {
    return null;
  }
}

export async function readQueue(file) {
  try {
    const was = JSON.parse(await fs.readFile(file, "utf8"));
    if (!isObject(was) || !Array.isArray(was.queue)) return null;
    return was.queue.filter((q) => typeof q === "string");
  } catch {
    return null;
  }
}
