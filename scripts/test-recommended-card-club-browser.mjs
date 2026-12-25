import assert from 'node:assert/strict';
import {mkdir,mkdtemp,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawn} from 'node:child_process';
import {createServer} from 'vite';
import {chromium,webkit} from 'playwright';
const output=process.env.CARD_RECOMMENDED_PROOF||await mkdtemp(join(tmpdir(),'card-recommended-'));
const engine=process.env.CARD_RECOMMENDED_ENGINE==='webkit'?'webkit':'chromium',online=process.env.CARD_RECOMMENDED_ONLINE==='1';
await mkdir(output,{recursive:true});
let signaling,server,browser,context,guest,host,errors=[];
try{
 if(online){
  signaling=spawn(process.execPath,['--input-type=module','-e',`import {PeerServer} from 'peer';PeerServer({host:'127.0.0.1',port:0,path:'/club'}, server=>process.send(server.address().port));`],{stdio:['ignore','ignore','inherit','ipc']});
  const port=await new Promise((res,rej)=>{signaling.once('message',res);signaling.once('exit',x=>rej(Error('PeerServer exited '+x)));});
  Object.assign(process.env,{VITE_RPG_PEER_HOST:'127.0.0.1',VITE_RPG_PEER_PORT:String(port),VITE_RPG_PEER_PATH:'/club',VITE_RPG_PEER_SECURE:'false',VITE_KART_ICE_SERVERS:'[]'});
 }
 server=await createServer({cacheDir:join(output,'vite'),logLevel:'error',optimizeDeps:{entries:['index.html']},
  server:{port:0,host:'127.0.0.1',hmr:false,watch:null},define:{'import.meta.env.VITE_ENABLE_DEBUG_FEATURES':'"false"','import.meta.env.VITE_ONLINE_SERVER_URL':'""','import.meta.env.VITE_WEB_PRELOAD_ENABLED':'"false"','import.meta.env.VITE_WEB_PERFORMANCE_MODE':'"true"'},
  plugins:[{name:'card-recommended-public-view-checkpoint',enforce:'pre',transform(code,id){if(!id.endsWith('/card-club/CardClub.tsx'))return;assert(code.includes('  return <main'));return code.replace('  return <main','  (globalThis as any).__recommendedProof={packet,current};\n  return <main');}}]});
 await server.listen();const base='http://127.0.0.1:'+server.httpServer.address().port;
 browser=engine==='webkit'?await webkit.launch():await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage','--disable-features=WebRtcHideLocalIpsWithMdns']});
 async function profile(width=1280,height=800){
  const ctx=await browser.newContext({viewport:{width,height},locale:'ja-JP',hasTouch:true,serviceWorkers:'block'});
  await ctx.route(/^https?:\/\//,route=>{const url=new URL(route.request().url());return url.hostname==='127.0.0.1'?route.continue():route.abort()});
  await ctx.addInitScript(()=>{
   localStorage.setItem('pixel_spire_first_adventure_started_v1','true');localStorage.setItem('pixel_spire_math_correct_count_v1','7000');
   localStorage.setItem('pixel_spire_problem_set_view_v1','standard');localStorage.setItem('pixel_spire_language_mode_v1','JAPANESE');
   localStorage.setItem('pixel_spire_student_profile_v1',JSON.stringify({grade:'小学1年生',dailyAssignmentLanguageMode:'JAPANESE'}));localStorage.setItem('pixel_spire_bgm_mode_v1','STUDY');
  });return ctx;
 }
 const button=(p,name)=>p.getByRole('button',{name,exact:typeof name==='string'}).filter({visible:true});
 const notice=async p=>{const q=p.locator('#web-play-limit-title');if(await q.isVisible()){await q.locator('..').getByRole('button').click();await q.waitFor({state:'hidden'})}const letter=p.locator('.assignment-letter-actions').getByRole('button',{name:/あとで|Later/});if(await letter.isVisible())await letter.click();const profile=p.locator('[data-gamepad-initial-scope=online-profile-register]:visible');if(await profile.count())await profile.locator('button').last().click();};
 async function enter(p){
  p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|net::ERR_|favicon|AudioContext/.test(m.text()))console.error('BROWSER',m.text().slice(0,800));});p.setDefaultTimeout(45000);await p.goto(base+'/',{waitUntil:'domcontentloaded'});
  const menu=p.locator('.start-menu-root').getByRole('button',{name:/^(ミニゲーム|Mini.?games)$/i});
  await menu.waitFor({timeout:90000});await p.locator('#startup-status').waitFor({state:'hidden',timeout:90000});await notice(p);await menu.click();await p.locator('.mini-launcher').waitFor();
  const entry=p.locator('[data-mini-game-id="CARD_CLUB"]');assert.equal(await entry.getAttribute('data-mini-game-locked'),null);await entry.click();await p.locator('.cc-title-modes').waitFor();
 }
 context=await profile();host=await context.newPage();await enter(host);
 const modes=await host.evaluate(async()=>{const c=await import('/src/mini-games/card-club/catalog.ts'),r=await import('/src/mini-games/card-club/recommendedModel.ts');return {total:c.CLUB_GAMES.length,ids:r.RECOMMENDED_CLUB_IDS.filter(c.isPlayable),newIds:r.RECOMMENDED_NEW_IDS.filter(c.isPlayable),definitions:c.CLUB_GAMES.map(x=>({id:x.id,players:x.players,defaultPlayers:x.defaultPlayers}))}});
 assert.equal(modes.total,104);assert.equal(modes.ids.length,39);assert.equal(modes.newIds.length,26);
 const rec=p=>p.locator('.cc-recommended-filter button');
 const rows=p=>p.locator('.cc-games>button');
 async function recommended(p){await rec(p).waitFor();if(await rec(p).getAttribute('aria-pressed')!=='true')await rec(p).click();}
 const proof={catalog:modes.total,recommended:modes.ids.length,opened:[],accepted:[],sizes:[],mode:online?'online':'cpu'};
 if(!online){
  await button(host,'CPUと遊ぶ').click();await host.getByLabel('参加名').fill('QA テスト');await button(host,/このキャラクターでゲーム選択/).click();await recommended(host);
  assert.deepEqual(await rows(host).evaluateAll(xs=>xs.map(x=>x.dataset.gameId)),modes.ids);
  for(const [width,height] of [[1280,800],[1024,600],[390,844],[844,390],[320,568],[568,320]]){
   await host.setViewportSize({width,height});await host.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));await rec(host).scrollIntoViewIfNeeded();
   if(width===390){
    const diagnostic=await host.locator('.card-club').evaluate(root=>{
     const props=x=>{const r=x.getBoundingClientRect(),c=getComputedStyle(x);return{tag:x.tagName,c:String(x.className).slice(0,100),text:x.textContent?.trim().slice(0,45),l:r.left,r:r.right,w:r.width,client:x.clientWidth,scroll:x.scrollWidth,left:x.scrollLeft,ox:c.overflowX,oy:c.overflowY,position:c.position,min:c.minWidth,width:c.width,margin:c.marginInline,padding:c.paddingInline,white:c.whiteSpace,wrap:c.overflowWrap};};
     const before=props(root);root.scrollLeft=0;const after=props(root),edge=root.getBoundingClientRect().left+root.clientWidth;
     const els=[...root.querySelectorAll('*')].filter(x=>x.getBoundingClientRect().width>0);
     const overflow=els.filter(x=>x.scrollWidth>x.clientWidth+2||x.getBoundingClientRect().right>edge+1||x.getBoundingClientRect().left<root.getBoundingClientRect().left-1).slice(0,80).map(props);
     const testHide=x=>{const old=x.style.display;x.style.display='none';const w=root.scrollWidth;x.style.display=old;return {c:String(x.className),tag:x.tagName,text:x.textContent?.trim().slice(0,60),whenHidden:w};};
     const hide=[...root.children,...root.querySelectorAll('.cc-panel>*'),...root.querySelectorAll('.cc-games>button')].map(testHide).filter(x=>x.whenHidden<after.scroll||x.tag==='HEADER');
     const st=document.createElement('style');st.textContent='.card-club::before{display:none!important}';document.head.appendChild(st);const withoutPseudo=root.scrollWidth;st.remove();
     const old=root.style.overflowX;root.style.overflowX='hidden';const hidden=props(root);root.style.overflowX=old;
     return {before,after,edge,overflow,hide,withoutPseudo,hidden,body:{client:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,inner:innerWidth}};
    });
    console.log('WEBKIT DIAGNOSTIC ONLY',JSON.stringify(diagnostic));await host.screenshot({path:join(output,'webkit-list-diagnostic.png')});
    await browser.close();await server.close();process.exit(0);
   }

   const b=await rec(host).boundingBox();assert(b&&b.x>=-1&&b.x+b.width<=width+1&&b.y>=-1&&b.y+b.height<=height+1);
   if([1280,390,844].includes(width))await host.screenshot({path:join(output,'recommended-'+width+'.png')});proof.sizes.push([width,height]);
  }
  await host.setViewportSize({width:1280,height:800});
  const seats=host.getByLabel('対応人数');await seats.selectOption('2');const twos=await rows(host).evaluateAll(xs=>xs.map(x=>x.dataset.gameId));assert.deepEqual(twos,modes.ids.filter(id=>modes.definitions.find(x=>x.id===id).players.includes(2)));await seats.selectOption('');
  if(modes.newIds.includes('fipsen')){await host.getByRole('searchbox').fill('フィブセン');assert.deepEqual(await rows(host).evaluateAll(xs=>xs.map(x=>x.dataset.gameId)),['fipsen']);await host.getByRole('searchbox').fill('');}
  for(let j=0;j<modes.newIds.length;j++){
   const id=modes.newIds[j];console.log('Normal chooser -> actual table:',id);
   await recommended(host);await host.locator('[data-game-id="'+id+'"]').click();await host.locator('.cc-connection').waitFor();
   await button(host,'CPUと遊ぶ').click();await host.locator('.cc-lobby').waitFor();await button(host,'このメンバーで開始').click();await host.locator('[data-club-game="'+id+'"]').waitFor({timeout:45000});
   await host.locator('[data-recommended-table]').waitFor();
   proof.opened.push(id);
   const width=j%2?844:390,height=j%2?390:844;await host.setViewportSize({width,height});
   const inside=async sel=>{const box=await host.locator(sel).boundingBox();assert(box&&box.x>=-1&&box.x+box.width<=width+1&&box.y>=-1&&box.y+box.height<=height+1,id+' bounded '+sel+' '+JSON.stringify(box));};
   await inside('.cc-match');if(await host.locator('.cc-hand-area').count())await inside('.cc-hand-area');
   if(['bridge','skat2','belote','99','canasta','poker','doudizhu','eleusis','newmarket'].includes(id))await host.screenshot({path:join(output,id+'-'+width+'.png')});
   // Normal CPU table state is read-only instrumentation for verification. Only
   // actual buttons are used; no private state is injected or altered.
   for(let deal=0;deal<4&&!proof.accepted.includes(id);deal++){
    await host.waitForFunction(()=>{const v=globalThis.__recommendedProof?.current;return v&&(v.turn===v.self&&v.phase!=='round'&&v.phase!=='result'||v.phase==='round'||v.phase==='result')},null,{timeout:35000});
    const v=await host.evaluate(()=>{const x=globalThis.__recommendedProof.current;return {phase:x.phase,rev:x.revision,self:x.self,turn:x.turn}});
    if(v.phase==='round'){await button(host,'次の配札へ').click();await host.waitForFunction(r=>globalThis.__recommendedProof.current?.revision>r,v.rev);continue;}
    assert.notEqual(v.phase,'result',id+' ended before a legal human turn');
    const action=host.locator('.cc-actions button:enabled:not(.cc-recommended-page-control)').first();
    await action.waitFor({timeout:12000});await action.scrollIntoViewIfNeeded();
    const b=await action.boundingBox();assert(b&&b.x>=-1&&b.y>=-1&&b.x+b.width<=width+1&&b.y+b.height<=height+1,id+' touch action bounded '+JSON.stringify(b));
    await action.click();await host.waitForFunction(rev=>globalThis.__recommendedProof.current?.revision>rev,v.rev,{timeout:6000});proof.accepted.push(id);
   }
   assert(proof.accepted.includes(id),id+' requires an actually accepted human UI action');
   await button(host,'戻る').first().click();await host.locator('.cc-games').waitFor();await host.setViewportSize({width:1280,height:800});
  }
  assert.deepEqual(proof.opened,modes.newIds);assert.deepEqual(proof.accepted,modes.newIds,'Actual legal human turns in every new table');
  // A real offline CPU game can be intentionally suspended, re-opened from
  // the normal launcher, and resumed without revealing or rerolling any hand.
  const saveKey='learning-rogue:card-club:practice:v1';
  async function newPractice(id,confirmation=false){
    await recommended(host);await host.locator('[data-game-id="'+id+'"]').click();
    await button(host,'CPUと遊ぶ').click();
    if(confirmation){const dialog=host.getByRole('dialog',{name:'新しいCPU戦'});await dialog.waitFor();await dialog.getByRole('button',{name:'キャンセル'}).click();assert.equal(await host.locator('.cc-connection').count(),1);await button(host,'CPUと遊ぶ').click();await dialog.getByRole('button',{name:'新しく開始'}).click();}
    await button(host,'このメンバーで開始').click();await host.locator('[data-club-game="'+id+'"]').waitFor();
  }
  await newPractice('canasta');
  await host.waitForFunction(()=>globalThis.__recommendedProof.current?.turn===globalThis.__recommendedProof.current?.self);
  const action=host.locator('.cc-actions button:enabled:not(.cc-recommended-page-control)').first();
  await action.click();await host.waitForFunction(()=>{const v=globalThis.__recommendedProof.current;return v.phase==='play'&&v.turn===v.self&&v.revision>0;});
  const before=await host.evaluate(()=>{const v=globalThis.__recommendedProof.current;return {revision:v.revision,phase:v.phase,step:v.extra.step,hand:v.players[v.self].hand}});
  await button(host,'中断して保存').click();await host.locator('.cc-resume-practice').waitFor();
  const stored=await host.evaluate(key=>localStorage.getItem(key),saveKey);assert(stored);
  const snap=JSON.parse(JSON.parse(stored).payload);assert.equal(snap.state.game,'canasta');assert.equal(snap.state.revision,before.revision);assert.deepEqual(snap.state.players[0].hand,before.hand);assert(snap.state.extra.recommended);
  await host.setViewportSize({width:390,height:844});await host.screenshot({path:join(output,'saved-cpu-title.png')});await enter(host);
  await host.locator('.cc-resume-practice').click();await host.locator('[data-club-game=canasta]').waitFor();
  const resumed=await host.evaluate(()=>{const v=globalThis.__recommendedProof.current;return {revision:v.revision,phase:v.phase,step:v.extra.step,hand:v.players[v.self].hand}});
  assert.deepEqual(resumed,before,'Physical cards, rule phase and revision exactly restored after reload');
  await button(host,'戻る').first().click();await host.locator('.cc-games').waitFor();
  await newPractice('piquet',true);assert.equal(await host.evaluate(key=>localStorage.getItem(key),saveKey),stored);
  await button(host,'中断して保存').click();const replace=host.getByRole('dialog',{name:'保存の上書き'});await replace.waitFor();
  await replace.getByRole('button',{name:'キャンセル'}).click();assert.equal(await host.evaluate(key=>localStorage.getItem(key),saveKey),stored);
  await button(host,'中断して保存').click();await replace.getByRole('button',{name:'上書きして保存'}).click();await host.locator('.cc-resume-practice').waitFor();
  const replaced=await host.evaluate(key=>localStorage.getItem(key),saveKey);assert.equal(JSON.parse(JSON.parse(replaced).payload).state.game,'piquet');
  await host.evaluate(key=>localStorage.setItem(key,'damaged QA checkpoint'),saveKey);await enter(host);
  await host.locator('.cc-practice-warning').waitFor();assert.equal(await host.locator('.cc-resume-practice').count(),0);
  proof.saves={game:'canasta',exactRevision:true,originalCheckpointPreserved:true,confirmedOverwrite:'piquet',damageRefused:true};

 }else{
  assert(modes.newIds.includes('poker'),'Online proof requires the registered real poker table');
  await button(host,'部屋を作る').click();await host.getByLabel('参加名').fill('QAHost');await button(host,'部屋を作る').click();await host.locator('.cc-code').waitFor({timeout:45000});
  const invite=await host.getByLabel('招待リンク').inputValue();const gc=await profile(390,844);guest=await gc.newPage();guest.on('pageerror',e=>errors.push(e.message));guest.setDefaultTimeout(45000);
  await guest.goto(invite,{waitUntil:'domcontentloaded'});await notice(guest);await guest.locator('.cc-online-entry').waitFor({timeout:90000});await notice(guest);await guest.getByLabel('参加名').fill('QAGuest');await button(guest,'参加する').click();
  await host.waitForFunction(()=>globalThis.__recommendedProof?.packet?.members?.length===2);await guest.locator('.cc-lobby').waitFor();
  await button(host,'ゲームを探す').click();await recommended(host);
  assert.equal(await rows(host).count(),modes.ids.filter(id=>modes.definitions.find(x=>x.id===id).players.some(n=>n>=2)).length);
  await host.locator('[data-game-id="poker"]').click();await guest.waitForFunction(()=>globalThis.__recommendedProof?.packet?.game==='poker');
  await host.getByLabel('対戦の席数').selectOption('2');await button(host,'このメンバーで開始').click();
  await host.locator('[data-club-game="poker"]').waitFor();await guest.locator('[data-club-game="poker"]').waitFor();
  assert.equal(await host.locator('[data-recommended-table]').count(),1);assert.equal(await guest.locator('[data-recommended-table]').count(),1);
  assert.equal(await host.locator('.cc-save-practice').count(),0);assert.equal(await guest.locator('.cc-save-practice').count(),0);
  for(let j=0;j<4;j++){
   const view=await host.evaluate(()=>globalThis.__recommendedProof.current),rev=view.revision,actor=view.turn===view.self?host:guest;
   for(const p of [host,guest])assert(await p.evaluate(()=>{const v=globalThis.__recommendedProof.current;return !('recommended' in v.extra)&&!('recommendedMatch' in v)&&v.players.every((p,i)=>i===v.self||!p.hand.length)}));
   const action=actor.locator('.cc-actions button:enabled:not(.cc-recommended-page-control)').first();await action.click();
   for(const p of [host,guest])await p.waitForFunction(r=>globalThis.__recommendedProof.current?.revision>r,rev);
   const a=await host.evaluate(()=>globalThis.__recommendedProof.current),b=await guest.evaluate(()=>globalThis.__recommendedProof.current);assert.equal(a.revision,b.revision);assert.equal(a.pool,b.pool);assert.equal(a.turn,b.turn);
   proof.accepted.push(a.revision);
  }
  await host.screenshot({path:join(output,'online-host.png')});await guest.screenshot({path:join(output,'online-guest.png')});
  await button(guest,'部屋を出る').click();await host.waitForFunction(()=>globalThis.__recommendedProof.current?.players.some(p=>p.cpu&&p.name.startsWith('QAGuest')),null,{timeout:45000});await guest.close();guest=undefined;
  proof.opened.push('poker');
 }
 assert.deepEqual(errors,[]);await writeFile(join(output,'receipt.json'),JSON.stringify(proof,null,2));console.log('PASS actual normal launcher, recommended listing/all seats, six responsive sizes, new table entrances and accepted UI commands',JSON.stringify(proof));
}catch(e){console.error('Actual UI diagnostics',errors,(await host?.locator('body').innerText().catch(()=>''))?.slice(0,2200));if(host)await host.screenshot({path:join(output,'failure.png')}).catch(()=>{});throw e;}
finally{await browser?.close();await server?.close();signaling?.kill();}
