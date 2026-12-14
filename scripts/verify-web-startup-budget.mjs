import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import path from 'node:path';

const root = path.resolve(process.argv[2] || 'dist');
const manifest = JSON.parse(await readFile(path.join(root, '.vite/manifest.json'), 'utf8'));
const entry = Object.keys(manifest).find(key => manifest[key].isEntry && key.endsWith('index.html'));
assert(entry, 'production entry must be present');
function dependencies(key, visited = new Set()) {
  if (visited.has(key)) return visited;
  visited.add(key);
  for (const dependency of manifest[key].imports || []) dependencies(dependency, visited);
  return visited;
}
async function size(keys) {
  let rawBytes = 0, gzipBytes = 0;
  for (const key of keys) {
    const bytes = await readFile(path.join(root, manifest[key].file));
    rawBytes += bytes.length; gzipBytes += gzipSync(bytes).length;
  }
  return { files: keys.size, rawBytes, gzipBytes };
}
const boot = dependencies(entry);
const appKey = Object.keys(manifest).find(key => manifest[key].name === 'App' && manifest[key].isDynamicEntry);
assert(appKey, 'game must load separately from the startup shell');
const title = dependencies(appKey, new Set(boot));
for (const key of title) assert(!/subjectData|GeneralChallengeScreen|KanjiChallengeScreen|EnglishChallengeScreen|MiniGameRouter|DebugMenuScreen|quiz-show-core/.test(key), `not needed on title: ${key}`);
const result = { shell: await size(boot), title: await size(title) };
assert(result.shell.gzipBytes < 300_000, 'startup shell must stay under 300 KB gzip');
assert(result.title.gzipBytes < 4_800_000, 'title JS must be at least 20% below the previous ~6 MB gzip entry');
console.log(JSON.stringify(result, null, 2));
console.log('PASS: lightweight boot shell and title do not eagerly download question banks or mini-games.');

const html = await readFile(path.join(root, 'index.html'), 'utf8');
const bootConfig = JSON.parse(html.match(/<script type="application\/json" id="startup-config">([\s\S]*?)<\/script>/)[1]);
const planned = new Map(bootConfig.resources.map(item => [item.url.replace(/^\.\//, ''), item]));
for (const key of title) {
  for (const file of [manifest[key].file, ...(manifest[key].css || [])]) {
    assert(planned.has(file), `progress plan must cover startup dependency: ${file}`);
    assert.equal(planned.get(file).bytes, (await readFile(path.join(root, file))).length);
  }
}
assert.equal(bootConfig.entry, `./${manifest[entry].file}`);
assert(!/<script[^>]*type="module"[^>]*src=/.test(html), 'module evaluation waits for complete startup downloads');
assert(!/startup-retry|location.reload\(/.test(html), 'startup never prompts or reloads the document');
console.log('PASS: startup plan covers actual JS/CSS byte sizes and waits for complete downloads.');

if (Array.isArray(bootConfig.entryResources)) {
  const pocket = await readFile(path.join(root, 'gakuro-pocket.html'), 'utf8');
  assert.match(pocket, /<title>GAKURO POCKET<\/title>/);
  assert.match(pocket, /name="apple-mobile-web-app-title" content="GAKURO POCKET"/);
  assert.match(pocket, /id="shortcut-manifest"[^>]*href="\.\/manifest-arduboy\.webmanifest"/);
  assert.match(pocket, /id="shortcut-touch-icon"[^>]*href="\.\/shortcut-icons\/arduboy-180\.png"/);
  const pm = JSON.parse(await readFile(path.join(root, 'manifest-arduboy.webmanifest'), 'utf8'));
  assert.equal(pm.start_url, './gakuro-pocket.html');
  assert.equal(pm.id, './gakuro-pocket.html');
  console.log('PASS: iOS Pocket static install document and query-free manifest launch.');
}
