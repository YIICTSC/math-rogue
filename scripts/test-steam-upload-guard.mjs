import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dir = mkdtempSync(path.join(tmpdir(), 'steam-release-proof-'));
const exe = Buffer.alloc(128);
exe.write('MZ'); exe.writeUInt32LE(64, 60); exe.writeUInt32LE(0x4550, 64); exe.writeUInt16LE(0x8664, 68);
const payload = Buffer.from('fixture asar placeholder (not a released build)');
const hash = data => createHash('sha256').update(data).digest('hex');
const build = { version: '1.1.0', platform: 'windows', architecture: 'x64', runtimePlatform: 'steam', paidEdition: true, offlineDistributable: false, files: Object.fromEntries([['LearningRogue.exe', exe], ['resources/app.asar', payload]].map(([name, data]) => [name, { bytes: data.length, sha256: hash(data) }])) };
const scripts = path.join(dir, 'release/steam/steampipe');
const guard = fileURLToPath(new URL('./steam-upload-guard.mjs', import.meta.url));
const execute = (mode, vars = {}) => spawnSync(process.execPath, [guard, mode], {
  cwd: dir, encoding: 'utf8', env: { ...process.env, STEAM_SOURCE_SHA: 'a'.repeat(40), STEAM_APP_ID: '', STEAM_WINDOWS_DEPOT_ID: '', ...vars },
});
try {
  mkdirSync(path.join(dir, 'release/steam/win-unpacked/resources'), { recursive: true });
  writeFileSync(path.join(dir, 'package.json'), '{ "version": "1.1.0" }');
  writeFileSync(path.join(dir, 'release/steam/build-manifest.json'), JSON.stringify(build));
  writeFileSync(path.join(dir, 'release/steam/win-unpacked/LearningRogue.exe'), exe);
  writeFileSync(path.join(dir, 'release/steam/win-unpacked/resources/app.asar'), payload);
  assert.equal(execute('preview').status, 0);
  assert.throws(() => readFileSync(path.join(scripts, 'app_build.vdf')), { code: 'ENOENT' });
  assert.notEqual(execute('upload').status, 0);
  assert.notEqual(execute('upload', { STEAM_APP_ID: '42"', STEAM_WINDOWS_DEPOT_ID: '43' }).status, 0);
  assert.notEqual(execute('preview', { STEAM_SOURCE_SHA: 'main' }).status, 0);
  const upload = execute('upload', { STEAM_APP_ID: '42', STEAM_WINDOWS_DEPOT_ID: '43', STEAM_SET_LIVE: 'default' });
  assert.equal(upload.status, 0, upload.stderr);
  const app = readFileSync(path.join(scripts, 'app_build.vdf'), 'utf8');
  const depot = readFileSync(path.join(scripts, 'depot_build.vdf'), 'utf8');
  assert.match(app, /"AppID" "42"/);
  assert.match(app, /"43" "depot_build\.vdf"/);
  assert.doesNotMatch(app + depot, /SetLive|default/i);
  assert.match(depot, /"DepotID" "43"/);
  const asar = path.join(dir, 'release/steam/win-unpacked/resources/app.asar');
  writeFileSync(asar, 'tampered');
  assert.notEqual(execute('preview').status, 0);
  writeFileSync(asar, payload);
  writeFileSync(path.join(dir, 'release/steam/win-unpacked/config.vdf'), 'unexpected private config fixture');
  assert.notEqual(execute('preview').status, 0);
  console.log('Steam package guard: preview-offline, exact IDs and build, no SetLive, tamper, and credential-file rejection PASS.');
} finally {
  rmSync(dir, { recursive: true, force: true });
}
