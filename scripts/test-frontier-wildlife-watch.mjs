import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {existsSync,mkdirSync} from 'node:fs';
const dir='src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:`
import React from 'react';
import {createRoot} from 'react-dom/client';
import {WorldMap,PeoplePanel} from './Town';
import {FieldNotes} from './FieldworkPanel';
import {adventureTransition as play} from './engine';
import {wildlifeGeometry,wildlifeSite,wildlifeRecord,wildlifeQuote,wildlifeReport,wildlifeAtlas,WILDLIFE_ATLAS} from './wildlifeWatch';
import {FOES} from './content';
import {startAdventure,defaultCharacter} from './state';
import {ACADEMY_WORLD,addressKey,townAt,residentsAt,dayAt} from './world';
import {landscape,neighbors} from './landscape';
import {dailySurface,surfaceEncounterMembers,surfaceTrailPath} from './outdoor';
import {saveAdventure,loadAdventures} from './save';
import {SCHOOL_ADVENTURE_SAVE_KEY,SCHOOL_ADVENTURE_PENDING_KEY} from '../schoolTrpgSave';
const root=createRoot(document.querySelector('main'));
const check=(v,m)=>{if(!v)throw Error(m)};
const coords=[[0,0],[-1,0],[1,0],[0,-1],[0,1],[1,-1]];
const fresh=(x=0,y=0,day=1)=>{const s=startAdventure({...defaultCharacter(),name:'Creature Watch',portrait:'f1',deathRule:'return-town'},'wildlife-proof');s.location={world:ACADEMY_WORLD,x,y};s.knownTowns[addressKey(s.location)]={...s.location};s.homeGate={...s.location};s.frontier.anchor={...s.location};s.time=(day-1)*24+9;s.lastMealAt=s.time;s.frontier.hydration=s.time;return s};
function clear(){localStorage.removeItem(SCHOOL_ADVENTURE_SAVE_KEY);localStorage.removeItem(SCHOOL_ADVENTURE_PENDING_KEY)}
const keeper=s=>residentsAt(s.location).find(r=>r.role==='keeper');
window.verify=()=>{let regions=0,variants=new Set(),choices=0;for(const [x,y] of coords){for(const day of [1,2,8,9,15,16,22,23]){const s=fresh(x,y,day),site=wildlifeSite(s);check(site,'actual site '+x+','+y+' day '+day);const field=landscape(townAt(s.location).biome,x,y),hunt=dailySurface(s),blocked=new Set(hunt?surfaceEncounterMembers(hunt).map(v=>v.cell):[]);check(FOES[site.template].theme===townAt(s.location).biome&&!FOES[site.template].warden,'actual species');check(new Set([site.sign,site.lookout,site.creature]).size===3&&neighbors(site.lookout).includes(site.creature),'physical positions');check(surfaceTrailPath(field,12,site.sign,blocked).length&&surfaceTrailPath(field,site.sign,site.lookout,new Set([...blocked,site.creature])).length,'reachable');
 variants.add(site.template);regions++;
 if(day!==1&&day!==8)continue;
 const track={type:'wildlife-track',cell:site.sign,time:s.time};check(play(s,{...track,cell:12})===s,'wrong sign');const traced=play(s,track);check(traced!==s&&wildlifeSite(traced).cell===site.lookout,'lookout revealed');
 clear();check(saveAdventure(traced,null)==='saved'&&JSON.stringify(loadAdventures()[0].fieldwork.wildlife)===JSON.stringify(traced.fieldwork.wildlife),'track save');
 for(const mode of ['brief','patient']){const a={type:'wildlife-observe',cell:site.lookout,time:traced.time,mode};check(play(traced,{...a,cell:site.creature})===traced,'no remote observation');const observed=play(traced,a),r=wildlifeRecord(observed);check(r.mode===mode&&observed.gold===traced.gold,'no early reward');check(play(observed,{...a,time:observed.time})===observed,'no repeated watch');
 const person=keeper(observed),report=wildlifeReport(observed,person),f={type:'wildlife-file',time:observed.time,reporter:person.id,observedAt:r.observedAt};check(report.ready&&play(observed,{...f,reporter:'fake'})===observed,'valid keeper only');const filed=play(observed,f);check(filed.gold===observed.gold+report.gold&&filed.fieldwork.standing[townAt(s.location).biome]===report.standing,'exact reward and standing');check(play(filed,{...f,time:filed.time})===filed&&!wildlifeSite(filed),'daily cap');
 clear();check(saveAdventure(filed,null)==='saved'&&JSON.stringify(loadAdventures()[0].fieldwork.wildlife)===JSON.stringify(filed.fieldwork.wildlife),'file save');
 const forged=structuredClone(filed);forged.fieldwork.wildlife[townAt(s.location).biome].gold++;check(saveAdventure(forged,filed.revision)==='unavailable','forgery rejected');choices++;
 }
 }}return {regions,variants:variants.size,choices}};
window.verifyAtlas=()=>{let s=fresh(),states=0;
 const visit=(x,y,day,mode)=>{s.location={world:ACADEMY_WORLD,x,y};s.knownTowns[addressKey(s.location)]={...s.location};s.time=(day-1)*24+9;s.lastMealAt=s.time;s.frontier.hydration=s.time;s.fatigue=0;
 const site=wildlifeSite(s);check(site,'weekly site');s=play(s,{type:'wildlife-track',cell:site.sign,time:s.time});s=play(s,{type:'wildlife-observe',cell:site.lookout,time:s.time,mode});const person=keeper(s),r=wildlifeRecord(s),q=wildlifeReport(s,person);check(q?.ready,'file ready');const old=s;s=play(s,{type:'wildlife-file',time:s.time,reporter:person.id,observedAt:r.observedAt});check(s!==old,'file succeeded');clear();check(saveAdventure(s,null)==='saved','atlas save');s=loadAdventures()[0];states++;return q.discovery;};
 let day=1;for(const [x,y] of coords){check(visit(x,y,day,'brief').kind==='new','new');check(visit(x,y,day+7,'brief').kind==='new','second species');day+=14;}
 check(Object.keys(wildlifeAtlas(s)).length===12&&WILDLIFE_ATLAS.length===12,'atlas complete');
 for(const [x,y] of coords){check(visit(x,y,day,'patient').kind==='upgrade','upgrade');check(visit(x,y,day+7,'patient').kind==='upgrade','upgrade second');day+=14;}
 check(Object.values(wildlifeAtlas(s)).every(r=>r.mode==='patient'),'all detailed');
 check(visit(0,0,day,'brief').kind==='known'&&Object.values(wildlifeAtlas(s)).every(r=>r.mode==='patient'),'no downgrade/reward');
 const forged=structuredClone(s);Object.values(forged.fieldwork.wildlifeAtlas)[0].gold++;check(saveAdventure(forged,s.revision)==='unavailable','forged archived report rejected');
 const older=structuredClone(s);delete older.fieldwork.wildlifeAtlas;clear();check(saveAdventure(older,null)==='saved','old save valid');const old=loadAdventures()[0];check(Object.keys(wildlifeAtlas(old)).length===6,'old reports visible');return states;
};
let s,key=0,which='map';const t=v=>v[window.testLang??1]??v[0];
function Fixture({generation,view}){React.useLayoutEffect(()=>{window.committed=generation},[generation]);return view;}
function render(){root.render(<Fixture generation={key} view={which==='map'?<WorldMap key={key} state={s} t={t} send={send}/>:which==='people'?<PeoplePanel key={key} state={s} t={t} send={send}/>:<FieldNotes s={s} t={t} send={send}/>}/>)}
document.querySelector('[data-test-map]').onclick=()=>{which='map';key++;render()};
document.querySelector('[data-test-people]').onclick=()=>{which='people';key++;render()};
document.querySelector('[data-test-notes]').onclick=()=>{which='notes';key++;render()};
function send(a){const old=s;s=play(s,a);if(s===old)return false;if(saveAdventure(s,old.revision)!=='saved')throw Error('save failed');render();return true;}
window.reset=(x,y,day)=>{clear();s=fresh(x,y,day);which='map';key++;saveAdventure(s,null);render()};
window.reopen=()=>{s=loadAdventures()[0];key++;render();return key};
window.data=()=>({site:wildlifeSite(s),record:wildlifeRecord(s),gold:s.gold,time:s.time,standing:s.fieldwork.standing,keeper:keeper(s).id,quote:wildlifeReport(s,keeper(s)),biome:townAt(s.location).biome,atlas:wildlifeAtlas(s)});window.reset(0,0,1);
`},bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
const shots=process.env.SHOTS;if(shots)mkdirSync(shots,{recursive:true});
try{
 for(const [width,height,x,y,day] of [[390,844,-1,0,1],[844,390,1,0,8],[568,320,0,-1,1],[1200,850,1,-1,8]].filter(([w])=>!process.env.SIZES||process.env.SIZES.split(',').includes(String(w)))){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'}),errors=[];p.setDefaultTimeout(60000);
  p.on('pageerror',e=>errors.push(e.message));
  if(process.env.CPU_THROTTLE){const session=await p.context().newCDPSession(p);await session.send('Emulation.setCPUThrottlingRate',{rate:Number(process.env.CPU_THROTTLE)});}
  await p.route('**/*',route=>{const file='public'+new URL(route.request().url()).pathname;if(file==='public/')return route.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><div class="sa-app sa-playing"><div style="display:flex;gap:6px;flex:none"><button data-test-map>Map</button><button data-test-people>People</button><button data-test-notes>Notes</button></div><main class="sa-main" data-town-view></main></div>'});return existsSync(file)?route.fulfill({path:file}):route.abort()});
  await p.goto('http://localhost/');
  for(const css of ['adventure.css','frontierLayout.css','frontierCombat.css','frontierParameters.css'])await p.addStyleTag({path:dir+'/'+css});
  await p.addScriptTag({content:outputFiles[0].text});
  if(width===390){const result=await p.evaluate(()=>window.verify());assert.equal(result.regions,48);assert.equal(result.variants,12);assert.equal(result.choices,24);console.log('PASS models',result);assert.equal(await p.evaluate(()=>window.verifyAtlas()),25);console.log('PASS all 12 atlas species, 12 detailed upgrades, no downgrade and legacy/forgery/save')}
  await p.evaluate(([x,y,day,lang])=>{window.testLang=lang;window.reset(x,y,day)},[x,y,day,width===390?0:width===568?2:1]);
  const data=()=>p.evaluate(()=>window.data());
  // React root.render is concurrent; a storage reload does not mean the replacement HUD has committed.
  const reopen=async()=>{const generation=await p.evaluate(()=>window.reopen());await p.waitForFunction(g=>window.committed===g,generation);};
  const open=async()=>{if(!await p.locator('[data-trail]').isVisible())await p.locator('[data-enter-trail]').tap()};
  const details=async()=>{if(!await p.locator('[data-trail-actions]').getAttribute('data-trail-details-expanded'))await p.locator('[data-trail-details-toggle]').tap()};
  const walk=async(stage,cell)=>{await details();await p.locator('[data-wildlife-route="'+stage+'"]').tap();await p.locator('[data-trail="'+cell+'"]').waitFor()};
  await open();const before=await data();await walk('track',before.site.sign);await details();await p.locator('[data-wildlife-track]').tap();const traced=await data();assert.equal(traced.site.stage,'watch');assert.equal(traced.gold,before.gold);
  await reopen();await open();assert.deepEqual((await data()).record,traced.record);await walk('watch',traced.site.lookout);
  await p.locator('[data-wildlife-creature]').waitFor();if(shots)await p.screenshot({path:shots+'/wildlife-'+width+'-field.jpg',type:'jpeg',quality:85});
  await details();const mode=width===390?'brief':'patient';const choice=p.locator('[data-wildlife-observe="'+mode+'"]');await choice.scrollIntoViewIfNeeded();if(shots)await p.screenshot({path:shots+'/wildlife-'+width+'-choice.jpg',type:'jpeg',quality:85});await choice.tap();const observed=await data();assert.equal(observed.record.mode,mode);assert.equal(observed.gold,traced.gold);
  await p.locator('[data-leave-trail]').tap();await p.locator('[data-test-people]').tap();await p.locator('.sa-resident-picker select').selectOption(observed.keeper);
  const file=p.locator('[data-wildlife-file]');await file.scrollIntoViewIfNeeded();assert(await file.isEnabled());if(shots)await p.screenshot({path:shots+'/wildlife-'+width+'-report.jpg',type:'jpeg',quality:85});
  // Touch input follows two separate scrollable views and an explicit reveal of this button.
  // Wait for the real scroll/hit-test position to settle before issuing exactly one tap.
  await file.evaluate(button=>new Promise((resolve,reject)=>{
    let previous='',stable=0,frames=0;
    const frame=()=>{const r=button.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
      const signature=[r.x,r.y,r.width,r.height,button.closest('.sa-workspace-body')?.scrollTop].join(',');
      stable=signature===previous&&hit&&button.contains(hit)?stable+1:0;previous=signature;
      if(stable>=10){resolve();return;}if(++frames>=180){reject(new Error('Report button did not settle at a hittable position'));return;}requestAnimationFrame(frame);};
    requestAnimationFrame(frame);
  }));
  await p.evaluate(()=>{window.fileInput=[];for(const name of ['pointerdown','pointerup','pointercancel','touchstart','touchend','touchcancel','click'])document.addEventListener(name,e=>window.fileInput.push([name,Boolean(e.target.closest?.('[data-wildlife-file]'))]),{capture:true,passive:true});});
  await file.tap();
  try{await p.locator('[data-wildlife-filed]').waitFor();}catch(error){console.error('Report input trace:',await p.evaluate(()=>window.fileInput),'State:',await data());throw error;}
  assert.equal((await p.evaluate(()=>window.fileInput)).filter(([name,hit])=>name==='click'&&hit).length,1,'one actual report-button click');
  const filed=await data();assert.equal(filed.gold,observed.gold+observed.quote.gold);assert.equal(filed.standing[filed.biome],observed.quote.standing);
  const oldPicker=await p.locator('.sa-resident-picker select').elementHandle();await reopen();assert.equal(await oldPicker.evaluate(e=>e.isConnected),false,'old resident picker unmounted on reload');const newPicker=p.locator('.sa-resident-picker select');assert.notEqual(await newPicker.inputValue(),observed.keeper,'fresh resident picker uses its default');await newPicker.selectOption(observed.keeper);await p.locator('[data-wildlife-filed]').waitFor();assert.deepEqual((await data()).record,filed.record);
  const atlas=p.locator('[data-wildlife-atlas]');await atlas.locator('summary').tap();await p.locator('[data-wildlife-atlas-count="1"]').waitFor();assert.equal(await p.locator('[data-wildlife-atlas-entry][data-wildlife-known="true"]').count(),1);assert.equal(await p.locator('[data-wildlife-atlas-entry][data-wildlife-known="false"]').count(),11);await p.locator('[data-wildlife-atlas-entry][data-wildlife-known="true"]').scrollIntoViewIfNeeded();if(shots)await p.screenshot({path:shots+'/wildlife-'+width+'-atlas.jpg',type:'jpeg',quality:85});
  await p.locator('[data-test-notes]').tap();await p.locator('[data-wildlife-atlas] summary').tap();await p.locator('[data-wildlife-atlas-count="1"]').waitFor();assert.equal(await p.locator('[data-wildlife-known="true"]').count(),1);
  assert.deepEqual(errors,[]);console.log('PASS field trace, actual creature watch, keeper report and restore',width,height);await p.close();
 }
}finally{await browser.close()}
