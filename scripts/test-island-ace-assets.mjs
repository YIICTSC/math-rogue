import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';

const expected=[
  {
    "path": "public/bgm-new/island/ace/01-title.mp3",
    "size": 4321152,
    "sha256": "39d6c1efa26a43d4daf33fdb175d6a29934979689a05c19274118f953c13b30c"
  },
  {
    "path": "public/bgm-new/island/ace/02-day.mp3",
    "size": 4321152,
    "sha256": "5dbc1a1c6b69033d67f65d2be137b8aef960030406f6c494cc72f25061f6efaa"
  },
  {
    "path": "public/bgm-new/island/ace/03-night.mp3",
    "size": 4321152,
    "sha256": "6375177b2b58aec1a3d0e5da10479f3148dba991a6314a9876c36b2a2b1a6289"
  },
  {
    "path": "public/bgm-new/island/ace/04-facility.mp3",
    "size": 4321152,
    "sha256": "65374cde8c82ba65e501d43b2843fe4d570311692d1decb026efab49c8a8266e"
  },
  {
    "path": "public/web-audio/bgm-new/island/ace/01-title.ogg",
    "size": 2398072,
    "sha256": "8f72e12949c258a3e68ce9f170b243df07514e5153cb58aad7059389a5a181d5"
  },
  {
    "path": "public/web-audio/bgm-new/island/ace/02-day.ogg",
    "size": 2401598,
    "sha256": "a64cfb98409959af9c30d7dfb0beb74693d28cc16dd66f8cc4a0da46565b33ea"
  },
  {
    "path": "public/web-audio/bgm-new/island/ace/03-night.ogg",
    "size": 2357934,
    "sha256": "ad2a8586346554b0580c54848d7c17472d71897f40898abf1b8bbd2b803c40fc"
  },
  {
    "path": "public/web-audio/bgm-new/island/ace/04-facility.ogg",
    "size": 2424233,
    "sha256": "7930a12089af417d78690282a25431a7c5f31df65ec632cb94d5e6b2894a2d53"
  }
];
const manifest=JSON.parse(readFileSync('public/android-asset-pack-manifest.json','utf8'));
for(const {path,size,sha256} of expected){
 const data=readFileSync(path);
 assert.equal(data.length,size,path);
 assert.equal(createHash('sha256').update(data).digest('hex'),sha256,path);
 const probe=JSON.parse(execFileSync('ffprobe',['-v','error','-show_entries','format=duration:format_tags:stream=codec_name,sample_rate,channels:stream_tags','-of','json',path],{encoding:'utf8'}));
 const stream=probe.streams[0],ogg=path.endsWith('.ogg');
 assert.equal(probe.streams.length,1,path);
 assert.equal(stream.codec_name,ogg?'opus':'mp3',path);
 assert.equal(stream.sample_rate,'48000',path);
 assert.equal(stream.channels,2,path);
 assert(Math.abs(Number(probe.format.duration)-180)<.1,path);
 for(const tags of [stream.tags??{},probe.format?.tags??{}]){
   assert(Object.keys(tags).every(k=>k.toLowerCase()==='encoder'),path+' has nonessential tags');
   assert(Object.values(tags).every(v=>/^Lav[cf](?:[\w .-]*)$/.test(v)),path+' has unexpected encoder metadata');
 }
 const rel=path.slice('public/'.length);
 const inPacks=Object.values(manifest.packs).flatMap(pack=>pack.files.filter(file=>file.path===rel).map(file=>({pack:pack.id,file})));
 if(ogg)assert.deepEqual(inPacks,[],path+' is the web variant only');
 else assert.deepEqual(inPacks,[{pack:'audio-common',file:{path:rel,size,sha256}}]);
}
assert.equal(manifest.packs['audio-common'].files.filter(f=>f.path.startsWith('bgm-new/island/ace/')).length,4);
const web=JSON.parse(readFileSync('public/web-asset-manifest.json','utf8'));
for(const {path,size,sha256} of expected){
 const rel=path.slice('public/'.length);
 const inWeb=Object.values(web.packs).flatMap(pack=>pack.files.filter(file=>file.path===rel).map(file=>({pack:pack.id,file})));
 assert.deepEqual(inWeb,[{pack:'common',file:{path:rel,size,revision:sha256}}],path+' web manifest');
}
console.log('PASS four 180-second ACE scene pairs: all eight exact hashes; codecs, stream metadata, canonical Android assets and alternate OGG variants.');
