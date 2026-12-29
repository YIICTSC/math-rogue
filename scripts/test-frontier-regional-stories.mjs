import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {createServer} from 'node:http';
import {createReadStream,existsSync,mkdirSync,readFileSync,statSync} from 'node:fs';
const dir='src/mini-games/school-trpg/adventure',shots=process.env.SHOTS;
if(shots)mkdirSync(shots,{recursive:true});
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd()+'/'+dir,loader:'tsx',contents:`
import {createRoot} from 'react-dom/client';
import {useLayoutEffect} from 'react';
import AdventurePlay from './Play';
import {GameMode} from '../../../types';
import {adventureTransition as play} from './engine';
import {defaultCharacter,startAdventure} from './state';
import {saveAdventure,loadAdventures,deleteAdventure} from './save';
import {cityLayout,cityRoute} from './cityLayout';
import {cityInteriorLayout,interiorRoute,interiorNeighbor,INTERIOR_ENTRY} from './cityVenueModel';
import {regionalReaderVenue,regionalStory,storyReader,REGIONAL_STORIES,regionalStoryAvailable,canChooseRegionalStory,validRegionalStories} from './regionalStories';
import {OUTPOSTS,outpostTile,validOutposts} from './roadsideOutposts';
import {ACADEMY_WORLD,addressKey,townAt,dayAt,atOffset} from './world';
import {standing} from './factions';
const places=[[0,0],[-1,0],[1,0],[0,-1],[0,1],[1,-1]].map(([x,y])=>({world:ACADEMY_WORLD,x,y}));
const check=(x,m)=>{if(!x)throw Error(m)};
function base(place,id){const s=startAdventure({...defaultCharacter(),name:'Mina',deathRule:'return-town'},id);s.location=place;s.homeGate=place;s.knownTowns[addressKey(place)]=place;s.time=16;s.lastMealAt=16;s.frontier.hydration=16;s.frontier.rules.weather=false;s.gold=80;return s}
const go=(s,a)=>{const n=play(s,a);check(n!==s,'rejected '+JSON.stringify(a));return n;};
const storyAction=(s,operation,extra={})=>({type:'regional-story',operation,revision:s.revision,...extra});
const roomAction=(s,operation,extra={})=>({type:'road-outpost',operation,revision:s.revision,...extra});
const consult=(s,op)=>{const venue=regionalReaderVenue(s),room=cityInteriorLayout(s,venue),reader=storyReader(s.location),actor=room.actors.find(a=>a.staff&&a.resident.id===reader.id);
 check(actor,'reader at work');const cell=[0,1,2,3].map(d=>interiorNeighbor(actor.cell,d)).find(c=>interiorRoute(room,INTERIOR_ENTRY,c).length);check(cell!==undefined,'reader reachable');return storyAction(s,op,{resident:reader.id,venue,cell})};
const restoreModel=s=>{check(saveAdventure(s,null)==='saved','slot saved');const o=loadAdventures().find(a=>a.id===s.id);deleteAdventure(s.id);check(JSON.stringify(o)===JSON.stringify(s),'exact save');return o};
const waitHour=s=>go(s,{type:'town-wait-hour',revision:s.revision});
window.models=()=>{let total=0,checks=0;const types=new Set();
 for(const p of places)for(const choice of ['archive','practice']){
  let s=base(p,'story-model-'+addressKey(p)+choice),b=townAt(p).biome,g=OUTPOSTS[b].output;
  types.add(b);const origin=JSON.stringify([s.fieldwork.histories,s.fieldwork.landmarks,s.fieldwork.outposts,s.facilityLedger,s.goods,s.gold,s.experience]);
  check(restoreModel(s).fieldwork.regionalStories===undefined,'optional old save');
  const a=consult(s,'start');check(regionalStoryAvailable(s,'start',a.resident,a.venue,a.cell),'open reader');
  for(const forged of [{resident:'fake'},{venue:'market'},{cell:INTERIOR_ENTRY},{revision:s.revision-1}]){check(play(s,{...a,...forged})===s,'forged reader');checks++}
  const closed={...s,time:9},absent={...s,followers:[a.resident]};
  check(play(closed,a)===closed&&play(absent,a)===absent,'closed or accompanying reader');checks+=2;
  check(play(s,storyAction(s,'choose',{choice}))===s,'remote evidence');checks++;
  s=go(s,a);check(s.time===17&&s.fieldwork.regionalStories[b].openedAt===16,'heard exactly');
  check(JSON.stringify([s.fieldwork.histories,s.fieldwork.landmarks,s.fieldwork.outposts,s.facilityLedger,s.goods,s.gold,s.experience])===origin,'no story start reward or old changes');
  check(play(s,consult(s,'start'))===s,'duplicate start');checks++;
  check(play(s,storyAction(s,'choose',{choice}))===s,'remote choice after start');checks++;
  const site=outpostTile(p);s=go(s,roomAction(s,'enter',{cell:site,event:false}));check(!canChooseRegionalStory(s),'door not beside worker');
  check(play(s,storyAction(s,'choose',{choice}))===s,'door choice refused');checks++;
  s=go(s,roomAction(s,'step',{direction:0}));s=go(s,roomAction(s,'step',{direction:0}));
  check(s.outpostVisit.room===12&&canChooseRegionalStory(s),'worker reached');
  check(play(s,storyAction(s,'choose',{choice:'invalid'}))===s&&play(s,{...storyAction(s,'choose',{choice}),revision:s.revision-1})===s,'bad choice/stale');checks+=2;
  s=restoreModel(s);s=go(s,storyAction(s,'choose',{choice}));
  check(s.time===18&&regionalStory(s).choice===choice&&regionalStory(s).chosenAt===17,'choice exact');
  check(JSON.stringify([s.fieldwork.histories,s.fieldwork.landmarks,s.fieldwork.outposts,s.facilityLedger,s.goods,s.gold,s.experience])===origin,'choice no immediate reward');
  check(play(s,storyAction(s,'choose',{choice:choice==='archive'?'practice':'archive'}))===s,'immutable choice');checks++;
  s=restoreModel(s);s=go(s,roomAction(s,'step',{direction:2}));s=go(s,roomAction(s,'step',{direction:2}));s=go(s,roomAction(s,'exit'));s=go(s,roomAction(s,'leave'));
  check(play(s,consult(s,'finish'))===s,'same day conclusion denied');checks++;
  const away=go(s,{type:'travel',direction:1});check(!regionalStoryAvailable(away,'finish',a.resident,a.venue,a.cell),'wrong location');checks++;
  s=go(away,{type:'travel',direction:3});while(s.time<40)s=waitHour(s);check(s.time===40,'true next day clock');
  const before=s,end=consult(s,'finish');s=go(s,end);
  check(s.time===41&&regionalStory(s).finishedAt===40&&s.gold===before.gold&&s.experience===before.experience,'one afterword no money or XP');
  check(standing(s,b)===standing(before,b)+(choice==='archive'?2:0)&&s.goods[g]===before.goods[g]+(choice==='practice'?2:0),'distinct branch outcome');
  for(const k of Object.keys(s.goods))if(k!==g)check(s.goods[k]===before.goods[k],'only exact reward');
  for(const k of ['histories','landmarks','outposts'])check(JSON.stringify(s.fieldwork[k])===JSON.stringify(before.fieldwork[k]),'old fieldwork unchanged '+k);
  check(JSON.stringify(before.facilityLedger)===JSON.stringify(s.facilityLedger),'business untouched');
  check(play(s,{...end,revision:s.revision})===s&&play(s,consult(s,'start'))===s,'once only');checks+=2;
  s=restoreModel(s);
  for(const mutate of [o=>o.fieldwork.regionalStories[b].reader='invalid',o=>o.fieldwork.regionalStories[b].place={...p,x:p.x+99},o=>o.fieldwork.regionalStories[b].openedAt=99,o=>o.fieldwork.regionalStories[b].chosenAt=16,o=>o.fieldwork.regionalStories[b].finishedAt=18,o=>o.fieldwork.regionalStories[b].choice='unknown',o=>o.fieldwork.regionalStories[b].extra=true,o=>delete o.fieldwork.regionalStories[b].chosenAt]){const bad=structuredClone(s);mutate(bad);check(saveAdventure(bad,null)==='unavailable','invalid story record');checks++}
  total++;
 }return {total,checks,biomes:[...types]};
};
const host=document.querySelector('#game'),root=createRoot(host);let s,lang=0,key=0;
function CommitProof({generation,revision,locale,children}){
 useLayoutEffect(()=>{host.dataset.storyCommitted=[generation,revision,locale].join(':')},[generation,revision,locale]);
 return children;
}
function draw(){const t=v=>v[lang]??v[0];root.render(<CommitProof key={key} generation={key} revision={s.revision} locale={lang}><AdventurePlay state={s} t={t} language={['JAPANESE','ENGLISH','HIRAGANA'][lang]} mode={GameMode.ADDITION} send={send} onMusicScene={()=>{}} back={()=>{}} saveResult="saved" retrySave={()=>{}}/></CommitProof>)}
window.expectedCommit=()=>[key,s.revision,lang].join(':');
function send(a){const n=play(s,a);if(n===s)return false;check(saveAdventure(n,s.revision)==='saved','actual save');s=n;draw();return true;}
window.start=(i,l)=>{localStorage.clear();s=base(places[i],'story-ui');lang=l;key++;check(saveAdventure(s,null)==='saved','new UI fixture');draw();return window.expectedCommit()};
window.restore=()=>{s=loadAdventures().find(a=>a.id===s.id);key++;draw();return window.expectedCommit()};
window.read=()=>structuredClone(s);
window.info=()=>({biome:townAt(s.location).biome,venue:regionalReaderVenue(s),site:outpostTile(s.location),reader:storyReader(s.location),copy:REGIONAL_STORIES[townAt(s.location).biome],output:OUTPOSTS[townAt(s.location).biome].output});
window.path=(from,id)=>{const m=cityLayout(s.location);return cityRoute(m,from,m.sites.find(v=>v.id===id).door)};
window.lang=l=>{lang=l;draw();return window.expectedCommit()};
`},bundle:true,write:false,jsx:'automatic',loader:{'.css':'empty'},define:{'import.meta.env':'{"BASE_URL":"/"}','process.env.NODE_ENV':'"production"'}});
const bundle=outputFiles.find(x=>x.path.endsWith('.js'))?.text??outputFiles[0].text,css=['adventure.css','frontierLayout.css','frontierParameters.css','townPlaza.css','frontierCombat.css','cityField.css','cityInterior.css','regionExpedition.css','communityCoop.css','publicWorks.css','workshopCatalog.css'].map(x=>readFileSync(dir+'/'+x,'utf8')).join('\n');
const server=createServer((req,res)=>{const path=new URL(req.url,'http://localhost').pathname;const send=(type,body)=>{res.writeHead(200,{'Content-Type':type,'Cache-Control':'public,max-age=3600','Content-Security-Policy':"default-src 'self' data: blob:; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'"});res.end(body)};
 if(path==='/')return send('text/html; charset=utf-8','<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/style.css"><div id="game" class="sa-app sa-playing" style="height:100dvh;display:flex;flex-direction:column;min-height:0"></div><script src="/proof.js"></script>');
 if(path==='/style.css')return send('text/css',css);if(path==='/proof.js')return send('application/javascript; charset=utf-8',bundle);
 const file='public'+path,mime={webp:'image/webp',png:'image/png',jpg:'image/jpeg',ogg:'audio/ogg'}[path.split('.').at(-1)];
 if(mime&&existsSync(file)&&statSync(file).isFile()){res.writeHead(200,{'Content-Type':mime,'Content-Length':statSync(file).size,'Cache-Control':'public,max-age=3600'});createReadStream(file).pipe(res);return}res.writeHead(404);res.end()
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url='http://127.0.0.1:'+server.address().port+'/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage']});
try{
 for(const [width,height,i,lang,choice] of [[320,568,0,0,'archive'],[390,844,2,1,'practice'],[568,320,3,2,'archive'],[844,390,4,0,'practice'],[1200,850,5,1,'practice']].filter(([w])=>!process.env.WIDTH||Number(process.env.WIDTH)===w)){
  const p=await browser.newPage({viewport:{width,height},hasTouch:width<1200,isMobile:width<1200,reducedMotion:'reduce'}),errors=[];
  p.on('requestfailed',r=>console.error('requestfailed',r.url(),r.failure()));p.on('console',m=>{if(m.type()==='error')console.error(m.text())});p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});p.setDefaultTimeout(30000);await p.goto(url);await p.waitForFunction(()=>typeof window.models==='function');
  if(width===320||process.env.WIDTH){const m=await p.evaluate(()=>window.models());assert.equal(m.total,12);assert.equal(new Set(m.biomes).size,6);console.log('PASS six regional stories and all branches',m)}
  // React's root.render is asynchronous. A same-position restored room has
  // identical selectors to the old DOM until the keyed tree commits.
  const mounted=async(expected)=>p.waitForFunction(value=>document.querySelector('#game')?.dataset.storyCommitted===(value??window.expectedCommit()),expected??null);
  await mounted(await p.evaluate(([i,l])=>window.start(i,l),[i,lang]));const read=()=>p.evaluate(()=>window.read()),info=await p.evaluate(()=>window.info()),origin=await read(),b=info.biome;
  const tap=async locator=>{const x=typeof locator==='string'?p.locator(locator):locator;await mounted();await x.scrollIntoViewIfNeeded();width<1200?await x.tap():await x.click();await mounted()};
  const nav=async n=>tap(p.locator('.sa-nav button').nth(n));
  const shot=async name=>{if(shots)await p.screenshot({path:shots+'/'+name+'-'+width+'.jpg',type:'jpeg',quality:84})};
  const modal=p.locator('[data-regional-story-dialog]');
  const restore=async(s,beforeScene)=>{
   const before=await p.getAttribute('#game','data-story-committed');
   const expected=await p.evaluate(()=>window.restore());
   assert.notEqual(expected,before,'a new keyed DOM generation is required');
   await mounted(expected);await beforeScene.waitFor();assert.deepEqual(await read(),s);
  };
  const outpostStep=async(direction,from,to)=>{
   const before=await read();assert.equal(before.outpostVisit.room,from);
   await p.locator('[data-outpost-position="'+from+'"]').waitFor();
   await tap('[data-outpost-step="'+direction+'"]');
   await p.locator('[data-outpost-position="'+to+'"]').waitFor();
   const after=await read();assert.equal(after.outpostVisit.room,to);assert.equal(after.revision,before.revision+1);
  };
  const language=async(l)=>mounted(await p.evaluate(l=>window.lang(l),l));
  const modalProof=async name=>{await modal.waitFor();const q=await modal.evaluate(d=>{const r=d.getBoundingClientRect(),x=d.querySelector('[data-story-close]'),a=x.getBoundingClientRect();return {bounded:r.left>=0&&r.right<=innerWidth+1&&r.top>=0&&r.bottom<=innerHeight+1,scroll:d.scrollWidth>d.clientWidth+1,closeHit:x.contains(document.elementFromPoint(a.x+a.width/2,a.y+a.height/2)),w:r.width,h:r.height}});assert(q.bounded&&!q.scroll&&q.closeHit,JSON.stringify(q));await shot(name)};
  const langProof=async()=>{for(let l=0;l<3;l++){await language(l);await modal.getByText(['地域の記憶','Local memories','ちいきの きおく'][l],{exact:true}).waitFor();await modalProof('locale-'+l)}await language(lang)};
  const meetReader=async()=>{await nav(0);await p.locator('[data-city-field]').waitFor();const [x,y]=(await p.locator('[data-city-position]').getAttribute('data-city-position')).split(',').map(Number);const route=await p.evaluate(([x,y,id])=>window.path({x,y},id),[x,y,info.venue]);assert(route?.length);
   await p.locator('[data-city-guide]').selectOption(info.venue);for(let j=1;j<route.length;j++){const a=route[j-1],n=route[j],d=n.y<a.y?0:n.x>a.x?1:n.y>a.y?2:3;await tap('[data-city-step="'+d+'"]');await p.locator('[data-city-position="'+n.x+','+n.y+'"]').waitFor()}
   await tap('[data-city-enter]');await p.locator('[data-city-interior="'+info.venue+'"]').waitFor();assert.equal(await p.locator('[data-story-reader-open]').count(),0,'door cannot converse');
   await tap('[data-interior-guide]');await p.locator('[data-story-reader-open]').waitFor();await tap('[data-story-reader-open]');await modal.waitFor();
  };
  await meetReader();await modalProof('reader-opening');await langProof();assert(await modal.locator('[data-story-reader-action="start"]').isEnabled());await tap(modal.locator('[data-story-reader-action="start"]'));const heard=await read();assert.equal(heard.time,origin.time+1);assert.equal(heard.fieldwork.regionalStories[b].openedAt,origin.time);assert.equal(heard.gold,origin.gold);assert.deepEqual(heard.goods,origin.goods);await modalProof('heard');await tap('[data-story-close]');await tap('[data-interior-exit]');
  // Actual handbook and its atlas guide, not a teleporter.
  await nav(5);const survey=['調査録','Survey','ちょうさろく'][lang];await tap(p.getByRole('button',{name:survey,exact:true}));await p.locator('[data-story-journal-record="'+b+'"] [data-story-stage="heard"]').waitFor();await shot('journal-heard');await tap('[data-story-guide="'+b+'"]');await p.locator('[data-world-map]').waitFor();
  if(!await p.locator('[data-trail]').count())await tap('[data-enter-trail]');
  await p.locator('[data-trail]').waitFor();await p.evaluate(()=>{const n=document.querySelector('[data-trail]');window.storyWalk=[+n.dataset.trail];new MutationObserver(()=>{const v=+n.dataset.trail;if(window.storyWalk.at(-1)!==v)window.storyWalk.push(v)}).observe(n,{attributes:true,attributeFilter:['data-trail']})});
  await p.locator('[data-trail-destination]').selectOption(String(info.site));await tap('[data-trail-follow]');await p.locator('[data-trail="'+info.site+'"]').waitFor();assert((await p.evaluate(()=>window.storyWalk)).length>=2);await shot('field-route');await tap('[data-outpost-enter]');await p.locator('[data-outpost-room]').waitFor();assert.equal((await read()).outpostVisit.room,22);await tap('[data-story-outpost-open]');await modal.waitFor();assert.equal(await modal.locator('[data-story-choice]').count(),0);assert.equal(await modal.locator('[data-story-evidence]').count(),0);await tap('[data-story-close]');
  await outpostStep(0,22,17);await outpostStep(0,17,12);assert.equal((await read()).outpostVisit.room,12);await tap('[data-story-outpost-open]');await modal.locator('[data-story-evidence]').waitFor();await modalProof('evidence');await langProof();await tap(modal.locator('[data-story-choice="'+choice+'"]'));const chosen=await read();assert.equal(chosen.time,heard.time+1);assert.equal(chosen.fieldwork.regionalStories[b].choice,choice);assert.deepEqual(chosen.goods,origin.goods);assert.equal(chosen.gold,origin.gold);assert.equal(await modal.locator('[data-story-choice]').count(),0);await modalProof('choice');await tap('[data-story-close]');
  await restore(chosen,p.locator('[data-outpost-room][data-outpost-position="12"]'));await shot('restored-hut');await outpostStep(2,12,17);await outpostStep(2,17,22);await tap('[data-outpost-exit]');await p.locator('[data-outpost-room]').waitFor({state:'detached'});await p.locator('[data-trail="'+info.site+'"]').waitFor();assert.equal((await read()).outpostVisit.room,undefined);await tap('[data-leave-trail]');await p.locator('[data-world-map]').waitFor();assert.equal((await read()).outpostVisit,undefined);
  // Remain in the same town until the next reader shift. All elapsed time
  // comes from the actual Town life wait buttons; no state writes on UI.
  await nav(2);await tap(p.getByRole('button',{name:['住まい','Home','すまい'][lang],exact:true}));
  const wait8=['8時間、時間を進める','Wait eight hours','8時間、時間を進める'][lang];
  while((await read()).time+8<=40)await tap(p.getByRole('button',{name:wait8,exact:true}));
  while((await read()).time<40)await tap('[data-town-wait-hour]');
  assert.equal((await read()).time,40);
  await meetReader();await modal.locator('[data-story-reader-action="finish"]').waitFor();assert(await modal.locator('[data-story-reader-action="finish"]').isEnabled());const pre=await read();await tap('[data-story-reader-action="finish"]');const done=await read();assert.equal(done.time,pre.time+1);assert.equal(done.fieldwork.regionalStories[b].finishedAt,pre.time);assert.equal(done.gold,pre.gold);assert.equal(done.experience,pre.experience);
  assert.equal(done.goods[info.output],pre.goods[info.output]+(choice==='practice'?2:0));assert.equal(done.fieldwork.standing[b]??0,(pre.fieldwork.standing[b]??0)+(choice==='archive'?2:0));
  for(const k of ['histories','landmarks','outposts'])assert.deepEqual(done.fieldwork[k],pre.fieldwork[k]);assert.deepEqual(done.facilityLedger,pre.facilityLedger);await modal.locator('[data-story-afterword]').waitFor();await modalProof('afterword');assert.equal(await modal.locator('[data-story-reader-action]').count(),0);await tap('[data-story-close]');
  await restore(done,p.locator('[data-city-field]'));await nav(5);await tap(p.getByRole('button',{name:survey,exact:true}));await p.locator('[data-story-journal-record="'+b+'"] [data-story-stage="complete"]').waitFor();await shot('journal-complete');assert.deepEqual(errors,[]);await p.close();console.log('PASS real physical reader, artifact, next-day afterword and exact saves',width,height,b,choice,done.revision,done.time)
 }
}finally{await browser.close();await new Promise(r=>server.close(r))}
