// This verifies only the new soundtrack router, user-supplied media, and asset membership.
// No training simulation, targeting, controls or game mechanics are exercised.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {build} from 'esbuild';
const bundle=await build({entryPoints:['src/mini-games/gakurogear/trainingMusic.ts'],bundle:true,write:false,platform:'node',format:'esm'});
const m=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const cases={title:'01-title',avatar:'02-lobby',lobby:'02-lobby',lesson:'06-study',quiz:'06-study',clear:'07-success',fail:'08-retry',royale:'05-survival'};
for(const [screen,cue] of Object.entries(cases))assert.equal(m.vrTrainingCue(screen,1),cue);
for(let i=1;i<=100;i++)assert.equal(m.vrTrainingCue('training',i),i>=61?'04-advanced':'03-stealth',String(i));
for(const entry of ['setup','join','online','soloSetup','soloBattle'])assert.equal(m.vrTitleCue(entry,false,false),'02-lobby');
assert.equal(m.vrTitleCue('title',false,false),undefined);
assert.equal(m.vrTitleCue('title',false,true),'02-lobby');
assert.equal(m.vrTitleCue('title',true,false),'02-lobby');
assert.equal(m.vrTitleCue('lesson',false,false),'06-study');
for(const hasWinner of [false,true]){
 assert.equal(m.vrTitleCue('online',false,false,{mode:'bomb',phase:'playing',hasWinner}),'05-survival');
 assert.equal(m.vrTitleCue('online',false,false,{mode:'bomb',phase:'result',hasWinner}),hasWinner?'07-success':'08-retry');
}
const legacy=await readFile('src/mini-games/gakurogear/audio.ts','utf8');
assert(legacy.includes("export function useVrBgm(screen:Parameters<typeof vrTrack>[0],mission=1,priority=30)"),'Legacy public hook stays available');
const other=await readFile('src/mini-games/secret-mission/SecretMission.tsx','utf8');
assert(other.includes('useVrBgm('));assert(!other.includes('useVrTrainingBgm'),'No opt-in by the other minigame');
const release=JSON.parse(await readFile('assets/vr-training/ace-soundtrack.json','utf8'));
assert.equal(release.trackCount,8);assert.equal(release.tracks.length,8);
const android=JSON.parse(await readFile('public/android-asset-pack-manifest.json','utf8'));
const rows=Object.values(android.packs).flatMap(p=>p.files.map(f=>({...f,pack:p.id})));
const web=JSON.parse(await readFile('public/web-asset-manifest.json','utf8'));
const webRows=Object.values(web.packs).flatMap(p=>p.files.map(f=>({...f,pack:p.id})));
const seen=new Set(),hashes=new Set();
for(const track of release.tracks){
 assert.equal(track.scene,m.VR_TRAINING_ACE_CUES[track.name]);
 for(const ext of ['mp3','ogg']){
  const path=(ext==='ogg'?'web-audio/':'')+m.vrTrainingAsset(track.name).replace(/\.mp3$/,'.'+ext);
  assert.equal(track[ext].path,path);assert(!seen.has(path));seen.add(path);
  const bytes=await readFile('public/'+path),sha=createHash('sha256').update(bytes).digest('hex');
  assert.equal(bytes.length,track[ext].bytes);assert.equal(sha,track[ext].sha256);assert(!hashes.has(sha));hashes.add(sha);
  const webRow=webRows.find(r=>r.path===path);assert.deepEqual(webRow,{path,size:bytes.length,revision:sha,pack:'common'});
  if(ext==='mp3')assert.deepEqual(rows.find(r=>r.path===path),{path,size:bytes.length,sha256:sha,pack:'audio-common'});
  else assert(!rows.some(r=>r.path===path));
  const probe=JSON.parse(execFileSync('ffprobe',['-v','error','-show_format','-show_streams','-of','json','public/'+path],{encoding:'utf8'}));
  assert.equal(probe.streams.length,1);assert.equal(probe.streams[0].codec_type,'audio');
  assert.equal(probe.streams[0].codec_name,ext==='mp3'?'mp3':'opus');
  assert.equal(probe.streams[0].sample_rate,'48000');assert.equal(probe.streams[0].channels,2);
  assert(Math.abs(Number(probe.format.duration)-180)<1);
  assert([probe.format,...probe.streams].every(v=>Object.keys(v.tags??{}).every(k=>k==='encoder')),'No original metadata in '+path);
  execFileSync('ffmpeg',['-nostdin','-v','error','-xerror','-i','public/'+path,'-f','null','-'],{stdio:'ignore'});
 }
}
assert.equal(rows.filter(x=>x.path.startsWith('bgm-new/vr-training/ace/')).length,8);
assert.equal(seen.size,16);
console.log('PASS: all 100 existing stage IDs, every VR soundtrack scene, genuine title branch cues, unchanged Secret Mission opt-in boundary, all 16 real MP3/Opus derivative hashes/metadata/full media decoding and Web/Android membership.');
