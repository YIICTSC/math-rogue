// The Web Opus generator derives these paths from a local MP3 of the same name.
// Some tracks may have been replaced after conversion: only audio verified as
// the same complete decoded recording can be removed, never by name alone.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { lstat, readdir, realpath, rm } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { matchesSteamCanonical } from './steam-audio-match.mjs';

const normalized = relative => relative.split(path.sep).join('/');
const hashFile = async file => {
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(file)) hash.update(chunk);
  return hash.digest('hex');
};
const originalFor = relative => {
  assert.ok(!relative.split('/').some(piece => piece === '.' || piece === '..' || /[\\:\x00-\x1f]/.test(piece)), 'Unsafe audio path');
  return /^web-audio\/(?:bgm|bgm-new|sfx)\/(?:[^/]+\/)*[^/]+\.ogg$/.test(relative)
    ? relative.slice('web-audio/'.length, -'.ogg'.length) + '.mp3' : null;
};
async function regular(file) {
  const st = await lstat(file);
  assert.ok(st.isFile() && !st.isSymbolicLink() && st.size > 0, 'Missing or invalid audio: ' + file);
  return st;
}
async function collect(root) {
  const start = path.join(root, 'web-audio');
  const rootStat = await lstat(start);
  assert.ok(rootStat.isDirectory() && !rootStat.isSymbolicLink(), 'web-audio must be a real directory');
  const rows = [];
  async function walk(directory) {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const full = path.join(directory, entry.name);
      assert.ok(!entry.isSymbolicLink(), 'Unexpected symlink: ' + full);
      if (entry.isDirectory()) await walk(full);
      else {
        const relative = normalized(path.relative(root, full));
        originalFor(relative); // validate the path, but keep unfamiliar files
        rows.push({ relative, bytes: (await regular(full)).size });
      }
    }
  }
  await walk(start);
  rows.sort((a,b)=>a.relative<b.relative?-1:a.relative>b.relative?1:0);
  assert.ok(rows.length > 0, 'The Steam size audit expected the web-only audio corpus');
  return rows;
}

export async function planSteamWebAudio(publicRoot, ffmpeg) {
  const rows = await collect(publicRoot), files=[], retained=[];
  for (const {relative, bytes} of rows) {
    const alternate = path.join(publicRoot, relative);
    const alternateSha256 = await hashFile(alternate);
    const canonical = originalFor(relative);
    let originalProof = {}, reason = 'unknown-web-audio';
    if (canonical) {
      const original = path.join(publicRoot, canonical);
      let size;
      try { size=(await regular(original)).size; }
      catch { reason='missing-or-invalid-canonical'; }
      if(size) {
        originalProof = {canonical,canonicalBytes:size,canonicalSha256:await hashFile(original)};
        try {
          // Keep stereo channels separate for music; Web SFX copies are mono.
          const channels = canonical.startsWith('sfx/') ? 1 : 2;
          if (await matchesSteamCanonical(ffmpeg,alternate,original,channels)) {
            files.push({removed:relative,removedBytes:bytes,removedSha256:alternateSha256,...originalProof,pcmChannels:channels});
            continue;
          }
          reason='different-or-unverified-audio';
        } catch { reason='comparison-decode-failed'; }
      }
    }
    retained.push({retained:relative,retainedBytes:bytes,retainedSha256:alternateSha256,reason,...originalProof});
  }
  const removedBytes = files.reduce((total,f)=>total+f.removedBytes,0);
  const retainedBytes = retained.reduce((total,f)=>total+f.retainedBytes,0);
  console.log(`Steam Web audio comparison: ${files.length}/${rows.length} proven duplicate recordings (${removedBytes} bytes); ${retained.length} distinct/unverified copies remain (${retainedBytes} bytes).`);
  for (const row of retained) console.log(`Retaining ${row.retained}: ${row.reason}`);
  return { schemaVersion:2, mode:'verified-matching-web-opus',candidateCount:rows.length,
    removedCount:files.length, removedBytes,retainedCount:retained.length,retainedBytes,files,retained };
}

function validateReport(rows,report) {
  assert.ok(report?.schemaVersion===2 && report.mode==='verified-matching-web-opus'
    && Array.isArray(report.files) && Array.isArray(report.retained),'Missing Steam audio size proof');
  assert.equal(report.candidateCount,rows.length);
  assert.equal(report.removedCount,report.files.length);
  assert.equal(report.retainedCount,report.retained.length);
  assert.equal(report.removedBytes,report.files.reduce((sum,row)=>sum+row.removedBytes,0));
  assert.equal(report.retainedBytes,report.retained.reduce((sum,row)=>sum+row.retainedBytes,0));
  const expected=Object.fromEntries(rows.map(row=>[row.relative,row.bytes]));
  const reported=[...report.files.map(row=>[row.removed,row.removedBytes]),...report.retained.map(row=>[row.retained,row.retainedBytes])];
  assert.equal(reported.length,rows.length);
  assert.equal(new Set(reported.map(([name])=>name)).size,rows.length);
  assert.deepEqual(Object.fromEntries(reported),expected);
  for (const row of report.files) {
    assert.ok(originalFor(row.removed));
    assert.equal(row.canonical,originalFor(row.removed));
    assert.equal(row.pcmChannels,row.canonical.startsWith('sfx/')?1:2);
  }
  for(const row of report.retained) if(row.canonical) assert.equal(row.canonical,originalFor(row.retained));
}
async function verifyOriginal(publicRoot,distRoot,proof) {
  if(!proof.canonical) return;
  const srcOriginal=path.join(publicRoot,proof.canonical);
  const dstOriginal=path.join(distRoot,proof.canonical);
  const [src,dst]=await Promise.all([regular(srcOriginal),regular(dstOriginal)]);
  assert.equal(src.size,proof.canonicalBytes);
  assert.equal(dst.size,proof.canonicalBytes,'Local original audio size changed');
  const [originalHash,copiedHash]=await Promise.all([hashFile(srcOriginal),hashFile(dstOriginal)]);
  assert.equal(originalHash,proof.canonicalSha256,'Source changed after comparison');
  assert.equal(copiedHash,proof.canonicalSha256,'Local original audio bytes changed: '+proof.canonical);
}
export async function pruneSteamWebAudio({publicRoot,distRoot,report}) {
  publicRoot=await realpath(publicRoot);
  distRoot=await realpath(distRoot);
  const separate=p=>p.startsWith('..'+path.sep)||path.isAbsolute(p)||p==='..';
  assert.ok(separate(path.relative(publicRoot,distRoot))&&separate(path.relative(distRoot,publicRoot)),
    'Do not modify original or nested source assets');
  const publicRows=await collect(publicRoot),distRows=await collect(distRoot);
  assert.deepEqual(distRows,publicRows,'Copied web-only audio is incomplete or changed');
  validateReport(publicRows,report);
  // Validate every source and copy before deleting any. The plan was also used
  // during Vite compilation, so a stale or changed plan must stop the build.
  for(const row of [...report.files,...report.retained]) {
    const relative=row.removed??row.retained;
    const expectedHash=row.removedSha256??row.retainedSha256;
    assert.equal(await hashFile(path.join(publicRoot,relative)),expectedHash,'Source alternate changed: '+relative);
    assert.equal(await hashFile(path.join(distRoot,relative)),expectedHash,'Web-only copy changed: '+relative);
    await verifyOriginal(publicRoot,distRoot,row);
  }
  for(const row of report.files) await rm(path.join(distRoot,row.removed));
  // If nothing remains, drop the directory; else don't touch retained rows.
  if(report.retainedCount===0) await rm(path.join(distRoot,'web-audio'),{recursive:true});
  console.log(`Steam-only audio deduplication removed ${report.removedCount} proven copies, ${report.removedBytes} bytes (${(report.removedBytes/2**20).toFixed(2)} MiB), all other audio unchanged.`);
  return report;
}

function asarApi() {
  const require=createRequire(import.meta.url);
  const fromBuilder=createRequire(require.resolve('electron-builder/package.json'));
  const fromAppBuilder=createRequire(fromBuilder.resolve('app-builder-lib/package.json'));
  return fromAppBuilder('@electron/asar');
}

export async function verifySteamWebAudio({archive,publicRoot,report}) {
  const rows=await collect(publicRoot);
  validateReport(rows,report);
  const {extractFile,listPackage}=asarApi();
  const archivePaths=new Set(listPackage(archive).map(name=>name.replaceAll('\\','/').replace(/^\/+/,'')));
  const checkPackaged=async(relative,bytes,hash)=>{
    const source=path.join(publicRoot,relative);
    assert.equal((await regular(source)).size,bytes);
    assert.equal(await hashFile(source),hash,'Source changed after audio cleanup');
    const name='dist/'+relative;
    assert.ok(archivePaths.has(name),'Missing packed audio: '+relative);
    const packaged=extractFile(archive,path.join('dist',relative));
    assert.equal(packaged.length,bytes);
    assert.equal(createHash('sha256').update(packaged).digest('hex'),hash,'Packed audio bytes differ: '+relative);
  };
  for(const row of report.files) {
    assert.ok(!archivePaths.has('dist/'+row.removed),'Steam ASAR contains a proven duplicate: '+row.removed);
    assert.equal(await hashFile(path.join(publicRoot,row.removed)),row.removedSha256,'Source alternate changed');
    await checkPackaged(row.canonical,row.canonicalBytes,row.canonicalSha256);
  }
  for(const row of report.retained){
    await checkPackaged(row.retained,row.retainedBytes,row.retainedSha256);
    if(row.canonical) await checkPackaged(row.canonical,row.canonicalBytes,row.canonicalSha256);
  }
  console.log(`Verified Steam ASAR: ${report.removedCount} canonical recordings and ${report.retainedCount} distinct/unverified Web alternates retained with exact source bytes; ${report.removedBytes} duplicate bytes excluded.`);
  return report;
}
