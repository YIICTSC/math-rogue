import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';

const expected=[
  {
    "path": "public/bgm-new/re-chronicle/ace/01-title.mp3",
    "size": 4321152,
    "sha256": "86133eb0fb8c7ba22b4fb7562388af028c4c735aeec26d0eb431b97c51806cdf"
  },
  {
    "path": "public/bgm-new/re-chronicle/ace/02-explore.mp3",
    "size": 4321152,
    "sha256": "9ad5bf1ce839b1fa3a16be98d997c9b2ccf5565f50ba688465a4545ab20a1ac2"
  },
  {
    "path": "public/bgm-new/re-chronicle/ace/03-guardian.mp3",
    "size": 4321152,
    "sha256": "cff58b9b702d0fb91897b6bcb37a44f83db1f76e9dcf71f4188590e7dab6f4fe"
  },
  {
    "path": "public/bgm-new/re-chronicle/ace/04-final-boss.mp3",
    "size": 4321152,
    "sha256": "8d7531a78e622ed7ebb5c390fd6f8eca628ed9d61e900ca3c5a56b956de6ea08"
  },
  {
    "path": "public/bgm-new/re-chronicle/ace/05-ending.mp3",
    "size": 4321152,
    "sha256": "8b041de9ae6c792db5fde4cb5054c910ebdfa41b32be79bd7add65c468bf208f"
  },
  {
    "path": "public/bgm-new/re-chronicle/ace/06-bell-tower.mp3",
    "size": 4321152,
    "sha256": "8b30db370c63e04a742d52884ac01b314f0cb287da13627eb33e926a6a2722ab"
  },
  {
    "path": "public/bgm-new/re-chronicle/ace/07-library.mp3",
    "size": 4321152,
    "sha256": "1c3373797bcb9e77e60595f880f37173f90be915eb42dc115771d3124fb17561"
  },
  {
    "path": "public/web-audio/bgm-new/re-chronicle/ace/01-title.ogg",
    "size": 2428937,
    "sha256": "e40f3da2086fcb625be87df769e7bfd43dbf99f6d0ee01d39f45825a64620c39"
  },
  {
    "path": "public/web-audio/bgm-new/re-chronicle/ace/02-explore.ogg",
    "size": 2427336,
    "sha256": "a790419a5ec2d8e97b62d5add5d415e19adf2c7a21d666ad662bb12a4add8585"
  },
  {
    "path": "public/web-audio/bgm-new/re-chronicle/ace/03-guardian.ogg",
    "size": 2290491,
    "sha256": "c13ddacc9127c3c7ba2c5c4cffe7cac78773e9bc9c6b6d00b90df2d4cdb9afcc"
  },
  {
    "path": "public/web-audio/bgm-new/re-chronicle/ace/04-final-boss.ogg",
    "size": 2303214,
    "sha256": "8ce02409fcea49466698ad59e98fc05840d89d841f072f69a34f44d210291245"
  },
  {
    "path": "public/web-audio/bgm-new/re-chronicle/ace/05-ending.ogg",
    "size": 2457963,
    "sha256": "769dcc518d34b1d39298d08607cfe3a8630fad60e71520977826c27a6263a13b"
  },
  {
    "path": "public/web-audio/bgm-new/re-chronicle/ace/06-bell-tower.ogg",
    "size": 2395017,
    "sha256": "3c56855f100c9b1122f73ba894895513d86875644500fafd3d26e1b8547bb437"
  },
  {
    "path": "public/web-audio/bgm-new/re-chronicle/ace/07-library.ogg",
    "size": 2460857,
    "sha256": "54a040ffcab52c6d5ff651c0f029136c2bbaf549afa6e7ff0858700649209d69"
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
assert.equal(manifest.packs['audio-common'].files.filter(f=>f.path.startsWith('bgm-new/re-chronicle/ace/')).length,7);
const web=JSON.parse(readFileSync('public/web-asset-manifest.json','utf8'));
for(const {path,size,sha256} of expected){
 const rel=path.slice('public/'.length);
 const inWeb=Object.values(web.packs).flatMap(pack=>pack.files.filter(file=>file.path===rel).map(file=>({pack:pack.id,file})));
 assert.deepEqual(inWeb,[{pack:'common',file:{path:rel,size,revision:sha256}}],path+' web manifest');
}
console.log('PASS seven 180-second ACE scene pairs: all fourteen exact hashes; codecs, stream metadata, canonical Android assets and alternate OGG variants.');
