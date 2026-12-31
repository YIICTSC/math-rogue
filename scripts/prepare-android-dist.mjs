import { mkdir, readdir, readFile, writeFile, stat, rename, rm } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
import { isSourceAsset } from './source-asset-exclusions.mjs';
import { ANDROID_WEB_BUDGET, optimizeAndroidAssets, resolveAndroidFfmpeg } from './optimize-android-assets.mjs';
const mediaDirs = new Set(['banners','bgm','bgm-new','card-illustrations','enemy-illustrations','event-illustrations','map-symbols-commons','sfx','sprites','ui','models','web-audio']);
const walk = async dir => {
  const entries = await readdir(dir,{withFileTypes:true});
  const all=[];
  for(const e of entries){
    const p=path.join(dir,e.name);
    if(e.isDirectory())all.push(...await walk(p));
    else if(e.isFile())all.push(p);
    else throw Error('Unexpected nonregular Android asset: '+p);
  }
  return all;
};
const hashFile = file=>new Promise((resolve,reject)=>{
  const hash=createHash('sha256'),stream=createReadStream(file);
  stream.on('data',v=>hash.update(v));stream.on('error',reject);
  stream.on('end',()=>resolve(hash.digest('hex')));
});
const sizeOf=async dir=>{
  let bytes=0;
  for(const f of await walk(dir))bytes+=(await stat(f)).size;
  return bytes;
};
export async function prepareAndroidDist({root=process.cwd(),budget=ANDROID_WEB_BUDGET,ffmpeg}={}) {
  const dist=path.resolve(root,'dist'),androidRoot=path.resolve(root,'android');
  const packs=Array.from({length:3},(_,i)=>({name:`bundled_media_${i+1}`,bytes:0,files:0}));
  for(const pack of packs){
    const output=path.join(androidRoot,pack.name), assets=path.join(output,'src/main/assets');
    if(!assets.startsWith(androidRoot+path.sep))throw Error('Invalid output path');
    await rm(assets,{recursive:true,force:true});
    await mkdir(assets,{recursive:true});
    await writeFile(path.join(output,'build.gradle'),`plugins { id 'com.android.asset-pack' }\nassetPack {\n    packName = '${pack.name}'\n    dynamicDelivery { deliveryType = 'install-time' }\n}\n`);
  }
  const files=(await walk(dist)).sort(), installedPaths=new Map();
  let excluded=0,excludedBytes=0,unicodeDuplicates=0;
  for(const file of files){
    const relative=path.relative(dist,file).split(path.sep).join('/');
    // Markdown notices and licenses remain distributed; only authored image
    // sources are excluded by the existing source rules.
    if(isSourceAsset(relative)||/(?:-source\.(?:png|webp)|\.psd)$/i.test(relative)){
      excluded++;excludedBytes+=(await stat(file)).size;await rm(file);continue;
    }
    if(!mediaDirs.has(relative.split('/')[0]))continue;
    const normalized=relative.normalize('NFC');
    if(installedPaths.has(normalized)){
      if(!(await readFile(file)).equals(await readFile(installedPaths.get(normalized).absolute)))throw Error(`Conflicting Unicode asset paths: ${normalized}`);
      unicodeDuplicates++;await rm(file);continue;
    }
    const bytes=(await stat(file)).size;
    const pack=[...packs].sort((a,b)=>a.bytes-b.bytes)[0];
    const target=path.join(androidRoot,pack.name,'src/main/assets/public',normalized);
    await mkdir(path.dirname(target),{recursive:true});await rename(file,target);
    installedPaths.set(normalized,{absolute:target,relative:normalized,bytes,pack:pack.name});
    pack.bytes+=bytes;pack.files++;
  }
  // The generated hosted manifest is the authoritative source for optional
  // downloadable, non-bundled Android editions. Verify those exact source bytes
  // before Android-only optimization; do not replace its hosted hashes or versions.
  const manifestPath=path.join(dist,'android-asset-pack-manifest.json');
  const hostedManifest=await readFile(manifestPath);
  const manifest=JSON.parse(hostedManifest);
  const hostedFiles=new Map();
  for(const pack of Object.values(manifest.packs)){
    for(const f of pack.files){
      const normalized=f.path.normalize('NFC');
      if(hostedFiles.has(normalized))throw Error('Duplicate hosted manifest entry: '+normalized);
      const local=installedPaths.get(normalized)?.absolute??path.join(dist,f.path);
      const status=await stat(local).catch(()=>null);
      if(!status?.isFile()||status.size!==f.size||await hashFile(local)!==f.sha256)
        throw Error(`Bundled original asset differs from hosted manifest: ${f.path}`);
      hostedFiles.set(normalized,f);
    }
  }
  const originalBaseBytes=await sizeOf(dist);
  const preOptimization=originalBaseBytes+[...installedPaths.values()].reduce((n,f)=>n+f.bytes,0);
  console.log(`Android source exclusions: ${excluded} files / ${excludedBytes} bytes; Unicode duplicates ${unicodeDuplicates}; original offline web bytes ${preOptimization}.`);
  // Reserve 1 MB for the small bundled inventory receipt itself. The independent
  // exact post-build and archive limits remain unchanged.
  const optimized=await optimizeAndroidAssets({installedPaths,baseBytes:originalBaseBytes,budget:budget-1_000_000,ffmpeg:ffmpeg??await resolveAndroidFfmpeg()});
  // Redistribute by largest-first *after* compaction. This keeps the three
  // install-time packs evenly below Play's 1.5 GB individual limit even when
  // very different numbers of image/audio files were reduced in each one.
  for(const p of packs){p.bytes=0;p.files=0;}
  for(const f of [...installedPaths.values()].sort((a,b)=>b.bytes-a.bytes||a.relative.localeCompare(b.relative,'en'))){
    const p=[...packs].sort((a,b)=>a.bytes-b.bytes)[0];
    if(p.name!==f.pack){
      const target=path.join(androidRoot,p.name,'src/main/assets/public',f.relative);
      await mkdir(path.dirname(target),{recursive:true});
      await rename(f.absolute,target);f.absolute=target;f.pack=p.name;
    }
    p.bytes+=f.bytes;p.files++;
  }
  const receipts=[];
  const changed=new Map(optimized.changes.map(f=>[f.path,f]));
  // Final per-file hashes include the bytes (not just paths) actually packaged.
  // This external QA receipt does not make the app download any larger.
  for(const f of [...installedPaths.values()].sort((a,b)=>a.relative.localeCompare(b.relative,'en'))){
    const s=await stat(f.absolute);
    if(s.size!==f.bytes)throw Error('Final bundled size mismatch: '+f.relative);
    const sha256=await hashFile(f.absolute),original=hostedFiles.get(f.relative);
    if(original&&!changed.has(f.relative)&&(sha256!==original.sha256||f.bytes!==original.size))throw Error('Unchanged runtime asset differs: '+f.relative);
    if(changed.has(f.relative)&&original&&changed.get(f.relative).before!==original.size)throw Error('Source size receipt mismatch: '+f.relative);
    receipts.push({path:f.relative,pack:f.pack,size:f.bytes,sha256});
    if(changed.has(f.relative))Object.assign(changed.get(f.relative),{sha256,originalSha256:original?.sha256??null});
  }
  for(const [relative] of hostedFiles){
    if(!installedPaths.has(relative)&&!await stat(path.join(dist,relative)).then(s=>s.isFile()).catch(()=>false))
      throw Error('Optimized Android lost hosted runtime path: '+relative);
  }
  for(const p of packs){
    if(p.bytes>1_450_000_000)throw Error(`Asset pack too large: ${p.name}`);
    const packRoot=path.join(androidRoot,p.name,'src/main/assets/public');
    const physical=await walk(packRoot);
    if(physical.length!==p.files||await sizeOf(packRoot)!==p.bytes)
      throw Error('Pack inventory differs on disk: '+p.name);
    console.log(`${p.name}: ${p.files} files, ${p.bytes} bytes (install-time)`);
  }
  if(!(await readFile(manifestPath)).equals(hostedManifest))throw Error('Hosted manifest was modified');
  const omittedCanonical=optimized.omittedWebAudio.map(f=>f.canonical).sort();
  await writeFile(path.join(dist,'android-bundled-assets.json'),JSON.stringify({
    delivery:'install-time',packs,omittedWebAudio:omittedCanonical
  },null,2));
  const finalBaseBytes=await sizeOf(dist);
  const actual=finalBaseBytes+packs.reduce((n,p)=>n+p.bytes,0);
  if(actual>budget)throw Error(`Final Android web asset count ${actual} exceeds ${budget}`);
  if(finalBaseBytes>450_000_000)throw Error(`Android base web assets exceed safe budget: ${finalBaseBytes}`);
  const report={schemaVersion:1,budget,preOptimization,actual,baseBytes:finalBaseBytes,packs,excluded,excludedBytes,unicodeDuplicates,optimized,files:receipts};
  await mkdir(path.join(root,'build'),{recursive:true});
  await writeFile(path.join(root,'build','android-bundle-proof.json'),JSON.stringify(report));
  console.log(`Final Android offline web bytes: ${actual}; safely saved ${preOptimization-actual} bytes. All runtime media remain install-time; no hosted-media download required.`);
  return report;
}
if(process.argv[1]&&pathToFileURL(path.resolve(process.argv[1])).href===import.meta.url)await prepareAndroidDist();
