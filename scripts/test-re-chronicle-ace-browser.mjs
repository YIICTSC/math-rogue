import assert from 'node:assert/strict';
import {mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';
import {CHRONICLE_SAVE_KEY,newChronicleProgress,ROOM_IDS,ROUTE_IDS,decodeChronicleSave} from '../src/mini-games/re-chronicle/save.ts';

const temp=await mkdtemp(join(tmpdir(),'chronicle-ace-browser-'));
const forceMp3=process.env.RC_ACE_FORCE_MP3==='1',ios=process.env.VITE_APP_PLATFORM==='ios';
const cueAsset=cue=>'bgm-new/re-chronicle/ace/'+cue+'.mp3';
const cueUrl=cue=>ios||forceMp3?'/'+cueAsset(cue):'/web-audio/bgm-new/re-chronicle/ace/'+cue+'.ogg';
let server,browser;
try{
 server=await createServer({configFile:false,css:{postcss:{plugins:[]}},esbuild:{jsx:'automatic'},cacheDir:join(temp,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react/jsx-runtime','react/jsx-dev-runtime','react-dom','react-dom/client','lucide-react']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null}});
 await server.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
 const ctx=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'});
 const page=await ctx.newPage();page.setDefaultTimeout(60000);
 const requests=new Set(),responses=new Set(),errors=[];
 const isCue=path=>path.startsWith('/web-audio/bgm-new/re-chronicle/ace/')||path.startsWith('/bgm-new/re-chronicle/ace/');
 page.on('request',r=>{const path=new URL(r.url()).pathname;if(isCue(path))requests.add(path)});
 page.on('response',r=>{const path=new URL(r.url()).pathname;if(r.ok()&&isCue(path))responses.add(path)});
 page.on('pageerror',e=>{errors.push(e.message);console.error('BROWSER',e.message)});
 if(forceMp3)await page.route('**/web-audio/bgm-new/re-chronicle/ace/*.ogg*',r=>r.abort('failed'));
 await page.route('**/rc-ace-check',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>*{box-sizing:border-box}html,body,#root{margin:0;height:100%}h1,h2,p{margin:0}body{background:#141320}</style><div id="root"></div><script type="module" src="/scripts/fixtures/re-chronicle-ace.tsx"></script>'}));
 await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/rc-ace-check',{waitUntil:'domcontentloaded'});
 const launch=page.locator('#rc-ace-open');await launch.waitFor();
 await page.mouse.click(380,820);
 await page.evaluate(async()=>{
   const a=globalThis.rcMusicProbe;
   a.setBgmMode('NEW');a.setBgmVolume(.62);a.setSfxVolume(.43);a.setVoiceVolume(.57);
   await a.unlockAudio();await a.playBGM('menu',true,{theme:'elementary'});
 });
 const state=()=>page.evaluate(()=>globalThis.rcMusicProbe.getCurrentBgmPlayback());
 const generation=()=>page.evaluate(()=>globalThis.rcMusicProbe.playbackGeneration);
 const waitLegacy=(type,mode='NEW')=>page.waitForFunction(({type,mode})=>{
   const a=globalThis.rcMusicProbe,s=a.getCurrentBgmPlayback();
   return a.getBgmMode()===mode&&s?.type===type&&s.loop&&!s.paused&&a.ctx?.state==='running'
    &&Boolean(a.currentSource?.buffer||(a.currentHtmlAudio?.readyState>=2&&!a.currentHtmlAudio.paused))
    &&!(a.currentHtmlAudio?.currentSrc||'').includes('/re-chronicle/ace/');
 },{type,mode});
 const waitDedicated=async cue=>{
   await page.waitForFunction(({asset,url})=>{
     const a=globalThis.rcMusicProbe,s=a.getCurrentBgmPlayback(),h=a.currentHtmlAudio;
     return a.getBgmMode()==='NEW'&&s?.options?.newModeAsset===asset&&s.loop&&!s.paused
      &&a.ctx?.state==='running'&&h?.readyState>=2&&!h.paused&&h.loop&&h.duration>179
      &&new URL(h.currentSrc).pathname===url;
   },{asset:cueAsset(cue),url:cueUrl(cue)});
   console.log('real BGM',cue,await page.evaluate(()=>new URL(globalThis.rcMusicProbe.currentHtmlAudio.currentSrc).pathname));
 };
 const waitSilent=()=>page.waitForFunction(()=>{const a=globalThis.rcMusicProbe;return !a.currentSource&&!a.currentHtmlAudio&&a.activeBgmHtmlAudios.size===0});
 const mode=m=>page.evaluate(m=>globalThis.rcMusicProbe.setBgmMode(m),m);
 await waitLegacy('menu');const initial=await state();
 const full={...newChronicleProgress(),version:24,hero:'ronin',relays:3,forgeValves:3,boundaryMirrors:3,visited:[...ROOM_IDS],discovered:ROUTE_IDS.filter(i=>i!=='walkwayHome')};
 Object.keys(full).forEach(k=>{if(typeof full[k]==='boolean')full[k]=true});
 const final={...full,room:'rememberedClassroom',daybreak:false,belfryMemory:false,renJoined:false,visited:ROOM_IDS.slice(0,ROOM_IDS.indexOf('rememberedClassroom')+1),discovered:ROUTE_IDS.slice(0,ROUTE_IDS.indexOf('schoolReturn')+1)};
 const guard={...newChronicleProgress(),version:24,room:'court',visited:['hall','court'],discovered:['academy']};
 const cv=page.locator('canvas[data-re-chronicle-player-x]');
 const room=id=>page.locator('.rc-field[data-re-chronicle-room="'+id+'"]');
 async function openSave(save){
   assert.equal(decodeChronicleSave(JSON.stringify(save))?.room,save.room,'valid production save');
   await launch.waitFor();await page.evaluate(([key,s])=>localStorage.setItem(key,JSON.stringify(s)),[CHRONICLE_SAVE_KEY,save]);
   await launch.click();await page.locator('.rc-title').waitFor();await waitDedicated('01-title');
 }
 async function field(id){await page.locator('.rc-title-actions .rc-primary').click();await room(id).waitFor();await cv.waitFor();}
 async function leave(){
   if(await page.locator('.rc-field').count())await page.locator('.rc-field .rc-hud .rc-back').click();
   await page.locator('.rc-title').waitFor();await waitDedicated('01-title');
   await page.locator('.rc-title .rc-back').click();await launch.waitFor();
   await waitLegacy('menu');assert.deepEqual(await state(),initial,'previous owner restored without stale Chronicle scope');
   const volumes=await page.evaluate(()=>{const a=globalThis.rcMusicProbe;return [a.getBgmVolume(),a.getSfxVolume(),a.getVoiceVolume()]});
   assert.deepEqual(volumes,[.62,.43,.57],'game never changes player volume preferences');
 }
 async function walk(x,delta=6){
   const dir=Number(await cv.getAttribute('data-re-chronicle-player-x'))<x?1:-1,key=dir>0?'ArrowRight':'ArrowLeft';
   await page.keyboard.down(key);
   try{await page.waitForFunction(([x,d,t])=>d*(Number(document.querySelector('canvas[data-re-chronicle-player-x]')?.dataset.reChroniclePlayerX)-x)>=-t,[x,dir,delta],{polling:'raf',timeout:180000})}
   catch(e){console.log('walk diagnostic',await cv.getAttribute('data-re-chronicle-player-x').catch(()=>null),await cv.getAttribute('data-re-chronicle-player-y').catch(()=>null),await page.locator('.rc-field').innerText().catch(()=>''));throw e;}
   finally{await page.keyboard.up(key)}
   console.log('walk',x,await cv.getAttribute('data-re-chronicle-player-x'));
 }

 // Entering the game, old global preferences and the same NEW theme over actual connected rooms.
 await openSave({...full,room:'court'});
 let g=await generation();
 await page.evaluate(()=>globalThis.rcMusicProbe.toggleMute());
 await page.waitForFunction(()=>{const a=globalThis.rcMusicProbe;return a.getRhythmAudioState().volume===0&&a.currentHtmlAudio?.muted});
 assert.equal(await generation(),g);
 await page.evaluate(()=>globalThis.rcMusicProbe.toggleMute());
 await page.waitForFunction(()=>{const a=globalThis.rcMusicProbe;return a.getRhythmAudioState().volume===.62&&!a.currentHtmlAudio?.muted});
 assert.equal(await generation(),g);
 await mode('OLD');await waitLegacy('pixel-rpg-title','OLD');
 await mode('OSCILLATOR');await waitLegacy('pixel-rpg-title','OSCILLATOR'); // preserves the pre-existing scoped cue
 await mode('STUDY');await waitSilent();
 await mode('NEW');await waitDedicated('01-title');
 await field('court');await waitDedicated('02-explore');
 g=await generation();await walk(68);await page.locator('.rc-interact').tap();await room('hall').waitFor();
 await waitDedicated('02-explore');assert.equal(await generation(),g,'same ACE melody plays uninterrupted across two connected rooms');
 await leave();

 // The guardian cue is reached by ACTUAL approach in a valid, uncleared court save.
 await openSave(guard);await field('court');await waitDedicated('02-explore');
 await walk(638,18);await waitDedicated('03-guardian');await leave();

 // Classroom restoration to active final boss, including its actual keeper dialogue.
 await openSave(final);await field('rememberedClassroom');await waitDedicated('05-ending');
 await walk(1460);await page.locator('.rc-interact').tap();
 await page.locator('.rc-boss[data-boss=lastBell]').waitFor();await waitDedicated('04-final-boss');
 if(await page.locator('.rc-meeting').isVisible())await page.locator('.rc-meeting .rc-primary').tap({force:true});
 await page.locator('.rc-meeting').waitFor({state:'hidden'});await waitDedicated('04-final-boss');await leave();

 // Replay actual credits from the ending button and return to the title.
 await openSave({...full,room:'clocktower'});
 await page.getByRole('button',{name:'The Morning Bell',exact:true}).click();
 await page.locator('.rc-ending').waitFor();await waitDedicated('05-ending');
 await page.locator('.rc-ending .rc-back').click();await waitDedicated('01-title');
 await field('clocktower');await waitDedicated('06-bell-tower');await leave();

 await openSave({...full,room:'library'});await field('library');await waitDedicated('07-library');
 await leave();

 // An existing room outside the seven-theme scope keeps its legacy library track.
 await openSave({...full,room:'cavern'});await field('cavern');await waitLegacy('pixel-rpg-cave');
 assert.equal((await state()).options?.newModeAsset,undefined);await leave();
 for(const cue of ['01-title','02-explore','03-guardian','04-final-boss','05-ending','06-bell-tower','07-library']){
   const ogg='/web-audio/bgm-new/re-chronicle/ace/'+cue+'.ogg',mp3='/'+cueAsset(cue);
   if(ios){assert(!requests.has(ogg),'iOS selects MP3 directly: '+cue)}
   else assert(requests.has(ogg),'OGG selected first: '+cue);
   if(forceMp3||ios)assert(responses.has(mp3),'real MP3 response: '+cue);
   else assert(responses.has(ogg),'real OGG response: '+cue);
 }
 assert.deepEqual(errors,[]);
 console.log('PASS all seven real 180s tracks via UI, guardian and final-boss encounter, credits, same-track continuity, OLD/OSC/STUDY, mute/levels, original owner restored, untouched cavern. '+(process.env.VITE_APP_PLATFORM??'web')+' '+(forceMp3||ios?'MP3':'OGG'));
}finally{await browser?.close();await server?.close()}
