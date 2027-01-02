import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {readFile} from 'node:fs/promises';
import sharp from 'sharp';
const names={A:'atlas',S:'streetDetails',P:'streetPhoto',C:'atlasChunk',R:'atlasRuntime',Wire:'atlasWire',V:'vectorAtlas'};
const contents=Object.entries(names).map(([k,p])=>`export * as ${k} from './src/rpg/earthWorld/${p}';`).join('');
const bundle=await build({stdin:{contents,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node',define:{'import.meta.env':'{}'}});
const {A,S,P,C,R,Wire,V}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const pack=new URL('../public/earth-world/street-v1/',import.meta.url),catalog=S.readStreetCatalog(JSON.parse(await readFile(new URL('catalog.json',pack),'utf8')));
assert.equal(catalog.details.filter(p=>p.placement==='mapped-node').length,172);assert.equal(catalog.details.filter(p=>p.placement==='guide-estimate').length,29);assert.equal(catalog.photos.length,7);
assert.equal(new Set(catalog.details.map(p=>p.id)).size,catalog.details.length);
assert.equal(new Set(catalog.photos.map(p=>p.id)).size,7);
let sizes=0;
for(const p of catalog.photos){const b=await readFile(new URL(p.file,pack)),m=await sharp(b).metadata();assert.equal(m.format,'jpeg');assert(m.width>=600&&m.width<=1600&&m.height>=200);assert(S.streetLicense(p.license,p.licenseUrl));sizes+=b.length;}
assert(!S.streetLicense('CC BY-NC 4.0','https://creativecommons.org/licenses/by-nc/4.0/'));
assert(!S.streetLicense('CC BY 4.0','https://evil.example/'));
for(const demo of V.EARTH_DEMOS.slice(0,2)){
 const p={...A.makeEarthProject(demo.id,demo),appearance:'photoreal',scale:'real'},points=catalog.details.map(r=>({...r,...A.earthXY(p,r)}));
 const found=S.selectStreetDetails(points,0,0,300,34);assert(found.length>=5);assert(found.every(x=>Math.hypot(x.x,x.z)<=300));
 const photos=P.nearbyPhotos(catalog.photos,p);assert(photos.length>=3);assert(photos.every(x=>S.streetDistance(p,x)<850));
 for(const row of found){const geo=A.earthGeo(p,row);assert(S.streetDistance(geo,row)<.01);}
 const source=new V.EarthVectorSource(p,async path=>new Uint8Array(await readFile(new URL('../public/earth-world/kanto-v1/'+path.split('/').at(-1),import.meta.url))));
 let n=0;
 for(let cz=-3;cz<=3;cz++)for(let cx=-3;cx<=3;cx++){
  const data=await source.chunk(cx,cz),raster={heights:new Int16Array(256).fill(42),sources:new Uint8Array(256).fill(2),failures:0};
  const a=await C.generateEarthChunk(p,cx,cz,raster,data.features,data.state,async()=>42);
  const b=await C.generateEarthChunk(p,cx,cz,raster,[...data.features],data.state,async()=>42);
  assert.deepEqual(a,b);assert(!Object.hasOwn(a,'streetDetails'));n+=S.earthStreetShapes(a).length;
 }
 assert(n>=1,'source-backed guide locations exist');
 console.log(demo.id,'actual geographic nodes within 300m:',found.length,'actual photos:',photos.length,'map name guide records:',n);
}
const project={...A.makeEarthProject('test',{lat:35,lon:140}),appearance:'photoreal'};
const node=S.mappedVectorPoint(project,[140.00001,35.00001],{kind:'bus_stop',name:'test bus'},'test');assert.equal(node.kind,'bus');
assert.equal(S.mappedVectorPoint(project,[140,35],{kind:'city',name:'city'},'city'),undefined);
assert.equal(S.mappedVectorPoint(project,[140,35],{name:'shop',amenity:'pub'},'bar'),undefined);
assert.equal(S.mappedVectorPoint(project,[140,35],{name:'school',kind:'school'},'p').placement,'guide-estimate');
assert.equal(S.mappedVectorPoint(project,[999,35],{},'bad'),undefined);
const data={status:{apiCode:600},result:{data:[{id:'123',lat:'35',lng:'140',sequenceId:'456',sequenceIndex:'2',visibility:'public',status:'active',autoImgProcessingStatus:'FINISHED',autoImgProcessingResult:'BLURRED',fileurlTh:'https://storage13.openstreetcam.org/files/photo/a.jpg',heading:'91',sequence:{userId:42}}]}};
assert.equal(P.kartaPhotos(data,project).length,1);assert.equal(P.kartaPhotos(data,project)[0].heading,91);
for(const [key,v] of Object.entries({visibility:'private',autoImgProcessingResult:'RAW',fileurlTh:'https://bad.invalid/x.jpg',lat:'36'})){const clone=structuredClone(data);clone.result.data[0][key]=v;assert.equal(P.kartaPhotos(clone,project).length,0);}
console.log('PASS',catalog.details.length,'actual OSM source nodes/representative guide points',catalog.photos.length,'licensed photographs',sizes,'bytes, source positions, chunk/save isolation, bounded selection, global vector point validation, strict safety guards');
