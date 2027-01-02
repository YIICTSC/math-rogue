import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {brotliDecompressSync} from 'node:zlib';
import {readFile,readdir} from 'node:fs/promises';
const names={A:'atlas',S:'streetDetails',P:'streetPhoto',C:'atlasChunk',R:'atlasRuntime',Wire:'atlasWire',V:'vectorAtlas',T:'vectorTiles',Archive:'vectorArchive'};
const contents=Object.entries(names).map(([k,p])=>`export * as ${k} from './src/rpg/earthWorld/${p}';`).join('');
const bundle=await build({stdin:{contents,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node',define:{'import.meta.env':'{}'}});
const {A,S,P,C,R,Wire,V,T,Archive}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const replayDir=new URL('./fixtures/earth-stream-ranges/',import.meta.url),record=JSON.parse(await readFile(new URL('receipt.json',replayDir),'utf8'));
const decode=async(bytes,limit)=>new Uint8Array(brotliDecompressSync(bytes,{maxOutputLength:limit}));
assert(!S.streetLicense('CC BY-NC 4.0','https://creativecommons.org/licenses/by-nc/4.0/'));
assert(!S.streetLicense('CC BY 4.0','https://evil.example/'));
assert(S.streetLicense('CC BY-SA 4.0','https://creativecommons.org/licenses/by-sa/4.0/'));
assert.deepEqual(await readdir(new URL('../public/earth-world/',import.meta.url)).catch(()=>[]),[],'No bundled regional files'); // source tree may have no Earth public directory
for(const demo of V.EARTH_DEMOS.slice(0,2)){
 const p={...A.makeEarthProject(demo.id,demo),appearance:'photoreal',scale:'real'},requests=[],cache=new Map();
 const arc=new Archive.EarthVectorArchive(decode,new AbortController().signal,async(url,options)=>{
  assert.equal(url,record.url);const m=options.headers.Range.match(/bytes=(\d+)-(\d+)/);const item=record.list.find(x=>x.name===m[1]+'-'+m[2]);if(!item)return new Response('',{status:404});requests.push(item.name);
  return new Response(await readFile(new URL(item.name+'.bin',replayDir)),{status:206,headers:{'Content-Range':item.content}});
 });
 const disk={read:async k=>cache.get(k),write:async(k,b)=>cache.set(k,b)};
 const tiles=new T.EarthVectorTiles(p,t=>arc.tile(t),decode,disk,false,()=>arc.bytes);
 let packReads=0;const source=new V.EarthVectorSource(p,async()=>{packReads++;throw Error('No bundled assets')},undefined,false,undefined,tiles,true);
 assert.equal(requests.length,0,'Nothing downloaded before area generation');
 const rows=[],store=new R.EarthChunks(p);let ready=0;
 for(let cz=-3;cz<=3;cz++)for(let cx=-3;cx<=3;cx++){
  const data=await source.chunk(cx,cz),raster={heights:new Int16Array(256).fill(42),sources:new Uint8Array(256).fill(2),failures:0};
  const a=await C.generateEarthChunk(p,cx,cz,raster,data.features,data.state,async()=>42);
  const b=await C.generateEarthChunk(p,cx,cz,raster,[...data.features],data.state,async()=>42);
  assert.deepEqual(a,b);assert(!Object.hasOwn(a,'streetDetails'));if(data.state==='ready')ready++;rows.push(...S.earthStreetShapes(a));store.put(a);
 }
 assert.equal(packReads,0);assert.equal(ready,49);assert(requests.length>0&&arc.bytes<2*1024*1024);
 const found=S.selectStreetDetails(rows,0,0,240,34);assert(found.length>0);assert(found.every(x=>Math.hypot(x.x,x.z)<=240));
 for(const local of found){const geo=A.earthGeo(p,local),back=A.earthXY(p,geo);assert(Math.hypot(local.x-back.x,local.z-back.z)<.01);}
 const writer=new Wire.EarthChunkWriter(),recipient=new R.EarthChunks(p);let packets=0,received=0;
 while(true){const packet=writer.build(store,{x:0,z:0});if(!packet)break;packets++;
  for(const row of packet.chunks)if(row.street?.length){assert(row.street.length<=24);received+=row.street.length;}
  assert(Wire.applyEarthChunks(recipient,{x:0,z:0},packet));
 }
 assert(packets>0&&received>0);
 assert.deepEqual([...recipient.values()].flatMap(c=>S.earthStreetShapes(c)).map(r=>r.id).sort(),rows.map(r=>r.id).sort());
 const oldWriter=new Wire.EarthChunkWriter(),oldPacket=oldWriter.build(store,{x:0,z:0});
 for(const row of oldPacket.chunks)delete row.street;
 assert(Wire.applyEarthChunks(new R.EarthChunks(p),{x:0,z:0},oldPacket));
 const affected=[...store.values()].find(c=>S.earthStreetShapes(c).length);
 const clean={...affected};S.installEarthStreetRows(clean,p,[{id:'bad',kind:'signal',placement:'mapped-node',x:999999,z:0,name:'Fake'}]);
 assert.equal(S.earthStreetShapes(clean).length,0);
 const before=requests.length;
 const offlineTiles=new T.EarthVectorTiles(p,async()=>{throw Error('No offline requests')},decode,disk,true);
 const offlineSource=new V.EarthVectorSource({...p,vectorVersion:undefined},async()=>{throw Error('No offline package')},undefined,true,undefined,offlineTiles,true);
 assert.equal((await offlineSource.chunk(0,0)).state,'ready');assert.equal(requests.length,before);
 console.log(demo.id,'real downloaded range bytes',arc.bytes,'range requests',requests.length,'mapped/guide records',found.length,'old save cache recovered',cache.size);
}
const project={...A.makeEarthProject('test',{lat:35,lon:140},1000),appearance:'photoreal'};
assert.equal(S.mappedVectorPoint(project,[140.00001,35.00001],{kind:'bus_stop',name:'test bus'},'test').kind,'bus');
assert.equal(S.mappedVectorPoint(project,[140,35],{kind:'city',name:'city'},'city'),undefined);
assert.equal(S.mappedVectorPoint(project,[140,35],{name:'shop',amenity:'pub'},'bar'),undefined);
assert.equal(S.mappedVectorPoint(project,[140,35],{name:'school',kind:'school'},'p').placement,'guide-estimate');
assert.equal(S.mappedVectorPoint(project,[999,35],{},'bad'),undefined);
assert.equal(S.mappedVectorPoint(project,[140.02,35],{kind:'bus_stop'},'outside'),undefined);
const data={status:{apiCode:600},result:{data:[{id:'123',lat:'35',lng:'140',sequenceId:'456',sequenceIndex:'2',visibility:'public',status:'active',autoImgProcessingStatus:'FINISHED',autoImgProcessingResult:'BLURRED',fileurlTh:'https://storage13.openstreetcam.org/files/photo/a.jpg',heading:'91',sequence:{userId:42}}]}};
assert.equal(P.kartaPhotos(data,project).length,1);assert.equal(P.kartaPhotos(data,project)[0].heading,91);
for(const [key,v] of Object.entries({visibility:'private',autoImgProcessingResult:'RAW',fileurlTh:'https://bad.invalid/x.jpg',lat:'36'})){const clone=structuredClone(data);clone.result.data[0][key]=v;assert.equal(P.kartaPhotos(clone,project).length,0);}
console.log('PASS runtime stream-only actual coordinates, legacy save/optional cache, bounded acquisition, no bundle, strict photo guards');
