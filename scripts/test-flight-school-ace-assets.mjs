import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';

const expected=[
  {
    "path": "public/bgm-new/flight-school/ace/01-title.mp3",
    "size": 4321152,
    "sha256": "a54a2ca48f15da7052eed3ba08c0a1614c27792b1944cabdf40c8c629a708994"
  },
  {
    "path": "public/bgm-new/flight-school/ace/02-study.mp3",
    "size": 4321152,
    "sha256": "3bfcd6011265ae1621f1b814ef7dad355e5d6d5dc455c2c26c5eab3486ff4650"
  },
  {
    "path": "public/bgm-new/flight-school/ace/03-parachute.mp3",
    "size": 4321152,
    "sha256": "9620fb76a902cb4dea4f7841765f70aafc480795f324c5ac54c08cedf5d7d2b1"
  },
  {
    "path": "public/bgm-new/flight-school/ace/04-glider.mp3",
    "size": 4321152,
    "sha256": "a1a10061f985e2922bd1be98283aa5ed764e0e006eed4159b9b7b209d3d8eec2"
  },
  {
    "path": "public/bgm-new/flight-school/ace/05-jetpack.mp3",
    "size": 4321152,
    "sha256": "431e4e5ae194e863e31c7415e6ff0d6a38a66b0648da8ae468d56999091edb85"
  },
  {
    "path": "public/bgm-new/flight-school/ace/06-airplane.mp3",
    "size": 4321152,
    "sha256": "5e4bfe64da5c25de573879f6464f2572e494059423b65f6adae6a33c0be7c273"
  },
  {
    "path": "public/bgm-new/flight-school/ace/07-results.mp3",
    "size": 4321152,
    "sha256": "47ef07bf8fbfc42ee41dc60b17f37b62d121b6f9b4293d39bb93a1b541695921"
  },
  {
    "path": "public/bgm-new/flight-school/ace/08-training.mp3",
    "size": 4321152,
    "sha256": "06c1d9aa30fec5944b2e43dba778da03e167188926ac3cce5053ed58adc0be57"
  },
  {
    "path": "public/web-audio/bgm-new/flight-school/ace/01-title.ogg",
    "size": 2405420,
    "sha256": "b0d6030535fc0666a39967e4e7272dd73e54b2c573210a795e0daa56e8c5f127"
  },
  {
    "path": "public/web-audio/bgm-new/flight-school/ace/02-study.ogg",
    "size": 2311900,
    "sha256": "de39ecd40eb4f14ad173213191f1a52479de49f10dbfc61522c5624e5bf6410b"
  },
  {
    "path": "public/web-audio/bgm-new/flight-school/ace/03-parachute.ogg",
    "size": 2512360,
    "sha256": "4ba27b3b5c6ef504b0bd98a4707ceaaf2ba4e5cbe6919acc78fdfbf221dd6bc8"
  },
  {
    "path": "public/web-audio/bgm-new/flight-school/ace/04-glider.ogg",
    "size": 2341686,
    "sha256": "659321c356c17e4d5aeb2173b95d313fed5fa37e56c4906a6cd42b6ad9816a57"
  },
  {
    "path": "public/web-audio/bgm-new/flight-school/ace/05-jetpack.ogg",
    "size": 2459896,
    "sha256": "9911ff8b3c2e06b6961eb0193acc84287e620669fd53a1a199388ca4b39f1ad7"
  },
  {
    "path": "public/web-audio/bgm-new/flight-school/ace/06-airplane.ogg",
    "size": 2403272,
    "sha256": "d53e825710f48b5cc649edfc0b7b0e6128bcd3aae736ef12f426420f7e43ea18"
  },
  {
    "path": "public/web-audio/bgm-new/flight-school/ace/07-results.ogg",
    "size": 2364915,
    "sha256": "30890471e868afde9f253f343bd6c3f0b32f6c64879a76fdce3a875abb06aae2"
  },
  {
    "path": "public/web-audio/bgm-new/flight-school/ace/08-training.ogg",
    "size": 2205491,
    "sha256": "1ea439d334e27f405f408326fe25d36889e2dfdc0074f8558f221c23dfe941eb"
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
assert.equal(manifest.packs['audio-common'].files.filter(f=>f.path.startsWith('bgm-new/flight-school/ace/')).length,8);
const web=JSON.parse(readFileSync('public/web-asset-manifest.json','utf8'));
for(const {path,size,sha256} of expected){
 const rel=path.slice('public/'.length);
 const inWeb=Object.values(web.packs).flatMap(pack=>pack.files.filter(file=>file.path===rel).map(file=>({pack:pack.id,file})));
 assert.deepEqual(inWeb,[{pack:'common',file:{path:rel,size,revision:sha256}}],path+' web manifest');
}
console.log('PASS eight 180-second ACE scene pairs: all sixteen exact hashes; codecs, stream metadata, canonical Android assets and alternate OGG variants.');
