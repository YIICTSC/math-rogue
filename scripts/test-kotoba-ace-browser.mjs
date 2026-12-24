// Normal mini-game selection, router, and playable title/home/town/quiz.
// The fixture only prepares host audio and a deterministic classroom assignment.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {mkdtemp,mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {createServer} from 'vite';
import {chromium} from 'playwright';
import {dismissWebPlayLimitNotice} from './fixtures/web-play-limit-notice.mjs';

const variant=process.env.KOTOBA_ACE_VARIANT||'ogg',packed=variant==='android',forceMp3=variant==='fallback'||packed,ios=variant==='ios';
const cues=['01-title','02-home','03-town','04-study'];
const segment='bgm-new/kotoba-life/ace/',prefix='/'+segment;
const output=process.env.KOTOBA_ACE_QA_OUTPUT?resolve(process.env.KOTOBA_ACE_QA_OUTPUT):await mkdtemp(join(tmpdir(),'kotoba-ace-'));
await mkdir(output,{recursive:true});
const fixture='/__kotoba-ace';
const plugin={name:'kotoba-ace-proof',configureServer(vite){vite.middlewares.use(fixture,async(_req,res)=>{
 res.setHeader('Content-Type','text/html');res.end(await vite.transformIndexHtml(fixture,'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/kotoba-ace.tsx"></script>'));
});}};
let server,browser,origin,packState;
const downloaded=new Map();
const filePath=cue=>packed?'/_qa-kotoba-pack/audio-common/'+[...downloaded].find(([,f])=>f===segment+cue+'.mp3')?.[0]:(variant==='ogg'?'/web-audio':'')+prefix+cue+(variant==='ogg'?'.ogg':'.mp3');
const api=async(p,method,args=[])=>p.evaluate(async({base,method,args})=>{
 const {audioService:a}=await import(new URL('src/services/audioService.ts',base).href);
 return await a[method](...args);
},{base:origin,method,args});
const playback=p=>api(p,'getCurrentBgmPlayback');
const activeMedia=(p,path)=>p.waitForFunction(({path})=>{
 const active=[...new Set(window.__kotobaMedia.filter(({media,source})=>media.loop&&media.currentSrc===source&&!media.paused&&!media.muted&&media.readyState>=2).map(({media})=>media))];
 return active.length===1&&new URL(active[0].currentSrc).pathname.endsWith(path)&&active[0].duration>100&&active[0].currentTime>0;
},{path},{timeout:45000});
const button=(p,name,scope=p)=>scope.getByRole('button',{name,exact:typeof name==='string'}).first();
const click=(p,name,scope=p)=>button(p,name,scope).click();
const game=p=>p.locator('[data-kotoba-life]');
const selected=async(p,cue,type)=>{
 const expected=filePath(cue);assert(!expected.endsWith('undefined'));
 await activeMedia(p,expected);
 const state=await playback(p);
 assert.equal(state.type,type);assert.equal(state.options.theme,'high-school');assert.equal(state.options.newModeAsset,segment+cue+'.mp3');
 assert.equal(state.loop,true);
};
const noDedicated=async p=>p.waitForFunction(async({base,prefix,paths})=>{
 const {audioService:a}=await import(new URL('src/services/audioService.ts',base).href);
 return !a.getCurrentBgmPlayback()?.options?.newModeAsset && !window.__kotobaMedia.some(({media,source})=>media.loop&&media.currentSrc===source&&!media.paused&&!media.muted&&(source.includes(prefix)||paths.includes(new URL(source).pathname)));
},{base:origin,prefix,paths:packed?cues.map(filePath):[]},{timeout:30000});
const remember=async(p,part)=>p.evaluate(part=>{
 const row=window.__kotobaMedia.findLast(({media,source})=>media.loop&&media.currentSrc===source&&!media.paused&&!media.muted&&new URL(source).pathname.includes(part));
 if(!row)throw Error('No active track '+part);
 window.__kotobaPrevious={...row,at:row.media.currentTime,count:window.__kotobaMedia.filter(r=>r.source===row.source).length};
},part);
const continuity=async p=>assert(await p.evaluate(()=>{
 const {media,source,at,count}=window.__kotobaPrevious;
 return media.currentSrc===source&&!media.paused&&!media.muted&&(media.currentTime>=at||media.duration-at<2)&&window.__kotobaMedia.filter(r=>r.source===source).length===count;
}),'same playing element and position');
const closeDialog=p=>click(p,'閉じる',p.getByRole('dialog'));
const hostRestored=async p=>{
 await noDedicated(p);
 assert.equal((await playback(p))?.type,'menu','the inherited host scene is restored');
};

async function context(){
 const c=await browser.newContext({viewport:{width:1280,height:800},locale:'ja-JP',serviceWorkers:'block'});
 const paths=[],responses=new Set(),errors=[];
 await c.route(/^https?:\/\//,async route=>{
 const url=new URL(route.request().url());if(url.origin!==new URL(origin).origin)return route.abort();
 const path=url.pathname;
 if(forceMp3&&path.includes(prefix)&&path.endsWith('.ogg'))return route.abort('failed');
 if(packed&&path.startsWith('/_qa-kotoba-pack/audio-common/')){
 const p=downloaded.get(path.split('/').at(-1));if(!p)return route.fulfill({status:404});
 return route.fulfill({path:resolve('public',p),contentType:'audio/mpeg'});
 }
 return route.continue();
 });
 await c.addInitScript(({packState})=>{
 localStorage.setItem('pixel_spire_language_mode_v1','JAPANESE');
 localStorage.setItem('pixel_spire_bgm_mode_v1','NEW');
 localStorage.setItem('pixel_spire_first_adventure_started_v1','true');
 localStorage.setItem('pixel_spire_problem_set_view_v1','standard');
 localStorage.setItem('pixel_spire_student_profile_v1',JSON.stringify({grade:'小学3年生',name:'',schoolYear:2026}));
 localStorage.setItem('learning_rogue_online_ranking_initial_prompt_declined_v1','1');
 if(packState)localStorage.setItem('learning_rogue_android_asset_packs_v1',JSON.stringify(packState));
 window.__kotobaMedia=[];
 const play=HTMLMediaElement.prototype.play;
 HTMLMediaElement.prototype.play=function(...args){const source=this.currentSrc||this.src;if(source)window.__kotobaMedia.push({media:this,source});return play.apply(this,args);};
 },{packState});
 const p=await c.newPage();p.setDefaultTimeout(45000);
 p.on('pageerror',e=>errors.push(e.message));
 p.on('request',r=>paths.push(new URL(r.url()).pathname));
 p.on('response',r=>{if(r.ok())responses.add(new URL(r.url()).pathname);});
 return {c,p,paths,responses,errors};
}
async function open(p){
 await p.goto(origin+fixture.slice(1),{waitUntil:'domcontentloaded'});
 await p.locator('[data-qa-host-audio]').click();
 const card=p.locator('[data-mini-game-id=KOTOBA_LIFE]');await card.waitFor();
 assert.equal(await card.getAttribute('data-mini-game-locked'),null);
 await card.click();await game(p).waitFor();await selected(p,'01-title','rest');
}
async function study(p){
 await click(p,'ことば');
 await click(p,'問題でチャージする');
 await p.locator('.kl-study').waitFor();await selected(p,'04-study','math');
}
async function play(){
 const {c,p,paths,responses,errors}=await context();
 try{
 await open(p);
 await remember(p,filePath('01-title'));
 await click(p,'小さな暮らしをはじめる');await p.waitForTimeout(350);await continuity(p);
 await click(p,'この暮らしをはじめる');await selected(p,'02-home','rest');
 await remember(p,filePath('02-home'));
 const voiceOff=button(p,'会話の声をオフ');await voiceOff.click();
 await button(p,'会話の声をオン').waitFor();assert.equal(await p.evaluate(()=>localStorage.getItem('learning-rogue:kotoba-life:voice')),'off');
 await click(p,'おしゃべり');
 await click(p,'ふれあい');await closeDialog(p);
 await click(p,'ふたりの手帳');await closeDialog(p);
 await p.waitForTimeout(350);await continuity(p);
 // The destination's list is still the home scene; only an actual visit switches music.
 await click(p,'おさんぽ');await continuity(p);
 await p.locator('.kl-town-choices button').first().click();
 await p.locator('.kl-world.kl-in-town').waitFor();await selected(p,'03-town','shop');
 await remember(p,filePath('03-town'));
 if(await button(p,'自動再生を止める').isVisible())await click(p,'自動再生を止める');
 await p.waitForTimeout(250);await continuity(p);
 await click(p,'帰る');await selected(p,'02-home','rest');
 // Teach one word through the live form, then cancel and complete actual study.
 await click(p,'ことば');await p.locator('#kl-word').fill('りんご');await click(p,'このことばを教える');
 await p.getByRole('dialog').waitFor({state:'hidden'});
 const saved=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('learning-rogue:kotoba-life:v1')));
 assert.equal((await saved()).energy,5);
 await study(p);await click(p,'おへやに戻る',p.locator('.kl-study>header'));await selected(p,'02-home','rest');assert.equal((await saved()).energy,5);
 await study(p);
 for(let i=0;i<3;i++){
   await click(p,i===0?'2':'3',p.locator('.kl-study'));
   await p.waitForFunction(n=>Number(document.querySelector('[data-answers]').dataset.answers)>=n,i+1);
   if(i!==2)await p.locator('.kl-study').getByRole('button',{name:'2',exact:true}).waitFor();
 }
 await p.locator('.kl-study').waitFor({state:'hidden'});await selected(p,'02-home','rest');assert.equal((await saved()).energy,6);
 for(const cue of cues)assert(responses.has(filePath(cue)),'real response for '+cue);
 if(forceMp3)for(const cue of cues){
   const ogg=paths.findIndex(x=>x.endsWith(prefix+cue+'.ogg')),mp3=paths.indexOf(filePath(cue));
   assert(ogg>=0&&mp3>ogg,'same-cue MP3 follows the failed OGG: '+cue);
 }
 if(ios)assert(!paths.some(x=>x.includes(prefix)&&x.endsWith('.ogg')),'iOS must not request the excluded OGG tree');
 if(variant==='ogg'){
  await api(p,'setBgmVolume',[0]);await p.waitForFunction(()=>window.__kotobaMedia.some(({media,source})=>source.includes('/02-home.ogg')&&!media.paused&&media.muted));
  await api(p,'setBgmVolume',[.56]);await selected(p,'02-home','rest');
  await api(p,'toggleMute');await p.waitForFunction(()=>window.__kotobaMedia.some(({media,source})=>source.includes('/02-home.ogg')&&!media.paused&&media.muted));
  await api(p,'toggleMute');await selected(p,'02-home','rest');
  await api(p,'handleAppBackground');await p.waitForFunction(()=>!window.__kotobaMedia.some(({media,source})=>source.includes('/kotoba-life/ace/')&&!media.paused&&!media.muted&&media.loop));
  await api(p,'handleAppForeground');await selected(p,'02-home','rest');
  await api(p,'setBgmMode',['OLD']);await noDedicated(p);
  await p.waitForFunction(()=>window.__kotobaMedia.some(({media,source})=>media.loop&&media.currentSrc===source&&!media.paused&&!media.muted&&source.includes('/bgm/high-school/rest.')&&media.currentTime>0));
  await remember(p,'/bgm/high-school/rest.');
  await click(p,'タイトルへ戻る');await p.locator('.kl-title').waitFor();await continuity(p);
  await click(p,/に会いにいく$/);await p.locator('.kl-living').waitFor();await continuity(p);
  await api(p,'setBgmMode',['STUDY']);await noDedicated(p);
  assert(await p.evaluate(()=>!window.__kotobaMedia.some(({media})=>media.loop&&!media.paused&&!media.muted)));
  await click(p,'タイトルへ戻る');await click(p,/に会いにいく$/);await noDedicated(p);
  await api(p,'setBgmMode',['OSCILLATOR']);await noDedicated(p);
  assert.equal((await playback(p)).type,'rest');
  await click(p,'タイトルへ戻る');await click(p,/に会いにいく$/);await noDedicated(p);assert.equal((await playback(p)).type,'rest');
  await api(p,'setBgmMode',['NEW']);await selected(p,'02-home','rest');
 }
 await click(p,'タイトルへ戻る');await selected(p,'01-title','rest');await click(p,'ゲーム一覧');await hostRestored(p);
 await p.locator('[data-mini-game-id=KOTOBA_LIFE]').waitFor();
 assert.deepEqual(errors,[]);
 console.log('PASS',variant,'real public mini-game list/router, 4 decoded songs, setup/home/modal/town/study actual transitions, matched fallback, voice preference, energy cancel/complete, exit restoration');
 }catch(e){
 console.log('FAIL',variant,await playback(p).catch(()=>null),paths.filter(x=>x.includes('kotoba-life/ace/')||x.includes('/_qa-kotoba-pack/')).slice(-16),errors,(await p.locator('body').innerText().catch(()=>'' )).slice(0,3500));
 await p.screenshot({path:join(output,variant+'-failure.png')}).catch(()=>{});throw e;
 }finally{await c.close();}
}
async function publicEntry(){
 const {c,p,errors}=await context();
 try{
  await p.goto(origin,{waitUntil:'domcontentloaded',timeout:90000});
  const list=button(p,'ミニゲーム');await list.waitFor({timeout:85000});
  for(let tries=0;tries<5;tries++){
    await dismissWebPlayLimitNotice(p);
    for(const name of ['あとで','後で','あとで決める','ランキングに参加しない']){const b=button(p,name);if(await b.isVisible())await b.click().catch(()=>{});}
    if(await p.locator('[data-mini-game-id=KOTOBA_LIFE]').isVisible())break;
    await list.click().catch(()=>{});
    if(await p.locator('[data-mini-game-id=KOTOBA_LIFE]').waitFor({timeout:2500}).then(()=>true,()=>false))break;
  }
  const card=p.locator('[data-mini-game-id=KOTOBA_LIFE]');await card.waitFor();await card.click();
  const heading=p.getByRole('heading',{name:'モード選択',exact:true});
  await p.locator('.kl-title').or(heading).waitFor();
  if(await heading.isVisible()){
   await click(p,'計算',p.locator('.mode-category-list'));await click(p,/1(?:ケタ|けた)のたし算/);await click(p,'この条件で開始');
  }
  await p.locator('.kl-title').waitFor();await selected(p,'01-title','rest');
  await click(p,'小さな暮らしをはじめる');await click(p,'この暮らしをはじめる');await selected(p,'02-home','rest');
  await click(p,'タイトルへ戻る');await selected(p,'01-title','rest');
  await click(p,'ゲーム一覧');await noDedicated(p);
  assert.deepEqual(errors,[]);console.log('PASS real application entry, normal mini-game launch, play, exit');
 }catch(e){console.log('FAIL full public entry',await playback(p).catch(()=>null),errors,(await p.locator('body').innerText().catch(()=>'' )).slice(0,3500));await p.screenshot({path:join(output,'public-entry-failure.png')}).catch(()=>{});throw e;}
 finally{await c.close();}
}
try{
 server=await createServer({configFile:'./vite.config.ts',cacheDir:join(output,'vite'),logLevel:'error',server:{host:'127.0.0.1',port:0,strictPort:true,hmr:false,watch:null},plugins:[plugin]});
 await server.listen();origin=server.resolvedUrls.local[0];if(!origin.endsWith('/'))origin+='/';
 if(packed){
   const manifest=JSON.parse(readFileSync('public/android-asset-pack-manifest.json','utf8'));
   const assets=await server.ssrLoadModule('/src/utils/assetPaths.ts');
   for(const f of manifest.packs['audio-common'].files)downloaded.set(assets.getAndroidAssetLocalFileName(f.path),f.path);
   packState={rootUrl:new URL('/_qa-kotoba-pack',origin).href,installedVersions:{'audio-common':manifest.packs['audio-common'].version}};
 }
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required','--mute-audio','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 await play();if(variant==='ogg')await publicEntry();
}finally{await browser?.close();await server?.close();}
