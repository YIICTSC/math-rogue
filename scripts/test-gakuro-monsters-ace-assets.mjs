import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {readFileSync,readdirSync} from 'node:fs'

const expected=[
  {
    "path": "bgm-new/monsters/ace/01-title.mp3",
    "size": 4321152,
    "sha256": "68273925a219572badf9aefb5256e783925b5104c098f45b79a6ad309f1570aa",
    "duration": 180.024
  },
  {
    "path": "bgm-new/monsters/ace/02-field.mp3",
    "size": 4321152,
    "sha256": "34d54e8306153285d800701c05e5e819dba0f256abaeb301d2e04b2c0d848775",
    "duration": 180.024
  },
  {
    "path": "bgm-new/monsters/ace/03-battle.mp3",
    "size": 4321152,
    "sha256": "c253704d7ae2f0172617eadcfe45f3f0ca0032a182b8b9c2f068f1c46e820268",
    "duration": 180.024
  },
  {
    "path": "bgm-new/monsters/ace/04-rival.mp3",
    "size": 4321152,
    "sha256": "103f3404a7613be74edfab9b363840db6fb8de99606e9d618946fefab5253beb",
    "duration": 180.024
  },
  {
    "path": "bgm-new/monsters/ace/05-school.mp3",
    "size": 4321152,
    "sha256": "8f19ab8b7224685327d5468df1a2defeb2f88f85ba26eb755c2f128e0cce908b",
    "duration": 180.024
  },
  {
    "path": "bgm-new/monsters/ace/06-forest.mp3",
    "size": 4321152,
    "sha256": "72af39812d0a318b555eee4411b176da465283a1ba1a2f8582d137756d3978ba",
    "duration": 180.024
  },
  {
    "path": "bgm-new/monsters/ace/07-water.mp3",
    "size": 4321152,
    "sha256": "a3a86b0fcbca85212fb085ff09c1ae79a3216b69ec579b9c2cf0d1b75054c6d8",
    "duration": 180.024
  },
  {
    "path": "bgm-new/monsters/ace/08-mine.mp3",
    "size": 4321152,
    "sha256": "f61547aff0850b9d1b316eb44f94f8dc8b21747b6131ece2ed2fa5a63734fee3",
    "duration": 180.024
  },
  {
    "path": "bgm-new/monsters/ace/09-city.mp3",
    "size": 4321152,
    "sha256": "10b1daaf837cf3dabe59619c17adfdf0c34b9540f2cffec738c901dd8e0a800a",
    "duration": 180.024
  },
  {
    "path": "bgm-new/monsters/ace/10-volcano.mp3",
    "size": 4321152,
    "sha256": "4a86815425224731074fae3d17de689a0bbe5c9748d93ec383fab04854f90852",
    "duration": 180.024
  },
  {
    "path": "bgm-new/monsters/ace/11-snow.mp3",
    "size": 4321152,
    "sha256": "9284992129823ff4f68276f03a243e5bd8d5a66a6be46d512a76517e6429d0cd",
    "duration": 180.024
  },
  {
    "path": "bgm-new/monsters/ace/12-stars.mp3",
    "size": 4321152,
    "sha256": "f6c56d252974a0d744405015ead208bc52eb867b093f43b774c908493022e504",
    "duration": 180.024
  },
  {
    "path": "bgm-new/monsters/ace/13-dragon.mp3",
    "size": 4321152,
    "sha256": "ccf99c4b20af784c5fe865d2e337e57f759435c3330e90ee922372929361ceaa",
    "duration": 180.024
  },
  {
    "path": "bgm-new/monsters/ace/14-forest-night.mp3",
    "size": 4321152,
    "sha256": "9e42da9300b0b1b7570188c50bb12977acb5c128e73a293d7b57fcae2dc2a2ee",
    "duration": 180.024
  },
  {
    "path": "bgm-new/monsters/ace/15-lab.mp3",
    "size": 4321152,
    "sha256": "d372f0e255f23148cb035b3017d7dff6d1f12f68dde62979f061f94cc6704707",
    "duration": 180.024
  },
  {
    "path": "bgm-new/monsters/ace/16-school-cup.mp3",
    "size": 4321152,
    "sha256": "ec83a8d685af99979fda1ee5adf2d3d9d96ccdba80c4c859743c96f95fbd50f7",
    "duration": 180.024
  },
  {
    "path": "bgm-new/monsters/ace/17-shop.mp3",
    "size": 4321152,
    "sha256": "c44042817d38c0c6df56d29af4afdee31f7c6432014065beb4e45adf9c1a5bd4",
    "duration": 180.024
  },
  {
    "path": "bgm-new/monsters/ace/18-study.mp3",
    "size": 4321152,
    "sha256": "99ffa6090b4dc2fa2c6eced9629edc595ac46c56838e6d14c29058e059307a8e",
    "duration": 180.024
  },
  {
    "path": "bgm-new/monsters/ace/19-boss.mp3",
    "size": 4321152,
    "sha256": "efaa27c4e9f7e3377c7b6b327d72dd180061e15b32483e445988495923b66a6b",
    "duration": 180.024
  },
  {
    "path": "bgm-new/monsters/ace/20-final-boss.mp3",
    "size": 4321152,
    "sha256": "99336f907b21b8ebc25b807ca6e54635b671c0acefc72270025a4c32e4452c00",
    "duration": 180.024
  },
  {
    "path": "bgm-new/monsters/ace/21-capture.mp3",
    "size": 4321152,
    "sha256": "fcc6d4176d7c67f97827c14cd877bb4020d86084e6e69f28e8d53680b30c992b",
    "duration": 180.024
  },
  {
    "path": "bgm-new/monsters/ace/22-victory.mp3",
    "size": 4321152,
    "sha256": "5077a487d79e5d274084f8254f24aa8849927665598f9e061d16384d3ecc5c1a",
    "duration": 180.024
  },
  {
    "path": "bgm-new/monsters/ace/23-defeat.mp3",
    "size": 4321152,
    "sha256": "2ae19a20da924a6d775cdd673153a28fb22cdba10c1e251ce0b480d07d780c92",
    "duration": 180.024
  },
  {
    "path": "bgm-new/monsters/ace/24-ending.mp3",
    "size": 4321152,
    "sha256": "4c74a2b747caa8dc38071ef5920fc32fbcb9dab3d71cd3c31e1ceac083e6fa7e",
    "duration": 180.024
  },
  {
    "path": "web-audio/bgm-new/monsters/ace/01-title.ogg",
    "size": 2478386,
    "sha256": "97647fce69999caeb45fe0c13dc055381a6f228833fd5231931350ef55b3a613",
    "duration": 180.0065
  },
  {
    "path": "web-audio/bgm-new/monsters/ace/02-field.ogg",
    "size": 2565433,
    "sha256": "4b1be041d46c1a6a4ed58175fbed52d0fc682bc993f5fd590afb993a16cfe99d",
    "duration": 180.0065
  },
  {
    "path": "web-audio/bgm-new/monsters/ace/03-battle.ogg",
    "size": 2279250,
    "sha256": "e3710f5b77b212d0861d54d6e2e6bb029bceb57aae097463bf3b77c3e17e5e6b",
    "duration": 180.0065
  },
  {
    "path": "web-audio/bgm-new/monsters/ace/04-rival.ogg",
    "size": 2186150,
    "sha256": "ca6eb7e452a2a5271957aecbadbba21350f3902e6fd15dcd27098196fbe6370d",
    "duration": 180.0065
  },
  {
    "path": "web-audio/bgm-new/monsters/ace/05-school.ogg",
    "size": 2542841,
    "sha256": "f0831f2bf2b72c78fbaf271d58cb9312d936611f343c9ddb44e2aed0dcf88bf7",
    "duration": 180.0065
  },
  {
    "path": "web-audio/bgm-new/monsters/ace/06-forest.ogg",
    "size": 2481829,
    "sha256": "f05f05b4db9939962097bb253add48b66317511a15bc773299c8f8c65a4c04e0",
    "duration": 180.0065
  },
  {
    "path": "web-audio/bgm-new/monsters/ace/07-water.ogg",
    "size": 2414220,
    "sha256": "e1477d2e1e5e56b7010d72f68fc77769f36fc27b982d0d551443691d6d0813f8",
    "duration": 180.0065
  },
  {
    "path": "web-audio/bgm-new/monsters/ace/08-mine.ogg",
    "size": 2397959,
    "sha256": "aca35524245ba3f4211c9398b5c8906a965b55157e6cdf45d8c5390f301ac5e6",
    "duration": 180.0065
  },
  {
    "path": "web-audio/bgm-new/monsters/ace/09-city.ogg",
    "size": 2254786,
    "sha256": "50bebbac87bf86e61a468feb55bb709b4f4809571383d5521305a5574e4de34a",
    "duration": 180.0065
  },
  {
    "path": "web-audio/bgm-new/monsters/ace/10-volcano.ogg",
    "size": 2343591,
    "sha256": "ff2c92204702367f8168a5d4af570ee02d6c218d89f290d7cee219687e203754",
    "duration": 180.0065
  },
  {
    "path": "web-audio/bgm-new/monsters/ace/11-snow.ogg",
    "size": 2438698,
    "sha256": "e063bfe4593091e1bdc341ebeaf8ee51e967642bf79fc0f40f59d0902f1c24d9",
    "duration": 180.0065
  },
  {
    "path": "web-audio/bgm-new/monsters/ace/12-stars.ogg",
    "size": 2421507,
    "sha256": "9592f98bd67b69707b21da21f57f3d331294e681b39ecac5b93de8a40f5a67b3",
    "duration": 180.0065
  },
  {
    "path": "web-audio/bgm-new/monsters/ace/13-dragon.ogg",
    "size": 2555761,
    "sha256": "837a87335d2c8a5fff4d8198836ffed7d34466be9ecdd6af79c7b7c512b88636",
    "duration": 180.0065
  },
  {
    "path": "web-audio/bgm-new/monsters/ace/14-forest-night.ogg",
    "size": 2501333,
    "sha256": "84897f1c24b57130d6365902e20637ad9b6818fe0b97ccfcf1bcd1287597c9ce",
    "duration": 180.0065
  },
  {
    "path": "web-audio/bgm-new/monsters/ace/15-lab.ogg",
    "size": 2520294,
    "sha256": "208f62de049528be747bc0aeb3e5be5367e8413d8013222fb9ddcd1b1b862f11",
    "duration": 180.0065
  },
  {
    "path": "web-audio/bgm-new/monsters/ace/16-school-cup.ogg",
    "size": 2363935,
    "sha256": "cb5c6c108d86844e2b42fa60f15c444ed791333d046bd55a33eead588e6cc278",
    "duration": 180.0065
  },
  {
    "path": "web-audio/bgm-new/monsters/ace/17-shop.ogg",
    "size": 2442733,
    "sha256": "1e981cd167c16a7bbe551c54e9c036713dadb4e62960c7511cde6d33f99da5cd",
    "duration": 180.0065
  },
  {
    "path": "web-audio/bgm-new/monsters/ace/18-study.ogg",
    "size": 2548342,
    "sha256": "d05f36bba9bea9cea26c32deada25ab26718edc788b1daf4660a42b404cb9c8c",
    "duration": 180.0065
  },
  {
    "path": "web-audio/bgm-new/monsters/ace/19-boss.ogg",
    "size": 2412032,
    "sha256": "16628f72740cfdd57dd7f9f17688159d8820b5a3882fd072e958c480aaa97bb7",
    "duration": 180.0065
  },
  {
    "path": "web-audio/bgm-new/monsters/ace/20-final-boss.ogg",
    "size": 2283408,
    "sha256": "36a69d338f363c7462255e4331277101e92fb1a516e0aeeabdc25ec6ab86235c",
    "duration": 180.0065
  },
  {
    "path": "web-audio/bgm-new/monsters/ace/21-capture.ogg",
    "size": 2446578,
    "sha256": "cff56dcab3a3a9f3a3072a26ed4e8c2dfa9baa7157af88b887fa115c8ac6a52d",
    "duration": 180.0065
  },
  {
    "path": "web-audio/bgm-new/monsters/ace/22-victory.ogg",
    "size": 2449327,
    "sha256": "47dd4b5ee40073fc76025b833a037dc550c7e571cc3cbf46a32fb5a3a679f6d5",
    "duration": 180.0065
  },
  {
    "path": "web-audio/bgm-new/monsters/ace/23-defeat.ogg",
    "size": 2404384,
    "sha256": "fad9c4275cf3c4596134760a0a6c705c823d36bff590e0f28368f3868a40b7ef",
    "duration": 180.0065
  },
  {
    "path": "web-audio/bgm-new/monsters/ace/24-ending.ogg",
    "size": 2440288,
    "sha256": "bdf7814ae730d591a946f3ca03496389c70f5af3e28893f8af84935df82eb7f0",
    "duration": 180.0065
  }
]
const prefix='bgm-new/monsters/ace/'
const webPrefix='web-audio/'+prefix
const filenames=Array.from(new Set(expected.map(x=>x.path.split('/').at(-1).replace(/\.(ogg|mp3)$/,'')))).sort()
assert.equal(filenames.length,24)
assert.equal(expected.length,48)
for(const [dir,ext] of [[prefix,'mp3'],[webPrefix,'ogg']]){
  assert.deepEqual(readdirSync('public/'+dir).sort(),filenames.map(x=>x+'.'+ext),'only the checked-in dedicated arrangements')
}
const android=JSON.parse(readFileSync('public/android-asset-pack-manifest.json','utf8'))
const web=JSON.parse(readFileSync('public/web-asset-manifest.json','utf8'))
const androidFiles=new Map(Object.values(android.packs).flatMap(pack=>pack.files.map(f=>[f.path,{...f,pack:pack.id}])))
const webFiles=new Map(Object.values(web.packs).flatMap(pack=>pack.files.map(f=>[f.path,{...f,pack:pack.id}])))
const versions=readFileSync('src/generated/androidAssetPackVersions.ts','utf8')
assert(versions.includes('"audio-common": "'+android.packs['audio-common'].version+'"'))
for (const {path,size,sha256,duration} of expected){
 const data=readFileSync('public/'+path),ogg=path.endsWith('.ogg')
 assert.equal(data.length,size,path)
 assert.equal(createHash('sha256').update(data).digest('hex'),sha256,path)
 const probe=JSON.parse(execFileSync('ffprobe',['-v','error','-show_entries','format=duration:format_tags:stream=codec_name,sample_rate,channels:stream_tags','-of','json','public/'+path],{encoding:'utf8'}))
 assert.equal(probe.streams.length,1,path)
 const stream=probe.streams[0]
 assert.equal(stream.codec_name,ogg?'opus':'mp3',path)
 assert.equal(stream.sample_rate,'48000',path)
 assert.equal(stream.channels,2,path)
 assert(Math.abs(Number(probe.format.duration)-duration)<.10,path+' duration')
 for(const tags of [stream.tags??{},probe.format?.tags??{}]){
   assert(Object.keys(tags).every(k=>k.toLowerCase()==='encoder'),path+' nonessential metadata')
   assert(Object.values(tags).every(v=>/^Lav[cf](?:[\w .-]*)$/.test(v)),path+' unexpected metadata')
 }
 if(ogg){
   assert.equal(androidFiles.get(path),undefined,'the Web-only OGG must not duplicate Android downloads')
 }else{
   const d=androidFiles.get(path)
   assert(d && d.pack==='audio-common',path+' Android pack')
   assert.equal(d.sha256,sha256);assert.equal(d.size,size)
 }
 const w=webFiles.get(path)
 assert(w&&w.pack==='common',path+' Web common pack')
 assert.equal(w.size,size);assert.equal(w.revision,sha256)
}
assert.equal([...androidFiles.keys()].filter(p=>p.startsWith(prefix)).length,24)
assert.equal([...webFiles.keys()].filter(p=>p.startsWith(prefix)||p.startsWith(webPrefix)).length,48)
console.log('PASS 48 exact authorized audio files, 24 MP3 Android entries, 48 Web revisions, codec/stereo/length and no personal tags')
