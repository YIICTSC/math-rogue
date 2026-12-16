import assert from 'node:assert/strict';
import {build} from 'esbuild';
const {outputFiles}=await build({stdin:{contents:`
export * from './src/mini-games/gakuro-fantasia/fantasiaSluice';
export * from './src/mini-games/gakuro-fantasia/fantasiaSave';
`,resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const m=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'));
const ids=['inscription','lookout','courtRelief','waterDivider'];
assert.equal(m.canTrySluice(ids,true),true);
assert.equal(m.canTrySluice(ids,false),false);
assert.equal(m.canTrySluice(['waterDivider'],true),false);
assert.equal(m.canTrySluice(['courtRelief'],true),false);
for(const [trial,choice,ok] of [['light','deep',true],['light','both',false],['heavy','deep',false],['heavy','both',true]])assert.equal(m.checkSluiceFlow(trial,choice),ok);
assert(Object.values(m.sluiceWords).every(text=>text.length===3&&text.every(Boolean)));
const original={version:1,position:{x:36.6,z:-16.93,yaw:0,pitch:-.23},view:'third',hero:'magic-akari',worldMinute:625,villageRequest:'inspected',ruinVictory:'ruin-sentinel',discoveries:ids};
const good={...original,sluiceCompletion:m.SLUICE_COMPLETE};
const raw=JSON.stringify(original);
assert.deepEqual(m.parseFantasiaSave(raw),original);
assert.deepEqual(m.parseFantasiaSave(JSON.stringify(good)),good);
for(const broken of [{ruinVictory:'custom'},{discoveries:['courtRelief']},{sluiceCompletion:true},{sluiceCompletion:'other'}]){
 assert.equal(m.parseFantasiaSave(JSON.stringify({...good,...broken})).sluiceCompletion,undefined);
}
let stored=raw,quota=true;
globalThis.localStorage={getItem:()=>stored,setItem:(_,v)=>{if(quota)throw Error('quota');stored=v;}};
assert.equal(m.writeOwnedFantasiaSave(good,raw).status,'failed');
assert.equal(stored,raw);
quota=false;
assert.equal(m.writeOwnedFantasiaSave(good,null).status,'foreign');
assert.equal(stored,raw);
assert.equal(m.writeOwnedFantasiaSave(good,raw).status,'saved');
assert.deepEqual(m.parseFantasiaSave(stored),good);
console.log('PASS: exact two-stage choices, three locales, v1 prerequisite allowlists, legacy, quota and foreign slot');
