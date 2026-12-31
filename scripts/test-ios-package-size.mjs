import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,readFile,rm,stat} from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import {spawnSync} from 'node:child_process';
import {optimizeIOSAssets, shouldPruneIOSAsset, IOS_WEB_BUDGET} from './cleanup-ios-web-assets.mjs';

const ffmpeg=process.env.IOS_TEST_FFMPEG || (await import('ffmpeg-static')).default;
const root=await mkdtemp(path.join(os.tmpdir(),'ios-size-test-'));
const put=async(relative,data)=>{const file=path.join(root,relative);await mkdir(path.dirname(file),{recursive:true});await writeFile(file,data);return file;};
const original=path.join(root,'original.mp3');
try{
  assert(IOS_WEB_BUDGET<4_000_000_000);
  assert(shouldPruneIOSAsset('sprites/frontier-quarter/codex/cx-000032.png'));
  assert(shouldPruneIOSAsset('sprites/magic/sheets/master.png'));
  assert(shouldPruneIOSAsset('sprites/a-source.webp'));
  for(const p of ['sprites/frontier-quarter/codex/webp/codex/cx-000032.webp','assets/billiards-X.wav','sfx/high-school-voices/HERO/attack-1.wav','arcade/game/COPYING.txt','arcade/game/game.wasm','sprites/magic/sheets-survivor/actual.png'])
    assert(!shouldPruneIOSAsset(p),p);
  const gen=spawnSync(ffmpeg,['-hide_banner','-loglevel','error','-y','-f','lavfi','-i','sine=frequency=440:sample_rate=44100','-ac','2','-t','14','-c:a','libmp3lame','-b:a','320k',original], {encoding:'utf8'});
  assert.equal(gen.status,0,gen.stderr);
  const dist=path.join(root,'dist');const originalBytes=await readFile(original);
  const music=await put('dist/bgm-new/test/track.mp3',originalBytes);
  const voice=await put('dist/sfx/voice.wav',Buffer.from('voice fixture preserved'));
  const art=await put('dist/sprites/game.png',Buffer.from('art fixture preserved'));
  const notice=await put('dist/arcade/game/COPYING.txt',Buffer.from('notice preserved'));
  await put('dist/web-audio/bgm-new/test/track.ogg',Buffer.alloc(50000));
  await put('dist/sprites/magic/sheets/master.png',Buffer.alloc(30000));
  await put('dist/sprites/test-source.webp',Buffer.alloc(30000));
  const before=originalBytes.length;
  const result=await optimizeIOSAssets({distDir:dist,budget:400000,ffmpeg});
  assert.equal(result.encoded,1);assert(result.savings>0);assert(result.actual<=400000);
  assert((await stat(music)).size<before);
  assert((await readFile(original)).equals(originalBytes));
  assert.equal((await readFile(voice)).toString(),'voice fixture preserved');
  assert.equal((await readFile(art)).toString(),'art fixture preserved');
  assert.equal((await readFile(notice)).toString(),'notice preserved');
  await assert.rejects(stat(path.join(dist,'web-audio/bgm-new/test/track.ogg')));
  const noReencode=await optimizeIOSAssets({distDir:dist,budget:400000,ffmpeg});
  assert.equal(noReencode.encoded,0);assert.equal(noReencode.actual,result.actual);
  await assert.rejects(optimizeIOSAssets({distDir:dist,budget:1,ffmpeg}),/safe limit/);
  console.log('PASS selective source pruning, original preserved, validated MP3 compaction, untouched runtime/voice/notice, idempotence and hard byte cap.');
}finally{await rm(root,{recursive:true,force:true});}
