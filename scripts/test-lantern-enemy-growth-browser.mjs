import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createServer} from 'vite';
import {chromium,webkit} from 'playwright';
const entry='.lantern-enemy-growth-'+process.pid+'.tsx';let server,browser;
const expected=Number(process.env.LANTERN_EXPECT_GROWTH??88);
const engine=process.env.LANTERN_BROWSER==='webkit'?'webkit':'chromium';
try{
 const source=[
 "import React,{useState} from 'react';import {createRoot} from 'react-dom/client';",
 "import {audioService as audio} from './src/services/audioService';",
 "import {Battlefield} from './src/mini-games/lantern-war/Battlefield';",
 "import {Camp} from './src/mini-games/lantern-war/CampaignViews';",
 "import {LanternVacation} from './src/mini-games/lantern-war/vacationArt';",
 "import {newCampaign,createBattle,clone,encounterRewards} from './src/mini-games/lantern-war/engine';",
 "import {warEnemy} from './src/mini-games/lantern-war/enemyRoster';",
 "import {lanternWarEnemyVoice,lanternWarGrowthVoice,lanternWarAddedVoice} from './src/mini-games/lantern-war/enemyGrowthVoices';",
 "import {selectCombatVoiceCues,selectResultVoiceCues} from './src/mini-games/lantern-war/combatVoicePlan';",
 "import './src/mini-games/lantern-war/lantern-war.css';",
 "const q=new URLSearchParams(location.search),vac=q.get('case')==='vacation',unvoiced=q.get('case')==='unvoiced',camp=q.get('case')==='camp';",
 "window.calls=[];window.sfx=[];window.audio=audio;let active=0;const orig=audio.playLanternWarVoiceFile.bind(audio);",
 "audio.playLanternWarVoiceFile=(id,overlap)=>{const route=lanternWarAddedVoice(id);const row={id,path:route?.path||'',actor:route?.actor||null,action:route?.action||null,overlap,active:++active,start:performance.now(),ok:null};window.calls.push(row);return orig(id,overlap).then(ok=>{row.ok=ok;row.end=performance.now();return ok;}).finally(()=>{active=Math.max(0,active-1);});};",
 "const effect=audio.playAttackEffectSound.bind(audio);audio.playAttackEffectSound=(key,...args)=>{window.sfx.push({key,result:!!document.querySelector('.lw-combat-end')});return effect(key,...args);};",
 "window.voiceFor=(actor,action)=>lanternWarEnemyVoice(actor,action);",
 "const actors=vac?['aster','dungeons2-flora']:['aster'];function setup(){const s=newCampaign('aster');s.recruited=actors;s.formations=[{slots:[...actors,...Array(6-actors.length).fill(null)]},{slots:Array(6).fill(null)},{slots:Array(6).fill(null)}];",
 "for(const actor of actors){s.xp[actor]=95;s.tactics[actor]=[{skill:'strike',condition:'always',target:'front'}];}",
 "if(camp){s.phase='camp';return s;}s.phase='battle';const battle=createBattle(s);s.battle=battle;const ally=battle.squads.find(x=>x.team==='ally'),foe=battle.squads.find(x=>x.team==='enemy'),prototype=foe.members[0];",
 "const actor=unvoiced?'enemy-magic-milestone-5':'enemy-high-school-humanoid-2'+(vac?'-vacation':'');const e=warEnemy(actor);",
 "foe.members=[{...prototype,uid:'test-real-enemy',hero:actor,name:e.name,weapon:e.weapon,hp:26,maxHp:26,atk:8,def:4,speed:35}];",
 "for(const f of ally.members)Object.assign(f,{hp:100,maxHp:100,atk:80,def:30,speed:10});battle.squads=[ally,foe];battle.pending=[ally.id,foe.id];battle.paused=true;return s;}",
 "function App(){const [s,S]=useState(setup);window.state=s;window.expectedCombat=()=>{const e=s.battle?.encounter;if(!e)return [];const a=s.battle.squads.find(q=>q.id===e.ally);return e.events.flatMap((event,i)=>selectCombatVoiceCues(event,i,a.members)).map(c=>({id:c.id,path:c.path}));};window.expectedResult=()=>{const e=s.battle.encounter;if(!e)return [];const a=s.battle.squads.find(q=>q.id===e.ally);const lead=a.members.find(f=>e.final.some(v=>v.uid===f.uid&&v.hp>0))?.hero||a.members[0].hero;return selectResultVoiceCues(lead,e.winner,encounterRewards(s),Math.random).map(c=>c.id);};",
 "const update=f=>S(prev=>{const next=clone(prev);f(next);return next;});",
 "return <><button id='unlock' style={{position:'fixed',right:0,top:0,zIndex:999999}} onClick={()=>{audio.init();audio.setVoiceVolume(1);if(audio.isMuted)audio.toggleMute();window.unlocked=true;}}>Enable voices</button><LanternVacation.Provider value={vac}><div className='lw-root'>{s.phase==='camp'?<Camp s={s} update={update}/>:s.phase==='field'?<div>Field</div>:<Battlefield s={s} update={update}/>}</div></LanternVacation.Provider></>;}",
 "Math.random=()=>unvoiced ? .01 : .99;createRoot(document.getElementById('root')).render(<App/>);window.ready=true;"
 ].join('\n');
 await fs.writeFile(entry,source);
 server=await createServer({configFile:false,logLevel:'error',cacheDir:'node_modules/.vite-lantern-enemy-growth',optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime']},server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'test-entry',configureServer(s){s.middlewares.use('/__lantern',async(req,res)=>{res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/__lantern','<!doctype html><meta charset="utf-8"><div id="root"></div><script type="module" src="/'+entry+'"></script>'));});}}]});
 await server.listen();browser=await (engine==='webkit'?webkit:chromium).launch({headless:true,...(engine==='chromium'&&process.env.LANTERN_CHROMIUM?{executablePath:process.env.LANTERN_CHROMIUM}:{})});const base='http://127.0.0.1:'+server.httpServer.address().port+'/__lantern';
 for(const mode of ['normal','vacation','unvoiced']){
  const page=await browser.newPage({viewport:{width:1280,height:800}});page.setDefaultTimeout(90000);
  const errors=[],media=[];page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(/\/sfx\/(?:enemy-voices(?:-vacation)?|lantern-war\/growth)\//.test(r.url()))media.push([r.url(),r.status(),r.request().headers()['range']||'',r.headers()['content-range']||'']);});
  await page.goto(base+'?case='+mode,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.ready&&window.state);
  await page.locator('#unlock').click();
  // User actually confirms the real prediction modal and starts the same
  // generated encounter route used by the shipped Battlefield.
  await page.getByRole('button',{name:'戦闘開始',exact:true}).click();
  await page.waitForFunction(()=>window.state.battle.encounter?.events?.length>0);
  const real=await page.evaluate(()=>window.state.battle.encounter.events);const expectedCombat=await page.evaluate(()=>window.expectedCombat());
  const enemy=real.find(e=>e.actorHero.startsWith('enemy-')&&e.damage>0);assert(enemy,mode+' actual rules must produce enemy attack');
  const expectedEnemy=mode==='unvoiced'?null:await page.evaluate(({actor,action})=>window.voiceFor(actor,action),{actor:enemy.actorHero,action:enemy.skill?'skill':'attack'});
  if(expectedEnemy){
   await page.waitForFunction(id=>window.calls.some(c=>c.id===id&&c.ok===true),expectedEnemy.id);
   const seen=await page.evaluate(id=>window.calls.find(c=>c.id===id),expectedEnemy.id);
   assert.equal(seen.actor,enemy.actorHero);assert.equal(seen.path,expectedEnemy.path);assert.equal(seen.overlap,false);
  }
  await page.locator('.lw-combat-end').waitFor();
  const wanted=await page.evaluate(()=>window.expectedResult());assert.equal(wanted.length,1+(expected===88?(mode==='vacation'?2:1):0));
  await page.waitForFunction(ids=>ids.every(id=>window.calls.some(c=>c.id===id&&c.ok===true)),wanted);
  const called=await page.evaluate(()=>window.calls);
  console.log(engine+' '+mode+' actual calls '+JSON.stringify(called.map(({id,path,actor,action,ok,active,start,end})=>({id,path,actor,action,ok,active,start,end}))));
  for(const c of expectedCombat)assert(called.some(v=>v.id===c.id&&v.ok===true),engine+' '+mode+' missing completed actual combat cue '+c.path);
  assert(called.every(c=>c.active===1&&c.overlap===false),'actual CombatStage never overlaps two speech promises');
  const order=wanted.map(id=>called.findIndex(c=>c.id===id));assert(order.every((x,i)=>i===0||x>order[i-1]),'win then growths in order');
  if(expected===88){const growth=called.filter(c=>c.action===(mode==='unvoiced'?'growth-1':'growth-2'));assert.equal(growth.length,mode==='vacation'?2:1);assert(growth.every(c=>c.ok&&c.path.includes('/growth/')));assert.deepEqual(growth.map(c=>c.actor),mode==='vacation'?['aster','dungeons2-flora']:['aster']);}
  if(mode==='unvoiced'){assert(!called.some(c=>c.path.startsWith('sfx/enemy-voices')),'unvoiced milestone cannot borrow another enemy voice');}
  else assert(media.some(([url,status])=>url.includes(expectedEnemy.path)&&[200,206].includes(status)),'exact enemy recording requested successfully');
  assert(!await page.evaluate(()=>window.sfx.some(c=>c.result&&c.key==='finisher')),'No generic level-up finisher SE');
  const before=called.length;
  await page.getByRole('button',{name:'戦場へ戻る',exact:true}).click();await page.waitForTimeout(500);
  assert.equal(await page.evaluate(()=>window.calls.length),before,'No delayed voices after leaving combat results');
  const actorMedia=called.filter(c=>c.path.startsWith('sfx/enemy-voices')||c.path.startsWith('sfx/lantern-war/growth/'));
  assert(actorMedia.every(c=>c.ok===true),'Each actually selected enemy/growth clip completes decoded playback');
  const fetched=new Set(media.filter(([,status])=>[200,206].includes(status)).map(([url])=>url));
  for(const c of actorMedia)assert([...fetched].some(url=>url.includes(c.path)),c.path+' actual audio bytes fetched');
  // WebKit can issue a cached revalidation or an EOF range probe after
  // successful playback. A missing URL, network failure, unexpected range
  // failure or uncached 304 is still fatal; require successful bytes above.
  console.log(engine+' '+mode+' actual media '+JSON.stringify(media));
  for(const [url,status,range,contentRange]of media){
   if([200,206].includes(status))continue;
   if(status===304&&fetched.has(url))continue;
   // WebKit also emits a provisional media response with status 0 before
   // reporting the exact same response URL as 200. This is not a second HTTP
   // failure and cannot satisfy the successful-byte/decoded-playback checks.
   if(status===0&&fetched.has(url)&&!range&&!contentRange)continue;
   const total=contentRange.match(/^bytes \*\/(\d+)$/)?.[1],start=range.match(/^bytes=(\d+)-/)?.[1];
   if(status===416&&fetched.has(url)&&total&&start&&Number(start)>=Number(total))continue;
   assert.fail('Unexpected audio HTTP '+status+' '+url+' range='+range+' content-range='+contentRange);
  }
  assert.deepEqual(errors,[]);
  console.log(engine+' actual '+mode+' rules events='+real.length+' media='+media.length+' resultVoices='+wanted.length);await page.close();
 }
 const page=await browser.newPage({viewport:{width:1280,height:800}});page.setDefaultTimeout(90000);
 await page.goto(base+'?case=vacation');await page.waitForFunction(()=>window.ready);await page.locator('#unlock').click();await page.getByRole('button',{name:'戦闘開始',exact:true}).click();
 if(expected===88){
  await page.waitForFunction(()=>window.calls.some(c=>c.action==='growth-2'&&c.ok===null));
  const first=await page.evaluate(()=>window.calls.filter(c=>c.action==='growth-2').length);assert.equal(first,1);
  await page.getByRole('button',{name:'戦場へ戻る',exact:true}).click();await page.waitForTimeout(3000);
  assert.equal(await page.evaluate(()=>window.calls.filter(c=>c.action==='growth-2').length),1,'second pending growth canceled on real exit');
 }else{
  await page.waitForFunction(()=>window.calls.some(c=>c.path.includes('enemy-voices-vacation/')));
  await page.evaluate(()=>window.audio.setVoiceVolume(0));const n=await page.evaluate(()=>window.calls.length);await page.waitForTimeout(2500);assert.equal(await page.evaluate(()=>window.calls.length),n,'mute suppresses further voice requests');
 }
 await page.close();
 if(expected===88){
  // First-time camp/each topic deliberately opens its existing tutorial.
  // Dismiss it through the real user-visible button; do not bypass the modal.
  async function closeCampGuide(p){const guide=p.locator('.lw-guide');await guide.waitFor({state:'visible'});await guide.getByRole('button',{name:'あとで読む',exact:true}).click();await guide.waitFor({state:'hidden'});}
  const training=await browser.newPage({viewport:{width:1280,height:800}});training.setDefaultTimeout(90000);
  await training.goto(base+'?case=camp');await training.waitForFunction(()=>window.ready);await training.locator('#unlock').click();await closeCampGuide(training);await training.getByRole('button',{name:'育成・鍛冶'}).click();await closeCampGuide(training);
  const btn=training.getByRole('button',{name:'合同訓練 100G（経験値+50）',exact:true});
  await btn.click();await btn.click();await btn.click();
  await training.waitForFunction(()=>window.calls.filter(c=>c.action==='growth-2'&&c.ok===true).length===2);
  const history=await training.evaluate(()=>window.calls);assert.equal(history.length,2);assert(history.every(c=>c.actor==='aster'&&c.active===1&&c.overlap===false));assert.equal(await training.evaluate(()=>window.state.xp.aster),245);
  await training.getByRole('button',{name:'世界地図へ戻る',exact:true}).click();await training.waitForTimeout(300);assert.equal(await training.evaluate(()=>window.calls.length),2);await training.close();
  const change=await browser.newPage({viewport:{width:1280,height:800}});change.setDefaultTimeout(90000);
  await change.goto(base+'?case=camp');await change.waitForFunction(()=>window.ready);await change.locator('#unlock').click();await closeCampGuide(change);await change.getByRole('button',{name:'育成・鍛冶'}).click();await closeCampGuide(change);
  const trainAgain=change.getByRole('button',{name:'合同訓練 100G（経験値+50）',exact:true});await trainAgain.click();await trainAgain.click();await trainAgain.click();
  await change.waitForFunction(()=>window.calls.some(c=>c.action==='growth-2'&&c.ok===null));
  await change.getByRole('button',{name:'支援会話',exact:true}).click();await change.waitForTimeout(3000);
  assert.equal(await change.evaluate(()=>window.calls.filter(c=>c.action==='growth-2').length),1,'changing from training tab cancels queued growth before support');await change.close();
 }
 console.log('PASS '+engine+' real battle prediction/start, normal and vacation exact decoded actor audio, unvoiced milestone, true result/optional growth playback, no overlap, real mute/exit.');
}finally{await browser?.close();await server?.close();await fs.rm(entry,{force:true});}
