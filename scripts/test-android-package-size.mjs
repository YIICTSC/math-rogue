import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, readFile, stat, rm } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { prepareAndroidDist } from './prepare-android-dist.mjs';
import { optimizeAndroidAssets, resolveAndroidFfmpeg, matchesCanonical, ANDROID_WEB_BUDGET } from './optimize-android-assets.mjs';
const ffmpeg=await resolveAndroidFfmpeg();
const root=await mkdtemp(path.join(os.tmpdir(),'android-size-test-'));
const put=async(relative,data)=>{
  const f=path.join(root,relative);await mkdir(path.dirname(f),{recursive:true});await writeFile(f,data);return f;
};
const ff=(args)=>{
  const r=spawnSync(ffmpeg,['-hide_banner','-loglevel','error','-y',...args],{encoding:'utf8'});
  assert.equal(r.status,0,r.stderr);
};
const hash=data=>createHash('sha256').update(data).digest('hex');
try{
  assert(ANDROID_WEB_BUDGET<4_000_000_000);
  const mp3=path.join(root,'source.mp3'),alt=path.join(root,'source.ogg'),mismatch=path.join(root,'different.ogg');
  ff(['-f','lavfi','-i','sine=frequency=440:sample_rate=44100','-ac','2','-t','14','-c:a','libmp3lame','-b:a','320k',mp3]);
  ff(['-i',mp3,'-ar','48000','-ac','2','-c:a','libopus','-b:a','96k',alt]);
  ff(['-f','lavfi','-i','sine=frequency=791:sample_rate=48000','-ac','2','-t','14','-c:a','libopus','-b:a','96k',mismatch]);
  assert(await matchesCanonical(ffmpeg,alt,mp3),'generated alternate must match');
  assert(!await matchesCanonical(ffmpeg,mismatch,mp3),'different sound with the same duration is not a duplicate');
  const original=await readFile(mp3),opus=await readFile(alt),different=await readFile(mismatch);
  const assets={
    'bgm-new/test/same.mp3':original,
    'bgm-new/test/different.mp3':original,
    'web-audio/bgm-new/test/same.ogg':opus,
    'web-audio/bgm-new/test/different.ogg':different,
    'web-audio/bgm-new/test/orphan.ogg':different,
    'sfx/high-school-voices/hero/attack.wav':Buffer.from('unchanged WAV'),
    'sprites/qa-atlas.webp':Buffer.from('unchanged atlas'),
    'sprites/日.webp':Buffer.from('Unicode original'),
    'arcade/game/game.wasm':Buffer.from('fixture ROM'),
    'arcade/game/COPYING.txt':Buffer.from('unchanged license'),
    'arcade/game/LICENSE.md':Buffer.from('unchanged Markdown license'),
    'sprites/magic/sheets/master.png':Buffer.alloc(70000),
    'sprites/test-source.webp':Buffer.alloc(20000),
    'index.html':Buffer.from('<!doctype html>'),
    '.vite/manifest.json':Buffer.from('{}'),
  };
  for(const [p,bytes] of Object.entries(assets))await put('dist/'+p,bytes);
  const sourceFiles=Object.entries(assets).filter(([p])=>/^(bgm-new|sprites)\//.test(p)&&!p.includes('master.png')&&!p.includes('-source')).map(([p,bytes])=>({path:p,size:bytes.length,sha256:hash(bytes)}));
  const hosted=Buffer.from(JSON.stringify({schemaVersion:1,packs:{fixture:{files:sourceFiles,version:'unchanged-hosted'}}}));
  await put('dist/android-asset-pack-manifest.json',hosted);
  const report=await prepareAndroidDist({root,budget:10_000_000,ffmpeg});
  const actual=Object.fromEntries(report.files.map(f=>[f.path,f]));
  assert.equal(report.optimized.omittedWebAudio.length,1);
  assert.equal(report.optimized.omittedWebAudio[0].canonical,'bgm-new/test/same.mp3');
  assert.equal(report.optimized.duplicateSavings,opus.length);
  assert.equal(report.optimized.audioSavings,0,'no audio transcode when not needed');
  assert.equal(report.optimized.imageSavings,0,'no image transcode when not needed');
  assert.equal(report.excluded,2);
  assert(!actual['web-audio/bgm-new/test/same.ogg']);
  for(const p of ['bgm-new/test/same.mp3','bgm-new/test/different.mp3','web-audio/bgm-new/test/different.ogg','web-audio/bgm-new/test/orphan.ogg','sfx/high-school-voices/hero/attack.wav','sprites/qa-atlas.webp','sprites/日.webp']){
    assert.equal(actual[p].sha256,hash(assets[p]));
    const final=await readFile(path.join(root,'android',actual[p].pack,'src/main/assets/public',p));
    assert(final.equals(assets[p]),p);
  }
  for(const p of ['arcade/game/game.wasm','arcade/game/COPYING.txt','arcade/game/LICENSE.md'])assert((await readFile(path.join(root,'dist',p))).equals(assets[p]));
  assert((await readFile(path.join(root,'dist/android-asset-pack-manifest.json'))).equals(hosted));
  assert((await readFile(mp3)).equals(original),'original source unchanged');
  const bundled=JSON.parse(await readFile(path.join(root,'dist/android-bundled-assets.json'),'utf8'));
  assert.deepEqual(bundled.omittedWebAudio,['bgm-new/test/same.mp3']);
  assert.equal(bundled.delivery,'install-time');
  assert.equal(report.packs.reduce((n,p)=>n+p.files,0),report.files.length);
  for(const p of report.packs)assert((await readFile(path.join(root,'android',p.name,'build.gradle'),'utf8')).includes("deliveryType = 'install-time'"));
  console.log('PASS bundled pack original hashes, deterministic delivery inventory, duplicate/orphan/different-audio policy, all non-target assets preserved.');
  // A corrupted source must never become an uploadable native build.
  const bad=path.join(root,'bad-manifest');
  await put('bad-manifest/dist/bgm/test.mp3',original);
  await put('bad-manifest/dist/android-asset-pack-manifest.json',Buffer.from(JSON.stringify({packs:{fixture:{files:[{path:'bgm/test.mp3',size:original.length,sha256:'0'.repeat(64)}]}}})));
  await assert.rejects(prepareAndroidDist({root:bad,budget:10_000_000,ffmpeg}),/differs from hosted manifest/);
  const conflict=path.join(root,'unicode-conflict');
  await put('unicode-conflict/dist/sprites/é.webp',Buffer.from('first'));
  await put('unicode-conflict/dist/sprites/e\u0301.webp',Buffer.from('not the same'));
  await assert.rejects(prepareAndroidDist({root:conflict,budget:10_000_000,ffmpeg}),/Conflicting Unicode/);
  console.log('PASS corrupted original and Unicode conflict rejection.');


  // Independent optimizer fixtures use synthetic test signals, never original game art or music.
  const w=1024,h=1024,raw=Buffer.alloc(w*h*4);let seed=19;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=(y*w+x)*4;seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const jitter=(seed>>>28)-8;
    raw[i]=Math.max(0,Math.min(255,Math.floor(x/5)+jitter));
    raw[i+1]=Math.max(0,Math.min(255,Math.floor(y/5)+jitter));
    raw[i+2]=Math.max(0,Math.min(255,140+jitter));raw[i+3]=x<16?0:255;
  }
  const illustration=await sharp(raw,{raw:{width:w,height:h,channels:4}}).webp({lossless:true}).toBuffer();
  const model=async (items)=>{
    const map=new Map();
    for(const [relative,bytes] of items){
      const absolute=await put('models/'+relative,bytes);
      map.set(relative,{relative,absolute,bytes:bytes.length});
    }
    return map;
  };
  const picture='sprites/backgrounds/learning-rogue/dense.webp',atlas='sprites/backgrounds/learning-rogue/dense-atlas.webp';
  let map=await model([[picture,illustration],[atlas,illustration]]);
  let result=await optimizeAndroidAssets({installedPaths:map,baseBytes:0,budget:Math.floor(illustration.length*1.7),ffmpeg});
  assert(result.imageSavings>0);assert.equal(result.changes.length,1);
  assert.equal(result.changes[0].path,picture);
  assert((await readFile(map.get(atlas).absolute)).equals(illustration));
  const decoded=await sharp(map.get(picture).absolute).ensureAlpha().raw().toBuffer();
  for(let i=3;i<decoded.length;i+=4)assert.equal(decoded[i],raw[i]);
  assert.equal((await sharp(map.get(picture).absolute).metadata()).width,w);
  const compact='bgm-new/test/long.mp3';
  map=await model([[compact,original],['sfx/test.mp3',original]]);
  result=await optimizeAndroidAssets({installedPaths:map,baseBytes:0,budget:original.length+400000,ffmpeg});
  assert(result.audioSavings>0);assert.equal(result.changes[0].path,compact);
  assert((await readFile(map.get('sfx/test.mp3').absolute)).equals(original),'SFX must not be compressed');
  const size=result.after;
  assert.equal((await optimizeAndroidAssets({installedPaths:map,baseBytes:0,budget:original.length+400000,ffmpeg})).after,size);
  await assert.rejects(optimizeAndroidAssets({installedPaths:map,baseBytes:0,budget:1,ffmpeg}),/safe limit/);
  console.log('PASS image score/alpha/dimensions/atlas guard, required BGM compaction/duration/channels, idempotence, oversize rejection.');
  const aabTest=spawnSync('python3',['-B','-c',`
import importlib.util,pathlib,sys,zipfile
file=pathlib.Path(sys.argv[1]);root=pathlib.Path(sys.argv[2])
spec=importlib.util.spec_from_file_location("android_gate",file)
mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod)
mod.LIMIT=4000;mod.PACK_LIMIT=500;mod.BASE_LIMIT=300
def mock(name,omit=None,big=None):
    p=root/name
    with zipfile.ZipFile(p,'w',compression=zipfile.ZIP_DEFLATED) as z:
        for module in ['base','bundled_media_1','bundled_media_2','bundled_media_3']:
            if module==omit:continue
            z.writestr(module+'/manifest/AndroidManifest.xml',b'manifest')
            z.writestr(module+'/assets/public/fixture',b'a'*(600 if module==big else 100))
    return p
mod.validate(mock('valid.aab'))
for p in [mock('missing.aab',omit='bundled_media_2'),mock('large-base.aab',big='base'),mock('large-pack.aab',big='bundled_media_3')]:
    try:mod.validate(p)
    except SystemExit:pass
    else:raise AssertionError("Expected size/module gate rejection: "+str(p))
print("PASS signed-AAB inventory fixture: missing pack/base/pack limit rejection")
`,path.resolve('scripts/validate-android-aab-size.py'),root],{encoding:'utf8'});
  assert.equal(aabTest.status,0,aabTest.stderr);console.log(aabTest.stdout.trim());

}finally{await rm(root,{recursive:true,force:true});}
