import assert from 'node:assert/strict';
import {shaftTrial,shaftSectors} from './downdraft-shaft-inputs.mjs';

export const shaftSave='learning-rogue:downdraft-shaft:v1';
export const shaftSettings={pace:1,progress:3,best:[930,650,815,571,684,588]};
export function newShaftDriver({p,host,cdp,touch,mode,reach}){
 const bits=[1,2,16,32];
 const v=async k=>Number(await host.getAttribute(mode.attr+k));
 const expect=(k,goal)=>reach(async()=>await host.getAttribute(mode.attr+k)===String(goal),'DownDraft '+k+'='+goal);
 let mask=0;const positions=new Map();
 const point=async bit=>{
  if(positions.has(bit))return positions.get(bit);
  const btn=host.locator('['+mode.control+'="'+bit+'"]'),b=await btn.boundingBox();
  assert(b&&b.width>=44&&b.height>=44,'actual DownDraft touch sizes ≥44');
  assert(await btn.evaluate(e=>{const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint((r.left+r.right)/2,(r.top+r.bottom)/2));}),'DownDraft input is hit-testable');
  const pt={x:b.x+b.width/2,y:b.y+b.height/2,id:bit};positions.set(bit,pt);return pt;
 };
 async function set(next){
  if(next===mask)return;
  const removed=bits.filter(bit=>(mask&bit)&&!(next&bit));
  const added=bits.filter(bit=>(next&bit)&&!(mask&bit));
  if(touch){
   if(removed.length){
    const stillHeld=mask&next;
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:stillHeld?await Promise.all(removed.map(point)):[]});
   }
   if(added.length)await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:await Promise.all(added.map(point))});
   // When clearing every finger the existing coordinates must be resampled if HUD size changes.
   if(next===0)positions.clear();
  }else{
   for(const bit of removed)await p.keyboard.up(mode.keys[bit]);
   for(const bit of added)await p.keyboard.down(mode.keys[bit]);
  }
  mask=next;
 }
 const pulse=ms=>p.clock.runFor(ms);
 async function tap(bit,time=42){
  await set(bit);await pulse(time);await set(0);await pulse(38);
 }
 async function play(macro,stop){
  for(const key of macro){
   await set(key);await pulse(100);
   const phase=await v('phase');
   if(phase!==1||await stop())break;
  }
  await set(0);
 }
 return {v,expect,tap,
  record:()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)??'null'),shaftSave),
  async launch(){
   await set(16);await set(0);await expect('phase',1);
  },
  async short(win){
   if(win){
    await play(shaftTrial,()=>false);await expect('phase',2);
    assert.ok(await v('breaks')>=2);
   }else{
    await play(shaftTrial,async()=>await v('breaks')>0);
    assert.equal(await v('breaks'),1);assert.equal(await v('qualified'),1);
    // Stop precisely on the loss; the Rush feedback owns a short-lived cabinet.
    await set(1);await expect('phase',3);await set(0);
   }
   assert.equal(await v('qualified'),1,'real shattering interaction');
  },
  async tryWithoutSmashing(){
   const before=await v('x');await tap(2,102);
   assert.ok(await v('x')>before+7,'held lateral movement was genuine');
   const energy=await v('energy');await tap(16,56);assert.ok(await v('energy')<energy-.75,'successful jump actually spent energy');
   await set(32);await pulse(65);assert.equal(await v('dive'),1);
   assert.equal(await v('breaks'),0);await set(0);await pulse(35);assert.equal(await v('dive'),0);
  },
  async fullFirst(){
   await play(shaftSectors[0],()=>false);await expect('phase',2);assert.ok(await v('breaks')>=2);
  },
 };
}
