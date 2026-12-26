import assert from 'node:assert/strict';
import {planHoist} from './specimen-hoist-reference.mjs';
const keys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
export function hoistDriver(page,root,{touch=false}={}){
 const attr=async name=>root.getAttribute('data-hoist-'+name);
 const val=async name=>Number(await attr(name));
 let held=0;
 async function release(){for(const [bit,key] of Object.entries(keys))if(held&Number(bit))await page.keyboard.up(key);held=0;}
 async function press(mask){
  if(touch){
   assert(mask&&keys[mask],'touch requires one real cabinet control');
   const b=await root.locator('[data-hoist-control="'+mask+'"]').boundingBox();assert(b&&b.width>=44&&b.height>=44);
   await page.touchscreen.tap(b.x+b.width/2,b.y+b.height/2);return;
  }
  for(const [bit,key] of Object.entries(keys))if((held&Number(bit))&&!(mask&Number(bit)))await page.keyboard.up(key);
  for(const [bit,key] of Object.entries(keys))if((mask&Number(bit))&&!(held&Number(bit)))await page.keyboard.down(key);
  held=mask;
 }
 async function waitScene(name){for(let i=0;i<70&&await attr('scene')!==name;i++)await page.clock.runFor(16);assert.equal(await attr('scene'),name);}
 async function frame(n=1){
  const goal=await val('age')+n;
  if(n>3)await page.clock.runFor(Math.max(0,Math.floor(n*1000/60)-35));
  for(let i=0;i<1000&&(await val('age'))<goal&&await val('phase')===0;i++)await page.clock.runFor(1);
  const actual=await val('age');assert(actual===goal||(await val('phase'))>0&&actual<=goal,'native exact tick budget '+actual+' / '+goal);
 }
 async function action(mask){
  await press(mask);
  if(!touch)await release();
  await page.clock.runFor(16);
 }
 async function play(commands){
  for(const [mask,n] of commands){
   if(await val('phase'))break;
   if(touch){if(mask){assert.equal(n,1);await press(mask)}}else await press(mask);
   await frame(n);
  }
  if(!touch)await release();
 }
 async function win(stage=0,variant=0,short=true,{late=0}={}){
  const age=await val('age');
  assert.equal(await val('starts'),0,'fresh real state expected');
  if(late){await frame(late);}
  const elapsed=await val('age');
  const result=planHoist(+short,stage,variant,{late:elapsed});
  const instructions=result.commands.map(x=>[...x]);
  if(elapsed){assert.equal(instructions[0][0],0);assert(instructions[0][1]>=elapsed);instructions[0][1]-=elapsed;if(!instructions[0][1])instructions.shift();}
  await play(instructions);assert.equal(await val('phase'),1);assert.equal(await val('credit'),result.credit);assert.equal(await val('returned'),result.returned);assert.equal(await val('heavy'),result.heavy);assert.equal(await val('score'),result.score);return result;
 }
 async function loss(stage=0,variant=0,short=true,{exhaust=false}={}){
  const elapsed=await val('age'),result=planHoist(+short,stage,variant,{late:elapsed,lose:!exhaust,exhaust});
  const instructions=result.commands.map(x=>[...x]);if(elapsed){assert.equal(instructions[0][0],0);instructions[0][1]-=elapsed;if(!instructions[0][1])instructions.shift();}
  await play(instructions);assert.equal(await val('phase'),2);assert.equal(await val('reason'),exhaust?2:1);assert.equal(await val('miss'),exhaust?2:(short?4:6+(stage>=4?1:0)));
  return result;
 }
 async function start(){await action(16);await waitScene('levels');await action(16);await waitScene('field');}
 return {attr,val,frame,action,play,press,release,win,loss,start,waitScene};
}
