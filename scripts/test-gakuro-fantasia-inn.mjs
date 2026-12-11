import assert from 'node:assert/strict';
import {build} from 'esbuild';
const b=await build({stdin:{contents:`
export * from './src/mini-games/gakuro-fantasia/fantasiaInn';
export * from './src/mini-games/gakuro-fantasia/fantasiaEngine';
export * from './src/mini-games/gakuro-fantasia/fantasiaTime';
export * from './src/mini-games/gakuro-fantasia/fantasiaSave';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(b.outputFiles[0].text).toString('base64'));
for(const [input,output] of [[0,330],[329.99,330],[330,1770],[1240,1770],[1440,1770],[m.FANTASIA_TIME_CYCLE-1,330]]){
 assert.equal(m.nextFantasiaMorning(input),output);assert.equal(m.fantasiaSky(output).phase,'dawn');
}
for(const bad of [-1,NaN,Infinity,m.FANTASIA_TIME_CYCLE])assert.equal(m.nextFantasiaMorning(bad),null);
const p=m.createFantasiaMotion();
const pose=()=>({position:p,grounded:p.grounded,moving:p.moving,location:m.fantasiaLocation(p.x,p.z)});
const move=(stop,x,z)=>{for(let i=0;i<500&&!stop();i++)m.advanceFantasia(p,x,z,false,1/60);assert(stop());};
assert(!m.canUseFantasiaInn(pose()));
move(()=>p.z<13.35,0,1);move(()=>p.x<-6.52,-1,0);
assert(!m.canUseFantasiaInn(pose()));m.advanceFantasia(p,0,0,false,1/60);
assert(m.canUseFantasiaInn(pose()));
const {x,z,reach}=m.FANTASIA_INN;
assert(!m.fantasiaBlocked(x,z,m.terrainHeight(x,z)));
for(const blocked of [{...pose(),grounded:false},{...pose(),position:{...p,x:x+reach+.01,z}},null])assert(!m.canUseFantasiaInn(blocked));
const start={version:1,position:{x:p.x,z:p.z,yaw:p.yaw,pitch:p.pitch},view:'first',villageRequest:'completed',discoveries:['inscription','lookout']};
assert.deepEqual(m.parseFantasiaSave(JSON.stringify(start)),start);
let raw=JSON.stringify(start),deny=false,writes=0;
globalThis.localStorage={getItem:()=>raw,setItem:(_key,value)=>{if(deny)throw Error('quota');writes++;raw=value;}};
let expected=raw;
const morning={...start,worldMinute:330};
deny=true;assert.equal(m.writeOwnedFantasiaSave(morning,expected).status,'failed');assert.equal(raw,expected);
deny=false;raw=JSON.stringify({...start,worldMinute:700});assert.equal(m.writeOwnedFantasiaSave(morning,expected).status,'foreign');assert.equal(writes,0);
assert.equal(m.writeOwnedFantasiaSave(morning,undefined).status,'failed');assert.equal(writes,0);
expected=raw;
const result=m.writeOwnedFantasiaSave(morning,expected);assert.equal(result.status,'saved');assert.equal(result.raw,raw);
assert.deepEqual(m.readFantasiaSave(),morning);assert.equal(writes,1);
for(const words of Object.values(m.fantasiaInnWords))assert(words.length===3&&words.every(Boolean));
console.log('PASS inn traversal, grounding/range, strictly future dawn and cycle rollover, legacy v1, save ownership and quota');
