import assert from 'node:assert/strict';
import {targets} from './shadow-breeze-mail-plan.mjs';

export const breezeSave='learning-rogue:shadow-breeze-mail:v1';

export function breezeRushDriver({host,hold,reach}){
 const attr=name=>host.getAttribute('data-breeze-'+name);
 const want=(k,w)=>reach(async()=>await attr(k)===String(w),'Breeze Mail '+k+'='+w);
 async function num(k){
  const raw=await attr(k);
  assert(raw!==null&&/^\d+$/.test(raw),'actual Breeze LCD '+k+': '+raw);
  return Number(raw);
 }
 const when=(tick)=>reach(async()=>{
  const raw=await attr('tick'),phase=await attr('phase');
  return raw!==null&&/^\d+$/.test(raw)&&phase!==null&&(Number(raw)>=tick||phase!=='0');
 },'Breeze Mail native tick '+tick,900);
 async function hitButton(key){
  const start=await num('tick');
  const release=await hold(key);
  try{await when(start+2);}finally{await release();}
  if(await attr('phase')==='0')await when((await num('tick'))+2);
 }
 async function marks(){
  const raw=await attr('marks');
  assert(raw&&/^-?\d+(?::\d+){5}(?:;-?\d+(?::\d+){5})*$/.test(raw),'visible Breeze obstacles: '+raw);
  const m=raw.split(';').map(line=>line.split(':').map(Number));
  assert.equal(m.length,await num('count'));
  return m;
 }
 async function dodge(index,{wrong=false,onPose}={}){
  const mm=await marks(), row=targets(mm).find(t=>t[2]===index);
  assert(row,'physical obstacle '+index+' exists and is not refill');
  const [at,key,i,kind]=row;
  await when(at-1);assert.equal(await attr('phase'),'0');
  assert((await num('tick'))<at+3,'did not advance past the visible obstacle before input');
  const before=await num('dodges');
  await hitButton(wrong?(key===16?32:16):key);
  assert.equal(await num('pose'),(kind===1)!==wrong?1:2);
  await when(mm[i][3]-4);
  if(onPose)await onPose();
  await when(mm[i][3]+13);
  const [,,done,,touched,good]=(await marks())[i];
  assert.equal(done,1);assert.equal(touched,wrong?1:0);
  if(!wrong)assert.equal(good,1);
  assert.equal(await num('dodges'),before+Number(!wrong));
 }
 return {attr,num,want,when,marks,dodge,hitButton};
}
