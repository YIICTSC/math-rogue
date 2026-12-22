import { rm, writeFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { build } from 'vite';

process.env.VITE_APP_PLATFORM = 'steam';
process.env.VITE_PAID_EDITION = 'true';
delete process.env.VITE_OFFLINE_DISTRIBUTABLE;
// Desktop ASAR holds the assets locally; never inherit a browser CDN setting.
process.env.VITE_LARGE_ASSET_BASE_URL = '';

const runScript = file => new Promise((resolve, reject) => {
  const child = spawn(process.execPath, [file], { stdio: 'inherit' });
  child.on('error', reject);
  child.on('close', code => {
    if (code === 0) resolve();
    else reject(new Error(`${file} exited with code ${code}`));
  });
});

// dist:steam:win calls this script directly, without prebuild:steam.
// Rebuild using this checkout's real filename byte sequences, not another OS's manifest.
await runScript('scripts/generate-card-illustration-manifest.mjs');

const distDir = path.resolve('dist');
await rm(distDir, { recursive: true, force: true });
await build();
await writeFile(path.join(distDir, 'steam-build.json'), `${JSON.stringify({
  platform: 'steam',
  paidEdition: true,
  offlineDistributable: false,
  generatedAt: new Date().toISOString(),
}, null, 2)}\n`);

await runScript('scripts/cleanup-dist-assets.mjs');
