import assert from 'node:assert/strict';
import {build} from 'esbuild';
const {outputFiles}=await build({
 stdin:{contents:"export * from './fantasiaSave';export * from './fantasiaCampaign';export * from './fantasiaHousingGeometry';export * from './fantasiaEngine';",resolveDir:process.cwd()+'/src/mini-games/gakuro-fantasia'},
 bundle:true,write:false,platform:'node',format:'esm',
});
const {newFantasiaCampaign,parseFantasiaSave,writeOwnedFantasiaSave,FANTASIA_SAVE_KEY,createFantasiaMotion,advanceFantasia,HOUSE_DOOR,HOUSE_RETURN,HOUSE_INTERIOR_SPAWN,fantasiaSurface}=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'));
const memory=new Map();
globalThis.localStorage={getItem:key=>memory.get(key)??null,setItem:(k,v)=>memory.set(k,v)};
const old={version:1,position:{x:0,z:23,yaw:0,pitch:0},view:'third'};
const slot=JSON.stringify(old);
assert.deepEqual(parseFantasiaSave(slot),old);
localStorage.setItem(FANTASIA_SAVE_KEY,slot);
const current={...old,position:HOUSE_INTERIOR_SPAWN,region:'windward-home',campaign:newFantasiaCampaign(),housing:{version:1,storage:{twig:2}}};
assert.equal(parseFantasiaSave(JSON.stringify({...current,housing:undefined})),null);
assert.equal(parseFantasiaSave(JSON.stringify({...current,housing:{version:1,storage:{invalid:1}}})),null);
const inside=writeOwnedFantasiaSave(current,slot);
assert.equal(inside.status,'saved');
assert.equal(parseFantasiaSave(inside.raw).housing.storage.twig,2);
const outside={...current,region:undefined,position:HOUSE_RETURN};
assert.equal(writeOwnedFantasiaSave(outside,slot).status,'foreign');
assert.equal(localStorage.getItem(FANTASIA_SAVE_KEY),inside.raw);
const originalSetter=localStorage.setItem;
localStorage.setItem=()=>{throw Error('blocked');};
assert.equal(writeOwnedFantasiaSave(outside,inside.raw).status,'failed');
assert.equal(localStorage.getItem(FANTASIA_SAVE_KEY),inside.raw);
localStorage.setItem=originalSetter;
const exit=writeOwnedFantasiaSave(outside,inside.raw);
assert.equal(exit.status,'saved');
assert.deepEqual(parseFantasiaSave(exit.raw).position,HOUSE_RETURN);
assert.equal(parseFantasiaSave(exit.raw).housing.storage.twig,2);
const pose=createFantasiaMotion({...old.position,x:80,z:80},'windward-home');
assert.equal(pose.x,HOUSE_INTERIOR_SPAWN.x);
assert.equal(pose.z,HOUSE_INTERIOR_SPAWN.z);
for (const [region,pos] of [['heartland',HOUSE_RETURN],['windward-home',HOUSE_INTERIOR_SPAWN]]){
 const {height,blocked}=fantasiaSurface(region);
 assert.equal(blocked(pos.x,pos.z,height(pos.x,pos.z)),false);
}
const fromTrail=createFantasiaMotion();
for(let i=0;i<45;i++)advanceFantasia(fromTrail,1,0,false,.05);
for(let i=0;i<14;i++)advanceFantasia(fromTrail,0,1,false,.05);
assert(Math.hypot(fromTrail.x-HOUSE_DOOR.x,fromTrail.z-HOUSE_DOOR.z)<1);
console.log('PASS: legacy and owned saves, stale and failed-write protection, valid room and exterior positions');
