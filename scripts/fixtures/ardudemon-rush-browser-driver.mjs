import assert from 'node:assert/strict';
import {walkRoute,W} from './ardudemon-starvault-tape.mjs';

export function starvaultDriver({page,host,hold,reach}){
 const attr=n=>host.getAttribute('data-starvault-'+n),v=async key=>Number(await attr(key));
 async function ticks(n){
  const target=(await v('tick'))+n;
  for(let i=0;i<1000;i++){
   if(await attr('phase')!=='0')return;
   const left=target-await v('tick');
   if(left===0)return;
   assert(left>0,'a 30Hz Starvault frame was skipped');
   await page.clock.runFor(left>5?Math.floor((left-3)*1000/30):4);
  }
  throw Error('The Starvault clock stopped');
 }
 async function solve(wins){
  await host.focus();
  await reach(async()=>await attr('scene')==='arena'&&await attr('phase')==='0','loaded playable Starvault');
  const keeper=(await attr('enemies')).split(';')[0].split(':').map(Number);
  let old=0,unhold=async()=>{};
  try{
   for(let i=0;i<180&&await attr('phase')==='0';i++){
    const tiles=[...(await attr('tiles'))].map(Number),x=await v('x'),y=await v('y');
    let direction;
    if(wins){
     const stars=tiles.flatMap((t,i)=>t===2?[i]:[]);
     const goals=stars.length?stars.map(k=>[k%W,Math.floor(k/W)]):[[await v('gate-x'),await v('gate-y')]];
     const best=goals.map(([a,b])=>walkRoute(tiles,x,y,a,b)).filter(Boolean).sort((a,b)=>a.length-b.length)[0];
     assert(best?.length,'each real rune and illuminated gate are connected');
     direction=best[0]|16;
    }else{
     const to=walkRoute(tiles,x,y,keeper[0],keeper[1]);
     direction=to.length>1?to[0]:0; // Wait one square from the live keeper; no debug loss.
    }
    if(direction!==old){await unhold();unhold=direction?await hold(direction):async()=>{};old=direction;}
    await ticks(wins?4:5);
   }
  }finally{await unhold();await page.clock.runFor(75);}
  assert.equal(await v('phase'),wins?1:2);
  assert.equal(await v('played'),1);
  if(wins){
   assert.equal(await v('runes'),await v('need'));assert(await v('hits')>=2);assert(await v('score')>0);
  }else{
   assert.equal(await v('hp'),0);assert.equal(await v('hits'),0);
  }
 }
 return {attr,v,ticks,solve};
}
