import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

const require = createRequire(import.meta.url);
const fromBuilder = createRequire(require.resolve('electron-builder/package.json'));
const fromAppBuilder = createRequire(fromBuilder.resolve('app-builder-lib/package.json'));
const { extractFile, listPackage } = fromAppBuilder('@electron/asar');

const directory = 'card-illustrations';
const illustrationFilter = /\.(?:webp|png|jpe?g|svg)$/i;

export const verifySteamCardAssets = async archive => {
  const sourceNames = (await readdir(path.join('public', directory))).filter(x => illustrationFilter.test(x));
  const sourceFiles = new Set(sourceNames);
  const manifestSource = await readFile('src/data/cardIllustrationManifest.ts', 'utf8');
  const manifest = new Map([...manifestSource.matchAll(/^\s*("(?:[^"\\]|\\.)*"):\s*("(?:[^"\\]|\\.)*"),$/gm)]
    .map(([, key, file]) => [JSON.parse(key), JSON.parse(file)]));
  assert.ok(sourceFiles.size >= 700 && manifest.size >= sourceFiles.size - 15,
    'Steam card-art catalog incomplete');

  // These real cards exercise composed Japanese kana, including three whose
  // old macOS-generated names no longer matched a clean Windows checkout.
  const samples = [
    'えんぴつ攻撃', 'ノートで防御', 'ランドセルタックル',
    '防具ごと体当たり', 'unknown-card',
  ];
  const sampleFiles = samples.map(name => {
    const file = manifest.get(name);
    assert.ok(file, 'Missing required card art: ' + name);
    return file;
  });
  assert.equal(new Set(sampleFiles).size, samples.length, 'Distinct cards must not share unknown art');

  const archivePaths = new Set(listPackage(archive).map(name => name.replaceAll('\\', '/').replace(/^\/+/, '')));
  const seen = new Set();
  for (const [alias, file] of manifest) {
    assert.ok(sourceFiles.has(file), 'Generated card-art path does not match the source disk name: ' + alias + ' -> ' + file);
    if (seen.has(file)) continue;
    seen.add(file);
    assert.ok(archivePaths.has('dist/' + directory + '/' + file), 'Missing exact packaged card-art path: ' + file);
    const expected = await readFile(path.join('public', directory, file));
    const content = extractFile(archive, path.join('dist', directory, file));
    assert.ok(content.length > 0 && Buffer.compare(content, expected) === 0,
      'Packaged card-art bytes differ: ' + file);
  }
  assert.ok(seen.size >= sourceFiles.size - 15, 'Steam card-art manifest covers too few source images');
  return { manifestFileCount: seen.size, aliasCount: manifest.size, sampleFiles };
};
