import assert from 'node:assert/strict';
import {rooms,planLander,simulate} from './quiet-moon-landing.mjs';
import {balloonDriver,balloonKeys,balloonSave,balloonTrial,balloonCourts} from './kitten-balloon-rush-driver.mjs';
import {starGridDriver,starGridKeys,starGridSave} from './star-number-grid-rush-driver.mjs';
import {forkDriver,forkKeys,forkSave} from './forkline-rush-driver.mjs';

const moonKeys={1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'};
const moonSave='learning-rogue:quiet-moon-landing:v1';

function moonDriver({host,hold,reach,advance}){
 const read=k=>host.getAttribute('data-moon-'+k);
 const n=async k=>{const v=await read(k);assert.notEqual(v,null,'actual landing '+k);return +v;};
 const want=(k,v)=>reach(async()=>await read(k)===String(v),'landing '+k+'='+v);
 async function press(mask){const lift=await hold(mask);try{await advance(50);}finally{await lift();}await advance(18);}
 async function steps(mask,count){
  const end=await n('ticks')+count,drop=mask?await hold(mask):async()=>{};
  try{
   if(count>1)await advance((count-1)*1000/30);
   for(let i=0;i<7&&await n('ticks')<end&&await n('phase')===0;i++)await advance(16);
   assert.equal(await n('ticks'),end,'exact real touchdown-engine frame');
  }finally{await drop();}
 }
 async function drive(seq){
  for(let i=0;i<seq.length;){let j=i+1;while(j<seq.length&&seq[j]===seq[i])j++;await steps(seq[i],j-i);i=j;}
 }
 const snapshot=()=>host.evaluate(e=>{const d=e.dataset;return {x:+d.moonX,h:+d.moonH,sx:+d.moonSx,sy:+d.moonSy,a:+d.moonA,f:+d.moonF,t:+d.moonTicks,p:+d.moonPhase,r:+d.moonReason};});
 async function land(site){
  const initial=await snapshot(),seq=planLander(rooms[site],initial).seq;await drive(seq);
  await want('phase',1);await want('within',1);await want('reason',0);
 }
 async function tilted(){
  const r=rooms[8],s=await snapshot(),good=planLander(r,s).seq;
  for(let frames=2;frames<5;frames++)for(const bit of [1,2]){
   const changed=good.map((k,i)=>i>=good.length-frames?(k&16)|bit:k);
   if(changed.reduce((a,k)=>simulate(r,a,k),s).r===3){
    await drive(changed);await want('phase',2);await want('reason',3);await want('within',1);return;
   }
  }
  throw Error('no genuine tilt-only contact variation');
 }
 async function hover(){
  const r=rooms[8],seq=[];let v=await snapshot();
  while(v.t<342){const aim=Math.round((v.h-25*12)/16),k=v.sy>aim?16:0;seq.push(k);v=simulate(r,v,k);assert.equal(v.p,0);}
  await drive(seq);await want('phase',0);await want('ticks',342);assert((await n('h'))>0);
 }
 return {read,n,want,press,steps,land,tilted,hover};
}

export const batch89Modes=[
 {id:"yard/pocket-quiet-moon-landing",path:"quiet-moon-landing",type:"moonlanding",shell:".quiet-moon-landing",attr:"data-moon-",control:"data-moon-control",title:"[data-moon-scene=\"title\"]",titleName:"Lunar Lander Artemis IV",author:"Karl P. Williams",titleDisplay:"Quiet Moon Landing Lab",selection:"sites",stage:"stage",cut:"cut",cutPhase:3, keys:moonKeys,save:moonSave,driver:moonDriver,play:(g,i)=>g.land(i),cases:["tilt","off-pad","overspeed","brake","hover-clock","side-thrust"]},
 {id:"gym/pocket-kitten-balloon-relay",path:"kitten-balloon-relay",type:"kittenballoon",shell:".kitten-balloon-relay",attr:"data-kitten-",control:"data-kitten-control",title:"[data-kitten-scene=\"title\"]",titleName:"Chri-Bocchi Cat",author:"OBONO",titleDisplay:"Kitten Balloon Relay",selection:"routes",stage:"stage",cut:"cut",cutPhase:3, keys:balloonKeys,save:balloonSave,driver:balloonDriver,play:(g,i)=>g.court(i===8?balloonTrial:balloonCourts[i]),cases:["wrong-height","wrong-angle","partial","idle","host-clock","no-paddle"]},
 {id:"lab/pocket-star-number-grid",path:"star-number-grid",type:"starnumber",shell:".star-number-grid",attr:"data-star-grid-",control:"data-star-grid-control",title:"[data-star-grid-scene=\"title\"]",titleName:"Sudoku-NBP",author:"Neil Pierson",titleDisplay:"Star Number Grid",selection:"levels",stage:"room",cut:"host-cut",cutPhase:3, keys:starGridKeys,save:starGridSave,driver:starGridDriver,play:(g,i)=>g.solve(i===8?-1:i),cases:["clash","given","partial","erase","idle","host-clock"]},
 {id:"yard/pocket-forkline-rally",path:"forkline-rally",type:"forkline",shell:".forkline-rally",attr:"data-forkline-",control:"data-forkline-control",title:"[data-forkline-scene=\"title\"]",titleName:"Randocity",author:"pmwasson",titleDisplay:"Forkline Rally",selection:"routes",stage:"stage",cut:"cut",cutPhase:2, keys:forkKeys,save:forkSave,driver:forkDriver,play:(g,i)=>g.finish(i),cases:["partial","no-choice","slow-road","brake","idle","host-clock"]},
];

export function batch89Cases(){
 const others=[[390,844,true],[320,568,true],[844,390,true],[414,896,true],[1280,800,false],[932,430,true]];
 return batch89Modes.flatMap(mode=>[
  [1280,800,false,true,mode,false,false,false,null,null,null,null,'solve'],
  [568,320,true,true,mode,false,false,false,null,null,null,null,'solve'],
  ...mode.cases.map((test,i)=>[...others[i],false,mode,true,false,false,null,null,null,null,test]),
 ]);
}

export async function playBatch89Short({mode,test,driver:g,advance,hold,host,page,state,playAt,wins,saved,record,reach,proof}){
 await g.want('scene','field');await host.focus();
 // Null transient frames from loading are not playable and must never qualify.
 if(mode.type==='moonlanding')await reach(async()=>await g.n('f')>0,'moon flight ready');
 if(mode.type==='kittenballoon')await reach(async()=>await g.n('player')>=0,'kitten court ready');
 if(mode.type==='starnumber')await g.want('empty',2);
 if(mode.type==='forkline')await reach(async()=>await g.n('eta')>0,'route computer ready');
 assert.equal(await saved(),null);assert.equal(await record(),null);
 const elapsed=async()=>await page.evaluate(()=>performance.now())-playAt;
 const late=async()=>{await advance(Math.max(0,11_100-await elapsed()));await g.want('phase',0);assert.equal((await state()).tag,'play','real cabinet is still interactive before the host cutoff');};
 const holding=async(mask,ms)=>{const release=await hold(mask);try{await advance(ms);}finally{await release();}};
 const moonContact=async mask=>{const release=await hold(mask);try{await g.want('phase',2);}finally{await release();}};
 if(wins){
  await mode.play(g,8);await reach(async()=>!!await saved(),'the complete actual trial discovers this cabinet');
 }else if(mode.type==='moonlanding'){
  if(test==='tilt')await g.tilted();
  else if(test==='off-pad'){await moonContact(1);await g.want('within',0);await g.want('reason',1);}
  else if(test==='brake'){await moonContact(32);await g.want('within',1);await g.want('reason',2);}
  else if(test==='overspeed'){await g.want('reason',2);await g.want('within',1);}
  else if(test==='side-thrust'){await g.steps(2,6);assert(await g.n('x')>64*12);await g.want('phase',2);}
  else if(test==='hover-clock'){await g.hover();assert.equal((await state()).tag,'play','the 342-frame flight is still live shortly before the host deadline');}
 }else if(mode.type==='kittenballoon'){
  if(test==='wrong-height'||test==='wrong-angle'){await g.wrongTrial(test==='wrong-height');await g.want('cargo',0);}
  else if(test==='partial'){await g.court(balloonTrial,1);await g.want('cargo',1);await proof('actual-first-hoop');}
  else if(test==='no-paddle'){await g.aim(44);await g.want('player',44);await g.want('cargo',0);}
  else if(test==='host-clock'){
   await g.aim(56);const drop=await hold(32);
   try{await late();assert((await g.n('returns'))>1);await g.want('cargo',0);await advance(1300);}finally{await drop();}
  }
 }else if(mode.type==='starnumber'){
  if(test==='clash'){await g.write(2,1);assert.equal(await g.n('clash'),65);await g.want('empty',2);}
  else if(test==='given'){await g.write(1,4);await g.want('cells','1200341221434321');}
  else if(test==='partial'||test==='erase'){
   await g.write(2,3);await g.want('empty',1);await proof('actual-first-cell');
   if(test==='erase'){await g.write(2,0);await g.want('empty',2);}
  }else if(test==='host-clock'){await late();await g.aim(3);await g.want('ticks',-1);}
 }else if(mode.type==='forkline'){
  if(test==='partial'){await g.leg(8);await g.want('segment',1);await proof('actual-first-fork');}
  else if(test==='no-choice'){await g.holdWithoutSecondChoice();await g.want('segment',1);}
  else if(test==='brake'){
   await g.press(8);await holding(16,240);assert((await g.n('speed'))>0);
   await holding(32,150);await g.want('speed',0);await g.want('segment',0);
  }else if(test==='slow-road'){
   await g.leg(4);await g.want('segment',1);await g.press(8);
   await holding(16,Math.max(100,11_500-await elapsed()));await g.want('phase',0);
  }else if(test==='host-clock'){await late();await g.press(8);await g.want('choice',1);}
 }else throw Error('unknown batch-89 trial: '+mode.type);
 if(!wins)assert.equal(await saved(),null,'no partial or failed trial qualifies');
 assert.equal(await record(),null,'short trial must not write its independent full save');
}

export async function assertBatch89Verdict({mode,test,wins,driver:g,verdict,page,playAt,record,saved}){
 const nativeLoss=!wins&&((mode.type==='moonlanding'&&test!=='hover-clock')||(mode.type==='kittenballoon'&&test!=='host-clock'));
 const outcome=await verdict.getAttribute('data-outcome'),dt=await page.evaluate(()=>performance.now())-playAt;
 assert.equal(outcome,wins?'clear':nativeLoss?'mistake':'time',mode.type+' '+test+' objective host result');
 await g.want('phase',wins?1:nativeLoss?2:mode.cutPhase);
 if(!wins&&!nativeLoss){
  await g.want(mode.cut,1);assert(dt>=11_500&&dt<=15_000,'actual eleven-to-twelve-second hold resolves only on host deadline: '+dt);
 } else assert(dt<11_950,'actual outcome precedes host deadline: '+dt);
 if(!wins)assert.equal(await saved(),null);
 assert.equal(await record(),null);
}

export async function enterBatch89Full(mode,g,host,index=0){
 await g.want('scene','title');await host.focus();await g.press(16);await g.want('scene',mode.selection);await g.want(mode.stage,index);
 await g.press(16);await g.want('scene','field');await g.want(mode.stage,index);
}
export async function playBatch89Full({mode,driver:g,host,page,act,library,card,reach,saved,record,proof,width,height}){
 assert.equal(await record(),null,'full progress absent before archive play');
 const back=page.locator('[data-asr-library-back]');assert.equal(await back.count(),1);
 for(const n of ['SOURCE.txt','COPYING.txt','BUILD.txt'])assert.equal(await host.locator('a[href$="'+n+'"]').count(),1);
 const screen=await host.locator('canvas').boundingBox();assert(screen&&Math.abs(screen.width/screen.height-2)<.04);
 if(width>height)assert(Math.abs(screen.x+screen.width/2-width/2)<1.5);
 await enterBatch89Full(mode,g,host);await mode.play(g,0);await g.want('phase',1);
 const points=await g.n('score'),expected=await record();
 assert(points>0);assert.equal(expected?.open,2);
 if(mode.type==='forkline')assert(expected.records[0]>0);else assert.equal(expected.best,points);
 await reach(async()=>(await saved())?.best===points,'full clear stores the actual score on its Rush card');
 await act(back);await card.waitFor();await reach(()=>card.evaluate(el=>el===document.activeElement),'Return restores focus to the exact archive card');
 await page.reload({waitUntil:'domcontentloaded',timeout:90_000});await library();await act(card);
 await g.want('scene','title');await g.want('open',2);await enterBatch89Full(mode,g,host,1);
 assert.deepEqual(await record(),expected);await proof('actual-saved-full-stage-two');
}
