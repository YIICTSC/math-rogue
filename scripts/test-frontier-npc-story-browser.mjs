import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync,existsSync,mkdirSync,statSync,createReadStream} from 'node:fs';
import {resolve,extname} from 'node:path';
import {createServer} from 'node:http';
const req=createRequire(resolve('package.json')),{chromium}=req('playwright'),{build}=req('esbuild'),dir=resolve('src/mini-games/school-trpg/adventure');
const overlay=process.env.FRONTIER_RESIDENT_STORY_OVERLAY;
const plugin={name:'resident-story-browser-overlay',setup(b){
 b.onResolve({filter:/^\.\/residentVoice$/},()=>overlay&&existsSync(overlay)?{path:resolve(dir,'residentVoice.ts'),namespace:'resident-story-browser-overlay'}:undefined);
 b.onLoad({filter:/./,namespace:'resident-story-browser-overlay'},()=>({contents:readFileSync(overlay,'utf8'),loader:'ts',resolveDir:dir}));
}};
const {outputFiles}=await build({plugins:overlay?[plugin]:[],resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],loader:{'.css':'text'},stdin:{resolveDir:dir,loader:'tsx',contents:`
import React from 'react';
import {createRoot} from 'react-dom/client';
import {PeoplePanel} from './Town';
import {MarketGuestPanel} from './MarketGuestPanel';
import {adventureTransition as play} from './engine';
import {startAdventure,defaultCharacter} from './state';
import {saveAdventure,loadAdventures} from './save';
import {residentsAt,ACADEMY_WORLD,addressKey,atOffset,dayAt} from './world';
import {marketGuest} from './marketGuests';
import {frontierResidentLines} from './residentVoice';
import {audioService} from '../../../services/audioService';
const check=(b,m)=>{if(!b)throw Error(m)};
const root=createRoot(document.querySelector('main'));
const make=()=>{
 const s=startAdventure({...defaultCharacter(),name:'Story QA',portrait:'f1',calling:'envoy',deathRule:'return-town'},'w104-story-browser');
 s.location={world:ACADEMY_WORLD,x:0,y:0};s.knownTowns[addressKey(s.location)]={...s.location};s.homeGate={...s.location};s.frontier.anchor={...s.location};
 s.knownTowns[addressKey(atOffset(s.location,0))]=atOffset(s.location,0);s.gold=200;
 check(saveAdventure(s,null)==='saved','canonical legacy-town fixture saves');return s;
};
let s=make(),key=0,locale=0,mode='people';
const t=v=>v[locale]??v[0];
// Expose the fixture's committed view epoch, not merely the requested React render.
function CommittedView({epoch,children}){React.useLayoutEffect(()=>{document.querySelector('main').dataset.storyView=epoch},[epoch]);return children;}
function render(){root.render(<CommittedView epoch={mode+key}>{mode==='guest'&&marketGuest(s)?<MarketGuestPanel key={'guest'+key} s={s} t={t} send={send} id={marketGuest(s).id}/>:<PeoplePanel key={'people'+key} state={s} t={t} send={send}/>}</CommittedView>);}
function send(a){const old=s;s=play(s,a);if(old===s)return false;check(saveAdventure(s,old.revision)==='saved','real accepted action save');render();return true;}
window.state=()=>s;window.storyView=()=>mode+key;
window.expected=(role,event)=>{const g=marketGuest(s);const r=role==='guest'?g.resident:residentsAt(s.location).find(r=>r.role===role);return frontierResidentLines(s,r,event,role==='guest'?g.origin:undefined)};
window.reopen=()=>{const previous=JSON.stringify(s);s=loadAdventures().find(a=>a.id===s.id);check(s&&JSON.stringify(s)===previous,'save roundtrip exact');key++;render();};
window.advanceTo=(day,h)=>{const wanted=(day-1)*24+h;while(s.time<wanted){const remain=wanted-s.time;if(s.time-s.lastMealAt>=16){check(send({type:'inn-meal'}),'actual meal');continue;}if(remain%2===1){check(send({type:'town-wait-hour',revision:s.revision}),'actual hour wait');continue;}check(send({type:'rest',rest:'bench',hours:remain>=8?8:remain>=4?4:2}),'actual wait');}check(s.time===wanted,'actual clock')};
window.openGuest=()=>{mode='guest';key++;render();return marketGuest(s)?.resident.id};
window.showPeople=()=>{mode='people';key++;render();};
window.language=n=>{locale=n;render()};
window.mute=()=>audioService.setVoiceVolume(0);
window.unmute=()=>audioService.setVoiceVolume(1);
render();
`},bundle:true,write:false,jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/"}'}});
const real=process.env.FRONTIER_REAL_CHIBI,shots=process.env.FRONTIER_NPC_STORY_SHOTS;if(shots)mkdirSync(shots,{recursive:true});
const mime={'.js':'text/javascript','.mjs':'text/javascript','.wasm':'application/wasm','.gguf':'application/octet-stream','.json':'application/json','.tsv':'text/plain','.webp':'image/webp','.png':'image/png'};
const server=createServer((request,response)=>{
 const path=decodeURIComponent(new URL(request.url,'http://localhost').pathname);
 if(path==='/'){response.setHeader('Content-Type','text/html');return response.end('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><div class="sa-app sa-playing"><main class="sa-main"></main></div>');}
 if(path.includes('..')){response.statusCode=400;return response.end();}
 const file=resolve(path.startsWith('/kotoba-chibi/')&&real?real:resolve('public'),'.'+path);
 try{const stat=statSync(file);if(!stat.isFile())throw Error('not file');response.setHeader('Content-Type',mime[extname(path)]??'application/octet-stream');response.setHeader('Content-Length',stat.size);createReadStream(file).pipe(response);}catch{response.statusCode=404;response.end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url='http://127.0.0.1:'+server.address().port+'/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
try{
 for(const [width,height] of real?[[390,844]]:[[390,844],[844,390],[1200,850]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true});const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(real?()=>{
   window.requests=[];window.replies=[];window.started=[];const Native=window.Worker;
   window.Worker=class extends Native{
    constructor(u,o){super(u,o);this.chibi=String(u).includes('kotoba-chibi');if(this.chibi)this.addEventListener('message',e=>{const x=e.data;if(x.audio instanceof Float32Array){let peak=0,sq=0;for(const v of x.audio){peak=Math.max(peak,Math.abs(v));sq+=v*v;}window.replies.push({size:x.audio.length,sampleRate:x.sampleRate,peak,rms:Math.sqrt(sq/x.audio.length)})}})}
    postMessage(data,...args){if(this.chibi)window.requests.push({...data});return super.postMessage(data,...args)}
   };
   const old=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(...args){const b=this.buffer;if(b&&b.numberOfChannels===1)window.started.push({size:b.length,sampleRate:b.sampleRate});return old.apply(this,args)};
  }:()=>{
   window.requests=[];window.started=[];const oldStart=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(...args){if(this.buffer&&this.buffer.numberOfChannels===1)window.started.push(this.buffer.length);return oldStart.apply(this,args)};window.Worker=class{constructor(url){this.url=String(url)}postMessage(data){window.requests.push({...data,url:this.url});setTimeout(()=>{if(!this.stopped)this.onmessage?.({data:{id:data.id,audio:new Float32Array(2400),sampleRate:24000}})},25)}terminate(){this.stopped=true}};
  });
  await page.goto(url);await page.addStyleTag({path:resolve(dir,'adventure.css')});await page.addScriptTag({content:outputFiles[0].text});
  const talk=page.locator('[data-resident-talk]'),panel=page.locator('[data-frontier-npc-conversation]');
  const state=()=>page.evaluate(()=>window.state()),expected=(role,event)=>page.evaluate(([r,e])=>window.expected(r,e),[role,event]);
  const choose=async r=>{await page.locator('.sa-resident-picker select').selectOption({value:r});};
  const button=selector=>panel.locator('[data-frontier-npc-'+selector+']');
  // click performs its own stable-element scroll and re-resolves a detached locator.
  const click=b=>b.click();
  const committed=async()=>{const epoch=await page.evaluate(()=>window.storyView());await page.locator('main[data-story-view="'+epoch+'"]').waitFor();};
  const line=()=>panel.locator('p').innerText();
  const shot=async label=>{if(shots){await panel.scrollIntoViewIfNeeded();await page.screenshot({path:resolve(shots,label+'-'+width+'x'+height+'.jpg'),type:'jpeg',quality:90});}};
  const host='["bellreach",0,0]/host';
  await talk.waitFor();assert.equal(await page.locator('.sa-npc-head [data-resident-portrait]').first().getAttribute('data-resident-portrait'),host,'exact fictional art displayed');
  const before=await state(),first=await expected('host','talk');await click(talk);await panel.waitFor();
  assert.equal(await panel.getAttribute('data-frontier-npc-conversation'),host);assert.equal(await panel.getAttribute('data-frontier-npc-line'),'0');assert.equal(await line(),first[0][0]);
  const heard=await state();assert.equal(heard.time,before.time+1);assert(heard.friends[host].trust>0);await page.waitForFunction(()=>window.requests.length===1);
  if(real)await page.locator('[data-frontier-npc-status="completed"]').waitFor({timeout:45000});
  await click(button('next'));assert.equal(await line(),first[1][0]);await page.waitForFunction(()=>window.requests.length>=2);assert.deepEqual(await state(),heard);
  await shot('mina-individual');
  if(real){
   await page.locator('[data-frontier-npc-status="completed"]').waitFor({timeout:45000});
   const proof=await page.evaluate(()=>({requests:window.requests,replies:window.replies,started:window.started}));
   assert(proof.replies.length>=2&&proof.replies[1].sampleRate===24000&&proof.replies[1].peak>.01&&proof.replies[1].rms>.001&&proof.started.some(x=>x.size===proof.replies[1].size));
   console.log('REAL expanded individual NPC line',first[1][0],JSON.stringify(proof.replies[1]),'started',proof.started.length);
   await click(button('close'));assert.deepEqual(errors,[]);await page.close();continue;
  }
  await page.waitForFunction(()=>window.started.length>=2);const playback=await page.evaluate(()=>window.started.length);await click(button('repeat'));await page.waitForFunction(n=>window.started.length>n,playback);assert.equal(await line(),first[1][0]);await click(button('stop'));assert.equal(await panel.getAttribute('data-frontier-npc-status'),'cancelled');assert.deepEqual(await state(),heard);
  await click(button('next'));assert.equal(await line(),first[2][0]);assert.match(first[2][0],/芽吹きの週/);await shot('mina-sprout-week');await click(button('next'));assert.equal(await panel.count(),0);
  await click(page.getByRole('button',{name:/贈り物/}));await panel.waitFor();const gifted=await state();assert(gifted.friends[host].trust>=4);await click(button('close'));
  const h=(gifted.time%2===0)?8:9;
  await page.evaluate(([d,h])=>window.advanceTo(d,h),[9,h]);await page.evaluate(()=>window.reopen());await committed();await talk.waitFor();assert((await state()).friends[host].trust>=4);
  const revisit=await expected('host','talk');assert.notEqual(revisit[0][0],first[0][0]);assert.notEqual(revisit[1][0],first[1][0]);assert.match(revisit[2][0],/雨巡りの週/);
  await click(talk);await panel.waitFor();assert.equal(await line(),revisit[0][0]);await shot('mina-trusted-revisit');await click(button('next'));assert.equal(await line(),revisit[1][0]);await click(button('next'));assert.equal(await line(),revisit[2][0]);await shot('mina-showers-week');await click(button('close'));
  const smith='["bellreach",0,0]/smith';await choose(smith);const craft=await expected('smith','talk');await click(talk);await panel.waitFor();await click(button('next'));assert.equal(await line(),craft[1][0]);assert.notEqual(craft[1][0],revisit[1][0]);await shot('mira-individual');await page.evaluate(()=>window.mute());await click(button('next'));await page.waitForTimeout(100);assert.equal(await panel.getAttribute('data-frontier-npc-status'),'cancelled');await click(button('close'));await page.evaluate(()=>window.unmute());
  const guestId=await page.evaluate(()=>window.openGuest());await committed();assert(guestId?.includes('/market-guest/'));const guestBefore=await state(),g=await expected('guest','guest-talk');await click(page.locator('[data-guest-talk]'));await panel.waitFor();assert.equal(await panel.getAttribute('data-frontier-npc-conversation'),guestId);assert.equal(await line(),g[0][0]);await click(button('next'));assert.equal(await line(),g[1][0]);await shot('guest-individual');
  for(let i=2;i<4;i++){await click(button('next'));assert.equal(await line(),g[i][0]);}await click(button('next'));assert.equal(await panel.count(),0);const met=await state();assert.equal(met.time,guestBefore.time+1);assert.equal(met.guestContacts[guestId].talks,1);
  const parity=(met.time%2===0)?8:9;await page.evaluate(([d,h])=>window.advanceTo(d,h),[12,parity]);await page.evaluate(()=>window.reopen());const again=await page.evaluate(()=>window.openGuest());await committed();assert.equal(again,guestId);const reunion=await expected('guest','guest-talk');assert.match(reunion[0][0],/前にも話した/);await click(page.locator('[data-guest-talk]'));await panel.waitFor();assert.equal(await line(),reunion[0][0]);await shot('guest-reunion');await click(button('close'));assert.equal((await state()).guestContacts[guestId].talks,2);
  assert.deepEqual(errors,[]);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);console.log('PASS exact NPC portrait, first/individual/season/trust/reunion pages, mute/repeat/stop, actual save/reopen, gift + one shot, 3/4 pages',width,height);await page.close();
 }
}finally{await browser.close();await new Promise(r=>server.close(r));}
