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
const finish=async(p,ok=true)=>{await p.evaluate(v=>window.__kotobaSpeech.complete(v),ok);await p.clock.runFor(1);};
const active=p=>p.evaluate(()=>window.__kotobaSpeech.active);
const tick=async(p,ms)=>{await p.clock.runFor(ms);await p.evaluate(()=>Promise.resolve());};
async function waitActive(p){await p.waitForFunction(()=>window.__kotobaSpeech.active!==null);}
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
 await p.clock.install({time:new Date(2026,3,16,10,0)});
 await btn(p,en?'Visit Mugi':'むぎに会いにいく').click();
 await p.locator('.kl-auto-control').waitFor();
 return {p,errors};
}
try{
 for(const [w,h,en] of [[320,568,false],[568,320,true],[390,844,false],[844,390,true],[1280,800,false]]){
  const {p,errors}=await harness(w,h,en);
  const auto=p.locator('.kl-auto-control');
  assert.equal(await auto.getAttribute('aria-pressed'),'true','default auto on from actual title');
  assert.equal(await p.evaluate(k=>localStorage.getItem(k),autoKey),null);
  const box=await auto.boundingBox();assert(box&&box.height>=43.9&&box.x>=0&&box.x+box.width<=w+1&&box.y+box.height<=h+1);
  await waitActive(p);const first=await read(p);await tick(p,5000);assert.equal(await read(p),first,'never advance before actual voice completion');
  await finish(p,true);await tick(p,1000);assert.equal(await read(p),first,'post-speech pause');
  await tick(p,300);assert.notEqual(await read(p),first);await waitActive(p);assert.match(await counter(p),/^2 \/ 2$/);
  await finish(p,true);await tick(p,8000);assert.match(await counter(p),/^2 \/ 2$/,'final greeting stops');
  await btn(p,en?'Chat':'おしゃべり').click();await waitActive(p);
  assert.equal(await turn(p),2);assert.match(await counter(p),/^1 \/ 4$/);const taught=new Set();
  const capture=async()=>{const line=await read(p);for(const word of ['りんご','こうえん','おえかき','うれしい','えほん','あおいさん'])if(line.includes(word))taught.add(word);};
  await capture();await finish(p,true);await tick(p,950);await btn(p,en?'Go on':'つぎのおはなし').click();await tick(p,400);
  assert.match(await counter(p),/^2 \/ 4$/,'manual near timer fires exactly once');await capture();await waitActive(p);
  await auto.click();assert.equal(await auto.getAttribute('aria-pressed'),'false');assert.equal(await p.evaluate(k=>localStorage.getItem(k),autoKey),'off');
  await finish(p,true);await tick(p,15000);assert.match(await counter(p),/^2 \/ 4$/);
  await auto.click();await tick(p,1300);assert.match(await counter(p),/^3 \/ 4$/);
  await waitActive(p);const id=await active(p);
  await btn(p,en?'Our little notebook':'ふたりの手帳').click();await tick(p,12000);assert.equal(await active(p),null);assert.match(await counter(p),/^3 \/ 4$/);
  await p.getByRole('dialog').getByRole('button',{name:en?'Close':'閉じる',exact:true}).click();await waitActive(p);assert.notEqual(await active(p),id);assert.match(await counter(p),/^3 \/ 4$/);
  await p.evaluate(()=>{window.__testHidden=true;document.dispatchEvent(new Event('visibilitychange'))});await tick(p,12000);assert.equal(await active(p),null);assert.match(await counter(p),/^3 \/ 4$/);
  await p.evaluate(()=>{window.__testHidden=false;document.dispatchEvent(new Event('visibilitychange'))});await waitActive(p);
  await finish(p,false);await tick(p,1800);assert.match(await counter(p),/^3 \/ 4$/);
  await tick(p,13000);assert.match(await counter(p),/^4 \/ 4$/);await waitActive(p);await finish(p,true);await tick(p,15000);
  assert.equal(await p.locator('.kl-reply-choices button').count(),3,'last line waits for reply');
  assert(taught.size>=2,'actual displayed learned vocabulary');assert.equal(await turn(p),2,'advancing never rewards multiple times');
  await p.screenshot({path:proof+'/'+engine+'-'+w+'x'+h+'.png'});
  await auto.click();await btn(p,en?'Town':'おさんぽ').click();
  await p.locator('.kl-town-choices button').first().click();assert.equal(await auto.getAttribute('aria-pressed'),'false');
  await waitActive(p);await finish(p,true);await tick(p,15000);assert.match(await counter(p),/^1 \/ 7$/);
  await btn(p,en?'Home':'帰る').click();assert.equal(await auto.getAttribute('aria-pressed'),'false');
  await btn(p,en?'Back to title':'タイトルへ戻る').click();await tick(p,16000);assert.equal(await active(p),null);
  await p.reload({waitUntil:'domcontentloaded'});await p.clock.install({time:new Date(2026,3,16,10,0)});await btn(p,en?'Visit Mugi':'むぎに会いにいく').click();assert.equal(await auto.getAttribute('aria-pressed'),'false');
  await auto.click();
  await btn(p,en?'Turn conversation voice off':'会話の声をオフ').click();assert.equal(await p.evaluate(k=>localStorage.getItem(k),voiceKey),'off');
  await btn(p,en?'Chat':'おしゃべり').click();const before=await read(p);await tick(p,1800);assert.equal(await read(p),before);await tick(p,13000);assert.notEqual(await read(p),before);
  await p.evaluate(()=>window.__leave());await tick(p,16000);assert.equal(await active(p),null);
  assert.deepEqual(errors,[]);await p.close();console.log(engine,w,h,'default auto, wait voice, read fallback, no double advance, pause/resume, modal/hidden, final choices, town and persisted preference');
 }
}finally{await browser.close();await server.close();}

