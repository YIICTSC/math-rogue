// Exercises the real battle screen and actual action handling, with an isolated save.
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {chromium,webkit} from 'playwright';
const engine=process.env.MUTE_ENGINE==='webkit'?webkit:chromium;
let server,browser;
try{
 server=await createServer({configFile:false,cacheDir:'node_modules/.vite-elementary-voice',logLevel:'error',define:{__APP_ASSET_VERSION__:JSON.stringify('elementary-voice-proof')},optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react']},server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'actual-traveler-checkpoint',enforce:'pre',transform(code,id){
  if(!id.endsWith('/pixel-rpg/PixelRpg.tsx'))return;
  const anchor='return <><main className="pixel-rpg"';assert(code.includes(anchor));
  return code.replace(anchor,'globalThis.__voiceGame={begin,beginBattle,state,battle};'+anchor);
 },configureServer(s){s.middlewares.use('/traveler-voice-test',async(_,res)=>{res.setHeader('content-type','text/html');res.end(await s.transformIndexHtml('/traveler-voice-test',`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><button id="unlock">Unlock</button><script type="module">
import React from 'react';import{createRoot}from'react-dom/client';import Game from '/src/mini-games/pixel-rpg/PixelRpg.tsx';
import{newAdventure}from'/src/mini-games/pixel-rpg/adventure.ts';import{audioService as a}from'/src/services/audioService.ts';
import{playTravelerBattleVoice}from'/src/mini-games/pixel-rpg/battleVoice.ts';
import{PROTAGONISTS,isElementaryProtagonist}from'/src/three/protagonistCatalog.ts';
import '/src/styles.css';
window.__sounds=[];window.__voices=[];window.__audio=a;
a.canPlayConversationVoice=()=>true;a.playVoiceFile=async(name,paths)=>{__voices.push({name,paths});return true;};
a.playSound=(...x)=>{__sounds.push(x);};
a.setBgmMode('STUDY');document.querySelector('#unlock').onclick=()=>a.unlockAudio();
window.__prepare=id=>{const state=newAdventure(id,31);state.flags=[...state.flags,'battle-tutorial'];__voiceGame.begin(state,1,false);};
window.__battle=()=>__voiceGame.beginBattle(__voiceGame.state,{region:0,variant:0,key:'voice-proof'});
window.__direct=async()=>{const before=__voices.length,heroes=PROTAGONISTS.filter(p=>isElementaryProtagonist(p.id));for(const {id} of heroes)for(const action of ['attack','skill','ultimate','damage','heal','win','defeat'])await playTravelerBattleVoice(id,action);return [heroes.length,before,__voices.length];};
createRoot(document.getElementById('root')).render(React.createElement(Game,{languageMode:'ENGLISH',onBack:()=>{}}));
</script>`));});}}]});
 await server.listen();browser=await engine.launch({headless:true,...(process.env.MUTE_ENGINE==='webkit'?{}:{args:['--no-sandbox','--disable-dev-shm-usage']})});const page=await browser.newPage({viewport:{width:1280,height:800}}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(60000);
 const base='http://127.0.0.1:'+server.httpServer.address().port+'/traveler-voice-test';
 for(const hero of ['elementary-warrior','high-school-warrior']){
  await page.goto(base,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>window.__voiceGame);
  await page.locator('#unlock').click();await page.evaluate(hero=>__prepare(hero),hero);await page.locator('.pr-field').waitFor();await page.evaluate(()=>__battle());await page.locator('.pr-combat').waitFor();await page.locator('.pr-encounter-intro').waitFor({state:'hidden'});
  await page.evaluate(()=>{window.__sounds=[];window.__voices=[];});
  const damage=page.locator('.pr-hand-card[aria-disabled="false"]').filter({hasText:/威力|Power/}).first();await damage.click();
  await page.waitForFunction(hero=>__voiceGame.battle?.cue?.actor===hero,hero);
  await page.waitForFunction(()=>__sounds.some(x=>x[0]==='attack'||x[0]==='finisher_explosion'));
  if(hero.startsWith('elementary-')){assert.deepEqual(await page.evaluate(()=>__voices),[]);assert.deepEqual(await page.evaluate(()=>__direct()),[9,0,0]);}
  else {await page.waitForFunction(()=>__voices.some(x=>x.paths.some(p=>p.includes('high-school-voices/WARRIOR/'))));}
  console.log('PASS genuine Traveler combat, '+hero+', existing battle sound cue retained');
 }
 assert.deepEqual(errors,[]);console.log('PASS all nine actors x seven combat calls and actual child/adult battle, '+(process.env.MUTE_ENGINE||'chromium'));
}finally{await browser?.close();await server?.close();}
