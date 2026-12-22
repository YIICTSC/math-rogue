import assert from 'node:assert/strict';
export const stampId='yard/pocket-beatstamp-workshop';
export const stampKey='beatstamp-workshop';
export const stampSave='learning-rogue:beatstamp-workshop:v1';
export const stampEvidence='The first score was stamped; the next three note cards are already queued and the confirmation beat is visibly illuminated.';
const key={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown'};
export function stampDriver({host,hold,reach,advance}){
 const read=k=>host.getAttribute('data-stamp-'+k);
 const n=async k=>{const x=await read(k);assert(x!==null,'Beatstamp live '+k);return Number(x);};
 const want=(k,v)=>reach(()=>read(k).then(t=>t===String(v)),'Beatstamp '+k+'='+v);
 const press=async k=>{const up=await hold(k);try{await advance(44);}finally{await up();}};
 const queue=async()=>{const len=await n('length');for(let i=await n('queued');i<len;i++){await press(key[await n('note'+i)]);await want('queued',i+1);}await want('ready',1);};
 const seal=async()=>{await want('glow',1);assert.equal(await n('phase'),0);await press('z');};
 const solveShort=async()=>{await queue();await seal();await want('marked',1);await queue();await seal();await want('phase',1);assert.equal(await n('marked'),2);};
 const solveFirstFull=async()=>{for(let i=1;i<=3;i++){await queue();await seal();await want('marked',i);}await want('phase',1);};
 const solveLoss=async()=>{const ink=await n('ink');for(let i=ink;i>0;i--){await press('z');await want('ink',i-1);}await want('phase',2);assert.equal(await n('marked'),0);};
 return {read,n,want,press,queue,seal,solveShort,solveFirstFull,solveLoss};
}
