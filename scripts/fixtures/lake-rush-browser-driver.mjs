import assert from 'node:assert/strict';
// Real pointer/keyboard and clock callbacks only; no internal game-state access.
export function lakeshoreDriver({page,host,tap,reach}){
 const attr=key=>host.getAttribute('data-lake-'+key);
 const n=async key=>{const value=await attr(key);return value===null?NaN:Number(value);};
 async function dismiss(){
  for(let i=0;i<8&&await n('panel')>0;i++)await tap(32);
  assert.equal(await n('panel'),0,'stat pages and earned notices are dismissible');
 }
 async function choose(tile){
  const flag=1<<tile;
  for(let i=0;i<200&&!(await n('unlocked')&flag);i++){
   if(await n('panel'))await dismiss();else await page.clock.runFor(75);
  }
  assert((await n('unlocked'))&flag,'growth actually unlocks building '+tile);
  for(let i=0;i<9&&await n('chosen')!==tile;i++){
   await dismiss();
   // Separate arrow presses so this test uses normal selection, not the double-press category shortcut.
   await page.clock.runFor(410);await tap(8);
  }
  assert.equal(await n('chosen'),tile);
 }
 async function build(tile){
  await choose(tile);
  for(let i=0;i<60&&await n('allowed')!==0;i++){
   await dismiss();if(await n('allowed')===2)await page.clock.runFor(240);else await tap(2);
  }
  await dismiss();
  assert.equal(await n('allowed'),0,'selected building fits a real parcel');
  const before=await n('coins');
  await tap(16);
  assert((await n('coins'))<before,'actual placement reduces the building budget');
  assert.equal(await n('ready'),1);
 }
 async function solve({first=false}={}){
  if(!first)await build(1);
  assert.equal((await n('unlocked'))&4,0,'queued cottage is not a completed prerequisite');
  await reach(async()=>await n('panel')===1&&await n('notice')===2,'Lagunita earned its first garden blueprint',240);
  assert.equal(await n('pop'),3);
  await dismiss();
  await build(2);await build(1);await build(4);
  await reach(async()=>await attr('phase')==='3','Lagunita really builds and grows to its goal',300);
  assert((await n('pop'))>=await n('goal'));
 }
 return {attr,n,dismiss,choose,build,solve};
}
