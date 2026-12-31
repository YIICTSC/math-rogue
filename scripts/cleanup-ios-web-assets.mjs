import { readdir, stat, rm, rename } from 'node:fs/promises';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { isSourceAsset } from './source-asset-exclusions.mjs';

// Apple's app bundle cap applies to uncompressed bytes, not IPA download size.
// Leave 350 MB below 4,000,000,000 for native code, frameworks and future packaging overhead.
export const IOS_WEB_BUDGET = 3_650_000_000;
const mib = n => (n / 1048576).toFixed(1);
async function inventory(root, dir = root) {
  const entries = await readdir(dir, { withFileTypes: true });
  const out = [];
  for (const entry of entries) {
    const absolute = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...await inventory(root, absolute));
    else if (entry.isFile()) out.push({ absolute, relative: path.relative(root, absolute).split(path.sep).join('/'), bytes: (await stat(absolute)).size });
    else throw new Error(`Unexpected nonregular iOS asset: ${absolute}`);
  }
  return out;
}
const sum = entries => entries.reduce((n, f) => n + f.bytes, 0);

// The existing source exclusion list is shared by Android and web distribution.
// Retain everything else: WAV fallback voices, notices, emulators, all artwork,
// data and other modes are not stripped merely because they are large.
export function shouldPruneIOSAsset(relative) {
  return relative.startsWith('web-audio/') || isSourceAsset(relative)
    || /^sprites\/.*-source\.(png|webp)$/i.test(relative);
}

function run(ffmpeg, args, probe = false) {
  return new Promise((resolve, reject) => {
    const child = spawn(ffmpeg, args, { stdio: ['ignore', 'ignore', 'pipe'] });
    let stderr = '';
    child.stderr.on('data', chunk => { stderr += chunk.toString(); });
    child.on('error', reject);
    child.on('close', code => {
      if ((probe && code === 1) || code === 0) resolve(stderr);
      else reject(new Error(`ffmpeg exited ${code}: ${stderr.slice(-1600)}`));
    });
  });
}
async function inspect(ffmpeg, file) {
  const info = await run(ffmpeg, ['-hide_banner', '-i', file], true);
  const d = /Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/.exec(info);
  const a = /Audio:\s*([^,]+),\s*(\d+) Hz,\s*([^,\r\n]+)/.exec(info);
  if (!d || !a || !a[1].startsWith('mp3')) throw new Error(`Unreadable MP3 BGM: ${file}`);
  const seconds = Number(d[1])*3600 + Number(d[2])*60 + Number(d[3]);
  if (!Number.isFinite(seconds) || seconds <= 0) throw new Error(`Invalid audio duration: ${file}`);
  return { seconds, sampleRate: Number(a[2]), channels: a[3].trim() };
}
async function compactOne(ffmpeg, candidate, rate) {
  const {absolute, bytes, audio} = candidate;
  const tmp = absolute + '.ios-compact-' + process.pid + '.mp3';
  try {
    await run(ffmpeg, ['-nostdin','-hide_banner','-v','error','-y','-i',absolute,
      '-map','0:a:0','-map_metadata','-1','-vn','-c:a','libmp3lame','-b:a',`${rate}k`,tmp]);
    const metadata = await inspect(ffmpeg,tmp);
    const compactSize = (await stat(tmp)).size;
    if (Math.abs(metadata.seconds-audio.seconds) > 0.16 || metadata.sampleRate !== audio.sampleRate
        || metadata.channels !== audio.channels) {
      throw new Error(`BGM timing/channel mismatch: ${candidate.relative}`);
    }
    // Verify all encoded frames decode without errors before replacing the copy in dist.
    await run(ffmpeg, ['-nostdin','-v','error','-xerror','-i',tmp,'-map','0:a:0','-f','null','-']);
    if (compactSize >= bytes) return 0;
    await rename(tmp,absolute);
    return bytes-compactSize;
  } finally { await rm(tmp,{force:true}); }
}

export async function optimizeIOSAssets({distDir, budget = IOS_WEB_BUDGET, ffmpeg}) {
  const before = await inventory(distDir);
  let total = sum(before);
  const removable = before.filter(f => shouldPruneIOSAsset(f.relative));
  for (const f of removable) await rm(f.absolute);
  await rm(path.join(distDir,'web-audio'), {recursive:true,force:true});
  let removed = sum(removable);
  total -= removed;
  console.log(`iOS assets before cleanup: ${mib(sum(before))} MiB; source/web-only removed: ${mib(removed)} MiB (${removable.length} files); remaining ${mib(total)} MiB.`);
  let savings=0, encoded=0, rate=0;
  if (total > budget) {
    if (!ffmpeg) throw new Error('ffmpeg is required for iOS-only BGM compaction');
    const candidates = [];
    for (const f of before) {
      // Do not modify voices, SEs, source files, or already efficient tracks.
      if (!/^(bgm|bgm-new)\/.*\.mp3$/i.test(f.relative) ||
          f.bytes < 256*1024 || shouldPruneIOSAsset(f.relative)) continue;
      const audio = await inspect(ffmpeg, f.absolute);
      candidates.push({...f,audio});
    }
    const plan = quality => candidates.map(f => ({
      ...f, predicted: f.bytes - Math.ceil(f.audio.seconds * quality * 125*1.035 + 4096),
    })).filter(f => f.predicted > Math.max(f.bytes*.09,64*1024))
      .sort((a,b)=>b.predicted-a.predicted);
    // Choose the least aggressive rate expected to fit, never transcode the
    // same recording twice or lower it below 128 kbps. Source public files and
    // the sound used on every other platform remain byte-identical.
    let selected;
    for (const q of [192,160,128]) {
      const p=plan(q);
      if (total-sum(p.map(f=>({bytes:f.predicted})))<=budget) {
        rate=q; selected=p;break;
      }
    }
    if (!selected) {
      rate=128;selected=plan(rate);
      console.warn('Even 128 kbps may not fit the budget; safe size gate will stop release if necessary.');
    }
    for (const f of selected) {
      if (total<=budget) break;
      const saved=await compactOne(ffmpeg,f,rate);
      total-=saved;savings+=saved;if(saved)encoded++;
    }
  }
  const after = await inventory(distDir);
  const expected = new Set(before.filter(f=>!shouldPruneIOSAsset(f.relative)).map(f=>f.relative));
  if (after.length !== expected.size || after.some(f=>!expected.delete(f.relative)) || expected.size)
    throw new Error('iOS optimizer lost or unexpectedly created a runtime asset');
  const actual = sum(after);
  if (actual !== total) throw new Error('iOS optimizer byte count mismatch');
  console.log(`iOS-only BGM: ${encoded} files, ${rate || 'original'} kbps, saved ${mib(savings)} MiB. Final uncompressed web assets ${actual} bytes (${mib(actual)} MiB), budget ${budget}.`);
  const largest = after.sort((a,b)=>b.bytes-a.bytes).slice(0,12);
  for (const file of largest) console.log(`  ${mib(file.bytes)} MiB ${file.relative}`);
  if (actual > budget) throw new Error(`iOS web bundle exceeds safe limit by ${actual-budget} bytes. Do not sign or upload.`);
  return { before:sum(before), removed, encoded, rate, savings, actual };
}

// pnpm deliberately disables ffmpeg-static's package postinstall in this repo.
// Prefer a system binary (the workflows install it if absent), then a valid
// optional static binary. Do not silently skip the size guard.
export async function resolveIOSFfmpeg() {
  for (const candidate of [process.env.IOS_TEST_FFMPEG,'ffmpeg',(await import('ffmpeg-static')).default]) {
    if (candidate && spawnSync(candidate,['-version'],{stdio:'ignore'}).status===0) return candidate;
  }
  throw new Error('Install ffmpeg before building the offline iOS bundle.');
}
if (process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url) {
  const root=process.cwd();
  const ffmpeg = await resolveIOSFfmpeg();
  await optimizeIOSAssets({distDir:path.join(root,'dist'),ffmpeg});
  // Eliminate stale copies left by an earlier local Capacitor build.
  await rm(path.join(root,'ios','App','App','public','web-audio'), {recursive:true,force:true});
}
