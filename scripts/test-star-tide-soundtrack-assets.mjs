import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {starTideScoreCases as cases,starTideAsset as asset} from './helpers/star-tide-soundtrack-cases.mjs';
const readJson=async file=>JSON.parse(await readFile(file,'utf8'));
const manifest=await readJson('assets/star-tide/ace-soundtrack.json');
assert.equal(manifest.tracks.length,52);
const android=await readJson('public/android-asset-pack-manifest.json');
const web=await readJson('public/web-asset-manifest.json');
const androidFiles=Object.values(android.packs).flatMap(p=>p.files);
const webFiles=Object.values(web.packs).flatMap(p=>p.files);
for(let i=0;i<cases.length;i++){
 const {name}=cases[i],track=manifest.tracks[i];assert.equal(track.name,name);
 for(const extension of ['mp3','ogg']){
  const relative=asset(name,extension),record=track[extension],file='public/'+relative,bytes=await readFile(file);
  assert.equal(record.path,relative);assert.equal(bytes.byteLength,record.bytes);
  const sha=createHash('sha256').update(bytes).digest('hex');assert.equal(sha,record.sha256,file);
  if(extension==='ogg')assert.equal(bytes.subarray(0,4).toString(),'OggS');
  const probe=JSON.parse(execFileSync('ffprobe',['-v','error','-select_streams','a:0','-show_entries','stream=codec_name,sample_rate,channels:format=duration:format_tags:stream_tags','-of','json',file],{encoding:'utf8'}));
  assert.equal(probe.streams.length,1);assert.equal(probe.streams[0].codec_name,extension==='ogg'?'opus':'mp3');
  assert.equal(probe.streams[0].sample_rate,'48000');assert.equal(probe.streams[0].channels,2);
  assert(Number(probe.format.duration)>179&&Number(probe.format.duration)<181,file);
  for(const meta of [probe.streams[0].tags,probe.format.tags])for(const tag of Object.keys(meta||{}))assert.equal(tag.toLowerCase(),'encoder',file+': unexpected metadata');
  // Both distribution formats must decode the entire approved recording.
  execFileSync('ffmpeg',['-v','error','-xerror','-i',file,'-map','0:a:0','-f','null','-'],{stdio:'pipe'});
  const w=webFiles.filter(f=>f.path===relative);assert.equal(w.length,1);assert.equal(w[0].size,record.bytes);assert.equal(w[0].revision,sha);
  const a=androidFiles.filter(f=>f.path===relative);
  if(extension==='mp3'){
   assert.equal(a.length,1);assert.equal(a[0].size,record.bytes);assert.equal(a[0].sha256,sha);assert(android.packs['audio-common'].files.some(f=>f.path===relative));
  }else assert.equal(a.length,0,'Android pack uses the bundled fallback instead of the separate web-audio tree');
 }
}
assert.equal(androidFiles.filter(f=>f.path.startsWith('bgm-new/star-tide/ace/')).length,52);
assert.equal(webFiles.filter(f=>f.path.includes('bgm-new/star-tide/ace/')).length,104);
console.log('PASS 104 approved audio blobs, SHA256/metadata/stereo/codec/full decode, Web distribution and Android 52 fallback files.');
