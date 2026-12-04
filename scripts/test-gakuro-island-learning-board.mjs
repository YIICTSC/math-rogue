import assert from 'node:assert/strict';
import {build} from 'esbuild';
const {outputFiles:[file]}=await build({stdin:{contents:"export * from './src/mini-games/gakuro-island/islandLearningBoardData';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm'});
const m=await import('data:text/javascript;base64,'+Buffer.from(file.text).toString('base64'));
const id={mode:'real',seed:'ribbon-river',createdAt:100};
const model=new Map([['gakuro-island-save-v1','untouched original']]);let quota=false,failRead=false,writes=0;
const storage={getItem:k=>{if(failRead)throw Error('read blocked');return model.get(k)??null;},
 setItem:(k,v)=>{if(quota)throw Error('quota');writes++;model.set(k,v);}};
const key=m.islandLearningBoardKey(id),load=()=>m.loadIslandLearningBoard(storage,id),answer=(topic,choice,raw)=>m.answerIslandLearningBoard(storage,id,topic,choice,raw);
assert.equal(load().code,'empty');
for(const [topic,question] of Object.entries(m.ISLAND_LEARNING_QUESTIONS)){
 assert.equal(question.choices.length,3);
 for(const list of [question.label,question.prompt,question.reason,question.hint,...question.choices])assert(list.length===3&&list.every(s=>s.trim()));
 for(let i=0;i<3;i++)if(i!==question.correct)assert.equal(answer(topic,i,null).code,'incorrect');
}
assert.equal(writes,0);
assert.equal(answer('science',-1,null).code,'invalid');
assert.equal(answer('made-up',0,null).code,'invalid');
quota=true;assert.equal(answer('math',0,null).code,'save-failed');assert.equal(load().code,'empty');quota=false;
const first=answer('math',0,null);assert.equal(first.code,'correct');assert.deepEqual(load().completed,['math']);
assert.equal(answer('language',1,null).code,'stale');
assert.equal(answer('math',0,first.progress.raw).code,'correct');assert.equal(writes,1);
const second=answer('science',2,first.progress.raw);assert.equal(second.code,'correct');
const latest=answer('language',1,second.progress.raw);assert.equal(latest.code,'correct');
assert.deepEqual(load().completed,['math','language','science']);assert.equal(writes,3);
const legacyThree=load(),legacyRaw=legacyThree.raw;
assert.equal(legacyRaw,JSON.stringify({version:1,completed:['math','language','science']}));
assert.deepEqual(m.parseIslandLearningBoard(legacyRaw),['math','language','science']);
assert.equal(answer('english',2,second.progress.raw).code,'stale');
quota=true;assert.equal(answer('social',1,legacyRaw).code,'save-failed');assert.equal(model.get(key),legacyRaw);quota=false;
const fourth=answer('social',1,legacyRaw);assert.equal(fourth.code,'correct');
assert.deepEqual(load().completed,['math','language','science','social']);
assert.equal(answer('english',0,fourth.progress.raw).code,'incorrect');
const fifth=answer('english',2,fourth.progress.raw);assert.equal(fifth.code,'correct');
assert.deepEqual(load().completed,['math','language','science','social','english']);
assert.equal(JSON.parse(fifth.progress.raw).version,1);
assert.equal(writes,5);

for(const other of [{...id,mode:'play'},{...id,createdAt:101},{...id,seed:'clover-shores'}]){
 assert.equal(m.loadIslandLearningBoard(storage,other).code,'empty');
}
for(const damaged of ['oops','{"version":2}',JSON.stringify({version:1,completed:['math','math']}),
 JSON.stringify({version:1,completed:['science','unknown']}),'x'.repeat(161)]){
 model.set(key,damaged);assert.equal(load().code,'damaged');
 assert.equal(answer('math',0,damaged).code,'damaged');assert.equal(model.get(key),damaged);
}
failRead=true;assert.equal(load().code,'unavailable');assert.equal(answer('math',0,null).code,'save-failed');failRead=false;
assert.equal(model.get('gakuro-island-save-v1'),'untouched original');
console.log('Island learning board: 5 subjects, 3 localized choices per subject, v1 legacy 3→4→5, wrong-answer retries, exact bounded CAS, quota/legacy/slot isolation');
