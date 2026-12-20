import assert from 'node:assert/strict';
import {selectNaturalRushCases} from './fixtures/pocket-natural-shards.mjs';

function scenarios(n){
 return Array.from({length:n},(_,i)=>[i%2?568:1280,i%2?320:800,!!(i%2),!!(i%3),{type:i%3?'mosaic':'specimen'},i%4===0]);
}
// Include 25/26/27-title branch inventory sizes as well as smaller and expanded releases.
for(let n=1;n<=160;n++){
 const rows=scenarios(n);
 assert.equal(selectNaturalRushCases(rows).cases,rows,'the direct command still runs the full existing suite');
 for(let count=1;count<=Math.min(n,7);count++){
  const shards=Array.from({length:count},(_,i)=>selectNaturalRushCases(rows,{shard:(i+1)+'/'+count}));
  assert(shards.every(({cases,total,index,count})=>cases.length&&total===n&&index>=1&&index<=count));
  const sizes=shards.map(x=>x.cases.length);
  assert(Math.max(...sizes)-Math.min(...sizes)<=1,'work must stay balanced by scenario count');
  const combined=shards.flatMap(x=>x.cases);
  assert.equal(combined.length,n);
  assert.equal(new Set(combined).size,n);
  assert.deepEqual(new Set(combined),new Set(rows),'no missing or duplicated cases');
 }
}
const rows=scenarios(24);
assert.deepEqual(selectNaturalRushCases(rows,{only:'specimen'}).cases,rows.filter(x=>x[4].type==='specimen'));
assert.equal(selectNaturalRushCases(rows,{only:'specimen',shard:'2/3'}).total,8);
for(const shard of ['bad','0/3','1/0','03/4','4/3','1/25','9007199254740992/9007199254740992']){
 assert.throws(()=>selectNaturalRushCases(rows,{shard}),/POCKET_NATURAL_SHARD/);
}
assert.throws(()=>selectNaturalRushCases(rows,{only:'not-a-game'}),/No natural Rush browser scenarios/);
assert.throws(()=>selectNaturalRushCases([]),/No natural Rush browser scenarios/);
console.log('Natural Rush shards preserve the full ordered scenario inventory exactly once; malformed and empty selections fail.');
