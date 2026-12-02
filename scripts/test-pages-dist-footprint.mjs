import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdir, mkdtemp, rm, writeFile, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = await mkdtemp(join(tmpdir(), 'pages-footprint-'));
const add = async (path, size) => {
  const where = join(root, 'dist', path);
  await mkdir(dirname(where), { recursive: true });
  await writeFile(where, Buffer.alloc(size, 1));
};
try {
  await Promise.all([
    add('index.html',120), add('sw.js',20), add('assets/app.js',300), add('sprites/live.webp',40),
    add('sprites/high-school/sheets/raw.webp',2048), add('bgm/note.txt',1024), add('bgm/voice.WAV',4096)
  ]);
  const script = fileURLToPath(new URL('./cleanup-dist-assets.mjs', import.meta.url));
  const test = spawnSync(process.execPath, [script], {cwd:root,encoding:'utf8'});
  assert.equal(test.status,0,test.stderr);
  const row = test.stdout.split('\n').find(line => line.startsWith('PAGES_DIST_FOOTPRINT '));
  assert.ok(row,'structured output line');
  const result = JSON.parse(row.slice('PAGES_DIST_FOOTPRINT '.length));
  assert.equal(result.bytes,480);
  assert.equal(result.rootFileBytes,140);
  assert.deepEqual(result.topDirectories,[['assets',300],['sprites',40],['bgm',0]]);
  assert.deepEqual(await readFile(join(root,'dist','assets','app.js')), Buffer.alloc(300,1));
  console.log('PASS exact post-cleanup bytes, sorted groups, unchanged live asset');
} finally { await rm(root,{recursive:true,force:true}); }
