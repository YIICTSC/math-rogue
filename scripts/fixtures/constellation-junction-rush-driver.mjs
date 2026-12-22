import assert from 'node:assert/strict';
import {trialMoves,charts,junctionId,junctionKeys} from './constellation-junction-plans.mjs';
export {trialMoves,charts,junctionId,junctionKeys};
const nkey=junctionKeys;
export function junctionDriver(p,{advance,touch=false}={}){
 const shell=p.locator('.constellation-junction');
 let cdp,held=new Set(),touches=[];
 async function step(ms){if(advance)await advance(ms);else await new Promise(r=>setTimeout(r,ms));}
 async function change(mask){
  const target=Object.keys(nkey).map(Number).filter(i=>mask&i);
  if(!touch){
   const next=new Set(target);
   for(const i of held)if(!next.has(i))await p.keyboard.up(nkey[i]);
   for(const i of next)if(!held.has(i))await p.keyboard.down(nkey[i]);
   held=next;return;
  }
  if(target.join('/')===touches.join('/'))return;
  cdp??=await p.context().newCDPSession(p);
  if(touches.length)await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  const points=[];
  for(const id of target){
   const b=await shell.locator('[data-junction-control="'+id+'"]').boundingBox();assert(b,'visible button '+id);
   points.push({id,x:b.x+b.width/2,y:b.y+b.height/2,radiusX:2,radiusY:2});
  }
  if(points.length)await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points});
  touches=target;
 }
 async function press(bit,ms=62){await change(bit);await step(ms);await change(0);await step(55);}
 const attrs=()=>shell.evaluate(el=>Object.fromEntries(Object.entries(el.dataset).filter(([k])=>k.startsWith('junction')).map(([k,v])=>{
  const key=k[8].toLowerCase()+k.slice(9);return [key,key==='scene'?v:['board','tiles','ports','goal'].includes(key)?v.split(',').filter(Boolean).map(Number):Number(v)];
 })));
 async function reach(fn,tries=180){
  for(let i=0;i<tries;i++){const state=await attrs();if(fn(state))return state;await step(47);}
  throw new Error('Junction did not reach expected state '+JSON.stringify(await attrs()));
 }
 async function select(x,y,d,slot,flipped=0){
  for(let i=0;i<36;i++){const f=await attrs(),p=f.ports[f.port];
   if((p&8192)&&(p&15)===x&&((p>>4)&15)===y&&((p>>8)&3)===d)break;
   if(i===35)throw new Error('No matching physical port '+JSON.stringify({x,y,d,f}));
   await press(2);
  }
  for(let i=0;i<12&&((await attrs()).selected!==slot);i++)await press(8);
  assert.equal((await attrs()).selected,slot);
  if((await attrs()).flipped!==flipped)await press(32);
 }
 async function attach(move,hold=62){await select(...move);await press(16,hold);return attrs();}
 async function solve(moves=trialMoves,hold=62){
  let placed=(await attrs()).placed;
  for(const m of moves){const f=await attach(m,hold);assert.equal(f.placed,++placed,JSON.stringify(f));}
  return reach(f=>f.phase===1);
 }
 return {shell,step,change,press,n:async k=>(await attrs())[k],attrs,reach,select,attach,solve};
}
export const junctionThumbRecipe={id:junctionId,mode:'short',initialMs:84,shell:'.constellation-junction',
 ready:{attr:'data-junction-scene',equals:'field'},
 input:[
  {keys:['ArrowDown'],ms:66,after:42},{keys:['ArrowDown'],ms:66,after:42},
  {keys:['z'],ms:66,after:42},{keys:['ArrowRight'],ms:66,after:42},
  {keys:['ArrowDown'],ms:66,after:42},{keys:['z'],ms:66,after:42},
  {keys:['x'],ms:66,after:42},
 ],
 phase:{attr:'data-junction-phase',values:['0']},
 witness:{attr:'data-junction-count',values:['1']},
 evidence:'Actual double opens physical side spurs; one star is lit, the second socket shows an oriented piece in live play. No title or result overlay.'};
