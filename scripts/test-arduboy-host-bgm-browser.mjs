import assert from 'node:assert/strict';
import {chromium} from 'playwright';

const origin = process.env.APP_URL || 'http://127.0.0.1:4197/';
const debug = new URL(origin); debug.searchParams.set('adminDebug', '1');
const menu = page => page.getByRole('button',{name:/^(ミニゲーム|Mini-games)$/}).first();
async function showMenu(page,url){
 await page.goto(url,{waitUntil:'domcontentloaded',timeout:100000});
 const startup=page.locator('#startup-status');
 const student=page.locator('[data-gamepad-initial-scope="student-grade"]');
 const deadline=Date.now()+85000;
 while(Date.now()<deadline){
  if(await startup.isVisible()){await startup.waitFor({state:'hidden',timeout:1800}).catch(()=>{});continue;}
  if(await student.isVisible()){
   await student.locator('[data-gamepad-zone="student-grade-options"][data-gamepad-order="0"]').click({timeout:6000});
   continue;
  }
  let handled=false;
  for(const label of [/^(Do Not Join the Ranking|ランキングに参加しない)$/, /^(Decide Later|あとで決める)$/, /^(Later|あとで|後で)$/]){
   const next=page.getByText(label,{exact:true}).filter({visible:true}).first();
   if(await next.isVisible()&&await next.click({timeout:1200}).then(()=>true,()=>false)){handled=true;break;}
  }
  if(handled)continue;
  try{await menu(page).click({timeout:2200});await page.locator('.mini-game-select-grid').waitFor({timeout:45000});return;}catch{}
 }
 throw Error('mini-game menu unavailable');
}

const wav = Buffer.alloc(44 + 4000 * 2);
wav.write('RIFF', 0); wav.writeUInt32LE(wav.length - 8, 4); wav.write('WAVEfmt ', 8);
wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1,20); wav.writeUInt16LE(1,22);
wav.writeUInt32LE(8000,24); wav.writeUInt32LE(16000,28); wav.writeUInt16LE(2,32); wav.writeUInt16LE(16,34);
wav.write('data',36); wav.writeUInt32LE(8000,40);
for(let i=0;i<4000;i++) wav.writeInt16LE(Math.round(1000*Math.sin(i/8)),44+2*i);

const browser = await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']});
try{
 for(const mode of ['NEW','STUDY']){
  const context=await browser.newContext({viewport:{width:1280,height:810},locale:'en-US'});
  await context.addInitScript(mode=>{
   if(window!==window.top)return;
   localStorage.setItem('pixel_spire_language_mode_v1','ENGLISH');
   localStorage.setItem('pixel_spire_first_adventure_started_v1','true');
   localStorage.setItem('pixel_spire_bgm_mode_v1',mode);
  },mode);
  let toneRequests=0;
  await context.route('**/*',route=>{
   const url=new URL(route.request().url());
   if(url.origin!==debug.origin&&url.protocol!=='blob:'&&url.protocol!=='data:')return route.abort();
   if(/\/bgm(?:-new)?\//.test(url.pathname)){toneRequests++;return route.fulfill({body:wav,contentType:'audio/wav'});}
   return route.continue();
  });
  const page=await context.newPage();
  await showMenu(page,debug.href);
  const bind=async ()=>{const {audioService}=await import('/src/services/audioService.ts'); window.qaHostAudio=audioService;};
  await page.evaluate(bind);
  const status=()=>page.evaluate(()=>{
   const a=window.qaHostAudio;
   return {track:a.getCurrentBgmType(),mode:a.getBgmMode(),volume:a.getEffectiveBgmVolume(),
    source:!!a.currentSource||!!a.currentHtmlAudio, state:a.ctx?.state, saved:localStorage.getItem('pixel_spire_bgm_mode_v1')};
  });
  if(mode==='NEW'){
   await page.waitForFunction(()=>{
    const a=window.qaHostAudio;
    return a.ctx?.state==='running'&&a.getEffectiveBgmVolume()>0&&(a.currentSource||a.currentHtmlAudio);
   });
   assert(toneRequests>0);
  }
  const before=await status(); assert.equal(before.mode,mode);
  await page.locator('button[data-mini-game-id=ARDUBOY]').click();
  const sim=page.locator('[data-arduboy-simulator]');
  await sim.waitFor();
  const entered=await status();
  assert.equal(entered.track,null);
  assert.equal(entered.source,false);
  assert.equal(entered.volume,0);
  assert.equal(entered.mode,mode);
  assert.equal(entered.saved,mode);

  // App transitions/focus could request a song while the emulator owns audio.
  await page.evaluate(()=>window.qaHostAudio.playBGM('menu'));
  const late=await status();
  assert.equal(late.volume,0);
  assert.equal(late.mode,mode);

  await sim.locator('.arduboy-header button').first().click();
  await page.locator('.mini-game-select-grid').waitFor();
  if(mode==='NEW')await page.waitForFunction(()=>{
   const a=window.qaHostAudio;
   return a.getCurrentBgmType()==='menu'&&a.getEffectiveBgmVolume()>0&&(a.currentSource||a.currentHtmlAudio);
  });
  const after=await status();
  assert.equal(after.mode,mode);
  assert.equal(after.saved,mode);
  assert.equal(after.volume===0,mode==='STUDY');
  if(mode==='STUDY')assert.equal(after.source,false);
  console.log(mode, JSON.stringify({before,entered,late,after,toneRequests}));
  await context.close();
 }
 console.log('PASS real debug menu/BGM/return with both existing BGM settings');
}finally{await browser.close();}
