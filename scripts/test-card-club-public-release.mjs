import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { chromium } from 'playwright';
const bases=['https://yiictsc.github.io/math-rogue/','https://learning-rogue.yishigeict.chatgpt.site/'];
const expectedAndroid='ef851036116b5173598d28482dfb2bd9ffd4fbf7daa41f26e5aa229f23f2398a';
const newPrefix='/sfx/card-club-recommended-declarations/',oldPrefix='/sfx/table-declarations/';
const output='public-card-club-release-proof';
await fs.mkdir(output,{recursive:true});
const report={freshIsolatedContexts:true,userSavesTouched:false,main:'cc85e77659552047ead844f9f90e21c43f9cbf0e',tests:[]};
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const crypto=await import('node:crypto');
for(const base of bases){
 let bytes=null,last='not checked';
 for(let attempt=0;attempt<12;attempt++){
  try {
   const response=await fetch(new URL('android-asset-pack-manifest.json',base),{headers:{'Cache-Control':'no-cache'},signal:AbortSignal.timeout(30000)});
   if(response.status===403)throw new Error('Public deployment 403');
   if(response.ok){const payload=Buffer.from(await response.arrayBuffer());last=crypto.createHash('sha256').update(payload).digest('hex');if(last===expectedAndroid){bytes=payload;break}}
   else last='HTTP '+response.status;
  }catch(e){last=String(e.message);if(last.includes('403'))break}
  await delay(15000);
 }
 assert(bytes,base+' actual deployed manifest not ready: '+last);
 const manifest=JSON.parse(bytes.toString('utf8'));
 assert.equal(Object.values(manifest.packs).flatMap(p=>p.files).filter(f=>f.path.startsWith(newPrefix.slice(1))).length,2626);
}
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
const normalOptions={viewport:{width:1280,height:900},serviceWorkers:'block',locale:'ja-JP'};
function clean(s){return String(s??'').replace(/\b\d{6}\b/g,'[test-room]').slice(0,1800)}
const scope=page=>page.locator('[data-mini-game-scope="card-club"]');
const visible=(locator,timeout=60000)=>locator.waitFor({state:'visible',timeout});
async function newPage(){
 const context=await browser.newContext(normalOptions),page=await context.newPage();
 const responses=[],errors=[];
 page.on('response',r=>{const u=r.url();if(u.includes(newPrefix)||u.includes(oldPrefix))responses.push({u:u.split('?')[0],status:r.status()})});
 page.on('pageerror',e=>errors.push(clean(e.message)));
 await page.addInitScript(({newPrefix,oldPrefix})=>{
  const traces=[];Object.defineProperty(window,'__releaseVoiceQA',{value:traces});
  const orig=HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play=function(...args){
   const src=this.currentSrc||this.src||'';
   if(!src.includes(newPrefix)&&!src.includes(oldPrefix))return orig.apply(this,args);
   const rec={src:src.split('?')[0],resolved:false,failed:null,maxTime:0,ended:false,media:this};
   traces.push(rec);
   const update=()=>{rec.maxTime=Math.max(rec.maxTime,this.currentTime||0)};
   this.addEventListener('timeupdate',update);
   this.addEventListener('pause',update);
   this.addEventListener('ended',()=>{update();rec.ended=true;});
   const result=orig.apply(this,args);
   if(result?.then)result.then(()=>{rec.resolved=true},e=>{rec.failed=String(e?.message??e)});
   return result;
  };
 },{newPrefix,oldPrefix});
 return {context,page,responses,errors};
}
async function closeNotice(page){const b=page.getByRole('button',{name:'わかった！',exact:true});if(await b.isVisible())await b.click()}
async function ordinaryTitle(page,base){
 await page.goto(base,{waitUntil:'domcontentloaded',timeout:90000});
 await visible(page.locator('.start-menu-root'),90000);
 await closeNotice(page);
 const mini=page.getByRole('button',{name:'ミニゲーム',exact:true});
 if(!(await mini.isVisible())){
  await page.getByRole('button',{name:'冒険を始める',exact:true}).click();
  const grade=page.locator('[data-gamepad-initial-scope="student-grade"]');
  const mode=page.locator('[data-gamepad-initial-scope^="mode-selection-"]');
  await Promise.race([visible(grade,35000).catch(()=>{}),visible(mode,35000).catch(()=>{})]);
  if(await grade.isVisible()){
   // This is a fresh, throw-away test profile. Use the regular first-grade survey
   // action and cancel before selecting any subject or answering any questions.
   await grade.locator('button[data-gamepad-zone="student-grade-options"]').first().click();
  }
  await visible(mode,60000);
  await mode.getByRole('button',{name:'戻る',exact:true}).click();
  await visible(page.locator('.start-menu-root'),60000);await closeNotice(page);
 }
 await visible(mini,60000);
}
async function audioSettings(page,voice){
 const settings=page.getByRole('button',{name:'セッティング',exact:true});
 await visible(settings);await settings.click();
 const audio=page.getByRole('button',{name:'音声',exact:true});
 await visible(audio);await audio.click();
 for(const [label,value] of [['BGM音量','0'],['SE音量','0'],['ボイス音量',String(voice)]]){
  const slider=page.locator('label').filter({hasText:label}).locator('input[type=range]');
  await visible(slider);
  await slider.fill(value);
  assert.equal(await slider.inputValue(),value,label+' via real UI');
 }
 await page.getByRole('button',{name:'閉じる',exact:true}).click();
}
async function miniHub(page){
 await page.getByRole('button',{name:'ミニゲーム',exact:true}).click();
 await visible(page.locator('button[data-mini-game-id="CARD_CLUB"]'));
 await page.locator('button[data-mini-game-id="CARD_CLUB"]').click();
 await visible(page.locator('.cc-title-copy'),90000);
}
async function startCpu(page,game,hero='high-school-warrior'){
 if(await page.locator('.cc-title-copy').isVisible()){
  await page.locator('.cc-title-modes').getByRole('button',{name:'CPUと遊ぶ',exact:true}).click();
  await visible(page.locator('.cc-hero-picker'));
  await page.locator('button[data-card-club-hero="'+hero+'"]').click();
  await page.locator('.cc-picker-actions').getByRole('button',{name:/このキャラクターでゲーム選択/}).click();
 }
 await visible(page.locator('.cc-games button[data-game-id="'+game+'"]'));
 await page.locator('.cc-games button[data-game-id="'+game+'"]').click();
 await visible(page.locator('.cc-connection'));
 if(game==='poker')await page.locator('.cc-connection select').selectOption('4');
 await page.locator('.cc-connection').getByRole('button',{name:'CPUと遊ぶ',exact:true}).click();
 const start=page.getByRole('button',{name:'このメンバーで開始',exact:true});
 await visible(start);await start.click();
 await visible(page.locator('[data-club-game="'+game+'"]'),90000);
}
const traces=page=>page.evaluate(()=>window.__releaseVoiceQA?.map(e=>({src:e.src,resolved:e.resolved,failed:e.failed,maxTime:Math.max(e.maxTime,e.media.currentTime||0),paused:e.media.paused,ended:e.ended}))??[]);
function mediaEnding(s,hero,event,prior=false){const pref=prior?oldPrefix:newPrefix;const ext=prior?'.mp3':'.ogg';return s.includes(pref+hero+'/'+event+ext)}
async function legalPokerButton(page,timeout=40000){
 const btn=page.locator('.cc-actions button:enabled').filter({hasText:/^(ベット|レイズ|コール|チェック|フォールド)/}).first();
 await visible(btn,timeout);
 const text=(await btn.innerText()).trim(),term=[['ベット','cc-bet'],['レイズ','cc-raise'],['コール','cc-call'],['チェック','cc-check'],['フォールド','cc-fold']].find(([t])=>text.startsWith(t))?.[1];
 assert(term,'Actual legal poker action '+text);
 return {btn,term,text};
}
async function waitSpeech(page,offset,hero,event,prior=false,active=false){
 const prefix=prior?oldPrefix:newPrefix,ext=prior?'.mp3':'.ogg';
 await page.waitForFunction(({offset,path,active})=>window.__releaseVoiceQA?.slice(offset).some(e=>e.src.includes(path)&&e.resolved&&Math.max(e.maxTime,e.media.currentTime||0)>.03&&(!active||(!e.media.paused&&!e.ended))),{offset,path:prefix+hero+'/'+event+ext,active},{timeout:35000});
 const rows=(await traces(page)).slice(offset).filter(x=>mediaEnding(x.src,hero,event,prior));
 assert(rows.some(x=>x.resolved&&x.maxTime>.03),event+' playback');
 return rows;
}
async function leaveLive(page){
 await page.locator('.cc-header').getByRole('button',{name:'戻る',exact:true}).click();
 await visible(page.locator('.cc-games'));
 await page.waitForFunction(()=>!document.querySelector('[data-club-game]')&&window.__releaseVoiceQA.every(e=>e.media.paused||e.ended),null,{timeout:3000});
 const count=(await traces(page)).length;
 await delay(500);
 assert(!(await traces(page)).slice(count).some(x=>x.resolved),'old queued voice started after exit');
}
async function cpu(base,slug){
 const x=await newPage(),{page}=x;let stage='title';
 try{
  await ordinaryTitle(page,base);await audioSettings(page,100);stage='ordinary mini-game list';await miniHub(page);
  stage='CPU Poker';await startCpu(page,'poker');
  const move=await legalPokerButton(page),before=(await traces(page)).length;
  await move.btn.click();const voiced=await waitSpeech(page,before,'high-school-warrior',move.term,false,true);
  stage='active voice leave';await leaveLive(page);
  assert(x.responses.some(r=>mediaEnding(r.u,'high-school-warrior',move.term)&&[200,206].includes(r.status)),'actual new OGG HTTP response');
  stage='legacy Blackjack';await startCpu(page,'blackjack');
  let old=page.locator('.cc-actions button:enabled').filter({hasText:/^(スタンド|ヒット)/}).first();
  // A natural 21 may complete without a decision; advance only a completed deal.
  if(!(await old.isVisible())&&await page.getByRole('button',{name:'次の配札へ',exact:true}).isVisible())await page.getByRole('button',{name:'次の配札へ',exact:true}).click();
  await visible(old,60000);const label=(await old.innerText()).trim(),legacy=label.startsWith('ヒット')?'hit':'stand';
  const oldBefore=(await traces(page)).length;await old.click();await waitSpeech(page,oldBefore,'high-school-warrior',legacy,true,false);
  assert(x.responses.some(r=>mediaEnding(r.u,'high-school-warrior',legacy,true)&&[200,206].includes(r.status)),'actual old MP3 response');
  await page.screenshot({path:output+'/'+slug+'-legacy.png'});
  report.tests.push({name:slug+' CPU',base,ordinaryTitleEntry:true,legalDeclaration:move.term,actualNewOgg:true,actualOldMp3:legacy,activeExitStopped:true,observedPlayback:voiced.map(v=>({src:v.src,maxTime:v.maxTime})),pageErrors:x.errors,success:true});
 }catch(e){report.tests.push({name:slug+' CPU',base,stage,success:false,error:clean(e.message),pageErrors:x.errors,visible:clean(await page.locator('body').innerText().catch(()=>''))});await page.screenshot({path:output+'/'+slug+'-cpu-failure.png'}).catch(()=>{});}
 finally{await x.context.close();}
}
async function mute(base){
 const x=await newPage(),{page}=x;let stage='title';
 try{
  await ordinaryTitle(page,base);await audioSettings(page,0);
  stage='muted actual game';await miniHub(page);await startCpu(page,'poker');
  const mv=await legalPokerButton(page);const n=(await traces(page)).length;await mv.btn.click();await delay(1500);
  const after=(await traces(page)).slice(n).filter(r=>r.src.includes(newPrefix));
  assert(!after.some(r=>r.resolved),'muted declaration played');
  assert(!x.responses.some(r=>r.u.includes(newPrefix)),'muted declaration requested audio');
  report.tests.push({name:'mute',base,actualSettingZero:true,legalDeclaration:mv.term,newVoiceRequests:0,newVoicePlayback:0,success:true,pageErrors:x.errors});
 }catch(e){report.tests.push({name:'mute',base,stage,success:false,error:clean(e.message),visible:clean(await page.locator('body').innerText().catch(()=>'')),pageErrors:x.errors});await page.screenshot({path:output+'/mute-failure.png'}).catch(()=>{});}
 finally{await x.context.close();}
}
async function online(base){
 const hx=await newPage(),gx=await newPage(),host=hx.page,guest=gx.page;let stage='host title';
 try{
  await ordinaryTitle(host,base);await audioSettings(host,100);await miniHub(host);
  stage='host create private QA room';
  await host.locator('.cc-title-modes').getByRole('button',{name:'部屋を作る',exact:true}).click();
  await visible(host.locator('.cc-online-entry'));
  await host.getByLabel('参加名').fill('Release QA Host');await host.locator('.cc-entry-submit').click();
  await visible(host.locator('.cc-lobby'),60000);
  const invite=host.getByLabel('招待リンク');await visible(invite);
  const inviteUrl=await invite.inputValue();assert.equal(new URL(inviteUrl).origin,new URL(base).origin,'Private test invite same public origin');
  stage='guest join private QA room';
  await guest.goto(inviteUrl,{waitUntil:'domcontentloaded',timeout:90000});await visible(guest.locator('.cc-online-entry'),90000);
  await guest.getByLabel('参加名').fill('Release QA Guest');
  await guest.getByRole('button',{name:'キャラクター変更',exact:true}).click();
  await guest.locator('button[data-card-club-hero="magic-soma"]').click();
  await guest.locator('.cc-entry-submit').click();
  await visible(guest.locator('.cc-lobby'),60000);await visible(host.getByText('Release QA Guest',{exact:true}),60000);
  stage='configure Poker and start';
  await host.getByRole('button',{name:'ゲームを探す',exact:true}).click();
  await host.locator('.cc-games button[data-game-id="poker"]').click();
  await host.getByLabel('対戦の席数').selectOption('4');
  await host.getByRole('button',{name:'このメンバーで開始',exact:true}).click();
  await Promise.all([visible(host.locator('[data-club-game="poker"]'),60000),visible(guest.locator('[data-club-game="poker"]'),60000)]);
  stage='public online legal declaration';
  let actor=null,move=null;
  const deadline=Date.now()+45000;
  while(!move&&Date.now()<deadline){
   for(const [page,hero]of [[host,'high-school-warrior'],[guest,'magic-soma']]){
    const b=page.locator('.cc-actions button:enabled').filter({hasText:/^(ベット|レイズ|コール|チェック|フォールド)/}).first();
    if(await b.isVisible()){actor=hero;move=await legalPokerButton(page,1000);break;}
   }
   if(!move)await delay(150);
  }
  assert(move&&actor,'A real human player must have a legal action');
  const hn=(await traces(host)).length,gn=(await traces(guest)).length;
  await move.btn.click();
  await Promise.all([waitSpeech(host,hn,actor,move.term),waitSpeech(guest,gn,actor,move.term)]);
  for(const x of [hx,gx])assert(x.responses.some(r=>mediaEnding(r.u,actor,move.term)&&[200,206].includes(r.status)),'Both clients fetch same public declaration OGG');
  report.tests.push({name:'online',base,privateTestRoom:true,ordinaryHostEntry:true,actualGuestInvite:true,legalDeclaration:move.term,correctActor:actor,hostPlayback:true,guestPlayback:true,samePublicActionBothClients:true,success:true,errors:[...hx.errors,...gx.errors]});
 }catch(e){report.tests.push({name:'online',base,stage,success:false,error:clean(e.message),hostVisible:clean(await host.locator('body').innerText().catch(()=>'')),guestVisible:clean(await guest.locator('body').innerText().catch(()=>'')),errors:[...hx.errors,...gx.errors]});await host.screenshot({path:output+'/online-host-failure.png'}).catch(()=>{});await guest.screenshot({path:output+'/online-guest-failure.png'}).catch(()=>{});}
 finally{for(const x of [gx,hx]){const leave=x.page.locator('.cc-header').getByRole('button',{name:'部屋を出る',exact:true});if(await leave.isVisible().catch(()=>false))await leave.click().catch(()=>{});await x.context.close();}}
}
try{
 await cpu(bases[0],'github-pages');
 await cpu(bases[1],'custom-domain');
 await mute(bases[0]);
 await online(bases[0]);
}finally{
 await browser.close();
 await fs.writeFile(output+'/report.json',JSON.stringify(report,null,2));
 console.log(JSON.stringify(report));
}
assert(report.tests.length===4&&report.tests.every(t=>t.success),'One or more isolated public QA cases need follow-up');
