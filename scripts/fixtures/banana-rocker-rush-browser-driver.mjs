import assert from 'node:assert/strict';
import {balanceCommand} from './banana-rocker-balance-tape.mjs';

export function bananaRockerRushDriver({page,host,hold}){
 const attr=key=>host.getAttribute('data-balance-'+key),v=async key=>Number(await attr(key));
 async function tick(n){
  const target=await v('tick')+n;
  for(let loops=0;loops<1500;loops++){
   if(await v('phase')>=3)return;
   const left=target-await v('tick');
   if(!left)return;assert(left>0,'the exact 30 Hz rocking tick overshot');
   await page.clock.runFor(left>5?Math.floor((left-3)*1000/30):4);
  }
  throw Error('The real balance clock did not advance');
 }
 async function drive({win=true,oneArc=false}={}){
  await host.focus();let mask=0,release=async()=>{};
  try {
   for(let n=0;n<650;n++){
    const q=await host.evaluate(e=>{
     const g=k=>Number(e.getAttribute('data-balance-'+k));
     return {phase:g('phase'),direction:g('direction'),energy:g('energy'),scored:g('scoring-arcs')};
    });
    if(q.phase>=3||(oneArc&&q.scored>0))break;
    const next=balanceCommand(q,win,true);
    if(next!==mask){await release();release=next?await hold(next):async()=>{};mask=next;}
    await tick(1);
   }
  } finally {await release();await page.clock.runFor(75);}
  if(oneArc){
   assert.equal(await v('scoring-arcs'),1);assert.equal(await v('qualified'),1);
   assert((await v('score'))>0);assert((await v('phase'))<3);
   return;
  }
  assert.equal(await v('phase'),win?3:4);assert.equal(await v('qualified'),1);
  if(win){
   assert((await v('score'))>=await v('goal'));
   assert((await v('scoring-arcs'))>=await v('arc-goal'));assert((await v('brakes'))>0);
  }else{
   assert((await v('peak'))>=await v('threshold'));assert((await v('fall-tick'))>=7);
  }
 }
 return {attr,v,tick,drive};
}
