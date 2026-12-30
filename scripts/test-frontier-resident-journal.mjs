// Close the actual accepted NPC exchange before the legacy action sequence continues.
async function closeNpcExchange(page,event){
 const conversation=page.locator('[data-frontier-npc-conversation][data-frontier-npc-event="'+event+'"]');
 await conversation.waitFor({state:'visible'});
 await conversation.locator('[data-frontier-npc-close]').click();
 await conversation.waitFor({state:'hidden'});
}

import {build} from 'esbuild';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {existsSync,mkdirSync} from 'node:fs';
const dir='src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:`
import React from 'react';
import {createRoot} from 'react-dom/client';
import {PeoplePanel} from './Town';
import {adventureTransition as play} from './engine';
import {defaultCharacter,startAdventure} from './state';
import {residentDialogue,residentMoment,MOMENTS} from './residentJournal';
import {residentsAt,dayAt} from './world';
import {saveAdventure,loadAdventures,deleteAdventure} from './save';
const check=(b,m)=>{if(!b)throw Error(m)};
const make=()=>startAdventure({...defaultCharacter(),name:'Mina',portrait:'f1'},'moments');
const clock=(s,time)=>({...s,time,lastMealAt:time});
let s=make();
const people=residentsAt(s.location);
for(const [x,y] of [[0,0],[-1,0],[1,0],[0,-1],[0,1],[1,-1]]){
 const residents=residentsAt({world:s.location.world,x,y});
 check(new Set(residents.map(r=>r.id)).size===6,'six residents per region');
 for(const r of residents)for(const m of MOMENTS)check(Array.from({length:24},(_,h)=>h).some(h=>residentMoment(r,h)===m&&residentDialogue(clock(s,h),r)?.length===3),'localized moment available');
}
for(const r of people){
 const hours=MOMENTS.map(m=>Array.from({length:24},(_,h)=>h).find(h=>residentMoment(r,h)===m));
 check(hours.every(h=>h!==undefined),'all real moments for '+r.role);
 const lines=hours.map(h=>residentDialogue(clock(s,h),r)[0]);
 check(new Set(lines).size===3,'distinct moments');
 let a=clock(make(),hours[0]);a.inspiration=0;
 const talk={type:'social',id:r.id,verb:'talk'};
 const visited=play(a,talk);
 check(visited!==a&&visited.friends[r.id].dailyMoments===1&&visited.time===hours[0]+1,'first talk records real context');
 check(play(visited,talk)===visited,'same day rejected');
 a=clock(visited,24+hours[1]);const meal=play(a,talk);
 check(meal.friends[r.id].dailyMoments===3&&meal.inspiration===0,'meal and no early reward');
 check(saveAdventure(meal,null)==='saved','save journal');
 a=loadAdventures().find(x=>x.id===meal.id);
 check(a?.friends[r.id].dailyMoments===3,'restore journal');
 const rest=play(clock(a,48+hours[2]),talk);
 check(rest.friends[r.id].dailyMoments===7&&rest.inspiration===1,'three context reward');
 const again=play(clock(rest,72+hours[0]),talk);
 check(again.friends[r.id].dailyMoments===7&&again.inspiration===1,'reward only once');
 check(play(clock(again,96+Array.from({length:24},(_,h)=>h).find(h=>!residentMoment(r,h))),talk).friends[r.id].dailyMoments===7,'asleep unchanged');
 const known=clock({...again,friends:{...again.friends,[r.id]:{...again.friends[r.id],trust:8}}},hours[0]);
 check(residentDialogue(known,r)[0]!==lines[0],'friendship dialogue');
 const old={...again,friends:{...again.friends,[r.id]:{...again.friends[r.id]}}};delete old.friends[r.id].dailyMoments;
 check(saveAdventure(old,meal.revision)==='saved'&&loadAdventures().find(x=>x.id===old.id)?.friends[r.id].dailyMoments===undefined,'legacy save');
 const invalid={...old,friends:{...old.friends,[r.id]:{...old.friends[r.id],dailyMoments:8}}};
 check(saveAdventure(invalid,old.revision)==='unavailable','reject invalid journal');deleteAdventure(old.id);
}
let current=clock(make(),8),root=createRoot(document.querySelector('main'));
const send=a=>{const old=current;current=play(current,a);render();return old!==current};
function render(){root.render(<PeoplePanel state={current} send={send} t={v=>v[0]}/>)}
window.model=()=>current;
window.setTime=h=>{current=clock(current,h);render()};
window.reload=()=>{check(saveAdventure(current,null)==='saved','save ui');current=loadAdventures().find(x=>x.id===current.id);render()};
render();
`},bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
try{
 for(const [width,height] of [[568,320],[390,844],[844,390],[1200,850]]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});
  const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  await p.route('**/*',r=>{const path='public'+new URL(r.request().url()).pathname;
   if(path==='public/')return r.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#172d30;color:white;font-family:sans-serif}main{padding:8px;max-width:900px;margin:auto}</style><div class="sa-app sa-playing"><main class="sa-main"></main></div>'});
   return existsSync(path)?r.fulfill({path}):r.abort();});
  await p.goto('http://localhost/');await p.addStyleTag({path:dir+'/adventure.css'});await p.addScriptTag({content:outputFiles[0].text});
  await p.locator('[data-resident-journal]').waitFor();
  const img=await p.locator('.sa-resident-portrait').evaluate(async el=>{const img=new Image();img.src=getComputedStyle(el).backgroundImage.slice(5,-2);await img.decode();return img.naturalWidth;});
  assert.ok(img>0,'real role atlas loaded');
  assert.equal(await p.locator('[data-resident-moment][data-seen="true"]').count(),0);
  await p.locator('[data-resident-talk]').tap();await closeNpcExchange(p,'talk');
  await p.locator('[data-resident-moment="work"][data-seen="true"]').waitFor();
  assert.equal(await p.locator('[data-resident-talk]').isDisabled(),true);
  await p.evaluate(()=>window.setTime(36));await p.locator('[data-resident-talk]').tap();await closeNpcExchange(p,'talk');
  await p.locator('[data-resident-moment="meal"][data-seen="true"]').waitFor();
  await p.evaluate(()=>window.reload());await p.locator('[data-resident-moment="meal"][data-seen="true"]').waitFor();
  await p.evaluate(()=>window.setTime(69));await p.locator('[data-resident-talk]').tap();await closeNpcExchange(p,'talk');
  await p.getByText('思い出完成！').waitFor();
  assert.equal(await p.locator('[data-resident-moment][data-seen="true"]').count(),3);
  await p.evaluate(()=>window.setTime(80));await p.locator('[data-resident-talk]').tap();await closeNpcExchange(p,'talk');
  await p.getByText('あなたの足音だけは、戸が開く前からわかるよ。').waitFor();
  if(process.env.SHOTS){mkdirSync(process.env.SHOTS,{recursive:true});await p.locator('.sa-npc-head').scrollIntoViewIfNeeded();await p.screenshot({path:process.env.SHOTS+'/resident-journal-'+width+'.jpg',type:'jpeg'});}
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
  assert.deepEqual(errors,[]);
  await p.close();console.log('Resident journal '+width+'x'+height+' passed');
 }
}finally{await browser.close();}
