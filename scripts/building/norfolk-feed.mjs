/**
 * Norfolk's "Recently changed" (scripts/stream-feed.mjs --city=norfolk): the same feed San
 * Francisco's has, made from Norfolk's own pictures of each pass.
 *
 * San Francisco's feed is made from the before-and-after pictures in Codex's galleries
 * (outputs/*.html), one picture for each commit. Norfolk's passes come from two places:
 *
 *   1. Legacy timelapse folders in timelapse/norfolk/day<N>-<shortsha>/ (scripts/norfolk-timelapse.mjs),
 *      with shots.json, fixed views (01-scope-hero.png, 02-plaza-walk.png), close-up pairs
 *      (<stem>-before.png / <stem>-after.png), or stacked comparison grids (*comparison.jpg).
 *   2. Per-pass review folders in var/<pass>/ across the Norfolk worktrees (hero, w2, w3), where
 *      fresh worker sessions save either stacked before/after comparison grids (*comparison.jpg) or
 *      matched before/after render pairs (before-/old-/base-/start-/prev- vs final-/check-/after-).
 *
 * Each pass gets one picture at most, the way San Francisco's does, laid the way the galleries lay a
 * before beside an after: one picture on the same cream paper, "Before - …" over the left view and
 * "After - …" over the right, and the feed says where each view is in it (size, before, after), so
 * the stream shows just the two views (src/stream/Overlay.js).
 *
 * The aerial overview (03-aerial-overview.png) isn't used: it doesn't show what a pass changed.
 *
 * The line for a pass is its commit's subject on feat/norfolk-city, and a pass is left out if that
 * commit changed nothing of the city (only the stream's own files), or is of something upstairs.
 * Every line passes the same two checks as San Francisco's (src/stream/Discreet.js, then
 * scripts/building/safe.mjs), and scripts/building/feed.mjs checks the feed once more, with the
 * local model, before it's put on the stream.
 *
 * It writes feed.json and img/ into --out (a folder of its own when
 * scripts/stream-building-status.mjs runs it), never into the stream itself. approved.json is
 * written as null, so Norfolk's own approved list is left as it is.
 */
import { execFileSync } from 'node:child_process';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { discreet, addressed, upstairs, numbered } from '../../src/stream/Discreet.js';
import { agentLabel } from '../../src/stream/AgentLabel.js';
import { second, blocked, checked } from './safe.mjs';

/** The two views a pass without close-ups is laid beside the pass before it from, and what each is called over its pictures. */
const VIEWS = {
  'scope-hero': 'Scope Plaza and the arena',
  'plaza-walk': 'the plaza walk',
};

/** What a close-up's stem is called over its pictures, where the stem alone isn't plain. */
const CLOSEUPS = {
  monticello: 'the Scope Plaza steps on Monticello Avenue',
  granby: 'Granby Street',
  brambleton: 'Brambleton Avenue',
  lamps: 'the pedestrian lanterns',
  entrance: 'the Scope Arena entrance',
  terrace: 'the Scope Plaza terrace',
};
const nice = (stem) => CLOSEUPS[stem] ?? stem.replace(/[-_]+/g, ' ');
const safeStem = (stem) => String(stem ?? '').replace(/[^a-z0-9_-]+/gi, '-').replace(/^-+|-+$/g, '') || 'view';

/** Subdirectories under var/ that are runtime state rather than per-pass visual reviews. */
const NON_PASS_VAR = /^(chat|log|broadcast|building|norfolk-(?:building|queue|log|broadcast|claude))$/i;
/** Filename tokens that suggest a real-world reference photo rather than an in-game render. */
const PHOTO_HINT = /(?:^|[-_])(ref|reference|photo|streetview|google|map|real)(?:$|[-_.])/i;
/** Prefixes used by Norfolk workers for pre-pass ("before") and post-pass ("after") renders. */
const BEFORE_PREFIX = /^(before|old|base|start|prev|pre)$/i;
const AFTER_PREFIX = /^(final|done|verified|check|after|review)$/i;

/** The page the two views are laid on: the galleries' places for the views, on their cream paper. */
const PAGE = { width: 1452, left: 12, top: 54, view: [704, 396], gap: 16, bottom: 28 };

/** Lays two pictures side by side on the page, with their labels over them, as a JPEG. */
const LAY = [
  'import sys',
  'from PIL import Image, ImageDraw, ImageFont',
  'before, after, out, left_label, right_label, font_path = sys.argv[1:7]',
  'W, LEFT, TOP, VW, VH, GAP, BOTTOM, SIZE = 1452, 12, 54, 704, 396, 16, 28, 22',
  "page = Image.new('RGB', (W, TOP + VH + BOTTOM), (245, 242, 235))",
  'for file, x in ((before, LEFT), (after, LEFT + VW + GAP)):',
  "    im = Image.open(file).convert('RGB')",
  '    scale = max(VW / im.width, VH / im.height)',
  '    im = im.resize((round(im.width * scale), round(im.height * scale)), Image.LANCZOS)',
  '    cx, cy = (im.width - VW) // 2, (im.height - VH) // 2',
  '    page.paste(im.crop((cx, cy, cx + VW, cy + VH)), (x, TOP))',
  'draw = ImageDraw.Draw(page)',
  'try:',
  '    font = ImageFont.truetype(font_path, SIZE)',
  'except Exception:',
  '    font = ImageFont.load_default()',
  'for text, x in ((left_label, LEFT + 2), (right_label, LEFT + VW + GAP + 2)):',
  "    draw.text((x, TOP - 12), text, font=font, fill=(38, 48, 39), anchor='ls')",
  "page.save(out, 'JPEG', quality=88, optimize=True)",
].join('\n');

/**
 * Splits a stacked side-by-side comparison grid (Before left, After right) and saves the row that
 * changed most. Detects row count from horizontal seam jumps so both 16:9 grids and taller tiles
 * (e.g. 1020x710) split cleanly on their true row boundaries.
 */
const SPLIT_COMPARISON = [
  'import sys',
  'from PIL import Image, ImageChops, ImageStat',
  'src, out_before, out_after = sys.argv[1:4]',
  'im = Image.open(src).convert("RGB")',
  'w, h = im.size',
  'hw = w // 2',
  'def detect_rows():',
  '    if h <= hw * 1.1:',
  '        return 1',
  '    cands = [r for r in range(1, 13) if 1.15 <= (hw / (h / r)) <= 2.2]',
  '    if not cands:',
  '        return max(1, round(h / (hw * 9 / 16)))',
  '    if len(cands) == 1:',
  '        return cands[0]',
  '    tw = 96',
  '    gray = im.convert("L").resize((tw, h), Image.BILINEAR)',
  '    px = gray.tobytes()',
  '    def seam_score(r):',
  '        if r <= 1:',
  '            return 0.0',
  '        total = 0.0',
  '        for k in range(1, r):',
  '            y = round(k * h / r)',
  '            if y <= 1 or y >= h - 1:',
  '                continue',
  '            a = px[(y - 1) * tw : y * tw]',
  '            b = px[y * tw : (y + 1) * tw]',
  '            jump = sum(abs(x - z) for x, z in zip(a, b)) / tw',
  '            # Compare against immediate neighbors so smooth gradients do not win',
  '            a0 = px[(y - 2) * tw : (y - 1) * tw]',
  '            b1 = px[(y + 1) * tw : (y + 2) * tw]',
  '            bg = (sum(abs(x - z) for x, z in zip(a0, a)) + sum(abs(x - z) for x, z in zip(b, b1))) / (2 * tw)',
  '            total += max(0.0, jump - bg)',
  '        return total / (r - 1)',
  '    best_r = max(cands, key=seam_score)',
  '    if seam_score(best_r) < 2.0:',
  '        return max(1, round(h / (hw * 9 / 16)))',
  '    return best_r',
  'rows = detect_rows()',
  'best_score, best_box = -1.0, None',
  'for r in range(rows):',
  '    y0 = round(r * h / rows)',
  '    y1 = round((r + 1) * h / rows)',
  '    left = im.crop((0, y0, hw, y1))',
  '    right = im.crop((hw, y0, w, y1))',
  '    diff = sum(ImageStat.Stat(ImageChops.difference(left.resize((120, 68)), right.resize((120, 68)))).mean) / 3.0',
  '    if diff > best_score:',
  '        best_score = diff',
  '        best_box = (y0, y1)',
  'if best_box is not None:',
  '    y0, y1 = best_box',
  '    im.crop((0, y0, hw, y1)).save(out_before, "PNG")',
  '    im.crop((hw, y0, w, y1)).save(out_after, "PNG")',
  'print(f"{best_score:.6f}")',
].join('\n');

const git = (repo, ...args) => execFileSync('git', ['--no-optional-locks', '-C', repo, ...args], { encoding: 'utf8', maxBuffer: 16 << 20, stdio: ['ignore', 'pipe', 'ignore'] });

/** Discovers the hero repo and sibling Norfolk worker worktrees (branch == branch or branch-*). */
export function discoverWorktrees(repo, branch) {
  const resolved = path.resolve(repo);
  const found = [{ dir: resolved, worker: 'hero' }];
  const seen = new Set([resolved]);
  try {
    const raw = git(repo, 'worktree', 'list', '--porcelain');
    for (const block of raw.split(/\n\n+/)) {
      let dir = '';
      let ref = '';
      for (const line of block.split('\n')) {
        if (line.startsWith('worktree ')) dir = path.resolve(line.slice(9).trim());
        else if (line.startsWith('branch refs/heads/')) ref = line.slice(18).trim();
      }
      if (!dir || seen.has(dir)) continue;
      if (ref.startsWith(branch + '-')) {
        seen.add(dir);
        found.push({ dir, worker: ref.slice(branch.length + 1) });
      }
    }
  } catch {}
  return found;
}

/** Extracts matched before/after pairs from a worker var/<pass>/ directory. */
async function scanVarPassDir(dir) {
  const files = await fs.readdir(dir).catch(() => []);
  const imgs = files.filter((f) => /\.(?:jpe?g|png)$/i.test(f) && !/-sm\.(?:jpe?g|png)$/i.test(f) && !PHOTO_HINT.test(f));
  const comparisons = imgs
    .map((f) => /^(?:([\w-]+)-)?comparison\.(?:jpe?g|png)$/i.exec(f))
    .filter((m) => m && !/^\d+-/.test(m[1] ?? ''))
    .map((m) => ({ stem: m[1] ?? 'comparison', file: path.join(dir, m[0]) }));

  const closeups = [];
  let maxMtime = 0;
  if (comparisons.length) {
    for (const c of comparisons) {
      const st = await fs.stat(c.file).catch(() => null);
      if (st && st.mtimeMs > maxMtime) maxMtime = st.mtimeMs;
    }
    return { comparisons, closeups, mtimeMs: maxMtime };
  }

  const byStem = new Map();
  for (const f of imgs) {
    const m = /^([a-z0-9]+)-([\w-]+)\.(?:jpe?g|png)$/i.exec(f);
    if (!m) continue;
    const fullPath = path.join(dir, f);
    const st = await fs.stat(fullPath).catch(() => null);
    if (!st || !st.isFile()) continue;
    if (st.mtimeMs > maxMtime) maxMtime = st.mtimeMs;
    const stem = m[2];
    if (!byStem.has(stem)) byStem.set(stem, []);
    byStem.get(stem).push({ pre: m[1], file: fullPath, mtimeMs: st.mtimeMs });
  }
  for (const [stem, arr] of byStem) {
    const befores = arr.filter((x) => BEFORE_PREFIX.test(x.pre)).sort((a, b) => a.mtimeMs - b.mtimeMs);
    const afters = arr.filter((x) => !BEFORE_PREFIX.test(x.pre)).sort((a, b) => b.mtimeMs - a.mtimeMs);
    if (!befores.length || !afters.length) continue;
    const bestBefore = befores[0];
    const bestAfter = afters.find((x) => AFTER_PREFIX.test(x.pre)) ?? afters[0];
    if (bestAfter.mtimeMs < bestBefore.mtimeMs - 5000) continue;
    closeups.push({ stem, before: bestBefore.file, after: bestAfter.file });
  }
  return { comparisons, closeups, mtimeMs: maxMtime };
}

/**
 * Discovers recent passes from var/<pass>/ directories across Norfolk worktrees and matches each
 * to its non-merge commit on `branch`.
 */
async function varPasses(worktrees, index, sourceOf, coveredIds) {
  if (!index?.length) return [];
  const nonMerge = index.filter((c) => c.parents.length <= 1 && !coveredIds.has(c.id));
  const claimed = new Set();
  const matched = [];

  // Process SHA-anchored worker dirs (w2, w3) before timestamp-matched hero dirs so commits are never stolen.
  const ordered = [...worktrees].sort((a, b) => (a.worker === 'hero' ? 1 : 0) - (b.worker === 'hero' ? 1 : 0));

  for (const wt of ordered) {
    if (wt.worker === 'opt') continue;
    const varDir = path.join(wt.dir, 'var');
    const names = await fs.readdir(varDir).catch(() => []);
    const subdirs = [];
    for (const name of names) {
      if (NON_PASS_VAR.test(name) || name.startsWith('.')) continue;
      const full = path.join(varDir, name);
      const st = await fs.stat(full).catch(() => null);
      if (!st?.isDirectory()) continue;
      subdirs.push({ name, dir: full, mtimeMs: st.mtimeMs });
    }
    subdirs.sort((a, b) => b.mtimeMs - a.mtimeMs);

    for (const sub of subdirs.slice(0, 80)) {
      const scanned = await scanVarPassDir(sub.dir);
      if (!scanned.comparisons.length && !scanned.closeups.length) continue;
      const dirTime = scanned.mtimeMs || sub.mtimeMs;
      const shaMatch = /-([0-9a-f]{7,40})$/i.exec(sub.name);
      const anchor = shaMatch ? shaMatch[1].toLowerCase() : '';

      const pool = nonMerge.filter((c) => {
        if (claimed.has(c.id)) return false;
        const src = sourceOf.get(c.full);
        if (src && src !== wt.worker) return false;
        if (anchor) {
          const hitSelf = c.full.startsWith(anchor);
          const hitParent = c.parents.some((p) => p.startsWith(anchor));
          if (!hitSelf && !hitParent) return false;
        }
        return true;
      });

      const maxWindow = anchor ? 10 * 60 * 1000 : 5 * 60 * 1000;
      let best = null;
      let bestDelta = Infinity;
      for (const c of pool) {
        const cTime = Date.parse(c.time);
        if (!Number.isFinite(cTime)) continue;
        if (!anchor && dirTime > cTime + 60 * 1000) continue;
        const delta = Math.abs(cTime - dirTime);
        if (delta <= maxWindow && delta < bestDelta) {
          bestDelta = delta;
          best = c;
        }
      }
      if (!best) continue;
      claimed.add(best.id);
      matched.push({
        day: 0,
        id: best.id,
        dir: sub.dir,
        commit: best,
        taken: Date.parse(best.time),
        shots: new Map(),
        closeups: scanned.closeups,
        comparisons: scanned.comparisons,
      });
    }
  }
  return matched;
}

/** The passes there are pictures of: [{ day, id, dir, commit, taken, shots: Map(view → file), closeups: [{ stem, before, after }], comparisons }], oldest first. */
async function passes(timelapse, repo, branch, worktrees) {
  const out = [];
  let names = [];
  if (timelapse) {
    try {
      names = await fs.readdir(timelapse);
    } catch {}
  }
  // (Every commit on the branch, read once: each pass's commit is looked up here, rather than with three git
  // calls of its own. With hundreds of passes those calls took longer than the feed is given, under load.)
  let index = null;
  const sourceOf = new Map();
  try {
    index = git(repo, 'log', branch, '--no-renames', '--name-only', '--format=%x1e%H%x1f%h%x1f%P%x1f%cI%x1f%s')
      .split('\x1e')
      .filter((record) => record.trim())
      .map((record) => {
        const [head, ...files] = record.split('\n');
        const [full, id, parentsStr, time, text] = head.split('\x1f');
        const parents = (parentsStr ?? '').split(' ').filter(Boolean);
        return { full, id, parents, time, text: (text ?? '').trim(), files: files.map((f) => f.trim()).filter(Boolean) };
      });
    const firstParent = new Set(
      git(repo, 'log', branch, '--first-parent', '--format=%H')
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
    );
    const mergeRe = new RegExp(`Merge branch '${branch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}-([\\w-]+)'`);
    for (const c of index) {
      if (c.parents.length >= 2) {
        const m = mergeRe.exec(c.text);
        if (m) sourceOf.set(c.parents[1], m[1]);
      } else if (firstParent.has(c.full)) {
        sourceOf.set(c.full, 'hero');
      }
    }
  } catch {}
  const lookup = (prefix) => {
    const hits = index.filter((c) => c.full.startsWith(prefix));
    if (hits.length !== 1) throw new Error('no such commit on ' + branch + ': ' + prefix);
    const { id, time, text, files } = hits[0];
    return { id, time, text, files };
  };
  const coveredIds = new Set();
  for (const name of names) {
    const m = /^day(\d+)-([0-9a-f]{6,40})$/.exec(name);
    if (!m) continue;
    const dir = path.join(timelapse, name);
    const shots = new Map();
    for (const f of await fs.readdir(dir).catch(() => [])) {
      const v = /^\d+-([\w-]+)\.png$/.exec(f);
      if (v) shots.set(v[1], path.join(dir, f));
    }
    // (The close-ups: <stem>-before.png with <stem>-after.png beside it.)
    const files = await fs.readdir(dir).catch(() => []);
    const closeups = files
      .map((f) => /^([\w-]+)-before\.png$/.exec(f))
      .filter((m) => m && !/^\d+-/.test(m[1]) && files.includes(m[1] + '-after.png'))
      .map((m) => ({ stem: m[1], before: path.join(dir, m[0]), after: path.join(dir, m[1] + '-after.png') }));
    // (Composite before/after grids: <stem>-comparison.jpg, Before on the left, After on the right.)
    // (From the morning of 25 Dec most passes save their grid as plain comparison.jpg, with no stem in front of it.)
    const comparisons = files
      .map((f) => /^(?:([\w-]+)-)?comparison\.(?:jpe?g|png)$/i.exec(f))
      .filter((m) => m && !/^\d+-/.test(m[1] ?? ''))
      .map((m) => ({ stem: m[1] ?? 'comparison', file: path.join(dir, m[0]) }));
    if (!shots.size && !closeups.length && !comparisons.length) continue;
    let meta = {};
    try {
      meta = JSON.parse(await fs.readFile(path.join(dir, 'shots.json'), 'utf8'));
    } catch {}
    let commit = null;
    try {
      if (index) commit = lookup(m[2]);
      else {
        const [id, time, text] = git(repo, 'show', '-s', '--format=%h%x1f%cI%x1f%s', m[2]).trim().split('\x1f');
        git(repo, 'merge-base', '--is-ancestor', m[2], branch);
        const files = git(repo, 'show', '--no-renames', '--name-only', '--format=', m[2]).split('\n').map((s) => s.trim()).filter(Boolean);
        commit = { id, time, text: (text ?? '').trim(), files };
      }
    } catch {}
    if (!commit) continue;
    coveredIds.add(commit.id);
    const taken = Date.parse(meta.taken ?? '');
    out.push({ day: +m[1], id: commit.id, dir, commit, taken: Number.isFinite(taken) ? taken : Date.parse(commit.time), shots, closeups, comparisons });
  }
  const wts = Array.isArray(worktrees) ? worktrees : discoverWorktrees(repo, branch);
  const fromVar = await varPasses(wts, index, sourceOf, coveredIds);
  out.push(...fromVar);
  return out.sort((a, b) => a.taken - b.taken || a.day - b.day);
}

/** How much two pictures differ: { mean, sameRatio } over their 120x68 RGB pixels (sameRatio = fraction of pixels within 12/255, used to reject mismatched camera angles). */
async function difference(a, b, tmp) {
  try {
    const small = async (file, name) => {
      const to = path.join(tmp, name);
      execFileSync('/usr/bin/sips', ['-s', 'format', 'bmp', '-z', '68', '120', file, '--out', to], { stdio: 'ignore' });
      return fs.readFile(to);
    };
    const [x, y] = await Promise.all([small(a, 'a.bmp'), small(b, 'b.bmp')]);
    if (x.length !== y.length) return { mean: Infinity, sameRatio: 0 };
    const bpp = x.length >= 54 + 120 * 68 * 4 ? 4 : 3;
    let sum = 0;
    let same = 0;
    let pixels = 0;
    for (let i = 54; i + 2 < x.length; i += bpp) {
      const d = (Math.abs(x[i] - y[i]) + Math.abs(x[i + 1] - y[i + 1]) + Math.abs(x[i + 2] - y[i + 2])) / 3;
      sum += d;
      if (d < 12) same++;
      pixels++;
    }
    return { mean: sum / Math.max(1, pixels), sameRatio: same / Math.max(1, pixels) };
  } catch {
    return { mean: 0, sameRatio: 0 };
  }
}

/** Below this, two pictures are the same, near enough (a view that didn't change between two passes). */
const SAME = 0.6;
/** At or below this, a close-up pair didn't change at all. */
const NOTHING = 0.01;

/** Why a pass can't be shown ('' if it can): the same two checks as San Francisco's feed, and the ones on its picture. */
function refused(commit, said, name, line = commit.text) {
  const why = upstairs(line) || commit.files.find((f) => /office|elevator|rooftop|ping-?pong/i.test(f)) || '';
  if (why) return 'upstairs';
  if (numbered(commit.text) || numbered(said)) return "has a building's number on it";
  const text = discreet(line);
  if (addressed(text)) return 'still has an address in it';
  const strict = [second(line), second(text)].find((c) => !c.ok);
  if (strict) return 'the second check (' + strict.why + ')';
  const pic = blocked(said) || blocked(name.replace(/[-_.]/g, ' '));
  if (pic) return 'its picture: ' + pic.what;
  if (!checked(text).ok) return 'the checks (' + checked(text).why + ')';
  return '';
}

/**
 * A pass's line as it goes on the stream. Norfolk's downtown has office buildings of its own (the
 * newspaper office on Brambleton Avenue), which the words for the one upstairs would take for it:
 * "newspaper office" is said as "newspaper building", and "residential approaches" as "neighborhood
 * approaches". Anything else upstairs, or of somebody's home, is still left out.
 */
export const streetLine = (text) => agentLabel(discreet(text)).replace(/\bnewspaper\s+offices\b/gi, 'newspaper buildings').replace(/\bnewspaper\s+office\b/gi, 'newspaper building').replace(/\bresidential\s+(?=approach|street|block|frontage|edge)/gi, 'neighborhood ');

/** Whether a commit changed the city itself, and not only the stream's own files. */
const cityChanged = (files) => files.some((f) => !/^(scripts|tests|public|server|docs|var|timelapse)\//.test(f) && !/^src\/stream\//.test(f) && !/\.(md|plist)$/.test(f) && !/^(package(-lock)?\.json|vite\.config\..*)$/.test(f));

export async function norfolkFeed({ repo, branch = 'feat/norfolk-city', timelapse, out, count = 9, why = false, worktrees }) {
  const OUT = path.resolve(out);
  const all = await passes(timelapse, repo, branch, worktrees);
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'norfolk-feed-'));
  const left = { unchanged: 0, strict: 0, stream: 0 };
  const entries = [];
  const pictures = [];
  try {
    // Newest pass first; one picture for each pass at most.
    for (let i = all.length - 1; i >= 0 && entries.length < count; i--) {
      const now = all[i];
      const was = all[i - 1] ?? null;
      const say = (line) => why && console.log('  left out  ' + now.id + '  ' + line);
      if (!cityChanged(now.commit.files)) {
        left.stream++;
        say('changed nothing of the city: ' + now.commit.text);
        continue;
      }
      let pick = null;
      if (now.closeups.length) {
        for (const pair of now.closeups) {
          const { mean: score, sameRatio } = await difference(pair.before, pair.after, tmp);
          if (score <= NOTHING) {
            left.unchanged++;
            say(pair.stem + ': the close-up before and after are the same');
            continue;
          }
          if (now.day === 0 && sameRatio < 0.4) {
            left.unchanged++;
            say(pair.stem + ': before and after appear to be from different camera angles');
            continue;
          }
          if (!pick || score > pick.score) pick = { view: pair.stem, before: pair.before, after: pair.after, words: nice(pair.stem), score, closeup: true };
        }
        if (!pick) continue;
      } else if (now.comparisons.length) {
        for (const [ci, comp] of now.comparisons.entries()) {
          const before = path.join(tmp, 'comp-' + now.id + '-' + ci + '-before.png');
          const after = path.join(tmp, 'comp-' + now.id + '-' + ci + '-after.png');
          let score = 0;
          try {
            score = parseFloat(execFileSync('python3', ['-c', SPLIT_COMPARISON, comp.file, before, after], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()) || 0;
          } catch {}
          if (score <= NOTHING) {
            left.unchanged++;
            say(comp.stem + ': the comparison before and after are the same');
            continue;
          }
          if (!pick || score > pick.score) pick = { view: comp.stem, before, after, words: nice(comp.stem), score, closeup: true };
        }
        if (!pick) continue;
      } else {
        if (!was) continue;
        for (const [view, words] of Object.entries(VIEWS)) {
          const after = now.shots.get(view);
          const before = was.shots.get(view);
          if (!after || !before) continue;
          const { mean: score } = await difference(before, after, tmp);
          if (score < SAME) {
            left.unchanged++;
            say(view + ': the same as the pass before');
            continue;
          }
          if (!pick || score > pick.score) pick = { view, before, after, words, score, closeup: false };
        }
        if (!pick) continue;
      }
      const { view, words } = pick;
      const slug = safeStem(view.replace(/codex/gi, 'agent'));
      const name = (now.day > 0 ? 'norfolk-day' + now.day + '-' : 'norfolk-') + now.id + '-' + slug + '-before.jpg';
      // (A grid saved as plain comparison.jpg has no name of its own: it's labelled just "Before" and "After".)
      const leftLabel = view === 'comparison' ? 'Before' : agentLabel('Before - ' + words + (pick.closeup ? '' : ', the pass before'));
      const rightLabel = view === 'comparison' ? 'After' : agentLabel('After - ' + words);
      const said = leftLabel + ' and ' + rightLabel;
      const line = streetLine(now.commit.text);
      const no = refused(now.commit, said, name, line);
      if (no) {
        left.strict++;
        say(view + ': ' + no);
        continue;
      }
      const picture = path.join(tmp, name);
      execFileSync('python3', ['-c', LAY, pick.before, pick.after, picture, leftLabel, rightLabel, '/System/Library/Fonts/Supplemental/Georgia.ttf'], { stdio: 'ignore' });
      const [vw, vh] = PAGE.view;
      const previous = was ?? now;
      entries.push({
        id: now.id,
        time: now.commit.time,
        previous: { id: previous.id, time: previous.commit.time },
        text: line,
        place: 'street',
        image: 'img/' + name,
        size: [PAGE.width, PAGE.top + vh + PAGE.bottom],
        before: [PAGE.left, PAGE.top, vw, vh],
        after: [PAGE.left + vw + PAGE.gap, PAGE.top, vw, vh],
      });
      pictures.push([picture, name]);
      console.log(now.id + '  ' + now.commit.time.slice(5, 16).replace('T', ' ') + '  ' + line + '\n         before: ' + (pick.closeup ? 'its own close-up' : previous.id + ' ' + previous.commit.time.slice(5, 16).replace('T', ' ')) + '   ' + name);
    }
    if (!entries.length) {
      console.log('0 builds (of ' + all.length + ' passes): nothing written');
      return { entries: 0 };
    }
    await fs.mkdir(path.join(OUT, 'img'), { recursive: true });
    for (const [picture, name] of pictures) await fs.copyFile(picture, path.join(OUT, 'img', name));
    // (The pictures the feed that was here named and this one doesn't go. Nothing else in the folder is touched.)
    const keep = new Set(pictures.map(([, name]) => name));
    let had = [];
    try {
      had = (JSON.parse(await fs.readFile(path.join(OUT, 'feed.json'), 'utf8')).entries ?? []).map((e) => (typeof e?.image === 'string' ? path.basename(e.image) : '')).filter((n) => /^[\w.-]+\.jpe?g$/i.test(n));
    } catch {}
    for (const f of await fs.readdir(path.join(OUT, 'img'))) if (had.includes(f) && !keep.has(f)) await fs.rm(path.join(OUT, 'img', f));
    const head = git(repo, 'rev-parse', '--short', branch).trim();
    await fs.writeFile(path.join(OUT, 'feed.json'), JSON.stringify({ branch, head, entries }, null, 2) + '\n');
    await fs.writeFile(path.join(OUT, 'approved.json'), 'null\n');
    console.log('\n' + entries.length + ' builds (of ' + all.length + ' passes) → ' + path.join(OUT, 'feed.json'));
    console.log('Left out on the way to them: ' + left.unchanged + ' views or close-ups that did not change, ' + left.stream + ' passes that changed nothing of the city, ' + left.strict + ' by the checks.');
    return { entries: entries.length };
  } finally {
    await fs.rm(tmp, { recursive: true, force: true });
  }
}
