import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { norfolkFeed } from '../scripts/building/norfolk-feed.mjs';

const git = (cwd, ...args) =>
  execFileSync('git', ['-C', cwd, ...args], {
    encoding: 'utf8',
    env: {
      ...process.env,
      GIT_AUTHOR_NAME: 'Test',
      GIT_AUTHOR_EMAIL: 'test@example.com',
      GIT_COMMITTER_NAME: 'Test',
      GIT_COMMITTER_EMAIL: 'test@example.com',
    },
  }).trim();

const makeImage = (file, w, h, rgb, patch = null) => {
  const py = [
    'import json, sys',
    'from PIL import Image, ImageDraw',
    'out, w, h, rgb, patch = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), json.loads(sys.argv[4]), json.loads(sys.argv[5])',
    'im = Image.new("RGB", (w, h), tuple(rgb))',
    'if patch:',
    '    ImageDraw.Draw(im).rectangle((w // 3, h // 3, 2 * w // 3, 2 * h // 3), fill=tuple(patch))',
    'im.save(out)',
  ].join('\n');
  execFileSync('python3', ['-c', py, file, String(w), String(h), JSON.stringify(rgb), JSON.stringify(patch)]);
};

const makeGrid = (file, colW, rowH, rows) => {
  const py = [
    'import json, sys',
    'from PIL import Image, ImageDraw',
    'out, cw, rh, spec = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), json.loads(sys.argv[4])',
    'im = Image.new("RGB", (cw * 2, rh * len(spec)))',
    'd = ImageDraw.Draw(im)',
    'for i, (left, right) in enumerate(spec):',
    '    y0 = i * rh',
    '    d.rectangle((0, y0, cw - 1, y0 + rh - 1), fill=tuple(left))',
    '    d.rectangle((cw, y0, cw * 2 - 1, y0 + rh - 1), fill=tuple(right))',
    'im.save(out, "JPEG", quality=92)',
  ].join('\n');
  execFileSync('python3', ['-c', py, file, String(colW), String(rowH), JSON.stringify(rows)]);
};

test('norfolkFeed picks up hero and worker var/ passes, splits non-16:9 grids, and enforces privacy checks', async () => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'norfolk-feed-unit-'));
  try {
    const hero = path.join(root, 'hero');
    const w2 = path.join(root, 'w2');
    const out = path.join(root, 'out');
    await fs.mkdir(path.join(hero, 'src', 'city'), { recursive: true });
    await fs.mkdir(path.join(w2, 'var'), { recursive: true });

    git(hero, 'init', '-b', 'feat/norfolk-city');
    await fs.writeFile(path.join(hero, 'src', 'city', 'plaza.js'), 'export const v = 0;\n');
    git(hero, 'add', '.');
    git(hero, 'commit', '-m', 'Initial Norfolk plaza');
    const baseSha = git(hero, 'rev-parse', '--short', 'HEAD');

    // Create a w2 branch with a commit and merge it into feat/norfolk-city
    git(hero, 'checkout', '-b', 'feat/norfolk-city-w2');
    await fs.writeFile(path.join(hero, 'src', 'city', 'plaza.js'), 'export const v = 1;\n');
    git(hero, 'add', '.');
    git(hero, 'commit', '-m', 'Add brick tree beds along Granby Street');
    const w2Sha = git(hero, 'rev-parse', '--short', 'HEAD');

    // Save a 5-row 1020x710 (non-16:9) stacked comparison grid in w2/var/granby-<baseSha>/
    const w2PassDir = path.join(w2, 'var', `granby-${baseSha}`);
    await fs.mkdir(w2PassDir, { recursive: true });
    makeGrid(path.join(w2PassDir, 'comparison.jpg'), 204, 142, [
      [[40, 80, 120], [40, 80, 120]],
      [[180, 170, 160], [180, 170, 160]],
      [[30, 140, 40], [210, 40, 40]],
      [[110, 110, 130], [110, 110, 130]],
      [[60, 50, 40], [60, 50, 40]],
    ]);

    git(hero, 'checkout', 'feat/norfolk-city');
    git(hero, 'merge', '--no-ff', 'feat/norfolk-city-w2', '-m', "Merge branch 'feat/norfolk-city-w2' into feat/norfolk-city");

    // Hero commit with a building number (should be refused by privacy checks)
    await fs.writeFile(path.join(hero, 'src', 'city', 'plaza.js'), 'export const v = 2;\n');
    git(hero, 'add', '.');
    git(hero, 'commit', '-m', 'Refine 201 Main entrance canopy');
    const blockedDir = path.join(hero, 'var', 'blocked.abc123');
    await fs.mkdir(blockedDir, { recursive: true });
    makeImage(path.join(blockedDir, 'before-front.jpg'), 320, 180, [40, 40, 40], [40, 40, 40]);
    makeImage(path.join(blockedDir, 'final-front.jpg'), 320, 180, [40, 40, 40], [200, 200, 200]);

    // Hero commit with clean before/after pair + a reference photo that must be ignored
    await new Promise((r) => setTimeout(r, 1100));
    const heroPassDir = path.join(hero, 'var', 'green.xyz789');
    await fs.mkdir(heroPassDir, { recursive: true });
    // Same camera angle (shared background, changed center patch)
    makeImage(path.join(heroPassDir, 'before-walk.jpg'), 320, 180, [60, 120, 60], [60, 120, 60]);
    makeImage(path.join(heroPassDir, 'final-walk.jpg'), 320, 180, [60, 120, 60], [210, 160, 90]);
    // Different camera angle (entire frame changes -> must be rejected even though diff is larger)
    makeImage(path.join(heroPassDir, 'before-mismatched.jpg'), 320, 180, [20, 30, 40]);
    makeImage(path.join(heroPassDir, 'final-mismatched.jpg'), 320, 180, [220, 210, 190]);
    // Reference photo filename -> must be ignored
    makeImage(path.join(heroPassDir, 'before-ref.jpg'), 320, 180, [60, 120, 60], [60, 120, 60]);
    makeImage(path.join(heroPassDir, 'final-ref.jpg'), 320, 180, [60, 120, 60], [250, 250, 250]);
    await fs.writeFile(path.join(hero, 'src', 'city', 'plaza.js'), 'export const v = 3;\n');
    git(hero, 'add', '.');
    git(hero, 'commit', '-m', 'Frame the MacArthur Green terrace walk with stone seating');
    const heroSha = git(hero, 'rev-parse', '--short', 'HEAD');

    const res = await norfolkFeed({
      repo: hero,
      branch: 'feat/norfolk-city',
      timelapse: path.join(hero, 'timelapse', 'norfolk'),
      out,
      count: 9,
      worktrees: [
        { dir: hero, worker: 'hero' },
        { dir: w2, worker: 'w2' },
      ],
    });

    assert.equal(res.entries, 2);
    const feed = JSON.parse(await fs.readFile(path.join(out, 'feed.json'), 'utf8'));
    assert.deepEqual(
      feed.entries.map((e) => e.id),
      [heroSha, w2Sha],
    );
    assert.equal(feed.entries[0].image, `img/norfolk-${heroSha}-walk-before.jpg`);
    assert.equal(feed.entries[1].image, `img/norfolk-${w2Sha}-comparison-before.jpg`);
    for (const e of feed.entries) {
      const st = await fs.stat(path.join(out, e.image));
      assert.ok(st.size > 0);
    }
  } finally {
    await fs.rm(root, { recursive: true, force: true });
  }
});
