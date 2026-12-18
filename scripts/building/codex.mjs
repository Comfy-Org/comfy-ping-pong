/**
 * What Codex is doing, read without touching anything of its (scripts/stream-building-status.mjs):
 *
 *   its session   ~/.codex/sessions/YYYY/MM/DD/*.jsonl: is a turn under way, and what it has said
 *                 it's doing in it. Only the end of the file is read (it runs to a gigabyte).
 *   its commits   the git log of the branch it builds on: what it last finished, and when.
 *   its terminal  the tmux session it runs in: only whether it's working or waiting at its prompt.
 *
 * All three are only ever read: files opened for reading, `git --no-optional-locks log`, `tmux
 * capture-pane`. Nothing is written, no key is sent, and nothing read here is shown to anyone:
 * status.mjs reads it for the names of public places and throws the rest away.
 */
import { execFile } from 'node:child_process';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const home = (p) => String(p).replace(/^~(?=\/|$)/, os.homedir());

/** Where Codex works, and the branch it builds on: the same places scripts/stream-feed.mjs reads. */
export const CODEX = {
  dir: '~/Documents/Codex/2026-12-12/in-x20',
  repo: '~/Documents/Comfy/comfy-ping-pong',
  branch: 'feat/mocap-walk',
  sessions: '~/.codex/sessions',
  tmux: 'sf-codex',
};

const run = (cmd, args, { timeout = 15000 } = {}) =>
  new Promise((done) => {
    execFile(cmd, args, { encoding: 'utf8', timeout, maxBuffer: 8 << 20 }, (err, stdout) => done(err ? null : stdout));
  });

// ------------------------------------------------------------------ commits

/** A commit that touched any of these isn't of the street: the office, the way up, the games played there. (stream-feed.mjs knows better, file by file; this is for "Building now", which only reads the line.) */
const UPSTAIRS_FILES = /office|elevator|rooftop|ping-?pong|(?:^|\/)(?:Floor|BayView|Elevator)\.js$|^src\/(?:physics|entities|chess|computer)\//i;

/** The newest commits on the branch, newest first: [{ id, at (ms), text, street }]. `street`: it touched nothing of upstairs. [] if the log can't be read. */
export async function commits({ repo = CODEX.repo, branch = CODEX.branch, most = 12 } = {}) {
  const out = await run('git', ['--no-optional-locks', '-C', home(repo), 'log', branch, '--no-merges', '--no-renames', '-n', String(most), '--name-only', '--format=%x1e%h%x1f%cI%x1f%s']);
  if (!out) return [];
  return out
    .split('\x1e')
    .filter((r) => r.trim())
    .map((record) => {
      const [head, ...files] = record.split('\n');
      const [id, time, text] = head.split('\x1f');
      const touched = files.map((f) => f.trim()).filter(Boolean);
      return { id, at: Date.parse(time), text: (text ?? '').trim(), street: !touched.some((f) => UPSTAIRS_FILES.test(f)) };
    })
    .filter((c) => c.text && Number.isFinite(c.at));
}

// ------------------------------------------------------------------ the session

/** How much of the end of a session is read (bytes), and how much if that had nothing whole in it (one line of it can be very long). */
const TAIL = 3 << 20;
const TAIL_MORE = 12 << 20;
/** A line longer than this is its whole history, pressed together: not read. */
const LONG_LINE = 200 << 10;

/** The session files written to lately, newest first: [{ file, at (ms) }]. */
export async function sessionFiles({ sessions = CODEX.sessions, within = 3 * 24 * 3600e3, now = Date.now() } = {}) {
  const root = home(sessions);
  const out = [];
  const walk = async (dir, depth) => {
    let names;
    try {
      names = await fs.readdir(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const n of names) {
      const full = path.join(dir, n.name);
      if (n.isDirectory()) {
        if (depth < 4) await walk(full, depth + 1);
      } else if (n.isFile() && n.name.endsWith('.jsonl')) {
        const st = await fs.stat(full).catch(() => null);
        if (st && now - st.mtimeMs < within) out.push({ file: full, at: st.mtimeMs });
      }
    }
  };
  await walk(root, 0);
  return out.sort((a, b) => b.at - a.at);
}

/** Where a session was begun (its first line says): '' if it can't be told. */
export async function sessionCwd(file) {
  let fh;
  try {
    fh = await fs.open(file, 'r');
    const buf = Buffer.alloc(64 << 10);
    const { bytesRead } = await fh.read(buf, 0, buf.length, 0);
    return /"cwd"\s*:\s*"((?:[^"\\]|\\.)*)"/.exec(buf.toString('utf8', 0, bytesRead))?.[1].replace(/\\(.)/g, '$1') ?? '';
  } catch {
    return '';
  } finally {
    await fh?.close();
  }
}

async function tail(file, bytes) {
  let fh;
  try {
    fh = await fs.open(file, 'r');
    const { size } = await fh.stat();
    const from = Math.max(0, size - bytes);
    const buf = Buffer.alloc(size - from);
    await fh.read(buf, 0, buf.length, from);
    const text = buf.toString('utf8');
    // (The first line is cut short unless the read began at the file's beginning.)
    return from > 0 ? text.slice(text.indexOf('\n') + 1) : text;
  } catch {
    return '';
  } finally {
    await fh?.close();
  }
}

/**
 * What the end of a session says, from its lines (text): { active, at, started, ended, said }.
 * `active`: a turn has begun and hasn't ended. `at`: when the last line was written (ms). `said`:
 * what Codex has said in the turn that's under way, or in the last one if none is: [{ text, at,
 * final }], oldest first (`final`: it's the turn's summing-up). What it was asked isn't read: that
 * names everywhere at once.
 */
export function readSession(text) {
  let active = null;
  let at = 0;
  let started = 0;
  let ended = 0;
  let said = [];
  let lines = 0;
  for (const line of text.split('\n')) {
    if (!line || line.length > LONG_LINE) continue;
    let d;
    try {
      d = JSON.parse(line);
    } catch {
      continue;
    }
    lines++;
    const when = Date.parse(d?.timestamp);
    if (Number.isFinite(when)) at = Math.max(at, when);
    const p = d?.payload;
    if (!p || typeof p !== 'object') continue;
    if (d.type === 'event_msg' && p.type === 'task_started') {
      active = true;
      started = when || started;
      said = [];
    } else if (d.type === 'event_msg' && (p.type === 'task_complete' || p.type === 'turn_aborted')) {
      active = false;
      ended = when || ended;
    } else if (d.type === 'response_item' && p.type === 'message' && p.role === 'assistant' && Array.isArray(p.content)) {
      const words = p.content.map((c) => (typeof c?.text === 'string' ? c.text : '')).join(' ').replace(/\s+/g, ' ').trim();
      if (words) said.push({ text: words.slice(0, 600), at: when || at, final: p.phase === 'final_answer' });
      // (Words with no turn begun in what was read: one is under way, and began before.)
      if (active === null) active = true;
    }
  }
  return { lines, active: active === true, at, started, ended, said: said.slice(-12) };
}

/**
 * Codex's session, as it is now: the newest one begun in one of `roots` (where Codex works: its
 * own folder, or the game's). null if there's none. { file, mtime, ...readSession }.
 */
export async function session({ sessions = CODEX.sessions, roots = [CODEX.dir, CODEX.repo], now = Date.now() } = {}) {
  const want = roots.map((r) => path.resolve(home(r)));
  for (const { file, at } of (await sessionFiles({ sessions, now })).slice(0, 12)) {
    const cwd = await sessionCwd(file);
    if (!cwd || !want.some((r) => cwd === r || cwd.startsWith(`${r}/`))) continue;
    let read = readSession(await tail(file, TAIL));
    if (!read.lines) read = readSession(await tail(file, TAIL_MORE));
    return { file, mtime: at, ...read };
  }
  return null;
}

// ------------------------------------------------------------------ the terminal

/** Is Codex working in its terminal, or waiting to be asked? 'working', 'waiting', or '' if it can't be told (no tmux, no such session). Only the last lines are looked at, and only for that. */
export async function terminal({ tmux = CODEX.tmux } = {}) {
  if (!tmux) return '';
  const out = await run('tmux', ['capture-pane', '-p', '-t', tmux], { timeout: 5000 });
  if (!out) return '';
  const end = out.trimEnd().split('\n').slice(-12).join('\n');
  if (/\besc to interrupt\b|\bworking\s*\(|\bthinking\b.*\(\d+s/i.test(end)) return 'working';
  if (/Ask Codex to do anything|^\s*›\s*$/m.test(end)) return 'waiting';
  return '';
}
