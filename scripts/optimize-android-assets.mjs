import { stat, rm, rename, writeFile } from 'node:fs/promises';
import { spawn, spawnSync } from 'node:child_process';
import sharp from 'sharp';

// Google Play limits the compressed cumulative install-time download to 4 GB.
// Our conservative *uncompressed* web budget leaves at least 250 MB for native
// code, signing and split overhead. The signed bundle also has an independent gate.
export const ANDROID_WEB_BUDGET = 3_750_000_000;
const mib = bytes => (bytes / 1048576).toFixed(1);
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
  const tmp = absolute + '.android-compact-' + process.pid + '.mp3';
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
export function isAndroidIllustration(relative) {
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
  const tmp=file.absolute+'.android-compact-'+process.pid+'.webp';
  try{await writeFile(tmp,buf);await rename(tmp,file.absolute);}finally{await rm(tmp,{force:true});}
  return file.bytes-buf.length;
}

// Compare the complete decoded timelines of a generated Web Opus alternate and
// its canonical MP3. Downsample both to mono for cross-codec comparison. A
// mismatched, corrupt, differently arranged or orphan alternate is kept.
async function comparisonPCM(ffmpeg, absolute) {
  return new Promise((resolve,reject)=>{
    const child=spawn(ffmpeg,['-nostdin','-v','error','-xerror','-i',absolute,'-map','0:a:0','-ac','1','-ar','4000','-f','s16le','-'],{stdio:['ignore','pipe','pipe']});
    const chunks=[];let bytes=0,err='',tooLarge=false;
    child.stdout.on('data',chunk=>{
      bytes+=chunk.length;
      if(bytes>32_000_000){tooLarge=true;child.kill();return;}
      chunks.push(chunk);
    });
    child.stderr.on('data',chunk=>{err+=chunk.toString();});
    child.on('error',reject);
    child.on('close',code=>code===0 && bytes>0 && !tooLarge && bytes%2===0
      ? resolve(Buffer.concat(chunks,bytes))
      : reject(new Error('Audio comparison decode failed: '+err.slice(-300))));
  });
}
function correlate(a,b,lag,start,end,maxSamples) {
  let xx=0,yy=0,xy=0;
  const first=Math.max(start,0,-lag),last=Math.min(end,a.length/2,b.length/2-lag);
  const step=Math.max(1,Math.floor((last-first)/maxSamples));
  for(let i=first;i<last;i+=step) {
    const x=a.readInt16LE(i*2),y=b.readInt16LE((i+lag)*2);
    xx+=x*x;yy+=y*y;xy+=x*y;
  }
  if(xx===0&&yy===0)return 1;
  return xx>0&&yy>0 ? xy/Math.sqrt(xx*yy) : 0;
}
export function sameDecodedAudio(a,b) {
  const n=Math.min(a.length,b.length)/2;
  if(!n || Math.abs(a.length-b.length)>2000) return false; // <=250ms decoder padding
  let best=-1,lag=0;
  // Encoder delays differ between MP3 and Opus. Correlate sparse samples, then
  // re-check the whole track in eight blocks at the best alignment.
  for(let i=-480;i<=480;i+=4){
    const score=correlate(a,b,i,0,n,1536);
    if(score>best){best=score;lag=i;}
  }
  const approximate=lag;
  for(let i=approximate-3;i<=approximate+3;i++){
    const score=correlate(a,b,i,0,n,3072);
    if(score>best){best=score;lag=i;}
  }
  if(correlate(a,b,lag,0,n,24000)<.97)return false;
  for(let i=0;i<8;i++){
    if(correlate(a,b,lag,Math.floor(n*i/8),Math.floor(n*(i+1)/8),3000)<.90)return false;
  }
  return true;
}
export async function matchesCanonical(ffmpeg,alternate,canonical) {
  const [a,b]=await Promise.all([comparisonPCM(ffmpeg,alternate),comparisonPCM(ffmpeg,canonical)]);
  return sameDecodedAudio(a,b);
}

// Only operate on staging copies already assigned to the Android install-time
// packs, not public/ or any other target. Every remaining relative path stays
// the same; only proven Web alternate duplicates can be removed.
export async function optimizeAndroidAssets({installedPaths, baseBytes, budget=ANDROID_WEB_BUDGET, ffmpeg}) {
  const before=[...installedPaths.values()];
  let total=baseBytes+before.reduce((n,f)=>n+f.bytes,0);
  const start=total;
  const omittedWebAudio=[], changes=[];
  let duplicateSavings=0,imageSavings=0,audioSavings=0;
  // Prefer lossless removal of a redundant *encoding* over re-encoding music.
  const alternatives=before.filter(f=>/^web-audio\/(?:bgm|bgm-new|sfx)\/.+\.ogg$/i.test(f.relative))
    .sort((a,b)=>b.bytes-a.bytes || a.relative.localeCompare(b.relative,'en'));
  for(const f of alternatives) {
    const canonical=f.relative.replace(/^web-audio\//,'').replace(/\.ogg$/i,'.mp3');
    const original=installedPaths.get(canonical);
    if(!original)continue;
    try {
      if(!await matchesCanonical(ffmpeg,f.absolute,original.absolute))continue;
    } catch(error) {
      console.warn(`Web alternate retained: ${f.relative}: ${error.message}`);
      continue;
    }
    await rm(f.absolute);
    installedPaths.delete(f.relative);
    omittedWebAudio.push({alternate:f.relative,canonical,bytes:f.bytes});
    duplicateSavings+=f.bytes;
    total-=f.bytes;
  }
  console.log(`Android verified duplicate Web audio: ${omittedWebAudio.length} files, saved ${mib(duplicateSavings)} MiB; remaining ${mib(total)} MiB.`);
  // Match the iOS proof: strictly selected high density original illustrations,
  // same dimensions and exact alpha, PSNR>=35 dB, minimum 15% savings.
  if(total>budget){
    const candidates=[...installedPaths.values()].filter(f=>isAndroidIllustration(f.relative)&&f.bytes>=400_000)
      .sort((a,b)=>b.bytes-a.bytes || a.relative.localeCompare(b.relative,'en'));
    for(const f of candidates){
      if(total<=budget)break;
      const saved=await compactIllustration(f);
      if(saved){
        const old=f.bytes;f.bytes-=saved;imageSavings+=saved;total-=saved;
        changes.push({path:f.relative,kind:'illustration',before:old,after:f.bytes});
      }
    }
  }
  console.log(`Android large illustrations saved ${mib(imageSavings)} MiB; remaining ${mib(total)} MiB.`);
  let rate=0;
  if(total>budget) {
    const candidates=[];
    // Distinct or unverified alternate encodings stay installed byte-for-byte.
    // Canonical BGM can still be optimized when strictly necessary; never
    // touch voices, SFX or already efficient music.
    for(const f of installedPaths.values()) {
      if(!/^(bgm|bgm-new)\/.+\.mp3$/i.test(f.relative)||f.bytes<256*1024)continue;
      try {const audio=await inspect(ffmpeg,f.absolute);candidates.push({...f,audio});}
      catch(error) {console.warn(`Original BGM retained: ${f.relative}: ${error.message}`);}
    }
    const plan=q=>candidates.map(f=>({...f,predicted:f.bytes-Math.ceil(f.audio.seconds*q*125*1.035+4096)}))
      .filter(f=>f.predicted>Math.max(f.bytes*.09,64*1024))
      .sort((a,b)=>b.predicted-a.predicted || a.relative.localeCompare(b.relative,'en'));
    let selected;
    for(const q of [192,160,128]){
      const p=plan(q);
      if(total-p.reduce((n,f)=>n+f.predicted,0)<=budget){rate=q;selected=p;break;}
    }
    if(!selected){rate=128;selected=plan(rate);}
    for(const f of selected){
      if(total<=budget)break;
      let saved;
      try {saved=await compactOne(ffmpeg,f,rate);}
      catch(error){console.warn(`Original BGM retained: ${f.relative}: ${error.message}`);continue;}
      if(saved){
        const target=installedPaths.get(f.relative),old=target.bytes;
        target.bytes-=saved;audioSavings+=saved;total-=saved;
        changes.push({path:f.relative,kind:'bgm',before:old,after:target.bytes,bitrateKbps:rate});
      }
    }
  }
  const expected=new Set(before.map(f=>f.relative));
  for(const alias of omittedWebAudio){
    if(!expected.delete(alias.alternate)||!installedPaths.has(alias.canonical))throw Error('Invalid alternate removal');
  }
  if(expected.size!==installedPaths.size||[...expected].some(p=>!installedPaths.has(p)))throw Error('Android optimizer lost runtime paths');
  const actual=baseBytes+[...installedPaths.values()].reduce((n,f)=>n+f.bytes,0);
  if(actual!==total)throw Error('Android optimizer byte count mismatch');
  console.log(`Android canonical BGM savings ${mib(audioSavings)} MiB at ${rate||'original'} kbps. Final offline bytes ${actual}, budget ${budget}, saved ${mib(start-actual)} MiB.`);
  if(actual>budget)throw Error(`Android web bundle exceeds safe limit by ${actual-budget} bytes. Do not sign or upload.`);
  return {before:start,after:actual,duplicateSavings,imageSavings,audioSavings,omittedWebAudio,changes,rate};
}
export async function resolveAndroidFfmpeg() {
  const optional=(await import('ffmpeg-static')).default;
  for(const candidate of [process.env.ANDROID_TEST_FFMPEG,'ffmpeg',optional]) {
    if(candidate && spawnSync(candidate,['-version'],{stdio:'ignore'}).status===0)return candidate;
  }
  throw Error('Install ffmpeg before packaging the offline Android build.');
}
