import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {existsSync,mkdirSync} from 'node:fs';
const dir='src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:`
import {createRoot} from 'react-dom/client';
import {WorldMap} from './Town';
import {FieldNotes} from './FieldworkPanel';
import {adventureTransition as play} from './engine';
import {dailyEcology,ecologyRecord} from './ecology';
import {habitatView,habitatGrowth,validHabitats,HABITAT_GOAL,HABITAT_YIELD,HABITATS} from './habitatRecovery';
import {startAdventure,defaultCharacter} from './state';
import {ACADEMY_WORLD,addressKey,townAt,dayAt,weatherIndexAt} from './world';
import {saveAdventure,loadAdventures,deleteAdventure} from './save';
import {SCHOOL_ADVENTURE_SAVE_KEY,SCHOOL_ADVENTURE_PENDING_KEY} from '../schoolTrpgSave';
const root=createRoot(document.querySelector('main'));let s,lang=0,key=0,screen='map',target=null;const t=v=>v[lang]??v[0];
const check=(v,m)=>{if(!v)throw Error(m)},coords=[[0,0],[-1,0],[1,0],[0,-1],[0,1],[1,-1]];
function fresh(x,y,day=1,id='habitat-proof'){
 const s=startAdventure({...defaultCharacter(),name:'Field keeper',portrait:'f1',deathRule:'return-town'},id);
 s.location={world:ACADEMY_WORLD,x,y};s.knownTowns[addressKey(s.location)]=s.location;s.homeGate={...s.location};s.frontier.anchor={...s.location};
 s.time=(day-1)*24+9;s.lastMealAt=s.time;s.frontier.hydration=s.time;s.goods.ration=80;s.goods.seed=10;s.goods.timber=10;s.goods.thread=10;s.gold=1000;return s;
}
const act=(s,choice,extras={})=>{const site=dailyEcology(s);return play(s,{type:'ecology',choice,cell:site?.cell??12,day:site?.day??dayAt(s.time),event:false,revision:s.revision,...extras})};
const go=(s,a)=>{const n=play(s,a);check(n!==s,'rejected '+JSON.stringify(a));return n};
function sleepTo(s,day){if(s.ecologyTrail)s=go(s,{type:'leave-ecology'});while(dayAt(s.time)<day){if(s.time-s.lastMealAt>=8)s=go(s,{type:'use',good:'ration'});s=go(s,{type:'rest',rest:'inn'});}return s}
const clear=()=>{localStorage.removeItem(SCHOOL_ADVENTURE_SAVE_KEY);localStorage.removeItem(SCHOOL_ADVENTURE_PENDING_KEY)};
function reload(s){check(saveAdventure(s,null)==='saved','save');const n=loadAdventures().find(a=>a.id===s.id);check(n,'read');deleteAdventure(n.id);return n}
window.verify=()=>{
 let count=0;const durations=new Set();
 for(const [x,y] of coords)for(const day of [1,8,15,22]){
  clear();let s=fresh(x,y,day,'model-habitat'),v=habitatView(s),region=v.biome,spec=v.spec;
  check(!reload(s).fieldwork.habitats,'old save unchanged');
  check(act(s,'habitat-tend')===s&&act(s,'habitat-harvest')===s&&act(s,'habitat-start',{revision:s.revision-1})===s&&act(s,'habitat-start',{cell:12})===s,'unstarted or stale guard');
  let b=act(s,'habitat-start');check(b!==s&&b.time===s.time+1&&b.fieldwork.habitats[region].cycles===0,'plan');
  check(JSON.stringify(s.goods)===JSON.stringify(b.goods)&&ecologyRecord(b).observed===1&&!dailyEcology(b),'daily shared with observation');
  check(act(b,'habitat-tend')===b&&act(b,'harvest')===b,'same day blocked');s=reload(b);
  s=sleepTo(s,day+1);v=habitatView(s);check(v.tend,'later care');
  const wrong=structuredClone(s);wrong.location={...wrong.location,x:wrong.location.x+1};while(townAt(wrong.location).biome!==region)wrong.location.x++;check(act(wrong,'habitat-tend')===wrong,'other town not allowed');
  const poor=structuredClone(s);poor.goods[spec.material]=0;check(act(poor,'habitat-tend')===poor,'material required');
  b=act(s,'habitat-tend');check(b!==s&&b.goods[spec.material]===s.goods[spec.material]-1&&b.time===s.time+1,'care cost');s=reload(b);
  let g=habitatView(s).growth;const tended=habitatView(s).record.tendedAt;durations.add(g.readyDay-dayAt(tended));check(g.points===0&&g.readyDay>=dayAt(tended)+2&&g.readyDay<=dayAt(tended)+4,'climate schedule');
  for(let k=dayAt(tended)+1;k<g.readyDay;k++){const part=sleepTo(s,k);check(act(part,'habitat-harvest')===part&&act(part,'habitat-preserve')===part,'premature recovery blocked');const points=habitatGrowth(s.location,tended,k).points;check(points<HABITAT_GOAL,'progress grows');}
  s=sleepTo(s,g.readyDay);check(habitatView(s).phase==='ready','maturity');
  const normal=act(s,'harvest');check(normal!==s,'ordinary harvest remains available');
  const preserved=act(s,'habitat-preserve'),harvested=act(s,'habitat-harvest');
  check(preserved!==s&&harvested!==s&&preserved.fieldwork.standing[region]===2&&JSON.stringify(preserved.goods)===JSON.stringify(s.goods)&&harvested.goods[spec.output]===s.goods[spec.output]+HABITAT_YIELD,'distinct outcomes');
  check(harvested.fieldwork.habitats[region].cycles===1&&act(harvested,'habitat-harvest')===harvested&&act(preserved,'habitat-start')===preserved,'no replay');
  for(const mutate of [r=>r.tendedAt=r.startedAt,r=>r.finishedAt=r.tendedAt,r=>r.cycles=9999,r=>r.place.x+=99999]){
   const bad=structuredClone(harvested);mutate(bad.fieldwork.habitats[region]);check(saveAdventure(bad,null)==='unavailable','corrupt receipt');
  }
  s=reload(harvested);s=sleepTo(s,dayAt(s.time)+1);s=act(s,'habitat-start');check(habitatView(s).record.cycles===1&&habitatView(s).phase==='observe','new cycle retains count');
  count++;
 }
 check(durations.size>=2,'climate/season affect actual waiting');return {count,durations:[...durations].sort()};
};
const render=()=>root.render(screen==='journal'?<FieldNotes s={s} send={send} t={t} guideMap={a=>{target=a;screen='map';key++;render()}}/>:<WorldMap key={key} state={s} send={send} t={t} destination={target??undefined}/>);
const send=a=>{const old=s;s=play(s,a);if(s===old)return false;if(saveAdventure(s,old.revision)!=='saved')throw Error('runtime save');render();return true};
window.reset=(x,y,locale)=>{clear();s=fresh(x,y);lang=locale;screen='map';key++;check(saveAdventure(s,null)==='saved','initial save');render()};
window.read=()=>({site:dailyEcology(s),record:habitatView(s).record,view:habitatView(s),goods:s.goods,time:s.time,revision:s.revision,location:s.location,standing:s.fieldwork.standing,return:s.ecologyTrail?.cell});
window.reopen=()=>{s=loadAdventures()[0];key++;render()};
window.wait=day=>{const old=s;s=sleepTo(s,day);check(saveAdventure(s,old.revision)==='saved','save waiting');key++;render()};
window.journal=()=>{screen='journal';render()};
`},bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']});
const shots=process.env.SHOTS;if(shots)mkdirSync(shots,{recursive:true});
try{
for(const [width,height,x,y,lang,choice] of [[568,320,0,1,1,'harvest'],[390,844,-1,0,0,'preserve'],[844,390,1,0,2,'harvest'],[1200,850,0,-1,0,'preserve']]){
 const p=await browser.newPage({viewport:{width,height},hasTouch:width<1200,isMobile:width<1200,reducedMotion:'reduce'});p.setDefaultTimeout(30000);
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.route('**/*',route=>{const f='public'+new URL(route.request().url()).pathname;return f==='public/'?route.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><div class="sa-app sa-playing"><main class="sa-main" data-town-view></main></div>'}):existsSync(f)?route.fulfill({path:f}):route.abort()});
 await p.goto('http://localhost/');for(const css of ['adventure.css','frontierLayout.css','frontierCombat.css','frontierParameters.css'])await p.addStyleTag({path:dir+'/'+css});await p.addScriptTag({content:outputFiles[0].text});
 if(width===568){const m=await p.evaluate(()=>window.verify());assert.equal(m.count,24);assert(m.durations.length>=2);console.log('Model cycles and climate durations',m)}
 await p.evaluate(args=>window.reset(...args),[x,y,lang]);const read=()=>p.evaluate(()=>window.read());
 const click=async l=>{await l.scrollIntoViewIfNeeded();if(width===1200)await l.click();else await l.tap()};
 const shot=async name=>{if(shots)await p.screenshot({path:shots+'/habitat-'+name+'-'+width+'x'+height+'.jpg',type:'jpeg',quality:85})};
 const panel=p.locator('[data-habitat-panel]');
 async function find(){
  await click(p.locator('[data-enter-trail]'));const before=await read(),target=p.locator('[data-ecology-route]');
  assert.equal(await target.getAttribute('data-ecology-route'),String(before.site.cell));await click(target);
  await p.locator('[data-trail="'+before.site.cell+'"]').waitFor();await p.locator('[data-ecology-marker]').waitFor();
  await p.locator('[data-ecology-marker] image').evaluate(async el=>{const im=new Image();im.src=el.href.baseVal;await im.decode()});
  await shot('field');await click(target);await panel.waitFor();if(!await panel.getAttribute('open')&&await panel.evaluate(el=>!el.open))await click(panel.locator('summary'));
  return before;
 }
 const input=id=>panel.locator('[data-habitat-action=habitat-'+id+']');
 async function leave(){
  await click(p.locator('[data-ecology-close]'));await click(p.locator('[data-leave-trail]'));await p.locator('[data-enter-trail]').waitFor();
 }
 const initial=await find();await click(input('start'));await p.waitForFunction(()=>window.read().record?.startedAt!==undefined);
 assert.equal((await read()).view.phase,'observe');assert(await input('tend').isDisabled());await panel.scrollIntoViewIfNeeded();await shot('plan');
 const planned=await read();await p.evaluate(()=>window.reopen());await panel.waitFor();assert.deepEqual(await read(),planned);
 await leave();await p.evaluate(day=>window.wait(day),initial.site.day+1);
 const beforeCare=await find();assert(await input('tend').isEnabled());await click(input('tend'));await p.waitForFunction(()=>window.read().record?.tendedAt!==undefined);
 const tended=await read(),material=tended.view.spec.material;assert.equal(tended.goods[material],beforeCare.goods[material]-1);assert.equal(tended.view.growth.points,0);
 await panel.scrollIntoViewIfNeeded();await shot('growing');await leave();
 await p.evaluate(()=>window.journal());const guide=p.locator('[data-habitat-guide]');await guide.waitFor();await shot('journal');await click(guide);await p.locator('[data-enter-trail]').waitFor();
 await p.evaluate(day=>window.wait(day),tended.view.growth.readyDay);
 const matured=await find();assert.equal(matured.view.phase,'ready');assert(await input('harvest').isEnabled()&&await input('preserve').isEnabled());await panel.scrollIntoViewIfNeeded();await shot('ready');
 await click(input(choice));await p.waitForFunction(()=>window.read().record?.finishedAt!==undefined);const done=await read();
 assert.equal(done.record.outcome,choice);assert.equal(done.record.cycles,1);if(choice==='harvest')assert.equal(done.goods[done.view.spec.output],matured.goods[done.view.spec.output]+2);else assert.equal(done.standing[done.view.biome],2);
 await panel.scrollIntoViewIfNeeded();await shot('complete');await p.evaluate(()=>window.reopen());await panel.waitFor();assert.deepEqual(await read(),done);
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);assert.deepEqual(errors,[]);
 console.log('PASS actual ecology walking, restoration, climate wait, decision, journal map and save',done.view.biome,width,height,choice);await p.close();
}
}finally{await browser.close()}
