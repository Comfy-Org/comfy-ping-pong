import test from 'node:test';
import assert from 'node:assert/strict';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync, spawnSync } from 'node:child_process';

const tool = fileURLToPath(new URL('../scripts/city-library.mjs', import.meta.url));

test('vendored city library passes privacy and lock checks', () => {
  execFileSync(process.execPath, [tool, 'check'], { stdio: 'inherit' });
});

test('offline library sync protects local edits, stale cities and private data', t => {
  const home = mkdtempSync(join(tmpdir(), 'city-sync-'));
  t.after(() => rmSync(home, { recursive: true, force: true }));
  const env = { ...process.env, HOME: home, GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: '/dev/null' };
  for (const key of ['GIT_DIR', 'GIT_INDEX_FILE', 'GIT_WORK_TREE', 'GIT_COMMON_DIR']) delete env[key];
  const lib = join(home, 'Documents/Comfy/city-library');
  const path = 'src/cities/shared/palette.js';
  const git = (...args) => execFileSync('git', ['-C', lib, ...args], { env, encoding: 'utf8' }).trim();
  mkdirSync(dirname(join(lib, path)), { recursive: true });
  git('init', '-q', '-b', 'main');
  git('config', 'user.name', 'test');
  git('config', 'user.email', 'test@example.invalid');
  for (const root of ['src/characters', 'src/vehicles', 'scripts/shared']) {
    mkdirSync(join(lib, root), { recursive: true });
    writeFileSync(join(lib, root, 'sample.js'), '');
  }
  writeFileSync(join(lib, 'VERSION'), '1\n');
  writeFileSync(join(lib, path), 'const walnut = 1;');
  git('add', '.');
  git('commit', '-qm', 'fixture');
  const first = git('rev-parse', 'HEAD');
  function city(name) {
    const script = join(home, name, 'scripts/city-library.mjs');
    mkdirSync(dirname(script), { recursive: true });
    copyFileSync(tool, script);
    return (...args) => {
      const result = spawnSync(process.execPath, [script, ...args], { env, encoding: 'utf8' });
      assert.equal(result.status, 0, result.stderr);
      return result.stderr;
    };
  }
  const a = city('a'), b = city('b');
  a('pull');
  b('pull');
  const local = join(home, 'a', path);
  writeFileSync(local, 'edited');
  assert.throws(() => a('check'), /Library drift/);
  assert.throws(() => a('pull'), /Unmerged local edits/);
  assert.equal(readFileSync(local, 'utf8'), 'edited');
  a('pull', '--force');
  a('check');
  rmSync(local);
  assert.throws(() => a('check'), /Library drift/);
  a('pull', '--force');
  const extra = join(home, 'a/scripts/shared/extra.js');
  symlinkSync(local, extra);
  assert.throws(() => a('push-local'), /regular library files/);
  rmSync(extra);
  writeFileSync(extra, 'unlisted');
  assert.throws(() => a('check'), /Library drift/);
  writeFileSync(extra, ['Wal', 'nut', 'Creek'].join(''));
  assert.throws(() => a('check'), /Privacy scan/);
  assert.throws(() => a('push-local'), /Privacy scan/);
  assert.equal(git('rev-parse', 'HEAD'), first);
  writeFileSync(extra, 'generic');
  rmSync(local);
  a('push-local');
  a('check');
  assert.equal(readFileSync(join(lib, 'VERSION'), 'utf8'), '2\n');
  assert.notEqual(git('rev-parse', 'HEAD'), first);
  assert.match(b('check'), /newer/);
  assert.throws(() => b('push-local'), /Canonical library changed/);
  b('pull');
  b('check');
  assert.equal(git('remote'), '');
  assert.equal(git('status', '--porcelain'), '');
});
