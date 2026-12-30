import { readdir, readFile, rm, stat } from 'node:fs/promises';
import path from 'node:path';
import { sourceAssetDirectories, sourceAssetFiles } from './source-asset-exclusions.mjs';

import { pocketNoticePaths } from './pocket-dist-notices.mjs';
const releaseNoticePaths = new Set([...pocketNoticePaths, 'kotoba-chibi/NOTICE.txt']);

const distDir = path.resolve('dist');

// The billiards mixer loads a single sample bank through new URL(..., import.meta.url).
// Keep exactly the emitted runtime file, not arbitrary WAVs or same-name source masters.
const billiardsSource = 'src/mini-games/gakuro-craft/billiards.wav';
const manifest = JSON.parse(await readFile(path.join(distDir, '.vite/manifest.json'), 'utf8'));
const billiardsAsset = manifest[billiardsSource]?.file;
if (typeof billiardsAsset !== 'string'
  || !/^assets\/billiards-[A-Za-z0-9_-]+\.wav$/.test(billiardsAsset)
  || !Object.values(manifest).some(entry => entry.assets?.includes(billiardsAsset))) {
  throw new Error('Missing billiards runtime sample reference in the Vite manifest.');
}
const releaseRuntimeAssetPaths = new Set([billiardsAsset]);

async function removeFilesByExtension(directory, extensions) {
  const entries = await readdir(directory, { withFileTypes: true });

  await Promise.all(entries.map(async (entry) => {
    const target = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      await removeFilesByExtension(target, extensions);
    } else {
      const relativePath = path.relative(distDir, target).split(path.sep).join('/');
      if (extensions.has(path.extname(entry.name).toLowerCase())
        && !releaseNoticePaths.has(relativePath)
        && !releaseRuntimeAssetPaths.has(relativePath)) {
        await rm(target);
      }
    }
  }));
}

async function directorySize(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const sizes = await Promise.all(entries.map(async (entry) => {
    const target = path.join(directory, entry.name);
    return entry.isDirectory() ? directorySize(target) : (await stat(target)).size;
  }));
  return sizes.reduce((total, size) => total + size, 0);
}

const sizeBeforeCleanup = await directorySize(distDir);

await Promise.all([
  ...sourceAssetDirectories.map(relativePath =>
    rm(path.join(distDir, relativePath), { recursive: true, force: true })
  ),
  ...sourceAssetFiles.map(relativePath =>
    rm(path.join(distDir, relativePath), { force: true })
  ),
]);

// Voice WAVs are local production masters with OGG equivalents. The manifest-listed
// billiards sample bank is a direct runtime dependency and is the sole WAV exception.
// Drop non-release Markdown/text while preserving the explicit third-party notice paths.
await removeFilesByExtension(distDir, new Set(['.wav', '.md', '.txt']));

// Pages, Steam and offline builds all call this cleanup. Fail before packaging if
// the exact runtime sample is missing or changed; a successful build must be playable.
const sourceSample = await readFile(billiardsSource);
const runtimeSample = await readFile(path.join(distDir, billiardsAsset));
if (!runtimeSample.equals(sourceSample)) {
  throw new Error(`Billiards runtime sample differs from its source: ${billiardsAsset}`);
}
console.log(`Verified retained billiards runtime sample: ${billiardsAsset} (${runtimeSample.length} bytes).`);

const sizeAfterCleanup = await directorySize(distDir);
const removedMiB = (sizeBeforeCleanup - sizeAfterCleanup) / 1024 / 1024;
console.log(`Asset cleanup removed ${removedMiB.toFixed(1)} MiB from dist.`);
