import assert from 'node:assert/strict';
import { chromium, webkit } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const base=process.env.APP_URL||'http://127.0.0.1:4197/';
const output=process.env.QA_OUTPUT||'/tmp/arduboy-qa';
await mkdir(output,{recursive:true});
const entry=page=>page.locator('button[data-mini-game-id=ARDUBOY]');
const menu=page=>page.getByRole('button',{name:/^(ミニゲーム|Mini-games)$/}).first();
async function showMenu(page,url){
 await page.goto(url,{waitUntil:'domcontentloaded',timeout:100000});
 const startup=page.locator('#startup-status');
 const student=page.locator('[data-gamepad-initial-scope="student-grade"]');
 const deadline=Date.now()+85000;
 while(Date.now()<deadline){
  if(await startup.isVisible()){await startup.waitFor({state:'hidden',timeout:1800}).catch(()=>{});continue;}
  // The web-limit notice sits above the grade picker on fresh profiles.
  const notice=page.locator('[role="dialog"][aria-labelledby="web-play-limit-title"]');
  if(await notice.isVisible()){
   await notice.getByRole('button').click({timeout:6000});
   continue;
  }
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

// Original test-only ROM. ATmega32u4 plays a continuous 1kHz square wave
// on the two Arduboy speaker pins while retaining a normal direct HEX load.
const sampleRom=process.env.ARDUBOY_QA_AUDIO_ROM;
if(!sampleRom)throw Error('Set ARDUBOY_QA_AUDIO_ROM to the compiled probe HEX');
const results=[], failures=[];
for(const type of [chromium,webkit]){
 const browser=await type.launch(type.name()==='chromium'?{args:['--autoplay-policy=document-user-activation-required','--use-angle=swiftshader','--enable-unsafe-swiftshader']}:{});
 try {
  const c=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,locale:'en-US'});
  await c.addInitScript(()=>{
   if(window.top!==window)return;
   localStorage.setItem('pixel_spire_language_mode_v1','ENGLISH');
   localStorage.setItem('pixel_spire_first_adventure_started_v1','true');
  });
  const page=await c.newPage();
  page.on('console',entry=>{if(/sokol_audio|webaudio|AudioContext/i.test(entry.text()))console.log(type.name(),'engine:',entry.text());});
  page.on('pageerror',error=>console.log(type.name(),'page error:',error.stack||error.message));
  const requests=[];
  page.on('request',r=>requests.push(r.url()));
  await c.route('**/*',route=>{
   const u=new URL(route.request().url());
   if(u.origin===new URL(base).origin||u.protocol==='blob:'||u.protocol==='data:')return route.continue();
   if(u.origin==='https://raw.githubusercontent.com'&&u.pathname.startsWith('/tiberiusbrown/Ardens/8c9613852ce503f6ddcc181a3c9f777faf275268/'))return route.continue();
   return route.abort();
  });
  const url=new URL(base);url.searchParams.set('adminDebug','1');
  await showMenu(page,url.href);
  await entry(page).click();
  const iframe=page.locator('.arduboy-display iframe'), controls=page.frameLocator('.arduboy-display iframe');
  const sound=controls.locator('#sound');
  const runLocal=async(previous=null)=>{
   await page.locator('[data-arduboy-input]').setInputFiles(sampleRom);
   // The asynchronous local read can leave the previous player marked
   // playing for a moment. Wait for React to remove that exact old frame.
   const start=Date.now();
   while(previous&&!previous.isDetached()&&Date.now()-start<12000)await page.waitForTimeout(35);
   if(previous)assert(previous.isDetached(),'replacing a ROM retires the original frame');
   await page.locator('[data-arduboy-state=playing]').waitFor({timeout:45000});
   const handle=await iframe.elementHandle();
   const child=await handle?.contentFrame();
   assert(child,type.name()+' created an iframe');
   assert.equal(await iframe.getAttribute('sandbox'),'allow-scripts');
   assert.equal(await iframe.getAttribute('allow'),'autoplay *');
   await child.waitForFunction(()=>Boolean(window.Module?._saudio_context),null,{timeout:5500}).catch(()=>{});
   const host=await page.evaluate(()=>({secure:isSecureContext,audio:typeof AudioContext,prefixed:typeof window.webkitAudioContext}));
   const audio=await child.evaluate(()=>({secure:isSecureContext,audio:typeof AudioContext,prefixed:typeof window.webkitAudioContext,module:typeof window.Module,stage:window.Module?._saudio_context===null?'null':typeof window.Module?._saudio_context,state:window.Module?._saudio_context?.state}));
   console.log(type.name(),'Audio availability',{host,child:audio});
   const originalState=audio.state;
   console.log(type.name(),'natural context state',originalState);
   assert(['running','suspended','interrupted'].includes(originalState));
   await child.evaluate(async()=>{
    // If the runner permits immediate startup, also reproduce a real suspended
    // context deterministically. Only disable upstream automatic statechange
    // retry in this QA page; the production context and PCM path are unmodified.
    const context=window.Module._saudio_context;
    context.onstatechange=null;
    if(context.state==='running')await context.suspend();
    window.__audioProbe={peak:0,nonzero:0,frames:0,currentTime:0};
    const node=window.Module._saudio_node;
    node.addEventListener('audioprocess',e=>{
     if(context.state!=='running')return; // A browser may deliver one already-queued suspended callback.
     const out=e.outputBuffer.getChannelData(0);
     for(const s of out){ const a=Math.abs(s); if(a>0.0001)window.__audioProbe.nonzero++; if(a>window.__audioProbe.peak)window.__audioProbe.peak=a; }
     window.__audioProbe.frames+=out.length;
     window.__audioProbe.currentTime=context.currentTime;
    });
   });
   await sound.waitFor({state:'visible'});
   await page.waitForTimeout(240);
   assert(await child.evaluate(()=>window.Module._saudio_context.state!=='running'),'Context remains gated before user interaction');
   // Count only rendered audio after the deliberate resume gesture.
   await child.evaluate(()=>Object.assign(window.__audioProbe,{peak:0,nonzero:0,frames:0,currentTime:0}));
   await child.evaluate(()=>document.querySelector('#sound').addEventListener('click',e=>window.__trustedSound=e.isTrusted,{once:true}));
   await sound.tap();
   await child.waitForFunction(()=>window.Module._saudio_context.state==='running'&&window.__audioProbe.nonzero>128&&window.__audioProbe.peak>0.001,null,{timeout:12000});
   assert(await child.evaluate(()=>window.__trustedSound===true),'Browser supplied a trusted gesture inside the sandbox');
   await sound.waitFor({state:'hidden'});
   const info=await child.evaluate(()=>({state:window.Module._saudio_context.state,...window.__audioProbe}));
   assert(info.currentTime>0,'The actual output AudioContext clock advanced');
   console.log('PCM probe passed',type.name(),JSON.stringify(info));
   return {child,info,originalState};
  };
  const first=await runLocal();
  await page.setViewportSize({width:568,height:320});
  await first.child.waitForFunction(t=>window.__audioProbe.currentTime>t+.06,first.info.currentTime,{timeout:5000});
  await page.getByRole('button',{name:'Reset',exact:true}).tap();
  assert.equal(await iframe.count(),0,'Reset detaches its old audio frame');
  await page.locator('#arduboy-catalog').waitFor();
  await page.locator('[data-arduboy-category-select]').selectOption('1');
  await page.locator('[data-arduboy-category="1"] [data-arduboy-game="Action/hopper.hex"]').tap();
  assert.match(await page.locator('.arduboy-toolbox h2').innerText(),/Hopper/);
  const second=await runLocal(first.child);
  assert.notEqual(second.child,first.child);
  assert(await second.child.evaluate(()=>{try{void localStorage;return false;}catch{return true;}}),'Frame still cannot access app storage');
  assert(!requests.some(u=>/bloggingadeadhorse\.com.*\.(hex|bin)$/i.test(u)),'Locally opened ROM did not fetch game bytes from the catalog');
  await page.getByRole('button',{name:'← Mini-games',exact:true}).click();
  await page.locator('.mini-game-select-grid').waitFor();
  assert.equal(await iframe.count(),0);
  const result={browser:type.name(),first:first.info,reopened:second.info,originalStates:[first.originalState,second.originalState]};
  console.log('Actual Arduboy output PCM',JSON.stringify(result));results.push(result);
 }catch(error){
  console.error(type.name(),'audio probe failed:',error);
  failures.push(type.name()+': '+error.message);
 }finally{await browser.close();}
}
await writeFile(join(output,'arduboy-audio-results.json'),JSON.stringify({results,failures},null,2));
assert.deepEqual(failures,[]);
