import assert from 'node:assert/strict';
export const pulseId='yard/pocket-pulse-rail-observatory';
export const pulseKey='pulse-rail-observatory';
export const pulseSave='learning-rogue:pulse-rail-observatory:v1';
export const pulseEvidence='The charged survey car has crossed the first gate and changed rail; the highlighted second gate remains ahead.';
export function pulseDriver({host,hold,reach,advance}){
 const read=k=>host.getAttribute('data-pulse-'+k);
 const n=async k=>{const t=await read(k);assert(t!==null,'real pulse rail '+k);return Number(t);};
 const want=(k,v)=>reach(()=>read(k).then(t=>t===String(v)),'pulse rail '+k+'='+v);
 const press=async key=>{const up=await hold(key);try{await advance(44);}finally{await up();}};
 const solveShort=async()=>{await want('marked',1);await press('ArrowDown');await want('lane',1);await want('phase',1);assert.equal(await n('marked'),2);assert.ok(await n('charges')>0);};
 const solveFirstFull=async()=>{await want('marked',1);await press('ArrowDown');await want('marked',2);await press('ArrowUp');await want('phase',1);assert.equal(await n('marked'),3);};
 return {read,n,want,press,solveShort,solveFirstFull};
}
