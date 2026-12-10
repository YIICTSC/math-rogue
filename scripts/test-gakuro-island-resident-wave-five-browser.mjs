import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT?resolve(process.env.QA_OUTPUT):await mkdtemp(join(tmpdir(),'island-resident-wave-five-'));
await mkdir(output,{recursive:true});
const fixture='/island-resident-wave-five',saveKey='gakuro-island-save-v1';
let server,browser;
try{
 server=await createServer({configFile:false,esbuild:{jsx:'automatic'},appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:[{name:'island-resident-wave-five-browser',configureServer(s){s.middlewares.use(fixture,async(_,res)=>{
   res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml(fixture,'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
  });}}]});
 await server.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
  args:['--num-raster-threads=1','--renderer-process-limit=1','--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 const context=await browser.newContext({viewport:{width:1080,height:780},hasTouch:true,locale:'ja-JP',timezoneId:'Asia/Tokyo',reducedMotion:'reduce'});
 const origin='http://127.0.0.1:'+server.httpServer.address().port,url=origin+fixture;
 await context.route('**/*',r=>r.request().url().startsWith(origin+'/')&&!/\.(?:ogg|mp3|wav|mp4|webm)(?:\?|$)/.test(r.request().url())?r.continue():r.abort());
 await context.addInitScript(()=>{
  window.residentVoiceProof=[];
  const play=AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start=function(...args){
   const buf=this.buffer;
   if(buf?.sampleRate===22050&&buf.numberOfChannels===1&&buf.duration>1){
    const pcm=buf.getChannelData(0),bytes=new Uint32Array(pcm.buffer,pcm.byteOffset,pcm.length);
    let hash=2166136261,max=0;
    for(let i=0;i<pcm.length;i++){hash=Math.imul(hash^bytes[i],16777619);max=Math.max(max,Math.abs(pcm[i]));}
    window.residentVoiceProof.push({hash:hash>>>0,len:pcm.length,max});
   }
   return play.apply(this,args);
  };
 });
 const now=Date.parse('2026-04-08T18:15:00+09:00'),page=await context.newPage(),errors=[];
 page.setDefaultTimeout(70000);page.on('pageerror',e=>errors.push(e.message));
 await page.clock.setFixedTime(now);
 await page.goto(url,{waitUntil:'commit'});
 const spec=await page.evaluate(async({now,saveKey})=>{
  const e=await import('/src/mini-games/gakuro-island/engine.ts');
  const r=await import('/src/mini-games/gakuro-island/residentErrands.ts');
  const q=await import('/src/mini-games/gakuro-island/islandResidentProgression.ts');
  const roster=await import('/src/mini-games/gakuro-island/friendshipCatalog.ts');
  const dirs=[[1,0,'ArrowRight'],[-1,0,'ArrowLeft'],[0,1,'ArrowDown'],[0,-1,'ArrowUp']];
  const dist=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.z-b.z);
  for(let i=0;i<70;i++){
   const state=e.createIsland({mode:'real',seed:'resident-wave-five-browser-'+i,name:'雲の島',playerName:'みずき'},now-200*86400000);
   state.clockMinutes=Math.floor(now/60000);
   const {day,weather,hour}=e.getConditions(state);
   if(weather!=='cloudy'||hour<17||hour>=21||day<145)continue;
   state.residentProgression={version:1,founding:'new',playedDays:144,lastPlayedDay:day-1,residentIds:roster.RESIDENT_IDS.slice(0,34)};
   state.inventory={...state.inventory,shell:2};
   const expected=q.playIslandResidentDay(state,day),all=e.getResidents(expected);
   const npc=all.find(n=>n.id==='mashiro');
   if(all.length!==36||!npc||r.residentErrand(expected,'mashiro')?.activity!=='eveningCloudCards')continue;
   const world=e.getIslandForState(state);
   const entrances=new Set(world.entities.flatMap(entity=>{
    const p=e.islandFacilityDoor(world,entity.id);
    return p?[p.x+','+p.z]:[];
   }));
   const near=p=>all.filter(n=>dist(p,n)<=1).sort((a,b)=>dist(a,p)-dist(b,p))[0]?.id;
   for(const approach of [npc,...dirs.map(([x,z])=>({x:npc.x+x,z:npc.z+z}))]){
    if(!e.canWalk(world,approach)||near(approach)!=='mashiro'||entrances.has(approach.x+','+approach.z))continue;
    for(const [x,z,key] of dirs){
     const start={x:approach.x-x,z:approach.z-z};
     if(near(start)==='mashiro'||entrances.has(start.x+','+start.z)||!e.canWalk(world,start)||!e.canStepIslandSurface(expected,start,approach))continue;
     // Real save from the day before the final pair; neither the movement nor
     // recruitment, voice, assignment, or storage after resume is mocked.
     state.position=start;
     localStorage.setItem(saveKey,e.writeIslandSave(state));
     localStorage.setItem('learning-rogue:gakuro-island:quality:v2','normal');
     return {start,approach:{x:approach.x,z:approach.z},key,day};
    }
   }
  }
  throw Error('Could not build a legal same-day Mashiro route, clouds and event');
 },{now,saveKey});
 const field=page.locator('[data-island-phase=field]'),card=page.locator('button[data-mini-game-id=GAKURO_ISLAND]');
 const b=(name,scope=page)=>scope.getByRole('button',{name,exact:typeof name==='string'});
 const scene=field.locator('[data-island-renderer=webgl]'),talk=field.locator('[data-island-talk=mashiro]');
 const actors=scene.locator('[data-island-resident-kind]');
 const resident=page.getByRole('dialog',{name:'住民と話す',exact:true});
 const dialog=resident.locator('[data-island-resident=mashiro]'),section=dialog.locator('[data-resident-errand]');
 const replay=dialog.locator('[data-island-resident-replay]');
 const save=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)).state,saveKey);
 const played=days=>page.locator('[data-island-phase=field][data-island-played-days="'+days+'"]').waitFor();
 const position=()=>field.getAttribute('data-island-position');
 async function open(){
  await card.click({noWaitAfter:true});
  const entry=page.locator('[data-island-problem-entry]');
  await b('計算',entry).click({noWaitAfter:true});
  await b(/1(?:けた|ケタ)のたし算/,entry).first().click({noWaitAfter:true});
  await b('この条件で開始',entry).click({noWaitAfter:true});
  await b(/つづきから/).click({noWaitAfter:true});await field.waitFor();
 }
 const countAudio=()=>page.evaluate(()=>window.residentVoiceProof.length);
 const close=async()=>{await b('閉じる').click({noWaitAfter:true});await resident.waitFor({state:'hidden'});};
 async function sound(on){
  await b('アイランドノート',field).click({noWaitAfter:true});
  await b('設定').click({noWaitAfter:true});
  const option=page.getByRole('checkbox',{name:'音楽と効果音'});
  if(on)await option.check();else await option.uncheck();
  assert.equal(await option.isChecked(),on);
  await close();
  await option.waitFor({state:'hidden'});
 }
 await open();await played(144);
 await scene.waitFor();await actors.first().waitFor({state:'attached'});
 assert.equal(await actors.count(),34,'final pair has not moved in before field input');
 assert.equal(await talk.count(),0);
 assert.equal(await position(),spec.start.x+','+spec.start.z);
 // One actual cardinal keyboard step can advance the resident-day clock and
 // carries the avatar onto the same verified reachable approach.
 await page.keyboard.press(spec.key);
 await talk.waitFor({state:'visible'});
 await played(145);
 await page.locator('[data-island-resident-arrival]').getByText(/つのぎ.*ましろ/).waitFor();
 assert.equal(await position(),spec.approach.x+','+spec.approach.z,'actual field input takes the legitimate dry step');
 const newKinds=['chameleon','snail','pelican','bison','peacock','platypus','rhino','lemur'];
 for(const kind of newKinds)await scene.locator('[data-island-resident-kind="'+kind+'"]').waitFor({state:'attached'});
 assert.equal(await actors.count(),36);
 const seen=await actors.evaluateAll(list=>list.map(n=>n.dataset.islandResidentActor));
 assert.equal(new Set(seen).size,36);
 const newestActor=scene.locator('[data-island-resident-actor=mashiro]');
 await newestActor.waitFor({state:'visible'});
 assert.equal(await newestActor.getAttribute('data-island-resident-kind'),'lemur');
 await page.screenshot({path:join(output,'wave-five-field-after-arrival.png')});

 const beforeVoice=await countAudio();
 await talk.focus();await page.keyboard.press('Enter');await dialog.waitFor();
 await dialog.getByRole('heading',{name:'ましろ',exact:true}).waitFor();
 assert.equal(await section.getAttribute('data-resident-errand-activity'),'eveningCloudCards');
 assert.match(await dialog.locator('blockquote').textContent(),/貝がら二つをおもりにして、雲の絵を描こう/);
 await page.waitForFunction(n=>window.residentVoiceProof.length>n,beforeVoice);
 const first=await page.evaluate(()=>window.residentVoiceProof.at(-1));
 assert(first.len>22050&&first.max>.03,'actual Kotoba synthesized PCM reached Web Audio');
 const counted=await countAudio();
 await replay.tap();
 await page.waitForFunction(n=>window.residentVoiceProof.length>n,counted);
 assert.deepEqual(await page.evaluate(()=>window.residentVoiceProof.at(-1)),first,'replay yields identical authored PCM');
 await page.screenshot({path:join(output,'wave-five-mashiro-evening-conversation.png')});
 await close();

 await sound(false);
 const muted=await countAudio();
 await talk.tap();await dialog.waitFor();
 assert.equal(await replay.count(),0,'mute hides replay but reading still present');
 assert.match(await dialog.locator('blockquote').textContent(),/雲の絵を描こう/);
 await page.waitForTimeout(400);assert.equal(await countAudio(),muted,'mute does not start an utterance');
 await close();await sound(true);
 const restoredVoice=await countAudio();
 await talk.tap();await dialog.waitFor();
 await page.waitForFunction(n=>window.residentVoiceProof.length>n,restoredVoice);
 assert.deepEqual(await page.evaluate(()=>window.residentVoiceProof.at(-1)),first);
 const coins=(await save()).coins,energy=Number(await field.getAttribute('data-island-energy'));
 await section.locator('[data-resident-errand-action=accept]').tap();
 await dialog.locator('[data-resident-errand=accepted]').waitFor();
 assert.equal((await save()).residentErrands.mashiro.activity,'eveningCloudCards');
 await close();await b('島のタイトルへ').click({noWaitAfter:true});
 await page.reload({waitUntil:'commit'});await open();await played(145);
 assert.equal(await position(),spec.approach.x+','+spec.approach.z);
 await talk.tap();await dialog.locator('[data-resident-errand=accepted]').waitFor();
 await section.locator('[data-resident-errand-action=deliver]').tap();await dialog.locator('[data-resident-errand=completed]').waitFor();
 const paid=await save();
 assert.equal(paid.inventory.shell,0);assert.equal(paid.coins,coins+34);
 assert.equal(paid.energy,energy-1);assert.equal(paid.residentErrands.mashiro.completed,true);
 assert.equal(paid.residentProgression.playedDays,145);
 await close();await b('島のタイトルへ').click({noWaitAfter:true});
 await page.reload({waitUntil:'commit'});await open();await played(145);
 await talk.tap();await dialog.locator('[data-resident-errand=completed]').waitFor();
 assert.equal(await section.locator('[data-resident-errand-action=deliver]').count(),0);
 assert.equal((await save()).coins,paid.coins);
 assert.deepEqual(errors,[]);
 console.log('PASS Wave 5 actual Island: one legal step 34→36, selected Mashiro and real contextual PCM/replay/mute, accept/deliver/reload without duplicate; '+output);
}finally{await browser?.close();await server?.close();}
