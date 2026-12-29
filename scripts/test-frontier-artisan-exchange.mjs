import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {mkdirSync,existsSync} from 'node:fs';
const dir='src/mini-games/school-trpg/adventure';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:`
import {createRoot} from 'react-dom/client';
import {LifePanel,WorldMap} from './Town';
import {workshopRows} from './WorkshopCatalog';
import {startAdventure,defaultCharacter} from './state';
import {adventureTransition as play} from './engine';
import {saveAdventure,loadAdventures,deleteAdventure} from './save';
import {ACADEMY_WORLD,addressKey,townAt,residentsAt,residentRoutine,hourAt} from './world';
import {RECIPES,GOOD_IDS} from './content';
import {EXCHANGE_IDS,EXCHANGE_LESSONS,exchangeView,validArtisanExchange,activeExchange} from './artisanExchange';
const check=(v,m)=>{if(!v)throw Error(m)};
const places={academy:[0,0],grove:[-1,0],coast:[1,0],alpine:[0,-1]};
const route={tonic:[3],ration:[3,0],lantern:[1,1],seed:[2]};
const start=(id,caseId='exchange-proof')=>{
 const a=startAdventure({...defaultCharacter(),calling:'scout',name:'Aoi',deathRule:'return-town'},caseId);
 const [x,y]=places[EXCHANGE_LESSONS[id].source];a.location={world:ACADEMY_WORLD,x,y};a.knownTowns[addressKey(a.location)]=a.location;
 a.time=id==='tonic'?32:8;a.lastMealAt=a.time;a.gold=200;
 for(const g of GOOD_IDS)a.goods[g]=12;
 return a;
};
const step=(s,operation,id,extra={})=>play(s,{type:'artisan-exchange',operation,id,revision:s.revision,...extra});
const go=(s,a)=>{const n=play(s,a);check(n!==s,'rejected '+JSON.stringify(a));return n};
function work(s){for(let i=0;i<24&&!residentRoutine(residentsAt(s.location).find(r=>r.role==='smith'),s.time).working;i++){
 s=go(s,{type:'rest',rest:'bench',hours:1});if(s.time-s.lastMealAt>=8)s=go(s,{type:'use',good:'ration'});
 }return s}
window.model=()=>{
 let tested=0;
 for(const id of EXCHANGE_IDS){
  const a=start(id,'model-'+id),l=EXCHANGE_LESSONS[id],old=structuredClone(a);
  check(saveAdventure(old,null)==='saved','old save accepted');check(!loadAdventures().find(x=>x.id===old.id).journey.artisanExchange,'old unchanged');deleteAdventure(old.id);
  check(workshopRows(a).length===31,'ordinary catalog');check(step(a,'craft',id)===a&&step(a,'learn',id)===a,'locked');
  const poor=structuredClone(a);for(const g of Object.keys(RECIPES[id].cost))poor.goods[g]=0;
  check(step(poor,'sample',id)===poor&&step(a,'sample',id,{revision:a.revision-1})===a,'missing/stale');
  const night=structuredClone(a);night.time=24*(Math.floor(a.time/24))+12;check(step(night,'sample',id)===night,'smith lunch gate');
  const follower=structuredClone(a);follower.followers=[residentsAt(a.location).find(r=>r.role==='smith').id];check(step(follower,'sample',id)===follower,'smith away');
  let b=step(a,'sample',id);check(b!==a&&b.time===a.time+1&&b.goods[id]===a.goods[id]&&activeExchange(b)===id,'sealed sample not inventory');
  for(const [g,n] of Object.entries(RECIPES[id].cost))check(b.goods[g]===a.goods[g]-n,'material receipt');
  check(step(b,'sample',id)===b&&step(b,'learn',id)===b,'duplicate/local');
  const cancel=step(b,'cancel',id);check(cancel!==b&&!cancel.journey.artisanExchange&&cancel.goods[id]===b.goods[id],'discard no refund');
  check(saveAdventure(b,null)==='saved','pending save');b=loadAdventures().find(x=>x.id===b.id);deleteAdventure(b.id);
  for(const d of route[id])b=go(b,{type:'travel',direction:d});check(townAt(b.location).biome===l.destination,'authentic travel');
  b=work(b);check(exchangeView(b,id).learn,'partner open');
  const bad=structuredClone(b);for(const g of Object.keys(l.cost))bad.goods[g]=0;check(step(bad,'learn',id)===bad,'trial cost required');
  const foreign=structuredClone(b);foreign.location={...foreign.location,world:'road-test'};check(step(foreign,'learn',id)===foreign,'wrong realm');
  const learned=step(b,'learn',id);check(learned!==b&&learned.goods[id]===b.goods[id]+1&&learned.time===b.time+1,'actual trial produces one');
  for(const [g,n] of Object.entries(l.cost))check(learned.goods[g]===b.goods[g]-n,'trial material receipt');
  check(step(learned,'learn',id)===learned&&step(learned,'sample',id)===learned&&step(learned,'cancel',id)===learned,'one-time lesson');
  check(saveAdventure(learned,null)==='saved','learned save');let final=loadAdventures().find(x=>x.id===learned.id);deleteAdventure(final.id);
  for(const d of [...route[id]].reverse().map(d=>(d+2)%4))final=go(final,{type:'travel',direction:d});
  check(workshopRows(final).some(r=>r.id==='exchange-'+id)&&workshopRows(final).length===32,'portable alternate row');
  const crafted=step(final,'craft',id);check(crafted!==final&&crafted.goods[id]===final.goods[id]+1&&crafted.time===final.time+1,'portable recipe output');
  for(const [g,n] of Object.entries(l.cost))check(crafted.goods[g]===final.goods[g]-n,'alternate exact costs');
  const ordinary=go(final,{type:'craft',recipe:id});for(const [g,n] of Object.entries(RECIPES[id].cost))check(ordinary.goods[g]===final.goods[g]-n,'original cost unchanged');
  for(const mutate of [r=>r.sampleAt=999999,r=>r.learnedAt=r.sampleAt,r=>r.destination=r.source,r=>r.source.world='road-fake']){
   const bad=structuredClone(crafted);mutate(bad.journey.artisanExchange[id]);check(saveAdventure(bad,null)==='unavailable','forgery rejected');
  }tested++;
 }
 // One traveler can complete the directed four-town cycle without resetting
 // the character, and all four completed records remain independently useful.
 let long=start('tonic','all-exchange');
 for(const id of ['tonic','lantern','ration','seed']){
  check(townAt(long.location).biome===EXCHANGE_LESSONS[id].source,'continuous origin');
  long=work(long);const sample=step(long,'sample',id);check(sample!==long,'continuous sample '+id);
  check(EXCHANGE_IDS.every(other=>step(sample,'sample',other)===sample),'only one sample in transit');
  long=sample;for(const d of route[id])long=go(long,{type:'travel',direction:d});
  long=work(long);const learned=step(long,'learn',id);check(learned!==long,'continuous lesson '+id);long=learned;
 }
 check(Object.values(long.journey.artisanExchange).length===4&&workshopRows(long).length===35,'four learned together');
 check(saveAdventure(long,null)==='saved','long adventure save');long=loadAdventures().find(a=>a.id===long.id);deleteAdventure(long.id);
 check(EXCHANGE_IDS.every(id=>long.journey.artisanExchange[id].learnedAt!==undefined),'four receipts survive');
 return tested;
};
const root=createRoot(document.querySelector('main'));let s,lang=0,screen='craft';
const t=v=>v[lang]??v[0],render=()=>root.render(screen==='map'?<WorldMap state={s} send={send} t={t}/>:<LifePanel state={s} send={send} t={t} destination='craft' lesson={()=>{}}/>);
const send=a=>{const old=s;s=play(s,a);if(old===s)return false;if(saveAdventure(s,old.revision)!=='saved')throw Error('save');render();return true};
window.init=(id,locale)=>{localStorage.clear();s=start(id);lang=locale;screen='craft';check(saveAdventure(s,null)==='saved','initial');render();return route[id]};
window.screen=x=>{screen=x;render()};window.reload=()=>{s=loadAdventures().find(a=>a.id===s.id);render()};
window.work=()=>{while(!residentRoutine(residentsAt(s.location).find(r=>r.role==='smith'),s.time).working){if(!send({type:'rest',rest:'bench',hours:1}))throw Error('rest');if(s.time-s.lastMealAt>=8)send({type:'use',good:'ration'})}};
window.read=()=>({revision:s.revision,time:s.time,goods:s.goods,location:s.location,records:s.journey.artisanExchange,counters:s.counters});
`},bundle:true,write:false,jsx:'automatic',loader:{'.css':'empty'},define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']});
if(process.env.SHOTS)mkdirSync(process.env.SHOTS,{recursive:true});
try{
for(const [width,height,lang,id] of [[568,320,1,'tonic'],[390,844,0,'ration'],[844,390,2,'lantern'],[1200,850,0,'seed']]){
 const p=await browser.newPage({viewport:{width,height},hasTouch:width<1200,isMobile:width<1200,reducedMotion:'reduce'}),errors=[];p.setDefaultTimeout(30000);
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 await p.route('**/*',r=>{const path='public'+new URL(r.request().url()).pathname;return path==='public/'?r.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}main{height:100dvh;overflow:auto;padding:8px;box-sizing:border-box}</style><div class="sa-app sa-playing"><main class="sa-main"></main></div>'}):existsSync(path)?r.fulfill({path}):r.abort()});
 await p.goto('http://local.test/');for(const css of ['adventure','frontierLayout','workshopCatalog','townPlaza'])await p.addStyleTag({path:dir+'/'+css+'.css'});await p.addScriptTag({content:outputFiles[0].text});
 assert.equal(await p.evaluate(()=>window.model()),4);const route=await p.evaluate(args=>window.init(...args),[id,lang]);
 const read=()=>p.evaluate(()=>window.read()),click=async l=>{await l.scrollIntoViewIfNeeded();if(width===1200)await l.click();else await l.tap()};
 const shot=async(name)=>{if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/artisan-exchange-'+name+'-'+width+'x'+height+'.jpg',type:'jpeg',quality:86})};
 const open=p.locator('[data-exchange-open]');await click(open);const sample=p.locator('[data-exchange-sample='+id+']');assert(await sample.isEnabled());assert.equal(await p.locator('[data-exchange-sample]:enabled').count(),1);
 const before=await read();await click(sample);await p.waitForFunction(old=>window.read().revision>old,before.revision);
 const pending=await read();assert(pending.records[id]&&pending.records[id].learnedAt===undefined);assert.equal(await p.locator('[data-exchange-partner]').count(),1);const card=p.locator('[data-exchange-id='+id+']');await card.scrollIntoViewIfNeeded();await shot('sample');
 await p.evaluate(()=>window.reload());assert.deepEqual(await read(),pending);
 for(const direction of route){
  await p.evaluate(()=>window.screen('map'));const move=p.locator('[data-road-step="'+direction+'"]');await move.waitFor();const prior=await read();await shot('road');await click(move);await p.waitForFunction(old=>window.read().revision>old,prior.revision);
  await p.evaluate(()=>window.screen('craft'));await p.locator('[data-artisan-exchange]').waitFor();
 }
 await p.evaluate(()=>window.work());if(await open.getAttribute('aria-expanded')==='false')await click(open);
 const learn=p.locator('[data-exchange-learn='+id+']');assert(await learn.isEnabled());const pre=await read();await click(learn);await p.waitForFunction(old=>window.read().revision>old,pre.revision);
 const learned=await read();assert.equal(learned.goods[id],pre.goods[id]+1);assert(learned.records[id].learnedAt>pending.records[id].sampleAt);
 await card.scrollIntoViewIfNeeded();await shot('learned');
 const row=p.locator('[data-recipe-id=exchange-'+id+']');await row.waitFor();await row.scrollIntoViewIfNeeded();await shot('recipe');
 const create=row.locator('[data-recipe-craft]');await click(create);await p.waitForFunction(old=>window.read().revision>old,learned.revision);
 const final=await read();assert.equal(final.goods[id],learned.goods[id]+1);await p.evaluate(()=>window.reload());assert.deepEqual(await read(),final);
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);assert.deepEqual(errors,[]);
 console.log('PASS sealed sample, real road movement, smith trial, alternate recipe, save and all four model routes',id,width,height);await p.close();
}
}finally{await browser.close()}
