import {build} from 'esbuild';

const code=`import assert from 'node:assert/strict';
import {transitQuote,nearTransit,TRANSIT_STOPS,TRANSIT_FARE} from './src/mini-games/gakuro-fantasia/fantasiaTransit';
import {fantasiaSurface} from './src/mini-games/gakuro-fantasia/fantasiaEngine';
import {FANTASIA_TRANSIT_FIXTURES} from './src/mini-games/gakuro-fantasia/fantasiaTransitGeometry';
import {HEARTLAND_GATE,SALT_MARSH_GATE} from './src/mini-games/gakuro-fantasia/fantasiaRegions';
import {FANTASIA_TIME_CYCLE} from './src/mini-games/gakuro-fantasia/fantasiaTime';
assert.equal(TRANSIT_FARE,8);
assert.equal(transitQuote('heartland',600).wait,0);
assert.equal(transitQuote('heartland',600.1).departure,720);
assert.equal(transitQuote('heartland',1320.1).tomorrow,true);
assert.equal(transitQuote('heartland',FANTASIA_TIME_CYCLE-.1).arrival,395);
for(const bad of [-1,NaN,Infinity,FANTASIA_TIME_CYCLE])assert.equal(transitQuote('heartland',bad),null);
for(const indoor of ['windward-home','tide-cavern'])assert.equal(transitQuote(indoor,600),null);
for(const region of ['heartland','salt-marsh']){
 const {height,blocked}=fantasiaSurface(region);
 const {x,z}=TRANSIT_STOPS[region], fixture=FANTASIA_TRANSIT_FIXTURES[region];
 assert(nearTransit(region,{position:{x,z},grounded:true,mounted:false}));
 assert(!nearTransit(region,{position:{x,z},grounded:false,mounted:false}));
 assert(!nearTransit(region,{position:{x,z},grounded:true,mounted:true}));
 assert(!nearTransit(region,{position:{x:x-3,z},grounded:true,mounted:false}));
 assert(blocked(fixture.x,fixture.z,height(fixture.x,fixture.z)));
 const landing=transitQuote(region==='heartland'?'salt-marsh':'heartland',600).position;
 assert(!blocked(landing.x,landing.z,height(landing.x,landing.z)));
 const gate=region==='heartland'?HEARTLAND_GATE:SALT_MARSH_GATE;
 for(let i=0;i<=40;i++){
  const xx=x+(gate.x-x)*i/40, zz=z+(gate.z-z)*i/40;
  assert(!blocked(xx,zz,height(xx,zz)),'access path '+region+' '+i);
 }
}
console.log('PASS: timetable, 12-day wrap, boarding boundaries, stations and walking routes');`;
const result=await build({stdin:{contents:code,resolveDir:process.cwd()},bundle:true,write:false,platform:'node',format:'esm'});
await import('data:text/javascript;base64,'+Buffer.from(result.outputFiles[0].text).toString('base64'));
