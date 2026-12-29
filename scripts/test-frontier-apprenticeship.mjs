import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {existsSync,mkdirSync} from 'node:fs';
const dir='src/mini-games/school-trpg/adventure',shots=process.env.SHOTS;
if(shots)mkdirSync(shots,{recursive:true});
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:`
import {createRoot} from 'react-dom/client';
import {CharacterParameters} from './CharacterParameters';
import {LifePanel,WorldMap} from './Town';
import {adventureTransition as play} from './engine';
import {defaultCharacter,startAdventure,nextRandom,awardExperience} from './state';
import {APPRENTICESHIP_PLANS,recordApprenticeship,validApprenticeship,observeApprenticeship} from './callingApprenticeship';
import {saveAdventure,loadAdventures,deleteAdventure} from './save';
import {ACADEMY_WORLD,addressKey,dayAt,townAt,missionsAt} from './world';
import {landmarkCell,landmarkHere} from './landmarks';
const check=(v,m)=>{if(!v)throw Error(m)};
const places=[[0,0],[-1,0],[1,0],[0,-1],[0,1],[1,-1]].map(([x,y])=>({world:ACADEMY_WORLD,x,y}));
const fresh=(calling,id)=>startAdventure({...defaultCharacter(),name:'Mina',calling,deathRule:'return-town'},id);
const go=(s,a)=>{const n=play(s,a);check(n!==s,'rejected '+JSON.stringify(a));return n};
function at(s,place,day){s.location=place;s.knownTowns[addressKey(place)]=place;s.time=(day-1)*24+9;s.lastMealAt=s.time;s.frontier.hydration=s.time;s.fatigue=0;s.lastGather=null;s.xp=0;}
const validAddr=a=>a&&typeof a.world==='string'&&Number.isSafeInteger(a.x)&&Number.isSafeInteger(a.y);
window.model=()=>{
 let cases=0;
 for(const [calling,plan] of Object.entries(APPRENTICESHIP_PLANS))for(let start=0;start<6;start++){
 let s=fresh(calling,'apprentice-'+calling+start);at(s,places[start],1);
 check(saveAdventure(s,null)==='saved','legacy save');const old=loadAdventures().find(a=>a.id===s.id);check(!old.callingApprenticeship,'no retroactive records');deleteAdventure(s.id);
 check(play(s,{type:'calling-apprentice',revision:s.revision-1})===s,'stale enrollment');
 s=go(s,{type:'calling-apprentice',revision:s.revision});
 check(play(s,{type:'calling-apprentice',revision:s.revision})===s,'repeat enrollment');
 for(let i=0;i<3;i++){
  at(s,places[(start+i)%6],i+1);
  const before=s.xp;
  const wrong=plan.steps[i]==='work'?'fish':'work';
  recordApprenticeship(s,wrong,dayAt(s.time));check(s.callingApprenticeship.records.length===i,'off-plan rejected');
  const specialty=plan.steps[i],activity=specialty==='craft'?{type:'craft',recipe:'tonic'}:specialty==='cook'?{type:'cook-dish',id:'egg-soup'}:['victory','commission'].includes(specialty)?null:{type:'life',activity:specialty};
  if(activity){
   if(specialty==='craft'||specialty==='cook'){s.goods.herb=10;s.goods.egg=10;}
   let found=false;for(let seed=1;seed<=2000;seed++){
    const attempt=structuredClone(s);attempt.rng=seed*100003;const out=play(attempt,activity);
    if(out===attempt||out.callingApprenticeship.records.length===i)continue;
    const plain=structuredClone(attempt);delete plain.callingApprenticeship;
    const base=play(plain,activity);check(base.level===out.level&&base.xp===out.xp,'normal reward at certificate threshold');
    s=out;found=true;break;
   }
   check(found&&s.callingApprenticeship.records.length===i+1,'actual personal step '+calling+' '+specialty+' '+i+' '+start);
  }else{recordApprenticeship(s,specialty,dayAt(s.time));check(s.callingApprenticeship.records.length===i+1&&s.xp===before,'one credit without threshold bonus');}
  if(i<2){recordApprenticeship(s,plan.steps[i+1],dayAt(s.time));check(s.callingApprenticeship.records.length===i+1,'same day rejected');
   at(s,places[(start+i)%6],i+2);recordApprenticeship(s,plan.steps[i+1],dayAt(s.time));check(s.callingApprenticeship.records.length===i+1,'same region rejected');at(s,places[(start+i)%6],i+1);}
  else{const xp=s.xp;recordApprenticeship(s,plan.steps[2],dayAt(s.time));check(s.xp===xp,'certification day no bonus');}
 }
 check(saveAdventure(s,null)==='saved','certified model save');const done=loadAdventures().find(a=>a.id===s.id);deleteAdventure(s.id);
 check(JSON.stringify(done.callingApprenticeship)===JSON.stringify(s.callingApprenticeship),'exact records save');
 at(s,places[start],4);const reward=plan.steps[2];recordApprenticeship(s,reward,4);check(s.xp===2,'specialty bonus exact');recordApprenticeship(s,reward,4);check(s.xp===2,'bonus once');check(saveAdventure(s,null)==='saved','bonus used save');deleteAdventure(s.id);
 for(const alter of [a=>a.calling='fake',a=>a.startedDay=99,a=>a.records[1].day=a.records[0].day,a=>a.records[1].town=a.records[0].town,a=>a.records[1].town='missing',a=>a.records[0].activity='fake',a=>a.lastBonusDay=3,a=>a.lastBonusDay=999]){
   const bad=structuredClone(s);alter(bad.callingApprenticeship);check(!validApprenticeship(bad,validAddr),'invalid model rejected');check(saveAdventure(bad,null)==='unavailable','invalid save rejected');
 }
 cases++;
 }
 // Exercise the engine's real contract and physical landmark completion paths, not just the credit helper.
 for(const calling of ['envoy','captain']){
  let s=fresh(calling,'commission-'+calling);at(s,places[0],1);
  s=go(s,{type:'calling-apprentice',revision:s.revision});recordApprenticeship(s,APPRENTICESHIP_PLANS[calling].steps[0],1);
  at(s,places[1],2);recordApprenticeship(s,APPRENTICESHIP_PLANS[calling].steps[1],2);
  at(s,places[2],3);const m=missionsAt(s.location,s.time).find(a=>a.kind==='supply'||a.kind==='craft');
  check(m,'real commission available');s=go(s,{type:'mission',id:m.id});s.goods[m.good]=0;
  check(play(s,{type:'claim-mission'})===s,'unfulfilled commission denied');
  s.goods[m.good]=m.goal;const startGold=s.gold;
  s=go(s,{type:'claim-mission'});check(s.callingApprenticeship.records.length===3&&s.counters.contracts===1&&s.gold>startGold,'actual commission qualification');
  check(play(s,{type:'claim-mission'})===s,'duplicate claim denied');
 }
 {
  let s=fresh('scholar','landmark-actual');at(s,places[0],1);s=go(s,{type:'calling-apprentice',revision:s.revision});
  recordApprenticeship(s,'practice',1);at(s,places[1],2);
  const task={type:'landmark',cell:landmarkCell(s),event:false};s=go(s,{...task,operation:'observe'});
  const story=landmarkHere(s);s=go(s,{...task,operation:'answer',answer:(story.correct+1)%3});
  check(s.callingApprenticeship.records.length===1,'wrong answer no credit');
  s=go(s,{type:'leave-landmark'});at(s,places[1],3);
  s=go(s,{...task,operation:'answer',answer:story.correct});check(s.callingApprenticeship.records.length===2,'actual solved physical landmark credit');
 }
 return cases;
};
const root=createRoot(document.querySelector('main'));let s,locale=0,mode='life',open=false;const t=v=>v[locale]??v[0];
function render(){root.render(<><div className="sa-section-row"><button id="life" onClick={()=>{mode='life';render()}}>Life</button><button id="map" onClick={()=>{mode='map';render()}}>Map</button><button id="params" onClick={()=>{open=true;render()}}>Parameters</button><button id="reload" onClick={()=>{s=loadAdventures().find(a=>a.id===s.id);render()}}>Restore</button></div>{mode==='life'?<LifePanel state={s} t={t} send={send} lesson={()=>{}}/>:<WorldMap state={s} t={t} send={send}/>}
 {open&&<CharacterParameters s={s} initial="hero" t={t} send={send} close={()=>{open=false;render()}}/>}</>)}
function send(a){const n=play(s,a);if(n===s)return false;check(saveAdventure(n,s.revision)==='saved','live save');s=n;render();return true}
window.start=()=>{localStorage.clear();s=fresh('artisan','apprentice-ui');s.location=places[0];s.knownTowns[addressKey(s.location)]=s.location;s.goods.herb=12;s.goods.ration=8;s.gold=60;s.frontier.rules.weather=false;s.frontier.hydration=s.time;for(let rng=1;rng<10000;rng++)if(nextRandom({rng},20)>=18){s.rng=rng;break;}mode='life';open=false;locale=0;check(saveAdventure(s,null)==='saved','fresh artisan checkpoint');render()};
window.snapshot=()=>({revision:s.revision,place:s.location,day:dayAt(s.time),time:s.time,records:s.callingApprenticeship?.records,bonus:s.callingApprenticeship?.lastBonusDay,xp:s.xp,level:s.level,herb:s.goods.herb,tonic:s.goods.tonic});
window.lang=n=>{locale=n;render()};
window.craftExpected=bonus=>{const c=structuredClone(s);delete c.callingApprenticeship;const n=play(c,{type:'craft',recipe:'tonic'});if(bonus)awardExperience(n,2);return {xp:n.xp,level:n.level}};
window.start();
`},bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}','process.env.NODE_ENV':'"production"'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
try{
for(const [width,height] of [[320,568],[390,844],[568,320],[844,390],[1200,850]].filter(([w])=>!process.env.WIDTH||Number(process.env.WIDTH)===w)){
 const p=await browser.newPage({viewport:{width,height},hasTouch:width<1200,reducedMotion:'reduce'}),errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
 await p.route('**/*',r=>{const path='public'+new URL(r.request().url()).pathname;return path==='public/'?r.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#172d30;color:white}main{padding:8px;max-width:970px;margin:auto}</style><div class="sa-app sa-playing"><main class="sa-main"></main></div>'}):existsSync(path)?r.fulfill({path}):r.abort()});
 await p.goto('http://localhost/');for(const css of ['adventure.css','frontierLayout.css','frontierParameters.css'])await p.addStyleTag({path:dir+'/'+css});
 await p.addScriptTag({content:outputFiles[0].text});await p.locator('#params').waitFor();
 if(width===320){assert.equal(await p.evaluate(()=>window.model()),48);console.log('PASS 48 calling / region models, three stage records, future bonus and invalid saves')}
 const read=()=>p.evaluate(()=>window.snapshot()),tap=async(l)=>{await l.scrollIntoViewIfNeeded();width<1200?await l.tap():await l.click()};
 const but=name=>p.getByRole('button',{name,exact:false}).first();
 const shot=async name=>{if(shots)await p.screenshot({path:shots+'/'+name+'-'+width+'.jpg',type:'jpeg',quality:82})};
 const panel=p.locator('[data-apprenticeship]');
 const journal=async()=>{await tap(p.locator('#params'));await tap(p.locator('[data-apprenticeship-shortcut]'));await panel.waitFor();await panel.scrollIntoViewIfNeeded();assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false)};
 const close=async()=>{await tap(p.locator('.sa-screen-dialog button[aria-label]').first());await panel.waitFor({state:'hidden'})};
 await journal();assert.equal(await panel.getAttribute('data-apprenticeship'),'unstarted');await tap(but('巡回修行を始める'));await p.locator('[data-apprenticeship="active"]').waitFor();await shot('enrolled');await close();
 await tap(but('採集する'));await p.waitForFunction(()=>window.snapshot().records.length===1);
 await journal();assert.equal(await panel.getAttribute('data-apprenticeship-count'),'1');await shot('first');await close();
 const home=async()=>{await tap(p.locator('#life'));await tap(but('住まい'))};
 const nextDay=async()=>{await home();const day=(await read()).day;while((await read()).day===day){const old=(await read()).revision;await tap(but('8時間、時間を進める'));await p.waitForFunction(n=>window.snapshot().revision>n,old)}};
 const road=async d=>{await tap(p.locator('#map'));if(await p.locator('[data-leave-trail]').count())await tap(p.locator('[data-leave-trail]'));const old=(await read()).revision;await tap(p.locator('[data-road-step="'+d+'"]'));await p.waitForFunction(n=>window.snapshot().revision>n,old);await shot('road-'+d);await tap(p.locator('#life'))};
 const craft=async()=>{await tap(but('工房'));const old=await read();await tap(p.locator('[data-recipe-id="basic-tonic"] [data-recipe-craft]'));await p.waitForFunction(n=>window.snapshot().revision>n,old.revision);assert.equal((await read()).herb,old.herb-2)};
 await nextDay();await craft();assert.equal((await read()).records.length,1,'same region not eligible');
 await road(3);await craft();assert.equal((await read()).records.length,2,'real grove craft');await tap(p.locator('#reload'));assert.equal((await read()).records.length,2);
 await nextDay();await road(1);await road(0);await craft();assert.equal((await read()).records.length,3,'real alpine craft');
 const earned=await read();await journal();assert.equal(await panel.getAttribute('data-apprenticeship'),'certified');await shot('qualified');await p.evaluate(()=>window.lang(1));await p.getByText('Certificate earned',{exact:false}).waitFor();await shot('english');await p.evaluate(()=>window.lang(2));await p.getByText('しかく しゅとくずみ',{exact:false}).waitFor();await p.evaluate(()=>window.lang(0));await close();
 await nextDay();const expected=await p.evaluate(()=>window.craftExpected(true));await craft();const bonus=await read();assert.equal(bonus.bonus,bonus.day);assert.deepEqual({xp:bonus.xp,level:bonus.level},expected,'actual +2 XP vs normal craft');const expectedRepeat=await p.evaluate(()=>window.craftExpected(false));await craft();const repeated=await read();assert.equal(repeated.bonus,bonus.day);assert.deepEqual({xp:repeated.xp,level:repeated.level},expectedRepeat,'repeat has normal XP');await tap(p.locator('#reload'));assert.deepEqual((await read()).records,earned.records);await journal();await shot('bonus-used');assert.deepEqual(errors,[]);await p.close();console.log('PASS real artisan enrollment, gather, road travel, craft, qualification, bonus and save '+width+'x'+height);
}
}finally{await browser.close()}
