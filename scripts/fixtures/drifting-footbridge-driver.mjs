import assert from 'node:assert/strict';
import {fields,vector,stepBridge,planBridge} from './drifting-footbridge-reference.mjs';
export const keys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
export const driftSave='learning-rogue:drifting-footbridge-relay:v1';
export function driftDriver(page,root,{touch=false}={}){
 const attr=k=>root.getAttribute('data-drift-'+k),val=async k=>Number(await attr(k));
 const snap=()=>root.evaluate((el,names)=>Object.fromEntries(names.map(k=>[k,Number(el.getAttribute('data-drift-'+k))])),fields);
 const want=async(k,v)=>{for(let i=0;i<120&&String(await attr(k))!==String(v);i++)await page.clock.runFor(8);assert.equal(String(await attr(k)),String(v),'drift '+k)};
 let held=0;
 const button=async bit=>{const b=await root.locator('[data-drift-control="'+bit+'"]').boundingBox();assert(b&&b.width>=44-0.01&&b.height>=44-0.01,'actual drift touch target');
  return {x:b.x+b.width/2,y:b.y+b.height/2};};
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
  const now=await val('age');assert(now===goal||await val('phase')>0&&now<=goal,'actual native drift tick budget '+now+'/'+goal);
 }
 async function step(mask){await setMask(mask);await frame(1);return snap();}
 async function press(bit){
  await release();
  if(await attr('scene')==='field'&&!await val('phase')&&!await val('pause')&&bit!==64){await tap(bit);await frame(1);if(!await val('phase'))await frame(1);}
  else{await tap(bit);await page.clock.runFor(34);}
 }
 async function run(kind='win'){
  await release();await root.focus();
  const start=await snap(),plan=planBridge(start,kind),expected={...start};
  try{
   const events=['phase','section','lane','attach','active','marks','markcount','buffer','qual','opposite','sectionopp','armed','sunk','sinks','sinklanding','hops','buffered','ignored','cleared','used','landings','banks','missed','dup','reject','reason'];
   const sig=w=>[Number(w.hop>0),...events.map(k=>w[k])].join(':');
   for(let i=0;i<plan.events.length;){
    const mask=plan.events[i],before=sig(expected);let span=1;
    if(!touch||mask===0)while(span<24&&i+span<plan.events.length&&plan.events[i+span]===mask&&sig(plan.states[i+span-1])===before)span++;
    const prior={...expected};for(let j=0;j<span;j++)stepBridge(expected,mask);
    await setMask(mask);await frame(span);const got=await snap();
    assert.deepEqual(vector(got),vector(expected),'actual drift mask '+mask+' frame '+got.age+' span '+span);
    if(prior.attach>=0&&got.attach===prior.attach&&!got.hop&&got.section===prior.section&&got.hops===prior.hops){
     assert.equal(got.x,got['p'+got.attach]+got.offset,'true support world offset');assert.equal(got.x-prior.x,got['p'+got.attach]-prior['p'+prior.attach],'carried actual support displacement');
    }
    i+=span;
   }
  }finally{await release();}
  const end=await snap();assert.deepEqual(vector(end),vector(plan.s));return end;
 }
 async function win(kind='win'){const end=await run(kind);assert.equal(end.phase,1);assert.equal(end.marks,3);assert.equal(end.markcount,2);assert.equal(end.banks,2);assert.equal(end.opposite,2);assert.equal(end.active,0);assert(end.score>0&&end.carried>0&&end.used>=2);return end;}
 async function lose(kind){const end=await run(kind);assert.equal(end.phase,2);assert.equal(end.score,0);return end;}
 async function partial(){const end=await run('partial');assert.equal(end.phase,0);assert.equal(end.attach,1);assert.equal(end.marks,1);assert.equal(end.markcount,1);assert.equal(end.armed,1);assert(end.travel>=24&&end.occupied>0);return end;}
 async function middle(){const end=await run('middle');assert.equal(end.section,1);assert.equal(end.banks,1);assert.equal(end.marks,1);assert.equal(end.active,0);assert.equal(end.phase,0);return end;}
 async function start(index=0){await want('scene','title');await press(16);await want('scene','levels');for(let i=0;i<8&&await val('selected')!==index;i++)await press(2);assert.equal(await val('selected'),index);await press(16);await want('scene','field');}
 return {attr,val,snap,want,frame,step,press,release,run,win,lose,partial,middle,start};
}
