// Exercise the actual normal app entry, both Card Club modes, and all three
// added recommendations. Only isolated local QA profiles and signaling are used.
import assert from 'node:assert/strict';
import {mkdir,mkdtemp,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawn} from 'node:child_process';
import {createServer as createTcpServer} from 'node:net';
import {createServer} from 'vite';
import {chromium,webkit} from 'playwright';
const output=process.env.CARD_DEFAULT_PROOF||await mkdtemp(join(tmpdir(),'card-default-42-'));
const engine=process.env.CARD_DEFAULT_ENGINE==='webkit'?'webkit':'chromium',online=process.env.CARD_DEFAULT_ONLINE==='1';
const added=['blacklady','yaniv','royalcassino'];
const curriculum=['nap','fipsen','500','bridge','hombre','solow','vira','piquet','put','sheepshead','skat2','schnapsen','ulti','spady','belote','coinche','mittlere','botifarra','pitch','heart2','cansellation','99','mizerka','spar','cribbage','ginrummy','jamaicankaluki','500rummy','canasta','scopone','cuarenta','daihinmin','doudizhu','newmarket','poker','pontoon','speculation','golf','eleusis'];
const names={blacklady:'ブラックレディー',yaniv:'ヤニブ',royalcassino:'ロイヤルカシノ'};
const seats={blacklady:4,yaniv:2,royalcassino:2};
const expected=["spar","put","heart2","blacklady","cansellation","nap","fipsen","pitch","500","solow","99","mizerka","schnapsen","sheepshead","mittlere","piquet","spady","belote","coinche","botifarra","hombre","skat2","ulti","bridge","vira","scopone","cuarenta","royalcassino","ginrummy","500rummy","jamaicankaluki","canasta","yaniv","newmarket","daihinmin","doudizhu","cribbage","poker","golf","eleusis","pontoon","speculation"];const saveKey='learning-rogue:card-club:practice:v1';
await mkdir(output,{recursive:true});
let signaling,turn,server,browser;const errors=[],proof={engine,online,expected,views:[],games:[]};
try{
 if(online){
  signaling=spawn(process.execPath,['--input-type=module','-e',`import {PeerServer} from 'peer';PeerServer({host:'127.0.0.1',port:0,path:'/club'}, server=>process.send(server.address().port));`],{stdio:['ignore','ignore','inherit','ipc']});
  const port=await new Promise((res,rej)=>{signaling.once('message',res);signaling.once('error',rej);signaling.once('exit',x=>rej(Error('PeerServer exited '+x)));});
  let ice=[];
  // Same optional, real local TCP relay as test-card-club-browser for CI
  // environments where direct local ICE candidates are unavailable.
  if(process.env.CARD_CLUB_TEST_TURN_MODULE){
   const {createServer:makeTurn}=await import(process.env.CARD_CLUB_TEST_TURN_MODULE);
   const turnPort=await new Promise(resolve=>{const socket=createTcpServer();socket.listen(0,'127.0.0.1',()=>{const address=socket.address();socket.close(()=>resolve(address.port));});});
   turn=makeTurn({auth:{mechanism:'long-term',realm:'club.local',credentials:{club:'local-test-only'}},allowPrivatePeers:true,allowLoopback:true,relay:{ip:'127.0.0.1',externalIp:'127.0.0.1'}});
   await new Promise((resolve,reject)=>{turn.on('listening',resolve);turn.on('error',reject);turn.listen({port:turnPort,address:'127.0.0.1',transport:'tcp'});});
   ice=[{urls:`turn:127.0.0.1:${turnPort}?transport=tcp`,username:'club',credential:'local-test-only'}];
  }
  Object.assign(process.env,{VITE_RPG_PEER_HOST:'127.0.0.1',VITE_RPG_PEER_PORT:String(port),VITE_RPG_PEER_PATH:'/club',VITE_RPG_PEER_SECURE:'false',VITE_KART_ICE_SERVERS:JSON.stringify(ice)});
 }
 server=await createServer({cacheDir:join(output,'vite'),logLevel:'error',optimizeDeps:{entries:['index.html']},server:{port:0,host:'127.0.0.1',hmr:false,watch:null},define:{'import.meta.env.VITE_ENABLE_DEBUG_FEATURES':'"false"','import.meta.env.VITE_ONLINE_SERVER_URL':'""','import.meta.env.VITE_WEB_PRELOAD_ENABLED':'"false"','import.meta.env.VITE_WEB_PERFORMANCE_MODE':'"true"'},
  plugins:[{name:'card-default-public-view-only',enforce:'pre',transform(code,id){if(!id.endsWith('/card-club/CardClub.tsx'))return;assert(code.includes('  return <main'));return code.replace('  return <main','  (globalThis as any).__defaultProof={packet,current,room:()=>room.current};\n  return <main');}}]});
 await server.listen();const base='http://127.0.0.1:'+server.httpServer.address().port;
 browser=engine==='webkit'?await webkit.launch():await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage','--disable-features=WebRtcHideLocalIpsWithMdns']});
 const button=(p,name)=>p.getByRole('button',{name,exact:typeof name==='string'}).filter({visible:true});
 const rec=p=>p.locator('.cc-recommended-filter button');const rows=p=>p.locator('.cc-games>button');const ids=p=>rows(p).evaluateAll(xs=>xs.map(x=>x.dataset.gameId));
 async function profile(width=1280,height=800){const ctx=await browser.newContext({viewport:{width,height},locale:'ja-JP',hasTouch:true,serviceWorkers:'block'});await ctx.route(/^https?:\/\//,route=>{const u=new URL(route.request().url());return u.hostname==='127.0.0.1'&&!/\.(mp3|ogg|wav|m4a|flac|opus)$/i.test(u.pathname)?route.continue():route.abort()});
  await ctx.addInitScript(()=>{localStorage.setItem('pixel_spire_first_adventure_started_v1','true');localStorage.setItem('pixel_spire_math_correct_count_v1','7000');localStorage.setItem('pixel_spire_problem_set_view_v1','standard');localStorage.setItem('pixel_spire_language_mode_v1','JAPANESE');localStorage.setItem('pixel_spire_student_profile_v1',JSON.stringify({grade:'小学1年生',dailyAssignmentLanguageMode:'JAPANESE'}));localStorage.setItem('pixel_spire_bgm_mode_v1','STUDY');localStorage.setItem('learning-rogue:card-club-tutorial:voice:v1','0');});return ctx}
 const notice=async p=>{const q=p.locator('#web-play-limit-title');if(await q.isVisible()){await q.locator('..').getByRole('button').click();await q.waitFor({state:'hidden'})}const letter=p.locator('.assignment-letter-actions').getByRole('button',{name:/あとで|Later/});if(await letter.isVisible())await letter.click();const pr=p.locator('[data-gamepad-initial-scope=online-profile-register]:visible');if(await pr.count())await pr.locator('button').last().click();};
 function watch(p){p.setDefaultTimeout(35000);p.on('pageerror',e=>errors.push(e.message));}
 async function enter(p){watch(p);await p.goto(base+'/',{waitUntil:'domcontentloaded',timeout:120000});const menu=p.locator('.start-menu-root').getByRole('button',{name:/^(ミニゲーム|Mini.?games)$/i});await menu.waitFor({timeout:90000});await p.locator('#startup-status').waitFor({state:'hidden',timeout:90000});await notice(p);await menu.click();await p.locator('.mini-launcher').waitFor();const entry=p.locator('[data-mini-game-id="CARD_CLUB"]');assert.equal(await entry.getAttribute('data-mini-game-locked'),null);await entry.click();await p.locator('.cc-title-modes').waitFor();}
 async function defaultList(p,visible=expected){await rec(p).waitFor();assert.equal(await rec(p).getAttribute('aria-pressed'),'true','Initial/newly reopened recommended filter selected without a click');assert.deepEqual(await ids(p),visible);}
 async function boundedChooser(p,width,height){
  await p.setViewportSize({width,height});await rec(p).scrollIntoViewIfNeeded();await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  const rect=await rec(p).boundingBox(),root=p.locator('.card-club'),panel=root.locator(':scope > .cc-panel'),header=root.locator(':scope > .cc-header');
  const read=loc=>loc.evaluate(x=>{const w=x.clientWidth,s=x.scrollWidth,h=x.clientHeight,v=x.scrollHeight,prior=x.scrollLeft;x.scrollLeft=s;const horizontal=x.scrollLeft;x.scrollLeft=prior;return {w,s,h,v,horizontal}});
  const layout=await read(root),inner=await read(panel),head=await header.boundingBox(),box=await panel.boundingBox();
  assert(rect&&rect.x>=-1&&rect.x+rect.width<=width+1&&rect.y>=-1&&rect.y+rect.height<=height+1,JSON.stringify({width,height,rect}));assert(layout.s<=layout.w+2,'No horizontal chooser overflow '+width+'×'+height+' '+JSON.stringify(layout));assert.equal(layout.horizontal,0,'No horizontal root scrolling '+width+'×'+height);
  assert(inner.s<=inner.w+2,'No horizontal chooser-panel overflow '+width+'×'+height+' '+JSON.stringify(inner));assert.equal(inner.horizontal,0,'No horizontal panel scrolling '+width+'×'+height);assert(layout.v>layout.h,'Long catalogue has a native vertical scroll surface');
  assert(head&&head.x>=-1&&head.y>=-1&&head.x+head.width<=width+1&&head.y+head.height<=height+1,'Back/header visible '+JSON.stringify(head));assert(box&&box.x>=-1&&box.x+box.width<=width+1,'List panel horizontally bounded '+JSON.stringify(box));
  // Real browser wheel scrolling at desktop and touch-sized viewports. Keep
  // the existing root scroll and sticky header, and reach the last actual game.
  await p.mouse.move(Math.min(width-12,box.x+box.width*.5),Math.max(head.y+head.height+4,Math.min(height-16,box.y+Math.min(box.height*.5,height*.5))));
  for(let i=0;i<5;i++){
   const remaining=await root.evaluate(x=>x.scrollHeight-x.clientHeight-x.scrollTop);if(remaining<=3)break;
   // A native wheel event may start an asynchronous WebKit scroll. Wait for
   // the real endpoint, then send another wheel event for the actual remaining
   // pixels if it has not arrived. Never set scrollTop to simulate success.
   await p.mouse.wheel(0,Math.max(120,Math.ceil(remaining)+96));
   try{await p.waitForFunction(()=>{const x=document.querySelector('.card-club');return x&&x.scrollTop+x.clientHeight>=x.scrollHeight-3},null,{timeout:2500});break;}catch(error){if(error.name!=='TimeoutError')throw error;}
  }
  const end=await root.evaluate(x=>({top:x.scrollTop,height:x.clientHeight,total:x.scrollHeight}));assert(end.top>0&&end.top+end.height>=end.total-3,'Native wheel reaches bottom '+width+'×'+height+' '+JSON.stringify(end));
  if(!(await root.getAttribute('class')).includes('cc-page-lobby')){
   const last=await rows(p).last().boundingBox();assert(last&&last.y<height&&last.y+last.height>head.y+head.height,'Last actual game can be seen after native wheel scrolling');
  }
  const afterHead=await header.boundingBox();assert.deepEqual(afterHead,head,'Back/header remains visible while the catalogue scrolls');await rec(p).scrollIntoViewIfNeeded();
  return {...layout,inner,wheelEnd:end};
 }
 async function actualTurn(tabs,id){
  const p0=tabs[0];await p0.waitForFunction(()=>globalThis.__defaultProof?.current?.game===globalThis.__defaultProof?.packet?.view?.game);
  await p0.waitForFunction(()=>{const v=globalThis.__defaultProof?.current;return v&&v.players[v.turn]&&!v.players[v.turn].cpu&&v.phase!=='round'&&v.phase!=='result'},null,{timeout:35000});
  const v=await p0.evaluate(()=>globalThis.__defaultProof.current),actor=tabs.find(p=>p===tabs[v.turn])||tabs[0];
  const a=await actor.evaluate(()=>globalThis.__defaultProof.current);assert.equal(a.game,id);assert.equal(a.turn,a.self,`${id} a real human controls the turn`);
  const btn=actor.locator('.cc-actions button:enabled:not(.cc-recommended-page-control)').first();await btn.waitFor({timeout:15000});await btn.scrollIntoViewIfNeeded();await btn.click();
  for(const p of tabs)await p.waitForFunction(rev=>globalThis.__defaultProof.current?.revision>rev,a.revision,{timeout:12000});
  const now=await p0.evaluate(()=>globalThis.__defaultProof.current.revision);assert(now>a.revision);return {id,revisionBefore:a.revision,revisionAfter:now,actor:a.self};
 }
 if(!online){
  const ctx=await profile(),p=await ctx.newPage();await enter(p);await button(p,'CPUと遊ぶ').click();await p.getByLabel('参加名').fill('QA テスト');await button(p,/このキャラクターでゲーム選択/).click();await defaultList(p);
  const model=await p.evaluate(async()=>{const {CLUB_GAMES,referenceGame}=await import('/src/mini-games/card-club/catalog.ts');const {RECOMMENDED_CLUB_IDS,RECOMMENDED_CURRICULUM_IDS,RECOMMENDED_ADDITIONAL_IDS}=await import('/src/mini-games/card-club/recommendedModel.ts');return {all:CLUB_GAMES.map(x=>({id:x.id,players:x.players,category:referenceGame(x.id).category})),recommend:RECOMMENDED_CLUB_IDS,curriculum:RECOMMENDED_CURRICULUM_IDS,added:RECOMMENDED_ADDITIONAL_IDS}});
  assert.deepEqual(model.recommend,expected);assert.deepEqual(model.curriculum,curriculum);assert.deepEqual(model.added,added);assert.equal(model.all.length,104);
  for(const [width,height] of [[1280,800],[390,844],[844,390],[320,568],[568,320]]){
   const layout=await boundedChooser(p,width,height);await defaultList(p);proof.views.push({width,height,recommended:layout});if(width===1280||width===390||width===844)await p.screenshot({path:join(output,'default-'+width+'.png')});
  }
  await p.setViewportSize({width:1280,height:800});const genre=p.getByLabel('ゲームのジャンル'),count=p.getByLabel('対応人数'),search=p.getByRole('searchbox');
  await rec(p).click();assert.equal(await rows(p).count(),104);assert.equal(await rec(p).getAttribute('aria-pressed'),'false');assert.equal(await p.locator('[data-game-id=whist]').count(),1);for(const view of proof.views){view.all=await boundedChooser(p,view.width,view.height);assert.equal(await rows(p).count(),104)}await p.setViewportSize({width:1280,height:800});await search.fill('ババ抜き');assert.deepEqual(await ids(p),['oldmaid']);await search.fill('');
  for(const id of added){const cat=model.all.find(x=>x.id===id).category;await genre.selectOption(cat);assert.deepEqual([...await ids(p)].sort(),model.all.filter(x=>x.category===cat).map(x=>x.id).sort());assert.equal(await p.locator('[data-game-id="'+id+'"]').count(),1)}
  await genre.selectOption('');assert.equal(await rows(p).count(),104);await rec(p).click();await defaultList(p);
  for(const n of [2,3,4]){await count.selectOption(String(n));assert.deepEqual(await ids(p),expected.filter(id=>model.all.find(x=>x.id===id).players.includes(n)))}await count.selectOption('');
  for(const [q,id] of [['ブラックレディ','blacklady'],['ヤニブ','yaniv'],['ロイヤルカシノ','royalcassino']]){await search.fill(q);assert((await ids(p)).includes(id));assert.equal(await p.locator('[data-game-id="'+id+'"] h2').innerText(),names[id])}await search.fill('');
  await button(p,'絞り込みを解除').click();assert.equal(await rows(p).count(),104);await rec(p).click();await defaultList(p);
  await p.locator('.cc-header button').first().click();await p.locator('.cc-heroes').waitFor();await button(p,/このキャラクターでゲーム選択/).click();await defaultList(p);
  for(const id of added){
   await p.locator('[data-game-id="'+id+'"]').click();await p.locator('.cc-connection').waitFor();assert.equal(await p.locator('.cc-connection h1').innerText(),names[id]);await p.locator('.cc-tutorial-open').click();const d=p.locator('dialog.cc-tutorial[open]');await d.waitFor();assert.equal(await d.getAttribute('data-tutorial-game'),id);assert.equal(await d.getAttribute('data-tutorial-curriculum-index'),null,'Existing unnumbered guide remains in the separate 65-guide scope');assert.match(await d.locator('.cc-tutorial-title').innerText(),/おすすめ/);
   const correct=await p.evaluate(async id=>(await import('/src/mini-games/card-club/tutorialAll.ts')).allTutorialStories[id].quiz.correct,id);const newScenes=await p.evaluate(async id=>(await import('/src/mini-games/card-club/recommendedBeginnerLessons.ts')).beginnerLessonsFor(id).map(x=>x.id),id);assert.deepEqual(newScenes,id==='yaniv'?['basics-1','basics-2','basics-3']:id==='blacklady'?['support-1']:['support-1','support-2']);const scenes=['intro',...newScenes,'goal','turn','example','quiz','tip','trivia'];for(let i=0;i<scenes.length;i++){assert.equal(await d.getAttribute('data-tutorial-step'),scenes[i]);if(scenes[i]==='quiz'){await d.locator('[data-tutorial-answer="'+((correct+1)%3)+'"]').click();await d.locator('[data-tutorial-correct="false"]').waitFor();await d.locator('[data-tutorial-answer="'+correct+'"]').click();await d.locator('[data-tutorial-correct="true"]').waitFor();}if(i<scenes.length-1)await d.locator('[data-tutorial-next]').click()}
   await d.locator('[data-tutorial-close]').click();await d.waitFor({state:'detached'});await p.getByLabel('プレイ人数（空席はCPU）').selectOption(String(seats[id]));await button(p,'CPUと遊ぶ').click();await p.locator('.cc-lobby').waitFor();await button(p,'このメンバーで開始').click();await p.locator('[data-club-game="'+id+'"]').waitFor();proof.games.push(await actualTurn([p],id));assert.equal(await p.evaluate(key=>localStorage.getItem(key),saveKey),null,'Playing without save does not create a checkpoint');await p.locator('.cc-header button').first().click();await defaultList(p);console.log('PASS actual CPU setup, all old and new guide scenes, legal human action and re-entry',id)
  }
  await ctx.close();
 }else{
  // Two real peers plus CPU fills when a rule needs more seats. No direct state injection.
  for(const id of added){
   const hc=await profile(),gc=await profile(390,844),h=await hc.newPage(),g=await gc.newPage();try{
    await enter(h);await button(h,'部屋を作る').click();await h.getByLabel('参加名').fill('QAHost');await button(h,'部屋を作る').click();await h.locator('.cc-code').waitFor({timeout:45000});const invite=await h.getByLabel('招待リンク').inputValue();watch(g);await g.goto(invite,{waitUntil:'domcontentloaded',timeout:120000});await notice(g);await g.locator('.cc-online-entry').waitFor({timeout:90000});await notice(g);await g.getByLabel('参加名').fill('QAGuest');await button(g,'参加する').click();try{await h.waitForFunction(()=>globalThis.__defaultProof?.packet?.members?.length===2,null,{timeout:45000});}catch(error){
     for(const [name,tab] of [['host',h],['guest',g]])console.error('Peer connection '+name,await tab.evaluate(()=>{const room=globalThis.__defaultProof?.room();return {notice:document.querySelector('.cc-notice')?.textContent,phase:room?.last?.phase,members:room?.last?.members?.length,channels:[...(room?.channels.values()??[])].map(c=>[c.open,c.peerConnection?.connectionState,c.peerConnection?.iceConnectionState])}}));throw error;
    }await g.locator('.cc-lobby').waitFor();await button(h,'ゲームを探す').click();await defaultList(h);for(const [width,height] of [[1280,800],[390,844],[844,390],[320,568],[568,320]]){const layout=await boundedChooser(h,width,height);await defaultList(h);proof.views.push({id,width,height,recommended:layout})}await h.setViewportSize({width:1280,height:800});await h.locator('[data-game-id="'+id+'"]').click();await g.waitForFunction(x=>globalThis.__defaultProof?.packet?.game===x,id);await h.getByLabel('対戦の席数').selectOption(String(seats[id]));await button(h,'このメンバーで開始').click();await Promise.all([h,g].map(p=>p.locator('[data-club-game="'+id+'"]').waitFor()));
    for(const p of [h,g])assert(await p.evaluate(()=>{const v=globalThis.__defaultProof.current;return v.players.every((x,i)=>i===v.self||x.hand.length===0)&&!('recommendedMatch' in v)&&!('recommended' in v.extra)}));
    proof.games.push(await actualTurn([h,g],id));for(const p of [h,g]){assert.equal(await p.locator('.cc-save-practice').count(),0);assert.equal(await p.evaluate(key=>localStorage.getItem(key),saveKey),null)}console.log('PASS two real online peers, actual selected',id,'and shared legal revision');
   }finally{await hc.close();await gc.close()}
  }
 }
 assert.deepEqual(proof.games.map(x=>x.id),added);assert.deepEqual(errors,[]);await writeFile(join(output,'receipt.json'),JSON.stringify(proof,null,2));console.log('PASS default recommended 42, original 39, all 104 browse, '+(online?'three real peer matches':'five layouts, three real CPU games and separate guide scope')+'; '+JSON.stringify(proof));
}finally{await browser?.close();await server?.close();signaling?.kill('SIGTERM');turn?.stop();}
