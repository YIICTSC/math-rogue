import assert from 'node:assert/strict';
import {keys,fields,begin,act,vector,plan,fullSeeds,A,B} from './forked-field-notebook-reference.mjs';
export const notebookSave='learning-rogue:forked-field-notebook:v1';
export const notebookKeys=keys;
export function notebookDriver({host,advance,hold,reach,tapControl}){
 const n=async f=>Number(await host.getAttribute('data-notebook-'+f));
 const read=async()=>host.evaluate((el,fs)=>Object.fromEntries(fs.map(f=>[f,Number(el.getAttribute('data-notebook-'+f))])),fields);
 const want=async(f,v)=>{await reach(async()=>await n(f)===v,f+'='+v,20);return n(f);};
 async function press(k){
  if(tapControl)await tapControl(k);
  else{const release=await hold(keys[k]);await release();}
  await advance(24);
 }
 async function exact(s){
  const actual=await read(),expected=vector(s);
  for(let i=0;i<fields.length;i++)if(fields[i]!=='age')assert.equal(actual[fields[i]],expected[i],fields[i]+' observed through real UI');
  return actual;
 }
 async function apply(s,moves){for(let k of moves){assert.ok(act(s,k),'oracle expects accepted '+k);await press(k);await exact(s);}return read();}
 async function win(stage=0,short=true,variant=0){
  if(!short)variant=fullSeeds[stage];const s=begin(stage,short,variant);return apply(s,plan(stage,short,variant,5).moves);
 }
 async function lose(stage=0,short=true,variant=0){
  if(!short)variant=fullSeeds[stage];const s=begin(stage,short,variant);const p=plan(stage,short,variant,6,{reason:x=>x===2||x===3||x===4});return apply(s,p.moves);
 }
 return {n,read,want,press,exact,apply,win,lose};
}
