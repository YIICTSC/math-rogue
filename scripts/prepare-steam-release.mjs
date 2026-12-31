// Only used explicitly by Steam release/preflight in an isolated CI checkout.
// It never changes the repository's shared version or a store's version number.
import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export function validatedSteamVersion(version) {
  assert.ok(typeof version === 'string' && /^(?:0|[1-9]\d{0,4})\.(?:0|[1-9]\d{0,4})\.(?:0|[1-9]\d{0,4})$/.test(version)
    && version.split('.').every(component => Number(component) <= 65535),
  'Version must use major.minor.patch (Windows components 0–65535, no leading zeros)');
  return version;
}
export async function prepareSteamRelease(packageFile, version) {
  version = validatedSteamVersion(version);
  const packageJson = JSON.parse(await readFile(packageFile, 'utf8'));
  assert.equal(packageJson.name, 'learning-rogue', 'Unexpected Steam package');
  assert.equal(packageJson.main, 'electron/main.cjs', 'Unexpected Steam main entry');
  const previous = packageJson.version;
  packageJson.version = version;
  await writeFile(packageFile, JSON.stringify(packageJson, null, 2) + '\n');
  return { previous, version };
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = await prepareSteamRelease(path.resolve('package.json'), process.argv[2]);
  console.log(`Steam release metadata: ${result.previous} -> ${result.version} (local checkout only).`);
}
