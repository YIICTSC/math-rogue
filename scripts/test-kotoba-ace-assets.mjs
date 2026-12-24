import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFileSync,readdirSync} from 'node:fs';

const expected=[
  {
    "path": "bgm-new/kotoba-life/ace/01-title.mp3",
    "size": 4321152,
    "sha256": "58e740585579c9b90973809932dc29a234200b226e9ab2a9deb457b197612f60",
    "duration": 180.024
  },
  {
    "path": "bgm-new/kotoba-life/ace/02-home.mp3",
    "size": 4321152,
    "sha256": "d41c37b518a35afba01ca76c41a8f601c9a859c8c9f9f680a586ca6cb66f81f6",
    "duration": 180.024
  },
  {
    "path": "bgm-new/kotoba-life/ace/03-town.mp3",
    "size": 4321152,
    "sha256": "0dc58cd8df280a96a1d4d6704b1fd7c37ea441eba5d2e7131aabde5fac01f8ac",
    "duration": 180.024
  },
  {
    "path": "bgm-new/kotoba-life/ace/04-study.mp3",
    "size": 4321152,
    "sha256": "fce447034c6c0f381aa084bd31d3cde4687f50e604429c9b6d96e3f153ad2bec",
    "duration": 180.024
  },
  {
    "path": "web-audio/bgm-new/kotoba-life/ace/01-title.ogg",
    "size": 2422087,
    "sha256": "06732fd63c440eab75de6c2d15d44ae76228523fe500f5a65d555ee62a06e46b",
    "duration": 180.0065
  },
  {
    "path": "web-audio/bgm-new/kotoba-life/ace/02-home.ogg",
    "size": 2474914,
    "sha256": "dc3c781b6441b6cbeac0ac13f5bf937762e23ebb006f87a97d6e4fe553a87dc5",
    "duration": 180.0065
  },
  {
    "path": "web-audio/bgm-new/kotoba-life/ace/03-town.ogg",
    "size": 2488270,
    "sha256": "0611b149f4d76ee61120d8805a68161fffedacca731c578954a2014d9e0f4f9f",
    "duration": 180.0065
  },
  {
    "path": "web-audio/bgm-new/kotoba-life/ace/04-study.ogg",
    "size": 2571987,
    "sha256": "06932b3c1c52a2009829ff35a93e72891a4523910fee9696f226bd89cba519bc",
    "duration": 180.0065
  }
];
const prefix='bgm-new/kotoba-life/ace/', webPrefix='web-audio/'+prefix, cues=['01-title','02-home','03-town','04-study'];
assert.equal(expected.length,8);
for(const [dir,ext] of [[prefix,'mp3'],[webPrefix,'ogg']])assert.deepEqual(readdirSync('public/'+dir).sort(),cues.map(c=>c+'.'+ext),'only the approved converted arrangements');
const android=JSON.parse(readFileSync('public/android-asset-pack-manifest.json','utf8'));
const web=JSON.parse(readFileSync('public/web-asset-manifest.json','utf8'));
const andFiles=new Map(Object.values(android.packs).flatMap(pack=>pack.files.map(f=>[f.path,{...f,pack:pack.id}])));
const webFiles=new Map(Object.values(web.packs).flatMap(pack=>pack.files.map(f=>[f.path,{...f,pack:pack.id}])));
const versions=readFileSync('src/generated/androidAssetPackVersions.ts','utf8');
assert(versions.includes('"audio-common": "'+android.packs['audio-common'].version+'"'));
for(const {path,size,sha256,duration} of expected){
 const bytes=readFileSync('public/'+path),ogg=path.endsWith('.ogg');
 assert.equal(bytes.length,size,path);assert.equal(createHash('sha256').update(bytes).digest('hex'),sha256,path);
 const probe=JSON.parse(execFileSync('ffprobe',['-v','error','-show_entries','format=duration:format_tags:stream=codec_name,sample_rate,channels:stream_tags','-of','json','public/'+path],{encoding:'utf8'}));
 assert.equal(probe.streams.length,1);assert.equal(probe.streams[0].codec_name,ogg?'opus':'mp3');assert.equal(probe.streams[0].sample_rate,'48000');assert.equal(probe.streams[0].channels,2);assert(Math.abs(Number(probe.format.duration)-duration)<.10,path+' duration');
 for(const tags of [probe.streams[0].tags??{},probe.format.tags??{}]){
  assert(Object.keys(tags).every(k=>k.toLowerCase()==='encoder'),path+' unexpected metadata');
  assert(Object.values(tags).every(v=>/^Lav[cf](?:[\w .-]*)$/.test(v)),path+' metadata value');
 }
 if(ogg)assert.equal(andFiles.get(path),undefined,'no duplicate OGG in Android asset packs');
 else {const a=andFiles.get(path);assert(a&&a.pack==='audio-common');assert.equal(a.sha256,sha256);assert.equal(a.size,size);}
 const w=webFiles.get(path);assert(w&&w.pack==='common');assert.equal(w.revision,sha256);assert.equal(w.size,size);
}
assert.equal(new Set(expected.map(e=>e.sha256)).size,8);
assert.equal([...andFiles.keys()].filter(p=>p.startsWith(prefix)).length,4);
assert.equal([...webFiles.keys()].filter(p=>p.startsWith(prefix)||p.startsWith(webPrefix)).length,8);
// Decode the same supplied song from both encodings. Nearest delay alignment at
// 2 kHz accounts for codec padding; a different composition cannot pass.
function samples(path){
 const raw=execFileSync('ffmpeg',['-nostdin','-v','error','-ss','25','-i','public/'+path,'-t','12','-ar','2000','-ac','1','-f','s16le','pipe:1']);
 return Array.from({length:raw.length/2},(_,i)=>raw.readInt16LE(i*2));
}
function bestSimilarity(a,b){
 let best=-1;
 for(let offset=-100;offset<=100;offset++){
  let xy=0,xx=0,yy=0;
  for(let i=100;i<Math.min(a.length,b.length)-100;i++){const x=a[i],y=b[i+offset];xy+=x*y;xx+=x*x;yy+=y*y;}
  if(xx&&yy)best=Math.max(best,xy/Math.sqrt(xx*yy));
 }
 return best;
}
for(const cue of cues){
 const sim=bestSimilarity(samples(prefix+cue+'.mp3'),samples(webPrefix+cue+'.ogg'));
 assert(sim>.96,cue+' OGG/MP3 unmatched: '+sim);console.log(cue,'matched audio',sim.toFixed(5));
}
console.log('PASS 8 exact authorized media files, MP3 Android prefix, Web revisions, stereo/length, stripped metadata and same-track fallback');
