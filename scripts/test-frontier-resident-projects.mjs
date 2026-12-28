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
import {residentWish,residentProject,projectOperation,projectNextTime,validResidentWish} from './residentWishes';
import {residentRoutine,residentsAt,addressKey,dayAt} from './world';
import {townDaybook} from './townDaybook';
import {saveAdventure,loadAdventures,deleteAdventure} from './save';
const check=(b,m)=>{if(!b)throw Error(m)};
const here={world:'bellreach',x:0,y:0};
const make=(location=here,id='project-model')=>{const s=startAdventure({...defaultCharacter(),name:'Mina',portrait:'f1'},id);s.location=location;s.knownTowns[addressKey(location)]=location;return s};
const clock=(s,time)=>({...s,time,lastMealAt:time,frontier:{...s.frontier,hydration:time}});
const act=(s,id,operation)=>({type:'resident-wish',id,operation,revision:s.revision});
const hours=r=>Array.from({length:24},(_,h)=>h).filter(h=>residentRoutine(r,h).working);
const mealHour=r=>r.role==='reader'?19:12;
function step(s,a){const n=play(s,a);check(n!==s,'legal action '+JSON.stringify(a));return n}
function prepare(s,r){const h=hours(r)[0];
 for(let i=0;i<4;i++){s=clock(s,24*i+h);s=step(s,{type:'social',id:r.id,verb:'talk'});}
 s=clock(s,96+h);check(!projectOperation(s.friends[r.id],r,s.time),'first wish required');
 s=step(s,act(s,r.id,'promise'));s=clock(s,120+h);
 const goods={...s.goods};for(const [g,n] of residentWish(s.location,r).costs)goods[g]=n;
 return step({...s,goods},act(s,r.id,'deliver'));
}
function restored(s){const old=loadAdventures().find(x=>x.id===s.id);check(saveAdventure(s,old?.revision??null)==='saved','stage save');const v=loadAdventures().find(x=>x.id===s.id);check(v,'stage restore');return v}
const locations=[[0,0],[-1,0],[1,0],[0,-1],[0,1],[1,-1]].map(([x,y])=>({world:'bellreach',x,y}));
for(const location of locations)for(const r of residentsAt(location)){
 const id=r.id,p=residentProject(r),wish=residentWish(location,r);let s=prepare(make(location),r);
 const completed=s.friends[id].wish.completedAt;
 check(!s.friends[id].wish.project&&play(s,act(s,id,'plan-project'))===s,'same day blocked');
 const first=projectNextTime(s.friends[id],r,s.time);check(dayAt(first)>dayAt(completed)&&!residentRoutine(r,first).working,'next schedule is actual');
 s=clock(s,144+hours(r)[0]);check(play(s,act(s,id,'plan-project'))===s,'working cannot plan');
 s=clock(s,144+mealHour(r));const plan=s; s=step(s,act(s,id,'plan-project'));
 check(s.friends[id].wish.project.plannedAt===plan.time&&s.time===plan.time+1&&s.gold===plan.gold,'plan exact');
 check(play(s,act(s,id,'plan-project'))===s&&play(s,act(s,id,'open-project'))===s,'no skipping or repeats');
 s=clock(s,168+hours(r)[0]);for(const [g,n] of p.costs)s.goods[g]=n;
 const missing={...s,goods:{...s.goods,[p.costs[0][0]]:0}};
 check(play(missing,act(missing,id,'deliver-project'))===missing,'material shortage rejected');
 const different={...s,location:{...location,x:location.x+1}};check(play(different,act(different,id,'deliver-project'))===different,'other town rejected');
 check(play(s,{...act(s,id,'deliver-project'),revision:s.revision-1})===s,'stale action rejected');
 s=restored(s);const before=s;s=step(s,act(s,id,'deliver-project'));
 check(s.friends[id].wish.project.deliveredAt===before.time&&p.costs.every(([g,n])=>s.goods[g]===before.goods[g]-n)&&s.gold===before.gold,'exact delivery');
 check(play(s,act(s,id,'deliver-project'))===s,'delivery not repeated');
 s=clock(s,168+mealHour(r));check(play(s,act(s,id,'open-project'))===s,'same day opening blocked');
 s=clock(s,192+hours(r)[0]);check(play(s,act(s,id,'open-project'))===s,'working opening blocked');
 s=clock(s,192+mealHour(r));s=restored(s);const review=s;s=step(s,act(s,id,'open-project'));
 check(s.friends[id].wish.project.openedAt===review.time&&s.goods[p.reward]===review.goods[p.reward]+1&&s.gold===review.gold&&s.friends[id].trust===Math.min(8,review.friends[id].trust+1),'single review reward');
 check(play(s,act(s,id,'open-project'))===s&&play(clock(s,216+mealHour(r)),act(clock(s,216+mealHour(r)),id,'open-project')).revision===s.revision,'same and later days no reward replay');
 s=restored(s);const rec=s.friends[id];check(rec.wish.project.openedAt===review.time,'completed saved');
 check(!validResidentWish({...rec,wish:{...rec.wish,project:{...rec.wish.project,openedAt:rec.wish.project.deliveredAt}}},id,s.knownTowns,s.time),'same day forged open rejected');
 check(!validResidentWish({...rec,wish:{...rec.wish,project:{...rec.wish.project,deliveredAt:undefined}}},id,s.knownTowns,s.time),'missing prior stage rejected');
 check(!validResidentWish({...rec,wish:{...rec.wish,completedAt:undefined}},id,s.knownTowns,s.time),'wish prerequisite required');
 const tired=clock({...s,hp:1,focus:1},216+mealHour(r)),talk=step(tired,{type:'social',id,verb:'talk'});
 check(talk.hp===1+wish.hp+Number(wish.hp>0)&&talk.focus===1+wish.focus+Number(wish.focus>0),'earned daily recovery');
 check(play(talk,{type:'social',id,verb:'talk'})===talk,'no repeat recovery');
 deleteAdventure(s.id);
}
let current=prepare(make(here,'project-ui'),residentsAt(here)[0]),resident=residentsAt(here)[0],locale=0,epoch=0;
const spec=residentProject(resident);
current=clock(current,144+mealHour(resident));
// Fixtures establish the preceding completed wish and the next-day visit, but every
// project stage, material purchase, waiting until the following day and reward use
// the game's actual state transitions without clock adjustments.
for(const [g] of spec.costs)current.goods[g]=0;
const root=createRoot(document.querySelector('main'));
const send=a=>{const n=play(current,a),ok=n!==current;current=n;render();return ok};
function render(){root.render(<><span hidden data-epoch={epoch}/><PeoplePanel state={current} send={send} t={v=>v[locale]??v[0]} startGuide/></>)}
window.model=()=>current;
window.restToReview=()=>{const start=current.time;for(const hours of [8,8,4,2])current=step(current,{type:'rest',rest:'bench',hours});check(current.time===start+22&&dayAt(current.time)>dayAt(start),'actual rest crosses day');render()};
window.language=i=>{locale=i;render()};
window.buy=()=>{for(const [g,n] of spec.costs)for(let i=0;i<n;i++)current=step(current,{type:'trade',good:g,sell:false});render()};
window.reload=()=>{current=restored(current);epoch++;render();return epoch};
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
  await p.locator('[data-daybook-person="host"][data-daybook-priority="project"]').waitFor();
  await p.locator('[data-daybook-route="host"]').tap();
  await p.locator('[data-project-action="0"]').tap();
  await p.locator('[data-project-action="1"]').waitFor();
  assert.equal(await p.locator('[data-project-action="1"]').isDisabled(),true);
  await p.evaluate(()=>window.buy());
  const nextEpoch=await p.evaluate(()=>window.reload());
  await p.locator('[data-epoch="'+nextEpoch+'"]').waitFor({state:'attached'});
  await p.waitForFunction(()=>document.querySelector('[data-project-action="1"]')?.disabled===false);
  if(process.env.SHOTS){mkdirSync(process.env.SHOTS,{recursive:true});await p.locator('[data-resident-project]').screenshot({path:process.env.SHOTS+'/project-deliver-'+width+'.jpg',type:'jpeg'});}
  await p.locator('[data-project-action="1"]').tap();
  await p.locator('[data-project-action="2"]').waitFor();
  assert.equal(await p.locator('[data-project-action="2"]').isDisabled(),true);
  await p.evaluate(()=>window.restToReview());
  await p.waitForFunction(()=>document.querySelector('[data-project-action="2"]')?.disabled===false);
  await p.locator('[data-project-action="2"]').tap();
  await p.locator('[data-project-complete]').waitFor();
  const endEpoch=await p.evaluate(()=>window.reload());await p.locator('[data-epoch="'+endEpoch+'"]').waitFor({state:'attached'});
  await p.locator('[data-project-complete]').waitFor();
  assert.equal(await p.locator('[data-project-action]').count(),0);
  assert.match(await p.locator('[data-project-reward]').innerText(),/受け取った記念品/);
  if(process.env.SHOTS){await p.locator('[data-resident-project]').scrollIntoViewIfNeeded();await p.screenshot({path:process.env.SHOTS+'/project-done-'+width+'.jpg',type:'jpeg'});}
  await p.evaluate(()=>window.language(1));await p.getByText('Community project completed!',{exact:true}).waitFor();
  await p.evaluate(()=>window.language(2));await p.getByText('きょうどう プロジェクト かんせい！',{exact:true}).waitFor();
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);assert.deepEqual(errors,[]);
  await p.close();console.log('Resident community projects: 36 named residents, legal stages/resources/save and real dialogue '+width+'x'+height+' passed');
 }
}finally{await browser.close();}
