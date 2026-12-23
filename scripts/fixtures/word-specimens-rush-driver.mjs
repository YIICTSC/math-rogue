import assert from 'node:assert/strict';
export const wordsKey='lab/pocket-word-specimens';
export const wordsSave='learning-rogue:word-specimens:v1';
export const primary={ja:['かさ','さかな'],en:['CAT','STAR']};
export const alternate={ja:['すな','さくら'],en:['TEA','CARE']};
export const wrong={ja:'くさか',en:'AA'};
export const keys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
export async function choose(rack,used,cursor,char,press){
  const target=[...rack].findIndex((c,i)=>c===char&&used[i]!=='1');
  assert.ok(target>=0,'unused tile '+char+' in '+rack+'/'+used);
  for(let i=cursor;i!==target;i=(i+1)%6)await press(2);
  await press(4);
}
export function wordsDriver({host,hold,advance,reach}){
 const value=k=>host.getAttribute('data-words-'+k), n=async k=>Number(await value(k));
 const wait=(k,v)=>reach(async()=>await value(k)===String(v),'words '+k+'='+v);
 async function press(bit){
   const release=await hold(bit);await advance(34);await release();await advance(30);
 }
 async function fill(term){
   for(const ch of term)await choose(await value('rack'),await value('used'),await n('cursor'),ch,press);
   await wait('order',term);
 }
 async function submit(term){await fill(term);await press(16);}
 async function solve(list=primary.ja){for(const x of list)await submit(x);await wait('phase',1);return n('score');}
 return {value,n,wait,press,fill,submit,solve};
}
export const wordsThumbRecipe={id:wordsKey,mode:'short',initialMs:90,shell:'.word-specimens',
 ready:{attr:'data-words-level',equals:'8'},
 // Choose カ then サ, submit かさ (one target), then choose サ then カ (partial second answer).
 input:[2,4,2,2,2,2,2,4,16,4,2,4].map(bit=>({keys:[keys[bit]],ms:34,after:30})),
 phase:{attr:'data-words-phase',values:['0']},witness:{attr:'data-words-done',values:['1']},
 evidence:'Two-letter specimen submitted; cards reused immediately to start another word.'};
