import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {build} from 'esbuild';
import {createServer} from 'vite';
import react from '@vitejs/plugin-react';
import {chromium,webkit} from 'playwright';
const engine=process.env.KOTOBA_ENGINE||'chromium', proof='tmp/kotoba-auto-browser';
await mkdir(proof,{recursive:true});
const compiled=await build({stdin:{contents:"export * from './src/mini-games/kotoba-life/model';",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'});
const api=await import('data:text/javascript;base64,'+Buffer.from(compiled.outputFiles[0].text).toString('base64'));
await writeFile(proof+'/index.html','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>html,body,#root{margin:0;width:100%;height:100%;overflow:hidden}</style><div id="root"></div><script type="module" src="./entry.tsx"></script>');
await writeFile(proof+'/entry.tsx',`import React from 'react';import{createRoot}from'react-dom/client';import KotobaLife from '/src/mini-games/kotoba-life/KotobaLife';import '/src/styles.css';const root=createRoot(document.getElementById('root'));window.__leave=()=>root.unmount();root.render(<KotobaLife onBack={()=>window.__leave()} problemMode="ADDITION" languageMode={location.search.includes('en')?'ENGLISH':'JAPANESE'}/>);`);
// Substitute only the speech service at the physical output boundary. The
// production component and hook, all selection/prefs/cursors/timers are real.
// Completion/abort are explicitly controlled: no new recording or audio is made.
const speechPort=`
let active;let serial=0;const entries=[];
const complete=ok=>{if(active){const a=active;active=undefined;a.end(ok);}};
window.__kotobaSpeech={entries,complete,get active(){return active?.id??null;}};
export function stopConversationSpeech(){complete(false)}
export const conversationSpeechSupported=()=>true;
export const unlockConversationSpeech=()=>{};
function play(signal){return new Promise(resolve=>{
 const id=++serial;entries.push(['start',id]);let ended=false;
 const end=ok=>{if(ended)return;ended=true;signal?.removeEventListener('abort',abort);if(active?.id===id)active=undefined;entries.push([ok?'end':'stop',id]);resolve(ok);};
 const abort=()=>end(false);
 active={id,end};if(signal?.aborted)abort();else signal?.addEventListener('abort',abort,{once:true});
 })}
export function speakConversation(){return play()}
export function playConversationSamples(_render,signal){return play(signal)}
`;
const stubs={name:'kotoba-controlled-audio-port',enforce:'pre',
 resolveId(id,from){
  if(!from?.endsWith('/kotoba-life/useKotobaVoice.ts'))return;
  if(id==='../../rpg/conversationSpeech')return '\0kotoba-test-speech';
  if(id==='./chibi')return '\0kotoba-test-chibi';
  if(id==='../../services/audioService')return '\0kotoba-test-audio';
 },
 load(id){
  if(id==='\0kotoba-test-speech')return speechPort;
  if(id==='\0kotoba-test-chibi')return "export class KotobaSpeaker { dispose(){} async render(_actor,_text,signal){return signal.aborted?null:{audio:new Float32Array(0),sampleRate:48000,rate:1};} }";
  if(id==='\0kotoba-test-audio')return "export const audioService={canPlayConversationVoice:()=>window.__voiceAvailable!==false};";
 }
};
const server=await createServer({configFile:false,cacheDir:'node_modules/.vite-kotoba-auto-test',plugins:[stubs,react()],base:'/math-rogue/',optimizeDeps:{entries:[proof+'/index.html'],include:['lucide-react','three','react','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime']},define:{__APP_ASSET_VERSION__:JSON.stringify('kotoba-auto-test')},server:{host:'127.0.0.1',port:0,watch:null,hmr:false},logLevel:'error'});await server.listen();
const browser=await(engine==='webkit'?webkit.launch():chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--disable-gpu']}));
const url='http://127.0.0.1:'+server.httpServer.address().port+'/math-rogue/'+proof+'/index.html';
const autoKey='learning-rogue:kotoba-life:auto',voiceKey='learning-rogue:kotoba-life:voice';
const read=p=>p.locator('.kl-dialogue>p').innerText();
const counter=p=>p.locator('.kl-dialogue-next>span').first().innerText();
const turn=p=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)).companions.mugi.talkCount,api.SAVE_KEY);
const speechStatus=p=>p.locator('.kl-dialogue').evaluate(el=>({phase:el.dataset.voicePhase,played:el.dataset.voicePlayed,visible:el.dataset.voiceVisible}));
const active=p=>p.evaluate(()=>window.__kotobaSpeech.active);
const wait=(p,ms)=>p.waitForTimeout(ms);
async function waitActive(p,old=null){
 await p.waitForFunction(previous=>window.__kotobaSpeech.active!==null&&window.__kotobaSpeech.active!==previous,old,{timeout:10000});
 return active(p);
}
async function waitStopped(p) {await p.waitForFunction(()=>window.__kotobaSpeech.active===null,null,{timeout:10000});}
async function waitCounter(p,value,timeout=16000){
 await p.waitForFunction(expected=>document.querySelector('.kl-dialogue-next>span')?.textContent?.trim()===expected,value,{timeout});
}
async function finish(p,ok=true) {
 assert.notEqual(await active(p),null,'a real hook utterance is pending');
 await p.evaluate(v=>window.__kotobaSpeech.complete(v),ok);
 // Wait for the *actual React state* of this line; no virtual-time advancement
 // before the promise microtask and passive effect are committed.
 await p.waitForFunction(expected=>{const el=document.querySelector('.kl-dialogue');return el?.dataset.voicePhase==='finished'&&el.dataset.voicePlayed===String(expected)},ok,{timeout:10000});
}
const btn=(p,name)=>p.getByRole('button',{name,exact:true});
async function harness(w,h,en=false){
 const p=await browser.newPage({viewport:{width:w,height:h},isMobile:w<1000,hasTouch:w<1000,reducedMotion:'reduce'});const errors=[];p.on('pageerror',e=>errors.push(e.message));
 let state=api.selectCharacter(api.freshState(1),'mugi');state.companions.mugi.affinity=60;
 for(const [word,cat] of [['りんご','food'],['こうえん','place'],['おえかき','activity'],['うれしい','feeling'],['えほん','thing'],['あおいさん','person']])state=api.teachWord(state,word,cat).state;
 state.companions.mugi.talkCount=1;
 await p.addInitScript(({state,key})=>{
   if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(state));
   const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(kind,...args){return /^webgl/.test(kind)?null:get.call(this,kind,...args)};
   window.__testHidden=false;Object.defineProperty(document,'hidden',{configurable:true,get:()=>window.__testHidden});
   HTMLMediaElement.prototype.play=function(){return Promise.resolve()};
 },{state,key:api.SAVE_KEY});
 await p.goto(url+(en?'?en':''),{waitUntil:'domcontentloaded',timeout:90000});
 await btn(p,en?'Visit Mugi':'むぎに会いにいく').click();
 await p.locator('.kl-auto-control').waitFor();
 return {p,errors};
}
async function visibility(p,value){
 await p.evaluate(hidden=>{window.__testHidden=hidden;document.dispatchEvent(new Event('visibilitychange'));},value);
 await p.waitForFunction(v=>document.querySelector('.kl-dialogue')?.dataset.voiceVisible===String(v),!value,{timeout:10000});
}
try{
 for(const [w,h,en] of [[320,568,false],[568,320,true],[390,844,false],[844,390,true],[1280,800,false]]){
  const {p,errors}=await harness(w,h,en);
  const auto=p.locator('.kl-auto-control');
  try{
   assert.equal(await auto.getAttribute('aria-pressed'),'true','default auto on from actual title');
   assert.equal(await p.evaluate(k=>localStorage.getItem(k),autoKey),null);
   const box=await auto.boundingBox();assert(box&&box.height>=43.9&&box.x>=0&&box.x+box.width<=w+1&&box.y+box.height<=h+1);
   await waitActive(p);const first=await read(p);await wait(p,1800);assert.equal(await read(p),first,'never advance while actual voice remains pending');
   await finish(p,true);await wait(p,750);assert.equal(await read(p),first,'post-speech pause is not immediate');
   await waitCounter(p,'2 / 2',4000);assert.notEqual(await read(p),first);await waitActive(p);
   await finish(p,true);await wait(p,1600);assert.match(await counter(p),/^2 \/ 2$/,'final greeting stops');
   console.log(engine,w,h,'default & successful end');
   await btn(p,en?'Chat':'おしゃべり').click();await waitActive(p);
   assert.equal(await turn(p),2);assert.match(await counter(p),/^1 \/ 4$/);const taught=new Set();
   const capture=async()=>{const line=await read(p);for(const word of ['りんご','こうえん','おえかき','うれしい','えほん','あおいさん'])if(line.includes(word))taught.add(word);};
   // User presses Next while an auto advance is pending. The old timer must
   // never advance the *new* line even when another speech remains pending.
   await capture();await finish(p,true);await wait(p,650);await btn(p,en?'Go on':'つぎのおはなし').click();
   await waitCounter(p,'2 / 4');await capture();await waitActive(p);await wait(p,850);
   assert.match(await counter(p),/^2 \/ 4$/,'manual plus old due timer advances exactly once');
   await auto.click();assert.equal(await auto.getAttribute('aria-pressed'),'false');assert.equal(await p.evaluate(k=>localStorage.getItem(k),autoKey),'off');
   await finish(p,true);await wait(p,1750);assert.match(await counter(p),/^2 \/ 4$/);
   await auto.click();await waitCounter(p,'3 / 4',4000);
   const id=await waitActive(p);
   // Opening a modal suspends speech and timer. Resume the same line afterwards.
   await btn(p,en?'Our little notebook':'ふたりの手帳').click();await waitStopped(p);await wait(p,1700);assert.match(await counter(p),/^3 \/ 4$/);
   await p.getByRole('dialog').getByRole('button',{name:en?'Close':'閉じる',exact:true}).click();
   const resumed=await waitActive(p,id);assert.match(await counter(p),/^3 \/ 4$/);
   await visibility(p,true);await waitStopped(p);await wait(p,1750);assert.match(await counter(p),/^3 \/ 4$/);
   await visibility(p,false);const unhidden=await waitActive(p,resumed);
   // The events may fall in one React batch. Cancellation still requires a
   // fresh utterance identity; it may not strand the old pending promise.
   await p.evaluate(()=>{window.__testHidden=true;document.dispatchEvent(new Event('visibilitychange'));window.__testHidden=false;document.dispatchEvent(new Event('visibilitychange'));});
   const rapid=await waitActive(p,unhidden);assert.notEqual(rapid,unhidden);
   assert.match(await counter(p),/^3 \/ 4$/);console.log(engine,w,h,'modal, hidden and rapid visibility restart');
   await finish(p,false);await wait(p,1800);assert.match(await counter(p),/^3 \/ 4$/,'failed speech gives full reading time');
   await waitCounter(p,'4 / 4',16000);await waitActive(p);await finish(p,true);await wait(p,1650);
   assert.equal(await p.locator('.kl-reply-choices button').count(),3,'last line waits for reply');
   assert(taught.size>=2,'actual displayed learned vocabulary');assert.equal(await turn(p),2,'advancing never rewards multiple times');
   await p.screenshot({path:proof+'/'+engine+'-'+w+'x'+h+'.png'});
   await auto.click();await btn(p,en?'Town':'おさんぽ').click();
   await p.locator('.kl-town-choices button').first().click();assert.equal(await auto.getAttribute('aria-pressed'),'false');
   await waitActive(p);await finish(p,true);await wait(p,1700);assert.match(await counter(p),/^1 \/ 7$/);
   await btn(p,en?'Home':'帰る').click();assert.equal(await auto.getAttribute('aria-pressed'),'false');
   await btn(p,en?'Back to title':'タイトルへ戻る').click();await waitStopped(p);
   await p.reload({waitUntil:'domcontentloaded'});await btn(p,en?'Visit Mugi':'むぎに会いにいく').click();assert.equal(await auto.getAttribute('aria-pressed'),'false');
   await auto.click();
   // Test both explicit voice-off and the muted/unavailable service path.
   await btn(p,en?'Turn conversation voice off':'会話の声をオフ').click();assert.equal(await p.evaluate(k=>localStorage.getItem(k),voiceKey),'off');
   await btn(p,en?'Chat':'おしゃべり').click();const before=await read(p);
   await waitStopped(p);assert.equal((await speechStatus(p)).phase,'idle');await wait(p,1700);assert.equal(await read(p),before);
   await waitCounter(p,'2 / 4',16000);assert.notEqual(await read(p),before);
   if(w===390||w===844){
    await p.evaluate(()=>window.__voiceAvailable=false);
    await btn(p,en?'Turn conversation voice on':'会話の声をオン').click();
    await btn(p,en?'Chat':'おしゃべり').click();
    const muted=await read(p);
    await p.waitForFunction(()=>document.querySelector('.kl-dialogue')?.dataset.voicePhase==='finished',null,{timeout:10000});
    assert.equal((await speechStatus(p)).played,'false');await waitStopped(p);
    await wait(p,1700);assert.equal(await read(p),muted);
    await waitCounter(p,'2 / 4',16000);
   }
   await p.evaluate(()=>window.__leave());await waitStopped(p);await wait(p,1700);assert.equal(await p.locator('.kl-root').count(),0);
   assert.deepEqual(errors,[]);console.log(engine,w,h,'default auto, wait voice, read fallback, no double advance, pause/resume, modal/hidden, final choices, town and persisted preference');
  }catch(error){
   console.error('Kotoba timing failure',engine,w,h,await p.evaluate(()=>({phase:document.querySelector('.kl-dialogue')?.dataset,active:window.__kotobaSpeech?.active,recent:window.__kotobaSpeech?.entries?.slice(-8),dialogue:document.querySelector('.kl-dialogue')?.textContent,hidden:document.hidden})).catch(()=>null));
   await p.screenshot({path:proof+'/'+engine+'-'+w+'x'+h+'-failure.png'}).catch(()=>{});throw error;
  }finally{await p.close();}
 }
}finally{await browser.close();await server.close();}
