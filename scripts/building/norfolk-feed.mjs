/**
 * Norfolk's "Recently changed" (scripts/stream-feed.mjs --city=norfolk): the same feed San
 * Francisco's has, made from Norfolk's own pictures of each pass.
 *
 * San Francisco's feed is made from the before-and-after pictures in Codex's galleries
 * (outputs/*.html), one picture for each commit. Norfolk's Codex saves its pictures of each pass
 * in timelapse/norfolk/day<N>-<shortsha>/ (scripts/norfolk-timelapse.mjs): the same three views of
 * the city (01-scope-hero.png, 02-plaza-walk.png and 03-aerial-overview.png), with shots.json saying
 * which commit and when, and, for most passes, a close-up of what that pass changed, from the same
 * spot before and after (<stem>-before.png and <stem>-after.png).
 *
 * Each pass gets one picture at most, the way San Francisco's does, laid the way the galleries lay a
 * before beside an after: one picture on the same cream paper, "Before - …" over the left view and
 * "After - …" over the right, and the feed says where each view is in it (size, before, after), so
 * the stream shows just the two views (src/stream/Overlay.js).
 *
 *   close-ups  If a pass has close-up pairs, its picture is one of them, the one that changed most
 *              (a pair that didn't change at all isn't used), and is called by what it's of.
 *   otherwise  The pass is laid beside the pass before it, from 01-scope-hero.png and
 *              02-plaza-walk.png, and the view that changed more is the one shown. A view that
 *              didn't change between two passes isn't a change, and isn't in the feed.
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

/** Splits a stacked side-by-side comparison grid (Before left, After right, 16:9 rows) and saves the row that changed most. */
const SPLIT_COMPARISON = [
  'import sys',
  'from PIL import Image, ImageChops, ImageStat',
  'src, out_before, out_after = sys.argv[1:4]',
  'im = Image.open(src).convert("RGB")',
  'w, h = im.size',
  'hw = w // 2',
  'rows = max(1, round(h / (hw * 9 / 16)))',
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

/** The passes there are pictures of: [{ day, id, dir, commit, taken, shots: Map(view → file), closeups: [{ stem, before, after }] }], oldest first. */
async function passes(timelapse, repo, branch) {
  const out = [];
  let names = [];
  try {
    names = await fs.readdir(timelapse);
  } catch {}
  // (Every commit on the branch, read once: each pass's commit is looked up here, rather than with three git
  // calls of its own. With hundreds of passes those calls took longer than the feed is given, under load.)
  let index = null;
  try {
    index = git(repo, 'log', branch, '--no-renames', '--name-only', '--format=%x1e%H%x1f%h%x1f%cI%x1f%s')
      .split('\x1e')
      .filter((record) => record.trim())
      .map((record) => {
        const [head, ...files] = record.split('\n');
        const [full, id, time, text] = head.split('\x1f');
        return { full, id, time, text: (text ?? '').trim(), files: files.map((f) => f.trim()).filter(Boolean) };
      });
  } catch {}
  const lookup = (prefix) => {
    const hits = index.filter((c) => c.full.startsWith(prefix));
    if (hits.length !== 1) throw new Error('no such commit on ' + branch + ': ' + prefix);
    const { id, time, text, files } = hits[0];
    return { id, time, text, files };
  };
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
    // (Composite before/after grids: <stem>-comparison.jpg, Before on the left, After on the right, 16:9 rows.)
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
    const taken = Date.parse(meta.taken ?? '');
    out.push({ day: +m[1], id: commit.id, dir, commit, taken: Number.isFinite(taken) ? taken : Date.parse(commit.time), shots, closeups, comparisons });
  }
  return out.sort((a, b) => a.day - b.day || a.taken - b.taken);
}

/** How much two pictures differ: the mean difference of their pixels, small (0 if they can't be read; Infinity if their sizes differ). */
async function difference(a, b, tmp) {
  try {
    const small = async (file, name) => {
      const to = path.join(tmp, name);
      execFileSync('/usr/bin/sips', ['-s', 'format', 'bmp', '-z', '68', '120', file, '--out', to], { stdio: 'ignore' });
      return fs.readFile(to);
    };
    const [x, y] = await Promise.all([small(a, 'a.bmp'), small(b, 'b.bmp')]);
    if (x.length !== y.length) return Infinity;
    let sum = 0;
    for (let i = 54; i < x.length; i++) sum += Math.abs(x[i] - y[i]);
    return sum / Math.max(1, x.length - 54);
  } catch {
    return 0;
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
const streetLine = (text) => discreet(text).replace(/\bnewspaper\s+offices\b/gi, 'newspaper buildings').replace(/\bnewspaper\s+office\b/gi, 'newspaper building').replace(/\bresidential\s+(?=approach|street|block|frontage|edge)/gi, 'neighborhood ');

/** Whether a commit changed the city itself, and not only the stream's own files. */
const cityChanged = (files) => files.some((f) => !/^(scripts|tests|public|server|docs|var|timelapse)\//.test(f) && !/^src\/stream\//.test(f) && !/\.(md|plist)$/.test(f) && !/^(package(-lock)?\.json|vite\.config\..*)$/.test(f));

export async function norfolkFeed({ repo, branch = 'feat/norfolk-city', timelapse, out, count = 9, why = false }) {
  const OUT = path.resolve(out);
  const all = await passes(timelapse, repo, branch);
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
          const score = await difference(pair.before, pair.after, tmp);
          if (score <= NOTHING) {
            left.unchanged++;
            say(pair.stem + ': the close-up before and after are the same');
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
          const score = await difference(before, after, tmp);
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
      const name = 'norfolk-day' + now.day + '-' + now.id + '-' + view + '-before.jpg';
      // (A grid saved as plain comparison.jpg has no name of its own: it's labelled just "Before" and "After".)
      const leftLabel = view === 'comparison' ? 'Before' : 'Before - ' + words + (pick.closeup ? '' : ', the pass before');
      const rightLabel = view === 'comparison' ? 'After' : 'After - ' + words;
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
