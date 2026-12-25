import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { chromium } from 'playwright';
const bases=['https://yiictsc.github.io/math-rogue/','https://learning-rogue.yishigeict.chatgpt.site/'];
const expectedAndroid='ef851036116b5173598d28482dfb2bd9ffd4fbf7daa41f26e5aa229f23f2398a';
const newPrefix='/sfx/card-club-recommended-declarations/',oldPrefix='/sfx/table-declarations/';
const output='public-card-club-release-proof';
await fs.mkdir(output,{recursive:true});
const report={freshIsolatedContexts:true,userSavesTouched:false,main:'cc85e77659552047ead844f9f90e21c43f9cbf0e',tests:[],publicAssets:[]};
const delay=ms=>new Promise(r=>setTimeout(r,ms));
const crypto=await import('node:crypto');
const manifests=new Map();const legacySamples=[{"path":"sfx/table-declarations/high-school-assassin/hit.mp3","gitSHA1":"676e2e3515100364a84985fb09c9ab3832f13094","size":4364},{"path":"sfx/table-declarations/high-school-assassin/stand.mp3","gitSHA1":"0e0ebeda5d5a7e7928a1927e9c13afc37097d103","size":6380},{"path":"sfx/table-declarations/high-school-bard/hit.mp3","gitSHA1":"a4fc62afd0387102f64189af53e9dbafac2acd3f","size":5228},{"path":"sfx/table-declarations/high-school-bard/stand.mp3","gitSHA1":"6e8a4c55390c0c553d0ae1fa3301a29779fa527a","size":6092},{"path":"sfx/table-declarations/high-school-caretaker/hit.mp3","gitSHA1":"dbe84aca2c8899ed711f5c3200a8a803eb86a424","size":4652},{"path":"sfx/table-declarations/high-school-caretaker/stand.mp3","gitSHA1":"0d9c3753edc68053cfda8f171c45754609d54b70","size":8684},{"path":"sfx/table-declarations/high-school-chef/hit.mp3","gitSHA1":"c0897d836549b222db2cd8e6545d31da7e683344","size":7820},{"path":"sfx/table-declarations/high-school-chef/stand.mp3","gitSHA1":"f86dcc5bbdaa4231e05a867edc400ee7ea161a80","size":8396},{"path":"sfx/table-declarations/high-school-dodgeball/hit.mp3","gitSHA1":"09aca00753efc8cd2fb102b7b35199d0f2f0e613","size":6092},{"path":"sfx/table-declarations/high-school-dodgeball/stand.mp3","gitSHA1":"287417c7dbecf3ac9800bb252578853df0bc709f","size":5516},{"path":"sfx/table-declarations/high-school-gardener/hit.mp3","gitSHA1":"a07ae02dac568cf416441a7382bb6a3ce1aba0a5","size":4076},{"path":"sfx/table-declarations/high-school-gardener/stand.mp3","gitSHA1":"d49a8c2c8393e05c37e53862c8f496eb43ec1a09","size":5228},{"path":"sfx/table-declarations/high-school-librarian/hit.mp3","gitSHA1":"d855911e984ecc589d429e1ca4a9d156277ef6d3","size":8108},{"path":"sfx/table-declarations/high-school-librarian/stand.mp3","gitSHA1":"f9e6cae9917b8608dfcd1746054b70c0f7d8942d","size":6668},{"path":"sfx/table-declarations/high-school-mage/hit.mp3","gitSHA1":"62eecda2e95b4ed48c33466959cda7930300c717","size":7244},{"path":"sfx/table-declarations/high-school-mage/stand.mp3","gitSHA1":"cafe2a13742191d65caac821f7989e23ef1900a0","size":8684},{"path":"sfx/table-declarations/high-school-warrior/hit.mp3","gitSHA1":"7859f24a2314fc9c0d764bc7e71444f42e484407","size":4364},{"path":"sfx/table-declarations/high-school-warrior/stand.mp3","gitSHA1":"56b06c8867fff6952b29733254634b63efea1ca0","size":5804},{"path":"sfx/table-declarations/magic-akari/hit.mp3","gitSHA1":"71419b3d892230316f6f4f08edd3206bf1fe208a","size":6668},{"path":"sfx/table-declarations/magic-akari/stand.mp3","gitSHA1":"ec86429f176a8657ab286e484b60f68274c2c9e6","size":8108},{"path":"sfx/table-declarations/magic-elliot/hit.mp3","gitSHA1":"801cf6ef6a4676e35ecb42835708055af8d3f255","size":3500},{"path":"sfx/table-declarations/magic-elliot/stand.mp3","gitSHA1":"2b31a95712fccf98ca051206f981440d2e8bba4c","size":4364},{"path":"sfx/table-declarations/magic-hiyori/hit.mp3","gitSHA1":"5ba8ded56d2b61afb41a503755b824c53a0c14e1","size":5228},{"path":"sfx/table-declarations/magic-hiyori/stand.mp3","gitSHA1":"0ecf402ad69bd05f995bc0d03f994af50413437b","size":6956},{"path":"sfx/table-declarations/magic-koharu/hit.mp3","gitSHA1":"9646a7293b7d18968f5e52f720fdef702d3362e9","size":4076},{"path":"sfx/table-declarations/magic-koharu/stand.mp3","gitSHA1":"8e5644fff3527c2f9deb0708e97b60d41b4934e0","size":4652},{"path":"sfx/table-declarations/magic-leon/hit.mp3","gitSHA1":"a053d60a3973e91ce4958fbd73e5284e147d9fe0","size":4652},{"path":"sfx/table-declarations/magic-leon/stand.mp3","gitSHA1":"75b05b7de6c5bcc627132510486ad4f5ee40df95","size":5516},{"path":"sfx/table-declarations/magic-madoka/hit.mp3","gitSHA1":"501e47f35757fb97d8e5acfa4100f04f358dd7d9","size":4940},{"path":"sfx/table-declarations/magic-madoka/stand.mp3","gitSHA1":"396582694515a09dd615578f6f52e4b63a0e3cb8","size":4940},{"path":"sfx/table-declarations/magic-minato/hit.mp3","gitSHA1":"c7d13d7e54cbefeb6bc11f0ebc470cdd5049223f","size":3788},{"path":"sfx/table-declarations/magic-minato/stand.mp3","gitSHA1":"198b8517767861214ad43cdd0a64636c20f29549","size":5228},{"path":"sfx/table-declarations/magic-mirai/hit.mp3","gitSHA1":"a903b0a679f517cc76619a5c0cd87407579d1de2","size":7244},{"path":"sfx/table-declarations/magic-mirai/stand.mp3","gitSHA1":"e29e80fc47ac30baf4f1a345a48028f51be9d64b","size":6380},{"path":"sfx/table-declarations/magic-rei/hit.mp3","gitSHA1":"682b28d67cb91e2d694f85a0c96e9f1cb809499d","size":4364},{"path":"sfx/table-declarations/magic-rei/stand.mp3","gitSHA1":"6ab4c8190e063840f46babe6e75e6ceb6f59ed8e","size":4652},{"path":"sfx/table-declarations/magic-ren/hit.mp3","gitSHA1":"d2cb9c5890cea904cced7911c80d9afdaf24fcef","size":5228},{"path":"sfx/table-declarations/magic-ren/stand.mp3","gitSHA1":"9d98cb766a269f96fbe31ba33f6b092124b8f8de","size":5228},{"path":"sfx/table-declarations/magic-riku/hit.mp3","gitSHA1":"aa7f446ac97f02a1b32127a5d3812bd90f42af70","size":4076},{"path":"sfx/table-declarations/magic-riku/stand.mp3","gitSHA1":"783f92cda89eb0017901d64355401ba9a41bdd99","size":5804},{"path":"sfx/table-declarations/magic-sakuya/hit.mp3","gitSHA1":"4d52fbb0aebec94a8b27df11dd611873c94f9c78","size":5228},{"path":"sfx/table-declarations/magic-sakuya/stand.mp3","gitSHA1":"f81878c72bbfbbdf45555881293f5ab903c0a44f","size":6380},{"path":"sfx/table-declarations/magic-sera/hit.mp3","gitSHA1":"1ca76a5cab559f2ea79afe658e562a7ef71709a2","size":6092},{"path":"sfx/table-declarations/magic-sera/stand.mp3","gitSHA1":"e9713ad609f86ee4e36a6c37d6f2699e4cc7a0d8","size":5804},{"path":"sfx/table-declarations/magic-shizuku/hit.mp3","gitSHA1":"5dbd1634a774f30d0cd9dfc6068bce6bb3da820b","size":5804},{"path":"sfx/table-declarations/magic-shizuku/stand.mp3","gitSHA1":"f5d71dfba96d11cd10583e9d27b6a0d3892c189c","size":8396},{"path":"sfx/table-declarations/magic-soma/hit.mp3","gitSHA1":"63ab5b5784450264f0816cee13880e1fd3ceb075","size":5516},{"path":"sfx/table-declarations/magic-soma/stand.mp3","gitSHA1":"bdd8e046be8af8d3df26198cfca175c5ab10c628","size":8396},{"path":"sfx/table-declarations/magic-tsubasa/hit.mp3","gitSHA1":"443a6436b4b75044df249d0cb9081b1400f46b53","size":6668},{"path":"sfx/table-declarations/magic-tsubasa/stand.mp3","gitSHA1":"629bdfcf899b33885dd3e864d4ac3b9bd1b37c99","size":8108},{"path":"sfx/table-declarations/magic-yamato/hit.mp3","gitSHA1":"042149c6957e697d12ffca502eea267f7a575697","size":3788},{"path":"sfx/table-declarations/magic-yamato/stand.mp3","gitSHA1":"661a1b4a9104b78e1a4710659e4065f8c9719fc9","size":4940}];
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
 const entries=new Map(Object.values(manifest.packs).flatMap(p=>p.files.map(f=>[f.path,{...f,pack:p.id}])).filter(([p])=>p.startsWith(newPrefix.slice(1))));
 assert.equal(entries.size,2626);assert.equal([...entries.values()].reduce((n,f)=>n+f.size,0),50495371);
 const webResponse=await fetch(new URL('web-asset-manifest.json',base),{headers:{'Cache-Control':'no-cache'},signal:AbortSignal.timeout(45000)});
 assert(webResponse.ok,base+' Web asset manifest HTTP '+webResponse.status);
 const wb=Buffer.from(await webResponse.arrayBuffer()),web=JSON.parse(wb.toString('utf8'));
 const webEntries=new Map(Object.values(web.packs).flatMap(p=>p.files.map(f=>[f.path,{...f,pack:p.id}])).filter(([p])=>p.startsWith(newPrefix.slice(1))));
 assert.equal(webEntries.size,2626);
 for(const [p,f] of entries){const w=webEntries.get(p);assert(w&&w.revision===f.sha256&&w.size===f.size&&'audio-'+w.pack===f.pack,base+' Web/Android manifest '+p);}
 manifests.set(base,{entries,webSHA:crypto.createHash('sha256').update(wb).digest('hex'),androidSHA:expectedAndroid});
}
assert.equal(manifests.get(bases[0]).webSHA,manifests.get(bases[1]).webSHA,'Both published Web manifests must be the same');
async function publicAssets(base){
 const m=manifests.get(base),tasks=[...m.entries.values()].map(x=>({...x,legacy:false})).concat(legacySamples.map(x=>({...x,legacy:true})));
 let cursor=0,stopped=false;const errors=[],result={base,webSHA:m.webSHA,androidSHA:m.androidSHA,newCount:0,newBytes:0,legacyCount:0,legacyBytes:0,mime:{},errors:[],stopped:false};
 const get=async path=>{
  let last=null;
  for(let i=0;i<3;i++){
   try{
    const r=await fetch(new URL(path,base),{headers:{'Accept-Encoding':'identity','User-Agent':'LearningRogueReleaseQA/1.0'},signal:AbortSignal.timeout(30000)});
    if(r.status===403){stopped=true;throw Error('HTTP 403');}
    if(r.status===429){last=Error('HTTP 429');if(i===2){stopped=true;throw last;}await delay(500*(i+1));continue;}
    if(r.status>=500&&i<2){last=Error('HTTP '+r.status);await delay(250*(i+1));continue;}
    if(r.status!==200)throw Error('HTTP '+r.status);
    return {mime:(r.headers.get('content-type')??'').split(';')[0].toLowerCase(),bytes:Buffer.from(await r.arrayBuffer())};
   }catch(e){last=e;if(stopped||String(e.message).startsWith('HTTP'))throw e;if(i<2)await delay(250*(i+1));}
  }
  throw last;
 };
 async function worker(){
  while(!stopped){
   const ix=cursor++;if(ix>=tasks.length)return;const f=tasks[ix];
   try{
    const {mime,bytes}=await get(f.path);
    assert.equal(bytes.length,f.size);
    if(f.legacy){
     const git=crypto.createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
     assert.equal(git,f.gitSHA1);result.legacyCount++;result.legacyBytes+=bytes.length;
    }else{
     assert.equal(bytes.subarray(0,4).toString(),'OggS');
     assert.equal(crypto.createHash('sha256').update(bytes).digest('hex'),f.sha256);
     assert(['audio/ogg','application/ogg','application/octet-stream'].includes(mime),mime+' unexpected Ogg MIME');
     result.newCount++;result.newBytes+=bytes.length;result.mime[mime]=(result.mime[mime]??0)+1;
    }
   }catch(e){if(errors.length<12)errors.push({path:f.path,error:String(e.message).slice(0,160)});result.errorCount=(result.errorCount??0)+1;}
   if((result.newCount+result.legacyCount+(result.errorCount??0))%500===0)console.log(JSON.stringify({publicAssetProgress:base,checked:result.newCount+result.legacyCount+(result.errorCount??0),errors:result.errorCount??0}));
  }
 }
 await Promise.all(Array.from({length:8},worker));
 result.errors=errors;result.stopped=stopped;result.success=result.newCount===2626&&result.newBytes===50495371&&result.legacyCount===52&&!result.errorCount&&!stopped;
 console.log(JSON.stringify({publicAssetResult:result}));report.publicAssets.push(result);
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
 for(const base of bases)await publicAssets(base);
}finally{
 await browser.close();
 await fs.writeFile(output+'/report.json',JSON.stringify(report,null,2));
 console.log(JSON.stringify(report));
}
assert(report.tests.length===4&&report.tests.every(t=>t.success)&&report.publicAssets.length===2&&report.publicAssets.every(t=>t.success),'One or more isolated public QA cases need follow-up');
