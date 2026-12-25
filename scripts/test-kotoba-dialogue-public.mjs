import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
const proof='tmp/kotoba-public-proof';await mkdir(proof,{recursive:true});
const autoKey='learning-rogue:kotoba-life:auto',voiceKey='learning-rogue:kotoba-life:voice',saveKey='learning-rogue:kotoba-life:v1';
const urls=['https://yiictsc.github.io/math-rogue/','https://learning-rogue.yishigeict.chatgpt.site/'];
const browser=await chromium.launch({headless:true,args:['--disable-gpu']});const receipts=[];
const btn=(p,name)=>p.getByRole('button',{name,exact:true});
const auto=(p)=>p.locator('.kl-auto-control');
const read=p=>p.locator('.kl-dialogue>p').innerText();
const counter=p=>p.locator('.kl-dialogue-next>span').first().innerText();
const save=p=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)),saveKey);
async function entry(p){
 // Real normal user route, not a debug or test-only entry.
 await btn(p,'ミニゲーム').waitFor({timeout:120000});
 await p.locator('#startup-status').waitFor({state:'hidden',timeout:120000});
 // The real first-use web-time notice is an ordinary user-visible dialog.
 const notice=btn(p,'わかった！');try{await notice.waitFor({state:'visible',timeout:5000});await notice.click();}catch(error){if(error.name!=='TimeoutError'||await notice.isVisible())throw error;}
 await btn(p,'ミニゲーム').click();
 const tile=p.locator('[data-mini-game-id="KOTOBA_LIFE"]');await tile.waitFor({timeout:30000});assert.equal(await tile.getAttribute('data-mini-game-locked'),null);
 await tile.click();
 await p.getByRole('heading',{name:'モード選択',exact:true}).waitFor();
 // A first browser context with English navigator locale can default to the
 // native-English set. Select the ordinary Japanese question set in the UI.
 const standard=btn(p,'通常問題へ');if(await standard.isVisible())await standard.click();
 await btn(p,'計算').click();
 // The ordinary calculation category selects single-digit addition by default.
 await p.getByText('計算 / 1ケタのたし算',{exact:true}).waitFor();
 await btn(p,'この条件で開始').click();
 await p.locator('.kl-title').waitFor({timeout:120000});
 assert.match(await p.locator('.kl-title h1').innerText(),/ことば日和/);
}
async function teach(p,value,category,reading=value){
 await btn(p,'ことば').click();
 await p.locator('#kl-word').fill(value);
 await p.locator('#kl-reading').fill(reading);
 await p.locator('#kl-category').selectOption(category);
 await btn(p,'このことばを教える').click();
 await p.locator('.kl-dialog').waitFor({state:'hidden'});
}
async function collectLearned(p){
 const texts=[];for(let i=0;i<8;i++){
  texts.push(await read(p));const next=btn(p,'つぎのおはなし');if(!await next.count())break;await next.click();
 }
 return texts.join('\n');
}
try{
 for(const [index,url] of urls.entries()){
  const label=index?'custom':'github-pages',origin=new URL(url).origin;
  // The temporary context has a synthetic grade and ordinary title initialization
  // only. No credentials, actual saved game or personal browser session is accessed.
  const context=await browser.newContext({viewport:index?{width:390,height:844}:{width:1280,height:800},isMobile:!!index,hasTouch:!!index,serviceWorkers:'block',reducedMotion:'reduce'});
  const page=await context.newPage();page.setDefaultTimeout(30000);const errors=[],bad=[],assets=new Map(),pending=[];
  page.on('pageerror',error=>errors.push(error.message));
  page.on('response',response=>{
   const u=new URL(response.url());
   if(u.origin!==origin)return;
   if(response.status()>=400&&/\/assets\/.*\.(?:js|css)$|\/sprites\/kotoba-life\/.*\.webp$/.test(u.pathname))bad.push([response.status(),u.pathname]);
   if(/\/assets\/[^/]+\.(js|css)$/.test(u.pathname)&&response.ok())pending.push(response.body().then(bytes=>{
    const name=u.pathname.split('/').pop();const content=bytes.toString('utf8');
    const kind=content.includes('learning-rogue:kotoba-life:auto')?'kotoba-js':content.includes('.kl-auto-control')?'kotoba-css':null;
    if(kind||/^index-/.test(name))assets.set(name,{kind,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')});
   }).catch(()=>{}));
  });
  // Verify only public static resources. Never submit ranking/profile/network data,
  // fetch any audio, or synthesize a voice for this timing-only test.
  await context.route('**/*',route=>{
   const req=route.request(),u=new URL(req.url());
   if(!['GET','HEAD'].includes(req.method())||u.origin!==origin||/\.(?:mp3|ogg|opus|wav|flac|m4a|mid|midi)$/i.test(u.pathname)||/\/(?:bgm|web-audio|kotoba-chibi)\//i.test(u.pathname))return route.abort();
   return route.continue();
  });
  await page.addInitScript(({voiceKey})=>{
   if(!localStorage.getItem('pixel_spire_first_adventure_started_v1'))localStorage.setItem('pixel_spire_first_adventure_started_v1','true');
   if(!localStorage.getItem('pixel_spire_student_profile_v1'))localStorage.setItem('pixel_spire_student_profile_v1',JSON.stringify({grade:'小学1年生',className:'',number:'',name:'',schoolYear:2026,dailyAssignmentLanguageMode:'JAPANESE'}));
   localStorage.setItem('pixel_spire_language_mode_v1','JAPANESE');
   localStorage.setItem('pixel_spire_app_settings_v1',JSON.stringify({bgmMode:'STUDY',bgmVolume:0,seVolume:0,voiceVolume:0}));
   if(localStorage.getItem(voiceKey)===null)localStorage.setItem(voiceKey,'off');
   HTMLMediaElement.prototype.play=function(){return Promise.resolve()};
   // Select the production, supported non-WebGL view for fast public verification.
   const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(kind,...args){return /^webgl/.test(kind)?null:get.call(this,kind,...args)};
  },{voiceKey});
  try{
   await page.goto(url,{waitUntil:'domcontentloaded',timeout:120000});await entry(page);
   assert.equal(await page.evaluate(k=>localStorage.getItem(k),saveKey),null);
   await btn(page,'小さな暮らしをはじめる').click();await btn(page,'この暮らしをはじめる').click();
   await auto(page).waitFor();assert.equal(await auto(page).getAttribute('aria-pressed'),'true');
   assert.equal(await page.evaluate(k=>localStorage.getItem(k),autoKey),null);
   assert.equal(await page.locator('.kl-dialogue').getAttribute('data-voice-phase'),'idle');
   const first=await read(page);assert.match(await counter(page),/^1 \/ 2$/);
   await page.waitForTimeout(1500);assert.equal(await read(page),first,'silent line is readable before automatic progression');
   await page.waitForFunction(()=>document.querySelector('.kl-dialogue-next>span')?.textContent?.trim()==='2 / 2',null,{timeout:16000});
   assert.notEqual(await read(page),first);
   await auto(page).click();assert.equal(await auto(page).getAttribute('aria-pressed'),'false');
   const words=[['おにぎり','food','おにぎり'],['公園','place','こうえん'],['おえかき','activity','おえかき'],['うれしい','feeling','うれしい'],['えほん','thing','えほん'],['あおいさん','person','あおいさん']];
   for(const [w,c,r] of words)await teach(page,w,c,r);
   const taught=(await save(page)).companions.mugi.words;
   assert.deepEqual(taught.map(w=>w.value),words.map(x=>x[0]));assert.equal((await save(page)).energy,0);
   // First authored chat remains available; the next real chat is a learned scene.
   await btn(page,'おしゃべり').click();await btn(page,'おしゃべり').click();
   const conversation=await collectLearned(page);
   const encountered=taught.filter(w=>conversation.includes('「'+w.value+'」'));
   assert(encountered.length>=2,'multiple actual taught words in rendered scene');assert.equal((await save(page)).companions.mugi.talkCount,2);
   assert.equal(await page.locator('.kl-reply-choices button').count(),3);
   await page.screenshot({path:proof+'/'+label+'-learned.png'});
   // Off is not forced back to on by a town outing or a return to the room.
   await btn(page,'おさんぽ').click();await page.locator('.kl-town-choices button').first().click();
   assert.equal(await auto(page).getAttribute('aria-pressed'),'false');assert.equal(await page.evaluate(k=>localStorage.getItem(k),autoKey),'off');
   await btn(page,'帰る').click();assert.equal(await auto(page).getAttribute('aria-pressed'),'false');
   await page.reload({waitUntil:'domcontentloaded',timeout:120000});await entry(page);await btn(page,'むぎに会いにいく').click();
   assert.equal(await auto(page).getAttribute('aria-pressed'),'false');assert.equal((await save(page)).companions.mugi.words.length,6);
   await auto(page).click();assert.equal(await page.evaluate(k=>localStorage.getItem(k),autoKey),'on');
   await btn(page,'おしゃべり').click();const before=await read(page);await page.waitForTimeout(1500);assert.equal(await read(page),before);
   await page.waitForFunction(()=>document.querySelector('.kl-dialogue-next>span')?.textContent?.trim()==='2 / 4',null,{timeout:16000});
   assert.notEqual(await read(page),before);await page.screenshot({path:proof+'/'+label+'-auto.png'});
   await Promise.all(pending);assert([...assets.values()].some(v=>v.kind==='kotoba-js'),'real public Kotoba Life automatic-dialogue JavaScript chunk');assert.deepEqual(errors,[]);assert.deepEqual(bad,[]);
   const receipt={label,url,assets:Object.fromEntries([...assets].sort()),learned:encountered.map(w=>w.value),conversation:conversation.split('\n'),energy:(await save(page)).energy,auto:'default ON / OFF saved / ON resumed'};
   receipts.push(receipt);console.log('PUBLIC KOTOBA PROOF',JSON.stringify(receipt));
  }catch(error){
   console.error('PUBLIC FAIL',label,await page.locator('body').innerText().catch(()=>''),errors,bad);
   await page.screenshot({path:proof+'/'+label+'-failure.png',fullPage:true}).catch(()=>{});throw error;
  }finally{await context.close();}
 }
 const onlyKotoba=r=>Object.fromEntries(Object.entries(r.assets).filter(([,v])=>v.kind));
 assert.deepEqual(onlyKotoba(receipts[0]),onlyKotoba(receipts[1]),'both public hosts deliver identical actual Kotoba compiled JS/CSS');
 console.log('PASS both public origins, real regular launcher and mode selection, taught dialogue, saved automatic setting and silence fallback; no live user saves or network writes; exact Kotoba chunk bytes.');
}finally{await browser.close();}
