import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { lstat, readFile, readdir, writeFile, mkdir, open } from 'node:fs/promises';
import path from 'node:path';

const root = path.resolve('release/steam');
const depot = path.join(root, 'win-unpacked');
const commit = String(process.env.STEAM_SOURCE_SHA ?? '');
if (!/^[a-f0-9]{40}$/.test(commit)) throw new Error('A full, verified commit SHA is required.');
const mode = process.argv[2];
if (!['preview', 'upload'].includes(mode)) throw new Error('Expected preview or upload.');
const numeric = name => {
  const value = process.env[name] ?? '';
  if (!/^[1-9][0-9]{0,10}$/.test(value)) throw new Error(name + ' must be the ID verified in Steamworks.');
  return value;
};
const hash = async file => {
  const h = createHash('sha256');
  for await (const chunk of createReadStream(file)) h.update(chunk);
  return h.digest('hex');
};
const expected = JSON.parse(await readFile(path.join(root, 'build-manifest.json'), 'utf8'));
if (expected.platform !== 'windows' || expected.architecture !== 'x64' || expected.runtimePlatform !== 'steam' || expected.paidEdition !== true || expected.offlineDistributable !== false) throw new Error('Not a paid Windows x64 Steam build.');
const pkg = JSON.parse(await readFile('package.json', 'utf8'));
if (expected.version !== pkg.version || !/^[0-9]+(?:\.[0-9]+){2}(?:[-+][a-zA-Z0-9.-]+)?$/.test(pkg.version)) throw new Error('Build metadata version mismatch.');
const records = [];
async function scan(folder, prefix = '') {
  for (const name of (await readdir(folder)).sort()) {
    const rel = prefix + name;
    const full = path.join(folder, name);
    const st = await lstat(full);
    if (st.isSymbolicLink() || /[\\":\x00-\x1f]|(?:^|\/)\.|(?:^|\/)(?:config\.vdf|loginusers\.vdf|ssfn[^/]*|steam_appid\.txt)$/i.test(rel)) throw new Error('Unexpected content entry.');
    if (st.isDirectory()) await scan(full, rel + '/');
    else if (st.isFile() && st.size > 0) records.push({ path: rel, bytes: st.size, sha256: await hash(full) });
    else throw new Error('Unsupported or empty depot entry.');
  }
}
if (!(await lstat(depot)).isDirectory()) throw new Error('The depot root must be a real directory.');
await scan(depot);
for (const name of ['LearningRogue.exe', 'resources/app.asar']) {
  const record = records.find(r => r.path === name);
  if (!record || record.bytes !== expected.files?.[name]?.bytes || record.sha256 !== expected.files?.[name]?.sha256) throw new Error('Packaged file hash mismatch: ' + name);
}
const file = await open(path.join(depot, 'LearningRogue.exe'), 'r');
try {
  const dos = Buffer.alloc(64);
  if ((await file.read(dos, 0, 64, 0)).bytesRead !== 64 || dos.toString('ascii', 0, 2) !== 'MZ') throw new Error('Missing Windows PE executable.');
  const pe = Buffer.alloc(6);
  if ((await file.read(pe, 0, 6, dos.readUInt32LE(60))).bytesRead !== 6 || pe.readUInt32LE(0) !== 0x4550 || pe.readUInt16LE(4) !== 0x8664) throw new Error('Not a Windows x64 executable.');
} finally { await file.close(); }
if (mode === 'preview') {
  console.log('Verified Windows Steam depot: ' + records.length + ' files. No login or upload.');
} else {
  // IDs come from a protected environment, not workflow_dispatch inputs.
  const app = numeric('STEAM_APP_ID');
  const id = numeric('STEAM_WINDOWS_DEPOT_ID');
  const scriptRoot = path.join(root, 'steampipe');
  const output = path.join(scriptRoot, 'output');
  await mkdir(output, { recursive: true });
  const slash = value => {
    if (/["\x00-\x1f]/.test(value)) throw new Error('Unsafe VDF path.');
    return value.replaceAll('\\', '/');
  };
  // No SetLive key, and no branch parameter. Only upload to the verified Windows depot.
  await writeFile(path.join(scriptRoot, 'app_build.vdf'), [
    '"AppBuild"', '{', '  "AppID" "' + app + '"',
    '  "Desc" "Learning Rogue ' + pkg.version + ' ' + commit + '"', '  "Preview" "0"',
    '  "BuildOutput" "' + slash(output) + '"', '  "ContentRoot" "' + slash(depot) + '"',
    '  "Depots"', '  {', '    "' + id + '" "depot_build.vdf"', '  }', '}', ''
  ].join('\n'));
  await writeFile(path.join(scriptRoot, 'depot_build.vdf'), [
    '"DepotBuild"', '{', '  "DepotID" "' + id + '"', '  "FileMapping"', '  {',
    '    "LocalPath" "*"', '    "DepotPath" "."', '    "Recursive" "1"', '  }', '}', ''
  ].join('\n'));
  console.log('SteamPipe upload config prepared for verified AppID/Windows depot. Live branches unchanged.');
}
await writeFile(path.join(root, 'steampipe-receipt.json'), JSON.stringify({ version: pkg.version, commit, mode, files: records }, null, 2) + '\n');
