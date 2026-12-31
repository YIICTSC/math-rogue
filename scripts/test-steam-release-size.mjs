// A small real ASAR fixture tests the shipping decoded-recording comparison,
// prune and verify functions, without copying the game's full media corpus.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { mkdtemp, mkdir, readFile, writeFile, rm, stat } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import { planSteamWebAudio, pruneSteamWebAudio, verifySteamWebAudio } from './steam-web-audio.mjs';
import { resolveSteamFfmpeg, sameSteamDecodedAudio } from './steam-audio-match.mjs';
import { prepareSteamRelease, validatedSteamVersion } from './prepare-steam-release.mjs';

const require=createRequire(import.meta.url);
const builderRequire=createRequire(require.resolve('electron-builder/package.json'));
const appBuilderRequire=createRequire(builderRequire.resolve('app-builder-lib/package.json'));
const {createPackage}=appBuilderRequire('@electron/asar');
const root=await mkdtemp(path.join(os.tmpdir(),'steam-size-fixture-'));
const publicRoot=path.join(root,'public'),distRoot=path.join(root,'app','dist');
const ffmpeg=await resolveSteamFfmpeg();
const sources={
  'sfx/another-voice.ogg':Buffer.from('actual OGG voice, not a Web derivative'),
  'assets/billiards-bank.wav':Buffer.from('actual WAV sample'),
  'card-illustrations/unknown-card.webp':Buffer.from('card image fixture'),
  'arcade/game/COPYING.txt':Buffer.from('third-party license fixture'),
  'arcade/game/core.wasm':Buffer.from('WASM payload fixture'),
};
const derivatives={},retained={};
async function pair(name,frequency,channels,duration,different=false){
  const original=path.join(root,'original.mp3'),alternate=path.join(root,'alternate.ogg');
  const gen=(args)=>{
    const result=spawnSync(ffmpeg,['-nostdin','-v','error','-y',...args],{encoding:'utf8'});
    assert.equal(result.status,0,result.stderr);
  };
  gen(['-f','lavfi','-i',`sine=frequency=${frequency}:sample_rate=48000`,'-t',String(duration),
    '-ac',String(channels),'-c:a','libmp3lame','-b:a','160k',original]);
  if(different){
    gen(['-f','lavfi','-i',`sine=frequency=${frequency+131}:sample_rate=48000`,'-t',String(duration),
      '-ac',String(channels),'-c:a','libopus','-b:a','96k',alternate]);
  }else{
    gen(['-i',original,'-map_metadata','-1','-ac',String(channels),'-ar','48000','-c:a','libopus','-b:a','96k',alternate]);
  }
  sources[name]=await readFile(original);
  (different?retained:derivatives)['web-audio/'+name.slice(0,-4)+'.ogg']=await readFile(alternate);
}
const put=async(base,relative,bytes)=>{
  const target=path.join(base,relative);
  await mkdir(path.dirname(target),{recursive:true});
  await writeFile(target,bytes);
};
try {
  // Real synthetic tones test decoder/content logic, not musical content.
  await pair('bgm/menu.mp3',440,2,1.4);
  await pair('bgm-new/high-school/battle.mp3',550,2,1.6);
  await pair('sfx/gakuro-vr/correct.mp3',660,1,.5);
  await pair('bgm-new/high-school/different.mp3',440,2,1.6,true);
  retained['web-audio/sfx/orphan.ogg']=derivatives['web-audio/sfx/gakuro-vr/correct.ogg'];
  retained['web-audio/bgm/broken.ogg']=Buffer.from('corrupt Opus file fixture');
  sources['bgm/broken.mp3']=sources['bgm/menu.mp3'];
  retained['web-audio/unknown.ogg']=Buffer.from('unknown format fixture');
  const all={...sources,...derivatives,...retained};
  const setup=async()=>{
    await rm(distRoot,{recursive:true,force:true});
    for(const [relative,bytes] of Object.entries(all)){
      await put(publicRoot,relative,bytes);
      await put(distRoot,relative,bytes);
    }
  };
  await setup();
  const report=await planSteamWebAudio(publicRoot,ffmpeg);
  assert.equal(report.removedCount,3,JSON.stringify(report));
  assert.equal(report.removedBytes,Object.values(derivatives).reduce((n,f)=>n+f.length,0));
  assert.equal(report.retainedCount,4);
  assert.equal(report.retainedBytes,Object.values(retained).reduce((n,f)=>n+f.length,0));
  assert.ok(report.retained.some(row=>row.reason==='comparison-decode-failed'));
  assert.ok(report.retained.some(row=>row.reason==='different-or-unverified-audio'));
  assert.ok(report.retained.some(row=>row.reason==='missing-or-invalid-canonical'));
  assert.ok(report.retained.some(row=>row.reason==='unknown-web-audio'));
  const optimize=()=>pruneSteamWebAudio({publicRoot,distRoot,report});

  // Channel swap or a local inserted note at the same length cannot pass
  // just because a large fraction of the recording is identical.
  const raw=Buffer.alloc(4000*4),changed=Buffer.alloc(raw.length),swapped=Buffer.alloc(raw.length);
  for(let i=0;i<4000;i++){
    const left=Math.round(2000*Math.sin(i*.3)),right=Math.round(2700*Math.sin(i*.21));
    raw.writeInt16LE(left,i*4);raw.writeInt16LE(right,i*4+2);
    changed.writeInt16LE(i>1600&&i<2100?0:left,i*4);changed.writeInt16LE(right,i*4+2);
    swapped.writeInt16LE(right,i*4);swapped.writeInt16LE(left,i*4+2);
  }
  assert.ok(sameSteamDecodedAudio(raw,raw,2));
  assert.ok(!sameSteamDecodedAudio(raw,changed,2));
  assert.ok(!sameSteamDecodedAudio(raw,swapped,2));

  // Version selection is scoped to the runner's private checkout.
  const packageFile=path.join(root,'package.json');
  const packageBefore={name:'learning-rogue',main:'electron/main.cjs',version:'1.1.0',dependencies:{untouched:'1.2.3'}};
  await writeFile(packageFile,JSON.stringify(packageBefore));
  for(const value of ['1.1','1.1.2.3','01.1.2','1.1.2-beta','1.1.65536','1.1.2;echo x'])assert.throws(()=>validatedSteamVersion(value));
  await assert.rejects(prepareSteamRelease(packageFile,'invalid'));
  assert.deepEqual(JSON.parse(await readFile(packageFile,'utf8')),packageBefore);
  assert.deepEqual(await prepareSteamRelease(packageFile,'1.1.2'),{previous:'1.1.0',version:'1.1.2'});
  assert.deepEqual(JSON.parse(await readFile(packageFile,'utf8')),{...packageBefore,version:'1.1.2'});

  // A stale plan fails before removing anything from dist.
  await rm(path.join(distRoot,'sfx/gakuro-vr/correct.mp3'));
  await assert.rejects(optimize());
  assert.ok((await stat(path.join(distRoot,'web-audio/bgm/menu.ogg'))).size>0);
  await setup();
  await put(distRoot,'bgm/menu.mp3',Buffer.alloc(sources['bgm/menu.mp3'].length,1));
  await assert.rejects(optimize(),/bytes changed/);
  assert.ok((await stat(path.join(distRoot,'web-audio/bgm/menu.ogg'))).size>0);
  await setup();
  await put(distRoot,'web-audio/new-unverified.ogg',Buffer.from('unknown'));
  await assert.rejects(optimize(),/incomplete or changed/);
  await setup();
  await put(distRoot,'web-audio/bgm/menu.ogg',Buffer.alloc(derivatives['web-audio/bgm/menu.ogg'].length,1));
  await assert.rejects(optimize(),/copy changed/);
  await setup();
  await assert.rejects(pruneSteamWebAudio({publicRoot,distRoot:publicRoot,report}),/original/);
  assert.ok((await stat(path.join(publicRoot,'web-audio/bgm/menu.ogg'))).size>0);

  assert.deepEqual(await optimize(),report);
  for(const name of Object.keys(derivatives))await assert.rejects(stat(path.join(distRoot,name)),{code:'ENOENT'});
  for(const [name,bytes] of Object.entries(all))assert.deepEqual(await readFile(path.join(publicRoot,name)),bytes);
  for(const [name,bytes] of Object.entries({...sources,...retained}))assert.deepEqual(await readFile(path.join(distRoot,name)),bytes);

  const archive=path.join(root,'app.asar');
  await createPackage(path.join(root,'app'),archive);
  assert.deepEqual(await verifySteamWebAudio({archive,publicRoot,report}),report);
  await assert.rejects(verifySteamWebAudio({archive,publicRoot,report:{...report,removedBytes:1}}));
  await put(distRoot,'web-audio/bgm/menu.ogg',derivatives['web-audio/bgm/menu.ogg']);
  const badArchive=path.join(root,'contains-duplicates.asar');
  await createPackage(path.join(root,'app'),badArchive);
  await assert.rejects(verifySteamWebAudio({archive:badArchive,publicRoot,report}),/proven duplicate/);
  await rm(path.join(distRoot,'web-audio/bgm/menu.ogg'));
  await put(distRoot,'bgm/menu.mp3',Buffer.alloc(sources['bgm/menu.mp3'].length,2));
  const badSource=path.join(root,'changed-audio.asar');
  await createPackage(path.join(root,'app'),badSource);
  await assert.rejects(verifySteamWebAudio({archive:badSource,publicRoot,report}),/bytes differ/);
  console.log('PASS full decoded stereo/mono matching only, different track/orphan/corrupt/unknown retention, exact canonical/voice/notice/WAV/card preservation, real ASAR verification, edited audio/channel/version rejection.');
}finally{
  await rm(root,{recursive:true,force:true,maxRetries:3});
}
