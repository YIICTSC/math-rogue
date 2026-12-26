import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createServer} from 'vite';
import {chromium,webkit} from 'playwright';

const server=await createServer({configFile:false,cacheDir:'.vite-rpg-chibi-model',optimizeDeps:{noDiscovery:true},server:{host:'127.0.0.1',port:0},logLevel:'error'});
await server.listen();
let browser;
try{
 browser=await (process.env.RPG_CHIBI_ENGINE==='webkit'?webkit:chromium).launch({...(process.env.CHROMIUM_PATH&&process.env.RPG_CHIBI_ENGINE!=='webkit'?{executablePath:process.env.CHROMIUM_PATH}:{}),...(process.env.RPG_CHIBI_ENGINE==='webkit'?{}:{args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']})});
 const page=await browser.newPage();
 const errors=[];page.on('pageerror',err=>errors.push(err.message));
 const url=server.resolvedUrls.local[0];
 await page.route(url,route=>route.fulfill({contentType:'text/html',body:'<html><body><button id="unlock">Start</button></body></html>'}));
 await page.goto(url);
 const result=await page.evaluate(async()=>{
   const {RESIDENT_CHIBI_PROFILES,ResidentChibiSpeaker,residentChibiProfile,residentAccentScope,residentChibiReading,createdResidentChibiProfile,speakResidentChibi,unlockResidentChibi}=await import('/src/rpg/residentChibi.ts');
   const {RESIDENTS}=await import('/src/rpg/town/catalog.ts');
   const {DEFAULT_CONVERSATION_VOICE}=await import('/src/rpg/conversationVoice.ts');
   const {audioService}=await import('/src/services/audioService.ts');
   const assert=(ok,message)=>{if(!ok)throw Error(message);};
   assert(RESIDENTS.length===12,'12 canon residents');
   assert(RESIDENTS.every(r=>Object.hasOwn(RESIDENT_CHIBI_PROFILES,r.id)),'every official cast has profile');
   assert(new Set(Object.values(RESIDENT_CHIBI_PROFILES).map(p=>JSON.stringify(p))).size===12,'unique profiles');
   assert(RESIDENTS.every(r=>residentAccentScope(r.id)==='rpg-resident'),'only canon residents select the new lookup');
   assert(residentAccentScope('resident-custom-1',{})===undefined && residentAccentScope('resident-mina',{})===undefined && residentAccentScope('resident-mina',undefined,true)===undefined && residentAccentScope('player')===undefined,'custom, family and player use previous lookup');

   assert(residentChibiReading({text:'漢字',hiragana:'かんじ',speech:'ことば'})==='ことば','taught reading first');
   assert(residentChibiReading({text:'English only'})===undefined,'English-only text cannot invent Japanese voice');
   const custom1=createdResidentChibiProfile('sprites/rpg/npcs/mina.webp',undefined,0,DEFAULT_CONVERSATION_VOICE);
   const custom2=createdResidentChibiProfile('sprites/rpg/npcs/mina.webp',undefined,0,{...DEFAULT_CONVERSATION_VOICE,pitch:1.7,rate:1.2,timbre:1,style:'playful'});
   const custom3=createdResidentChibiProfile('data:image/webp;base64,AA', {voice:{theme:'magic',heroId:'SHIZUKU'}}, 0, DEFAULT_CONVERSATION_VOICE);
   assert(custom1.voice==='mio'&&custom2.rate>custom1.rate&&custom2.tempo>custom1.tempo,'custom original portrait and voice knobs');
   assert(custom3.voice==='mio','honor explicit fictional voice selection, do not infer photo appearance');
   assert(residentChibiProfile('family-1',0,undefined,true).rate===1.17,'family cast stable');
   const engine=new ResidentChibiSpeaker();
   const first=new AbortController();const cancelled=engine.render(RESIDENT_CHIBI_PROFILES['resident-mina'],'きょうもげんきだね。',first.signal);first.abort();
   assert(await cancelled===null,'initial canceled model job');
   // Actual Worker/model A/B, not only a graph or a manual pronunciation.
   const {rpgResidentAccentRows,rpgResidentAccentUtterances}=await import('/kotoba-chibi/rpg-resident-accent-data.mjs');
   const example=rpgResidentAccentRows.find(r=>r[0]==='水に顔を近づけすぎたんじゃない?');
   assert(example&&rpgResidentAccentUtterances.some(([j,h])=>j===example[0]&&h===example[1]),'true whole authored resident reply');
   const [context,reading]=example,p=RESIDENT_CHIBI_PROFILES['resident-mina'];
   const signal=()=>new AbortController().signal;
   const baseline=await engine.render(p,reading,signal(),context);
   const corrected=await engine.render(p,reading,signal(),context,residentAccentScope('resident-mina'));
   const same=(a,b)=>a&&b&&a.audio.length===b.audio.length&&a.audio.every((x,i)=>x===b.audio[i]);
   assert(baseline&&corrected&&baseline.sampleRate===24000&&corrected.sampleRate===24000,'actual scoped model outputs');
   assert(baseline.audio.every(Number.isFinite)&&corrected.audio.every(Number.isFinite)&&baseline.audio.some(x=>Math.abs(x)>.01)&&corrected.audio.some(x=>Math.abs(x)>.01)&&!same(baseline,corrected),'same voice readable PCM changes only with scoped verified portrait line');
   const unknownContext='未登録の文。'+context,unknownReading='みとうろくのぶん。'+reading;
   const unknownBefore=await engine.render(p,unknownReading,signal(),unknownContext);
   const unknownAfter=await engine.render(p,unknownReading,signal(),unknownContext,'rpg-resident');
   assert(same(unknownBefore,unknownAfter),'a known partial phrase inside an unknown whole remains exact previous Worker PCM');
   const values={}, samples={};
   const archive=new Set(['resident-mina','resident-ao','resident-ren','resident-nemu']);
   const bytesToBase64=bytes=>{let out='';for(let off=0;off<bytes.length;off+=8192)out+=String.fromCharCode(...bytes.subarray(off,off+8192));return btoa(out);};
   function wav(audio,sampleRate,rate){
      const n=audio.length, data=new ArrayBuffer(44+n*2),v=new DataView(data);
      const word=(off,s)=>[...s].forEach((c,i)=>v.setUint8(off+i,c.charCodeAt(0)));
      word(0,'RIFF');v.setUint32(4,36+n*2,true);word(8,'WAVE');word(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);
      const playbackSampleRate=Math.round(sampleRate*rate);v.setUint32(24,playbackSampleRate,true);v.setUint32(28,playbackSampleRate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);word(36,'data');v.setUint32(40,n*2,true);
      for(let i=0;i<n;i++)v.setInt16(44+i*2,Math.round(Math.max(-1,Math.min(1,audio[i]))*32767),true);
      return bytesToBase64(new Uint8Array(data));
   }
   samples['resident-mina-standard-before']=wav(baseline.audio,baseline.sampleRate,baseline.rate);
   samples['resident-mina-standard-after']=wav(corrected.audio,corrected.sampleRate,corrected.rate);
   for (const resident of RESIDENTS){
     const p=residentChibiProfile(resident.id,resident.personality);
     const clip=await engine.render(p,'きょうも、あえてうれしいよ。',new AbortController().signal,'今日も、会えてうれしいよ。');
     assert(clip&&clip.sampleRate===24000&&clip.audio.every(Number.isFinite),'real finite Chibi PCM '+resident.id);
     let peak=0,sq=0,signature=0;
     for(let i=0;i<clip.audio.length;i++){const v=clip.audio[i];peak=Math.max(peak,Math.abs(v));sq+=v*v;signature=(Math.imul(signature,31)+Math.round(v*32767))|0;}
     assert(peak>.02&&peak<=1&&sq>0,'audible not clipped '+resident.id);
     const offline=new OfflineAudioContext(1,Math.ceil(clip.audio.length/clip.rate),clip.sampleRate);
     const buf=offline.createBuffer(1,clip.audio.length,clip.sampleRate);buf.getChannelData(0).set(clip.audio);
     const src=offline.createBufferSource();src.buffer=buf;src.playbackRate.value=clip.rate;src.connect(offline.destination);src.start();
     const played=(await offline.startRendering()).getChannelData(0);let playedSignature=0;
     for(const v of played)playedSignature=(Math.imul(playedSignature,31)+Math.round(v*32767))|0;
     values[resident.id]={...p,seconds:played.length/clip.sampleRate,peak,rms:Math.sqrt(sq/clip.audio.length),signature,playedSignature};
     if(archive.has(resident.id))samples[resident.id]=wav(clip.audio,clip.sampleRate,clip.rate);
   }
   // The same base voice can produce the same raw PCM at a quantized speed.
   // What the listener actually hears is Web Audio resampled at the
   // character's playback rate. Verify the resulting signals, not raw speed.
   assert(new Set(Object.values(values).map(v=>v.playedSignature)).size===12,'actual played PCM distinct for all profiles');
   // A genuine real sample on the RPG conversation mixer, and interruption
   // both while rendering and playing, including a muted late reply.
   const line={text:'こんにちは。',hiragana:'こんにちは。'};
   document.querySelector('#unlock').addEventListener('click',()=>unlockResidentChibi());
   window.runChibiPlayback=async()=>{
     const start=AudioBufferSourceNode.prototype.start,stop=AudioBufferSourceNode.prototype.stop;
     const calls=[];
     AudioBufferSourceNode.prototype.start=function(...args){if(this.buffer?.sampleRate===24000)calls.push({type:'start',rate:this.playbackRate.value,frames:this.buffer.length});return start.apply(this,args);};
     AudioBufferSourceNode.prototype.stop=function(...args){if(this.buffer?.sampleRate===24000)calls.push({type:'stop'});return stop.apply(this,args);};
     let out={};
     try{
       audioService.setVoiceVolume(.65);
       out.completed=await speakResidentChibi(engine,RESIDENT_CHIBI_PROFILES['resident-mina'],line,new AbortController().signal);
       const active=new AbortController();
       const next=speakResidentChibi(engine,RESIDENT_CHIBI_PROFILES['resident-ao'],{text:'また一緒に冒険しよう。',hiragana:'またいっしょにぼうけんしよう。'},active.signal);
       for(let i=0;i<150&&calls.filter(c=>c.type==='start').length<2;i++)await new Promise(r=>setTimeout(r,40));
       active.abort();out.cancelled=await next;
       const fresh=new ResidentChibiSpeaker();
       const prior=calls.filter(c=>c.type==='start').length;
       const pending=speakResidentChibi(fresh,RESIDENT_CHIBI_PROFILES['resident-ren'],line,new AbortController().signal);
       audioService.setVoiceVolume(0); out.muted=await pending;
       await new Promise(r=>setTimeout(r,100));
       out.noMutedStart=calls.filter(c=>c.type==='start').length===prior;
       audioService.setVoiceVolume(.65);
       fresh.dispose();
       out.calls=calls;
       return out;
     }finally{AudioBufferSourceNode.prototype.start=start;AudioBufferSourceNode.prototype.stop=stop;engine.dispose();}
   };
   return {values,samples};
 });
 await page.locator('#unlock').click();
 const playback=await page.evaluate(()=>window.runChibiPlayback());
 assert.equal(playback.completed,'completed');assert.equal(playback.cancelled,'cancelled');assert.equal(playback.muted,'cancelled');assert.equal(playback.noMutedStart,true);
 assert.equal(playback.calls.filter(c=>c.type==='start').length,2);assert(playback.calls.some(c=>c.type==='stop'));
 assert.deepEqual(errors,[]);
 console.log('Twelve actual Chibi voices and mixer lifecycle:', JSON.stringify({values:result.values,playback}));
 if(process.env.RPG_CHIBI_SAMPLES){
   await fs.mkdir(process.env.RPG_CHIBI_SAMPLES,{recursive:true});
   for(const [id,wav] of Object.entries(result.samples))await fs.writeFile(process.env.RPG_CHIBI_SAMPLES+'/'+id+'.wav',Buffer.from(wav,'base64'));
 }
}finally{await browser?.close();await server.close();}
