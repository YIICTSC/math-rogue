import assert from 'node:assert/strict';
const keys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x',64:'Escape'};
export function glimmerDriver(page,root,{touch=false}={}){
 const attr=name=>root.getAttribute('data-glimmer-'+name),val=async name=>Number(await attr(name));
 const want=async(k,v)=>{for(let i=0;i<100&&String(await attr(k))!==String(v);i++)await page.clock.runFor(16);assert.equal(String(await attr(k)),String(v),k);};
 async function frame(n=1){
  const goal=(await val('age'))+n;
  if(n>3)await page.clock.runFor(Math.max(0,Math.floor(n*1000/60)-36));
  for(let i=0;i<250&&(await val('age'))<goal&&!await val('phase');i++)await page.clock.runFor(8);
  const actual=await val('age');assert(actual===goal||await val('phase')>0&&actual<=goal,'native glimmer tick budget '+actual+'/'+goal);
 }
 async function input(bit){
  if(touch){const b=await root.locator('[data-glimmer-control="'+bit+'"]').boundingBox();assert(b&&b.width>=44&&b.height>=44);await page.touchscreen.tap(b.x+b.width/2,b.y+b.height/2);}
  else {assert(keys[bit]);await root.focus();await page.keyboard.press(keys[bit]);}
 }
 async function press(bit){
  const field=await attr('scene')==='field'&&!await val('phase')&&!await val('pause')&&bit!==64;
  if(field){await input(bit);await frame(1);if(!await val('phase'))await frame(1);}
  else {await input(bit);await page.clock.runFor(34);}
 }
 async function choose(row,mark){
  for(let i=0;i<5&&await val('row')!==row;i++){const cur=await val('row');await press((row-cur+4)%4<=2?8:4);}
  for(let i=0;i<6&&await val('symbol')!==mark;i++){const cur=await val('symbol');await press((mark-cur+5)%5<=2?2:1);}
  assert.equal(await val('row'),row);assert.equal(await val('symbol'),mark);
 }
 async function observed(filterMark=-1){
  const memo=new Map();let epoch=await val('epoch');
  for(let i=0;i<200&&!await val('phase');i++){
   const fresh=await val('epoch');if(fresh!==epoch){memo.clear();epoch=fresh;}
   const id=await val('clue'),r=await val('clue-row'),m=await val('clue-mark');
   assert(!(r>=0&&m>=0),'two halves never visible together');
   if(id>=0){const p=memo.get(id)??{id,row:-1,mark:-1,epoch};if(r>=0)p.row=r;if(m>=0)p.mark=m;memo.set(id,p);if(p.row>=0&&p.mark>=0&&(filterMark<0||p.mark===filterMark))return p;}
   await frame(12);
  }
  throw Error('No complete observed pair of clues');
 }
 async function settle(){const p=await val('pending');if(p>0)await frame(p);assert.equal(await val('pending'),0);}
 async function record(){
  const before=await val('records'),q=await observed();await choose(q.row,q.mark);await press(16);assert(await val('pending')>0);
  const a=await val('accepted');await press(16);assert.equal(await val('accepted'),a);assert(await val('blocked')>0);
  await settle();assert.equal(await val('records'),before+1);return q;
 }
 async function mistake(q=undefined,stale=false){
  const p=q??await observed(),before=await val('misses');await choose(stale?p.row:(p.row+1)%4,p.mark);await press(16);await settle();
  assert.equal(await val('misses'),before+1);return p;
 }
 async function win(){while(!await val('phase'))await record();assert.equal(await val('phase'),1);assert.equal(await val('records'),await val('goal'));const marks=(await attr('record-marks')).split(',');assert.equal(new Set(marks).size,await val('goal'));}
 async function lose(){while(!await val('phase'))await mistake();assert.equal(await val('phase'),2);assert.equal(await val('seals'),0);}
 async function stale(){
  const p=await mistake();const again=await observed(p.mark);assert.notEqual(again.row,p.row);assert(again.epoch>p.epoch);
  await mistake(p,true);assert.equal(await val('records'),0);return {p,again};
 }
 async function duplicate(){
  const q=await record(),before=await val('accepted'),seals=await val('seals');await choose(q.row,q.mark);await press(16);
  assert.equal(await val('accepted'),before);assert.equal(await val('seals'),seals);assert.equal(await val('duplicates'),1);assert.equal(await val('phase'),0);
 }
 async function start(index=0){await want('scene','title');await press(16);await want('scene','levels');for(let i=0;i<8&&await val('selected')!==index;i++)await press(2);assert.equal(await val('selected'),index);await press(16);await want('scene','field');}
 return {attr,val,want,frame,press,choose,observed,settle,record,mistake,win,lose,stale,duplicate,start,partial:record};
}
