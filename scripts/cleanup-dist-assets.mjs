import { readdir, rm, stat } from 'node:fs/promises';
import path from 'node:path';
import { sourceAssetDirectories, sourceAssetFiles } from './source-asset-exclusions.mjs';

const distDir = path.resolve('dist');

async function removeFilesByExtension(directory, extensions) {
  const entries = await readdir(directory, { withFileTypes: true });

  await Promise.all(entries.map(async (entry) => {
    const target = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      await removeFilesByExtension(target, extensions);
    } else if (extensions.has(path.extname(entry.name).toLowerCase())) {
      await rm(target);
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

// WAV files are local production masters. Every shipped voice has an OGG equivalent.
// Markdown and text files under public are asset-production notes/manifests, not game data.
await removeFilesByExtension(distDir, new Set(['.wav', '.md', '.txt']));


// Report the output of the cleanup, not the (typically compressed) upload archive.
// Keep this reporting-only: no assets are removed by the measurement or size limit.
const distEntries = await readdir(distDir, { withFileTypes: true });
const byDirectory = Object.fromEntries(await Promise.all(
  distEntries.filter(entry => entry.isDirectory()).map(async entry => [
    entry.name, await directorySize(path.join(distDir, entry.name)),
  ])
));
const rootFileBytes = (await Promise.all(distEntries.filter(entry => !entry.isDirectory())
  .map(async entry => (await stat(path.join(distDir, entry.name))).size))).reduce((sum, size) => sum + size, 0);
const sizeAfterCleanup = Object.values(byDirectory).reduce((sum, size) => sum + size, rootFileBytes);
const removedMiB = (sizeBeforeCleanup - sizeAfterCleanup) / 1024 / 1024;
console.log(`Asset cleanup removed ${removedMiB.toFixed(1)} MiB from dist.`);
const topDirectories = Object.entries(byDirectory).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
console.log(`PAGES_DIST_FOOTPRINT ${JSON.stringify({ bytes: sizeAfterCleanup, rootFileBytes, topDirectories })}`);
