import assert from 'node:assert/strict';
import {fields,vector,stepTwin,planTwin,verifyConservation,board,id} from './falling-twin-reference.mjs';
export const keys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
export const twinSave='learning-rogue:falling-twin-cluster-lab:v1';
export function twinDriver(page,root,{touch=false}={}){
 const attr=k=>root.getAttribute('data-twin-'+k),val=async k=>Number(await attr(k));
 const snap=()=>root.evaluate((el,names)=>Object.fromEntries(names.map(k=>[k,Number(el.getAttribute('data-twin-'+k))])),fields);
 const want=async(k,v)=>{for(let i=0;i<120&&String(await attr(k))!==String(v);i++)await page.clock.runFor(8);assert.equal(String(await attr(k)),String(v),'twin '+k)};
 let held=0;
 const button=async bit=>{const b=await root.locator('[data-twin-control="'+bit+'"]').boundingBox();assert(b&&b.width>=44-.01&&b.height>=44-.01,'actual twin touch target');return {x:b.x+b.width/2,y:b.y+b.height/2};};
 async function tap(bit){if(touch){const p=await button(bit);await page.touchscreen.tap(p.x,p.y);}else{await root.focus();await page.keyboard.press(keys[bit]);}}
 async function setMask(mask){
  if(touch){for(const bit of [1,2,4,8,16,32])if(mask&bit){const p=await button(bit);await page.touchscreen.tap(p.x,p.y);}}
  else{for(const bit of [1,2,4,8,16,32])if((held&bit)&&!(mask&bit))await page.keyboard.up(keys[bit]);for(const bit of [1,2,4,8,16,32])if((mask&bit)&&!(held&bit))await page.keyboard.down(keys[bit]);held=mask;}
 }
 async function release(){if(!touch)await setMask(0);}
 async function frame(n=1){
  const age=await val('age'),goal=age+n;
  if(n>3)await page.clock.runFor(Math.max(0,Math.floor(n*1000/60)-36));
  for(let i=0;i<240&&(await val('age'))<goal&&!await val('phase');i++)await page.clock.runFor(8);
  const now=await val('age');assert(now===goal||await val('phase')>0&&now<=goal,'actual native twin tick budget '+now+'/'+goal);
 }
 async function step(mask){await setMask(mask);await frame(1);return snap();}
 async function press(bit){
  await release();
  if(await attr('scene')==='field'&&!await val('phase')&&!await val('pause')&&bit!==64){await tap(bit);await frame(1);if(!await val('phase'))await frame(1);}
  else{await tap(bit);await page.clock.runFor(34);}
 }
 async function run(kind='win'){
  await release();await root.focus();const start=await snap(),plan=planTwin(start,kind),expected={...start};
  try{
   const events=['phase','batch','mode','marks','markcount','pairlive','px','py','orient','placements','splitframes','settlemoves','chain','totalstages','clears','cleargroups','clear0','clear1','cascades','rejects','rotations','moves','drops','reason'];
   const sig=w=>events.map(k=>w[k]).join(':');
   for(let i=0;i<plan.events.length;){
    const mask=plan.events[i],before=sig(expected);let span=1;
    if(!touch||mask===0)while(span<24&&i+span<plan.events.length&&plan.events[i+span]===mask&&sig(plan.states[i+span-1])===before)span++;
    const prior={...expected};for(let j=0;j<span;j++)stepTwin(expected,mask);
    await setMask(mask);await frame(span);const got=await snap();assert.deepEqual(vector(got),vector(expected),'actual twin mask '+mask+' frame '+got.age+' span '+span);verifyConservation(got);
    if(got.splitframes>prior.splitframes){const old=board(prior),now=board(got),a=old.findIndex(x=>id(x)===prior.id0),b=old.findIndex(x=>id(x)===prior.id1),aa=now.findIndex(x=>id(x)===prior.id0),bb=now.findIndex(x=>id(x)===prior.id1);
      assert((aa===a-6&&bb===b)||(bb===b-6&&aa===a),'actual separate gravity one specimen moves, other stays');}
    if(got.clears>prior.clears){assert.equal(got.totalstages,prior.totalstages+1);assert.equal(got.score-prior.score,(got.clears-prior.clears)*10*got.chain);}
    i+=span;
   }
  }finally{await release();}
  const end=await snap();assert.deepEqual(vector(end),vector(plan.s));return end;
 }
 async function win(kind='win'){const end=await run(kind);assert.equal(end.phase,1);assert.equal(end.marks,3);assert.equal(end.markcount,2);assert.equal(end.bestchain,2);assert.equal(end.totalstages,4);assert.equal(end.cascades,2);assert(end.splitframes>=2&&end.score>0);return end;}
 async function lose(kind){const s=await run(kind);assert.equal(s.phase,2);assert.equal(s.reason,kind==='overflow'?2:1);assert.equal(s.score,0);return s;}
 async function partial(){const s=await run('partial');assert.equal(s.pairlive,1);assert.equal(s.mode,1);assert.equal(s.py,5);assert.equal(s.phase,0);return s;}
 async function middle(){const s=await run('middle');assert.equal(s.mode,0);assert.equal(s.batch,1);assert.equal(s.markcount,1);assert.equal(s.lastchain,2);assert.equal(s.phase,0);return s;}
 async function canonical(){const s=await run('canonical');assert.equal(s.mode,1);assert.equal(s.pairlive,1);assert.equal(s.batch,1);assert.equal(s.markcount,1);assert.equal(s.lastchain,2);assert.equal(s.phase,0);return s;}
 async function cascade(){const s=await run('cascade');assert.equal(s.mode,3);assert.equal(s.chain,1);assert(s.fallsince>0&&s.clearcount>=4);return s;}
 async function start(i=0){await want('scene','title');await press(16);await want('scene','levels');for(let j=0;j<8&&await val('selected')!==i;j++)await press(2);assert.equal(await val('selected'),i);await press(16);await want('scene','field');}
 return {attr,val,snap,want,frame,step,press,release,run,win,lose,partial,middle,canonical,cascade,start};
}
