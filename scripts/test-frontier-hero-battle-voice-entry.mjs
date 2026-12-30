import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {existsSync,statSync,createReadStream,writeFileSync} from 'node:fs';
import {createServer} from 'node:http';
import {extname,resolve} from 'node:path';
const dir='src/mini-games/school-trpg/adventure';
// Genuine title/continue/encounter/action/save path, real Frontier speaker and
// conversation mixer. Only the worker synthesis response is intentionally
// replaced by silent PCM; this fixture proves routing, never voice quality.
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd(),loader:'tsx',contents:`
import React from 'react';
import {createRoot} from 'react-dom/client';
import SchoolTrpgEntry from './src/mini-games/school-trpg/SchoolTrpgEntry';
import {GameMode} from './src/types';
import {audioService} from './src/services/audioService';
import {adventureTransition as play} from './${dir}/engine';
import {startAdventure,defaultCharacter} from './${dir}/state';
import {saveAdventure,loadAdventures} from './${dir}/save';
import {recordFor} from './${dir}/delve';
import {fieldFloor,pathTo,pathsFrom} from './${dir}/frontierWorld';
import {battleSoundPlan} from './${dir}/BattleEffects';
import {battleTiming} from './${dir}/battleFeedback';
window.voiceProfile={version:1,enabled:true,voice:'yamato',pitch:1.15,tempo:.92,tone:-.3,volume:.65};
window.se=[];window.work=[];window.pcm=[];window.music=[];window.workerDelay=12;window.realChibi=false;window.realClips=[];
const NativeWorker=window.Worker;
window.Worker=class VoiceWorker {
  constructor(url,opts){
    if(!String(url).endsWith('/kotoba-chibi/worker.js'))return new NativeWorker(url,opts);
    if(window.realChibi){const worker=new NativeWorker(url,opts),post=worker.postMessage.bind(worker),requests=new Map();worker.postMessage=(data,...rest)=>{requests.set(data.id,data);window.work.push({...data,action:'request'});return post(data,...rest)};worker.addEventListener('message',({data})=>{const request=requests.get(data.id);if(request&&data.audio instanceof Float32Array){let peak=0,power=0,first=-1,last=-1;for(let i=0;i<data.audio.length;i++){const sample=data.audio[i];peak=Math.max(peak,Math.abs(sample));power+=sample*sample;if(Math.abs(sample)>.015){if(first<0)first=i;last=i}}window.realClips.push({text:request.text,length:data.audio.length,sampleRate:data.sampleRate,peak,rms:Math.sqrt(power/data.audio.length),firstAudibleMs:first/data.sampleRate*1000,lastAudibleMs:last/data.sampleRate*1000});if(request.text==='まだだ!')window.guardClip={samples:data.audio,sampleRate:data.sampleRate};}});return worker;}
    this.timers=new Set()
  }
  postMessage(data){window.work.push({...data,action:'request'}); const id=setTimeout(()=>{this.timers.delete(id);this.onmessage?.({data:{id:data.id,audio:new Float32Array(24000),sampleRate:24000}})},window.workerDelay);this.timers.add(id)}
  terminate(){window.work.push({action:'terminate'});for(const timer of this.timers)clearTimeout(timer);this.timers.clear()}
};
const NativeStart=AudioBufferSourceNode.prototype.start,NativeStop=AudioBufferSourceNode.prototype.stop;
AudioBufferSourceNode.prototype.start=function(...args){if(this.buffer?.sampleRate===24000&&(window.realChibi?this.buffer.length>1000:this.buffer.length===24000)){this.__voiceLog={rate:this.playbackRate.value,length:this.buffer.length,sampleRate:this.buffer.sampleRate,stopped:false,started:performance.now()};window.pcm.push(this.__voiceLog);if(window.realChibi)window.playedClip={samples:this.buffer.getChannelData(0).slice(),rate:this.playbackRate.value,sampleRate:this.buffer.sampleRate};}return NativeStart.apply(this,args)};
AudioBufferSourceNode.prototype.stop=function(...args){if(this.__voiceLog){this.__voiceLog.stopped=true;this.__voiceLog.stopAt=performance.now()};return NativeStop.apply(this,args)};
audioService.playAttackEffectSound=(sound)=>window.se.push({kind:'attack',sound});audioService.playStatusEffectSound=(sound)=>window.se.push({kind:'status',sound});
audioService.playSound=()=>{};audioService.playBGM=async key=>window.music.push(key);
audioService.acquireBgmScene=(key)=>{window.music.push(key);const release=()=>{};release.update=k=>window.music.push(k);return release};
window.read=()=>loadAdventures()[0];
window.expectedGuard=()=>{const prior=window.read(),events=[],state=play(prior,{type:'combat',move:'guard',target:0},events);return {state,events,sounds:battleSoundPlan({revision:state.revision,events,...battleTiming(events)}).map(({kind,sound})=>({kind,sound}))}};
window.mute=()=>audioService.setVoiceVolume(0);
window.seed=(enabled,slow,real)=>{
  window.realChibi=real;
  localStorage.clear();localStorage.setItem('learning_rogue_school_frontier_combat_intro_v1','seen');localStorage.setItem('learning_rogue_frontier_battle_motion','off');
  window.workerDelay=slow?1800:12;
  audioService.setVoiceVolume(1);
  let state=play(startAdventure({...defaultCharacter(),name:'Mina',portrait:'m1',voice:{...window.voiceProfile,enabled}},'hero-battle-voice-fixture'),{type:'enter'});
  state.frontier.rules.tactical=true;state.frontier.rules.weather=false;
  const floor=fieldFloor(state),record=recordFor(state,1),target=Number(Object.keys(floor.features).find(i=>floor.features[i]==='pack'));
  const route=pathTo(pathsFrom(state.delve.cell,i=>floor.open.has(i)),state.delve.cell,target);
  if(!route.length||route.at(-1)!==target)throw Error('pack route');
  record.cleared=Object.keys(floor.features).map(Number).filter(n=>n!==target);state.delve.light=14;
  for(const step of route)state=play(state,{type:'move',direction:'forward',target:step});
  if(state.delve.cell!==target||saveAdventure(state,null)!=='saved')throw Error('initial fixture save');
  createRoot(document.querySelector('main')).render(<SchoolTrpgEntry languageMode="ENGLISH" onBack={()=>{}} problemMode={GameMode.ADDITION}/>);
};
`},bundle:true,write:false,jsx:'automatic',loader:{'.css':'empty','.svg':'dataurl','.png':'dataurl','.webp':'dataurl','.ogg':'dataurl','.mp3':'dataurl','.woff2':'dataurl'},define:{'import.meta.env':'{"BASE_URL":"/"}','process.env.NODE_ENV':'"production"'}});
if(process.env.FRONTIER_BUNDLE_ONLY){console.log('PASS real entry bundle');process.exit(0)}
const realRoot=process.env.FRONTIER_REAL_CHIBI;
const mime={'.js':'text/javascript','.mjs':'text/javascript','.wasm':'application/wasm','.json':'application/json','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.ogg':'audio/ogg','.mp3':'audio/mpeg'};
const server=createServer((req,res)=>{const path=new URL(req.url,'http://localhost').pathname;if(path==='/'){res.writeHead(200,{'Content-Type':'text/html'});res.end('<meta name="viewport" content="width=device-width,initial-scale=1"><main></main>');return;}const f=path.startsWith('/kotoba-chibi/')&&realRoot?resolve(realRoot,path.slice('/kotoba-chibi/'.length)):resolve('public'+path);if(existsSync(f)&&statSync(f).isFile()){res.writeHead(200,{'Content-Type':mime[extname(f)]??'application/octet-stream','Content-Length':statSync(f).size});createReadStream(f).pipe(res);return;}res.writeHead(404);res.end()});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try {
 for(const [label,enabled,slow,muted,width,height] of (realRoot?[['real',true,false,false,844,390]]:[['enabled',true,false,false,844,390],['tail',true,false,false,844,390],['off',false,false,false,390,844],['muted',true,false,true,568,320],['late',true,true,false,1200,850]])){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(10000);
  await p.goto(origin);for(const f of ['adventure','frontierLayout','cityField','cityInterior','regionExpedition','communityCoop','publicWorks','workshopCatalog','townPlaza','frontierCombat','frontierParameters'])await p.addStyleTag({path:dir+'/'+f+'.css'});
  await p.addScriptTag({content:outputFiles[0].text});await p.evaluate(([e,s,real])=>window.seed(e,s,real),[enabled,slow,Boolean(realRoot)]);
  await p.getByRole('button',{name:/Continue/}).first().tap();
  await p.getByRole('button',{name:'Confront',exact:true}).tap();
  const board=p.locator('[data-quarter-combat=tactical]');await board.waitFor();
  if(enabled&&!slow){if(realRoot)await p.waitForFunction(()=>window.realClips.length>=6,undefined,{timeout:120000});else await p.waitForFunction(()=>window.work.filter(r=>r.action==='request').length>=6);}
  if(muted)await p.evaluate(()=>window.mute());
  const expected=await p.evaluate(()=>{window.se=[];return window.expectedGuard()});
  await p.getByRole('button',{name:'Guard and counter',exact:true}).tap();
  await p.waitForFunction(rev=>window.read().revision===rev,expected.state.revision);
  assert.deepEqual(await p.evaluate(()=>window.read()),expected.state,'real guard and save unchanged');
  if(label==='enabled'||label==='real'||label==='tail'){
   await p.waitForFunction(()=>window.pcm.length===1);
   const request=await p.evaluate(()=>window.work.find(r=>r.text==='まだだ!'));
   assert.equal(request.voice,'yamato');assert(Math.abs(request.speed-.92/1.15)<1e-8);assert.equal(request.context,'戦闘中の短い掛け声。');
   assert(Math.abs((await p.evaluate(()=>window.pcm[0].rate))-1.15)<1e-6);
   if(realRoot){const clips=await p.evaluate(()=>window.realClips);assert(clips.length>=6&&clips.every(c=>c.sampleRate===24000&&c.peak>.005&&c.rms>.0005),'real Chibi worker returns audible, non-silent PCM for every phrase');const played=await p.evaluate(()=>window.pcm[0]);const raw=clips.find(c=>c.text==='まだだ!');assert(played.length<raw.length&&played.length>0,'battle-only PCM trim is applied in live mixer');console.log('REAL CHIBI PCM',JSON.stringify(clips),'PLAYED',JSON.stringify(played));if(process.env.FRONTIER_REAL_CLIP){const pcm=await p.evaluate(()=>({rate:Math.round(window.playedClip.sampleRate*window.playedClip.rate),sourceRate:window.playedClip.sampleRate,samples:[...window.playedClip.samples]}));const wav=Buffer.alloc(44+pcm.samples.length*2);wav.write('RIFF',0);wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8);wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(pcm.rate,24);wav.writeUInt32LE(pcm.rate*2,28);wav.writeUInt16LE(2,32);wav.writeUInt16LE(16,34);wav.write('data',36);wav.writeUInt32LE(pcm.samples.length*2,40);pcm.samples.forEach((v,i)=>wav.writeInt16LE(Math.round(Math.max(-1,Math.min(1,v))*32767),44+i*2));writeFileSync(process.env.FRONTIER_REAL_CLIP,wav);}}
   await p.waitForFunction(n=>window.se.length>=n,expected.sounds.length);
   assert.deepEqual(await p.evaluate(()=>window.se),expected.sounds,'independent original SE schedule unchanged');
   // A camera action is presentation only and must not emit another cry.
   await p.getByRole('button',{name:'Zoom battle in',exact:true}).tap();
   if(label==='tail'){await p.waitForFunction(()=>window.pcm[0].stopped);const finished=await p.evaluate(()=>window.pcm[0]);const elapsed=finished.stopAt-finished.started;assert(elapsed>650&&elapsed<1250,'ongoing battle naturally completes a warmed cry beyond the visual cue, within a hard bound');console.log('PASS ongoing battle voice tail',Math.round(elapsed)+'ms');}
   if(realRoot)await p.waitForFunction(()=>window.pcm[0].stopped);
   await p.getByRole('button',{name:'Title',exact:true}).tap();
   await p.waitForFunction(()=>window.pcm[0].stopped);
   await p.waitForTimeout(800);assert.equal(await p.evaluate(()=>window.pcm.length),1,'exit prevents replay');
  }else{
   await p.waitForTimeout(slow?2100:850);
   assert.equal(await p.evaluate(()=>window.pcm.length),0,'voice off/mute/cold expired cue stays silent');
   assert.deepEqual(await p.evaluate(()=>window.se),expected.sounds,'SE unchanged despite silent voice');
   if(!enabled)assert.equal(await p.evaluate(()=>window.work.filter(r=>r.action==='request').length),0,'disabled profile does not load Chibi');
   await p.getByRole('button',{name:'Title',exact:true}).tap();
  }
  assert.deepEqual(errors,[]);console.log('PASS genuine Frontier title/continue/guard/save/SE',label,width,height,realRoot?'real Chibi worker/model/mixer':'silent worker-protocol fixture; real speaker/mixer');await p.close();
 }
}finally{await browser.close();await new Promise(r=>server.close(r))}
