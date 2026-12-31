import { readdir, stat, rm, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import sharp from 'sharp';
import { isSourceAsset } from './source-asset-exclusions.mjs';

// Apple's app bundle cap applies to uncompressed bytes, not IPA download size.
// Leave 300 MB below Apple’s 4,000,000,000-byte cap for native code and frameworks; the archived and exported app is independently gated at 3.9 GB.
export const IOS_WEB_BUDGET = 3_700_000_000;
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
// The MP3 container's estimated duration can be inaccurate for VBR or missing
// Xing headers. Compare decoded samples instead, with a small encoder-padding
// tolerance. Reject errors, changed channels or sample rate, and truncated files.
async function decodedBytes(ffmpeg,file) {
  return new Promise((resolve,reject)=>{
    const child=spawn(ffmpeg,['-nostdin','-v','error','-xerror','-i',file,'-map','0:a:0','-f','s16le','-'],{stdio:['ignore','pipe','pipe']});
    let bytes=0,err='';
    child.stdout.on('data',chunk=>{bytes+=chunk.length;});
    child.stderr.on('data',chunk=>{err+=chunk.toString();});
    child.on('error',reject);
    child.on('close',code=>code===0 && bytes>0 ? resolve(bytes) : reject(new Error('PCM decode failed: '+err.slice(-400))));
  });
}
async function compactOne(ffmpeg, candidate, rate) {
  const {absolute, bytes, audio} = candidate;
  const tmp = absolute + '.ios-compact-' + process.pid + '.mp3';
  try {
    await run(ffmpeg, ['-nostdin','-hide_banner','-v','error','-y','-i',absolute,
      '-map','0:a:0','-map_metadata','-1','-vn','-c:a','libmp3lame','-b:a',`${rate}k`,tmp]);
    const metadata = await inspect(ffmpeg,tmp);
    const compactSize = (await stat(tmp)).size;
    if (metadata.sampleRate !== audio.sampleRate || metadata.channels !== audio.channels) {
      throw new Error(`BGM timing/channel mismatch: ${candidate.relative}`);
    }
    // Verify all encoded frames decode without errors before replacing the copy in dist.
    const [originalPCM,compactPCM]=await Promise.all([decodedBytes(ffmpeg,absolute),decodedBytes(ffmpeg,tmp)]);
    const tolerance=audio.sampleRate*2*(audio.channels==='mono'?1:2)*0.16;
    if (Math.abs(originalPCM-compactPCM)>tolerance) throw new Error(`BGM decoded length mismatch: ${candidate.relative} (${originalPCM}/${compactPCM})`);
    if (compactSize >= bytes) return 0;
    await rename(tmp,absolute);
    return bytes-compactSize;
  } finally { await rm(tmp,{force:true}); }
}

// Only large illustrated backgrounds, event illustrations, and full-size
// portrait artwork. Do not touch atlases, pixel-art sprites, masks, UI, fonts,
// animated images or asset types used in native/gameplay geometry.
export function isIOSIllustration(relative) {
  return /^(sprites\/(backgrounds\/learning-rogue|endings|endless-endings|high-school\/(vacation-enemies|vacation-humanoid-enemies|vacation-bosses|events)|magic\/(vacation-enemies|vacation-humanoid-enemies|vacation-bosses|events)|lantern-war\/cutins)|event-illustrations)\/[^/].*\.webp$/i.test(relative)
    && !/(?:atlas|sheet|sprite|mask|pixel|tile|preview)/i.test(relative.replace(/^sprites\//, ''));
}
async function compactIllustration(file) {
  const options={failOn:'error',limitInputPixels:30_000_000};
  const meta=await sharp(file.absolute,options).metadata();
  if (meta.pages>1 || !meta.width || !meta.height || meta.width<768 || meta.height<768 ||
      file.bytes / (meta.width*meta.height)<0.30 || meta.icc || meta.orientation) return 0;
  // Keep the dimensions and exact alpha; constrain changes in visible RGB.
  const buf=await sharp(file.absolute,options).webp({quality:90,alphaQuality:100,effort:4,smartSubsample:true}).toBuffer();
  if (buf.length>=file.bytes*.85) return 0;
  const a=await sharp(file.absolute,options).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  const b=await sharp(buf,options).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  if (a.info.width!==b.info.width || a.info.height!==b.info.height || a.info.channels!==4 || b.info.channels!==4 || a.data.length!==b.data.length) return 0;
  let sq=0,n=0;
  for(let i=0;i<a.data.length;i+=4) {
    if (a.data[i+3]!==b.data[i+3]) return 0;
    if(a.data[i+3]===0)continue;
    for(let c=0;c<3;c++) {const delta=(a.data[i+c]-b.data[i+c])*a.data[i+3]/255;sq+=delta*delta;n++;}
  }
  if(!n || (sq>0 && 10*Math.log10(255**2*n/sq)<35))return 0;
  const tmp=file.absolute+'.ios-compact-'+process.pid+'.webp';
  try{await writeFile(tmp,buf);await rename(tmp,file.absolute);}finally{await rm(tmp,{force:true});}
  return file.bytes-buf.length;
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
  let savings=0, encoded=0, rate=0, imageSavings=0, images=0;
  if(total>budget) {
    // Start with high-density illustrated assets. Most are near-lossless
    // export originals; this leaves music at its original rate where possible.
    const candidates=before.filter(f=>!shouldPruneIOSAsset(f.relative)&&isIOSIllustration(f.relative)&&f.bytes>=400_000)
      .sort((a,b)=>b.bytes-a.bytes);
    for(const f of candidates) {
      if(total<=budget)break;
      const saved=await compactIllustration(f);
      total-=saved;imageSavings+=saved;images+=saved?1:0;
    }
    console.log(`iOS-only large illustrations: ${images} files, saved ${mib(imageSavings)} MiB; remaining ${mib(total)} MiB.`);
  }
  if (total > budget) {
    if (!ffmpeg) throw new Error('ffmpeg is required for iOS-only BGM compaction');
    const candidates = [];
    for (const f of before) {
      // Do not modify voices, SEs, source files, or already efficient tracks.
      if (!/^(bgm|bgm-new)\/.*\.mp3$/i.test(f.relative) ||
          f.bytes < 256*1024 || shouldPruneIOSAsset(f.relative)) continue;
      try { const audio = await inspect(ffmpeg, f.absolute); candidates.push({...f,audio}); }
      catch(error) { console.warn(`Original BGM retained: ${f.relative}: ${error.message}`); }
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
      let saved;
      try { saved=await compactOne(ffmpeg,f,rate); }
      catch(error) { console.warn(`Original BGM retained: ${f.relative}: ${error.message}`); continue; }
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
  return { before:sum(before), removed, encoded, rate, savings, imageSavings, images, actual };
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
