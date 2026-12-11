import assert from 'node:assert/strict';
import {build} from 'esbuild';
const bundle=await build({entryPoints:['src/mini-games/gakuro-fantasia/fantasiaSave.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const {parseFantasiaSave,readFantasiaSave,writeFantasiaSave,FANTASIA_SAVE_KEY}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));
const precise={version:1,position:{x:-10,z:-48,yaw:.2,pitch:-.1},view:'first',worldMinute:600,villageRequest:'inspected'};
const parse=(x)=>parseFantasiaSave(JSON.stringify(x));
assert.deepEqual(parse(precise),precise);
for(const discoveries of [null,17,'lookout',{},['stone','__proto__',{id:'inscription'},false]]){
 assert.deepEqual(parse({...precise,discoveries}),precise);
}
assert.deepEqual(parse({...precise,discoveries:['lookout','junk','inscription','lookout']}),{...precise,discoveries:['inscription','lookout']});
assert.deepEqual(parse({...precise,discoveries:['lookout','inscription']}),{...precise,discoveries:['inscription','lookout']});
assert.deepEqual(parse({...precise,discoveries:['northOverlook','junk','lookout','northOverlook','inscription']}),{...precise,discoveries:['inscription','lookout','northOverlook']});
assert.equal(parseFantasiaSave('{bad json'),null);
let stored=JSON.stringify(precise),denied=false;
globalThis.localStorage={
 getItem(key){assert.equal(key,FANTASIA_SAVE_KEY);return stored;},
 setItem(key,value){assert.equal(key,FANTASIA_SAVE_KEY);if(denied)throw Error('quota');stored=value;},
};
denied=true;assert(!writeFantasiaSave({...precise,discoveries:['lookout']}));assert.deepEqual(readFantasiaSave(),precise);
denied=false;assert(writeFantasiaSave({...precise,discoveries:['northOverlook','northOverlook','forged']}));
assert.deepEqual(JSON.parse(stored),{...precise,discoveries:['northOverlook']});
assert(writeFantasiaSave(precise));assert.deepEqual(readFantasiaSave(),precise);
console.log('PASS legacy/malformed fields, canonical storage, v1 fields preserved, failed write and clearing');
