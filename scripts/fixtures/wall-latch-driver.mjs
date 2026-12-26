import assert from 'node:assert/strict';
import {fields,vector,stepWall,planWall} from './wall-latch-reference.mjs';
export const keys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
export const wallSave='learning-rogue:wall-latch-survey:v1';
export function wallDriver(page,root,{touch=false}={}){
 const attr=k=>root.getAttribute('data-wall-'+k),val=async k=>Number(await attr(k));
 const snap=()=>root.evaluate((el,names)=>Object.fromEntries(names.map(k=>[k,Number(el.getAttribute('data-wall-'+k))])),fields);
 const want=async(k,v)=>{for(let i=0;i<120&&String(await attr(k))!==String(v);i++)await page.clock.runFor(8);assert.equal(String(await attr(k)),String(v),'wall '+k)};
 let held=0;
 const button=async bit=>{const b=await root.locator('[data-wall-control="'+bit+'"]').boundingBox();assert(b&&b.width>=44-0.01&&b.height>=44-0.01,'actual wall touch controls');return {x:b.x+b.width/2,y:b.y+b.height/2};};
 async function tap(bit){if(touch){const p=await button(bit);await page.touchscreen.tap(p.x,p.y);}else{await root.focus();await page.keyboard.press(keys[bit]);}}
 async function setMask(mask){
  if(touch){for(const bit of [1,2,4,8,16,32])if(mask&bit){const p=await button(bit);await page.touchscreen.tap(p.x,p.y);}}
  else{
   for(const bit of [1,2,4,8,16,32])if((held&bit)&&!(mask&bit))await page.keyboard.up(keys[bit]);
   for(const bit of [1,2,4,8,16,32])if((mask&bit)&&!(held&bit))await page.keyboard.down(keys[bit]);
   held=mask;
  }
 }
 async function release(){if(!touch)await setMask(0);}
 async function frame(n=1){
  const age=await val('age'),goal=age+n;
  if(n>3)await page.clock.runFor(Math.max(0,Math.floor(n*1000/60)-36));
  for(let i=0;i<240&&(await val('age'))<goal&&!await val('phase');i++)await page.clock.runFor(8);
  const now=await val('age');assert(now===goal||await val('phase')>0&&now<=goal,'actual native wall tick budget '+now+'/'+goal);
 }
 async function step(mask){await setMask(mask);await frame(1);return snap();}
 async function press(bit){
  await release();
  if(await attr('scene')==='field'&&!await val('phase')&&!await val('pause')&&bit!==64){await tap(bit);await frame(1);if(!await val('phase'))await frame(1);}
  else{await tap(bit);await page.clock.runFor(34);}
 }
 async function run(kind='win'){
  await release();await root.focus();
  const start=await snap(),plan=planWall(start,kind),expected={...start};
  try{
   const events=['phase','mode','readmask','readings','wall','latches','departs','drops','flights','reject','dup','landings','safe','qual','reason','chain'];
   const signature=w=>events.map(k=>w[k]).join(':');
   for(let i=0;i<plan.events.length;){
    const mask=plan.events[i],prior=signature(expected);let span=1;
    // Real held keyboard input or genuinely unattended frames may run as a
    // bounded contiguous segment. Stop exactly at every actual discrete rule
    // event (latch/depart/read/record/fail), or input change. Touch button pulses
    // remain one native input sample each. Native independent proof compares every tick.
    if(!touch||mask===0)while(span<24&&i+span<plan.events.length&&plan.events[i+span]===mask&&signature(plan.states[i+span-1])===prior)span++;
    for(let j=0;j<span;j++)stepWall(expected,mask);
    await setMask(mask);await frame(span);const got=await snap();
    assert.deepEqual(vector(got),vector(expected),'actual wall mask '+mask+' frame '+got.age+' span '+span);i+=span;
   }
  }finally{await release();}
  const end=await snap();assert.deepEqual(vector(end),vector(plan.s));return end;
 }
 async function win(kind='near'){
  const end=await run(kind);assert.equal(end.phase,1);assert.equal(end.readings,2);assert.equal(end.readmask,3);assert.equal(end.chain,3);assert.equal(end.latches,2);assert.equal(end.departs,2);assert.equal(end.safe,1);assert(end.score>0);return end;
 }
 async function lose(kind='fuel'){const end=await run(kind);assert.equal(end.phase,2);assert.equal(end.reason,kind==='fuel'?1:2);assert.equal(end.score,0);return end;}
 async function partial(){const end=await run('partial');assert.equal(end.phase,0);assert.equal(end.mode,3);assert.equal(end.wall,-1);assert.equal(end.readings,1);assert.equal(end.dup,1);assert.equal(end.vx,0);assert.equal(end.vy,0);return end;}
 async function start(index=0){await want('scene','title');await press(16);await want('scene','levels');for(let i=0;i<8&&await val('selected')!==index;i++)await press(2);assert.equal(await val('selected'),index);await press(16);await want('scene','field');}
 return {attr,val,snap,want,frame,step,press,release,run,win,lose,partial,start};
}
