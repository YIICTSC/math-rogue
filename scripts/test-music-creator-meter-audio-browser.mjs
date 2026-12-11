import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {createServer} from 'vite';
import {mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

const temp=await mkdtemp(join(tmpdir(),'music-meter-browser-'));
const vite=await createServer({configFile:false,appType:'custom',cacheDir:join(temp,'vite'),logLevel:'error',
 server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
 plugins:[{name:'music-meter-engine-fixture',configureServer(s){
  s.middlewares.use('/meter-test',(_req,res)=>{res.setHeader('Content-Type','text/html');res.end('<!doctype html><title>Meter audio engine</title>');});
 }}]});
let browser;
try{
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,
  args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']});
 const page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:'+vite.httpServer.address().port+'/meter-test');
 const measured=await page.evaluate(async()=>{
  const [{renderProject,toWav,StudioOfflineRenderLimitError,maxStudioOfflineRenderSeconds},{exportMidiData,hasMidiMaterial,barsForImportedAudio},{startLiveSequence}]=await Promise.all([
   import('/src/music-creator/audio.ts'),import('/src/music-creator/dawFiles.ts'),import('/src/music-creator/liveSequencer.ts'),
  ]);
  const sr=16000;
  const track={id:'keys',name:'Keys',instrument:'keys',gain:1,pan:0,muted:false,solo:false,notes:[],clips:[]};
  const note=(step,pitch=0,length=1)=>({step,pitch,length,velocity:.8});
  const legacy={id:'legacy',name:'Meter',bpm:120,bars:2,tracks:[track],updatedAt:0};
  const meter={numerator:7,denominator:8},three={numerator:3,denominator:4};
  const mixed={...legacy,id:'mixed',meter,barMeters:{1:three}};
  const daw={...mixed,tracks:[{...track,notes:[note(0,0,2),note(14,2),note(25,4,10),note(26,5)]}]};
  const another={...daw,bars:4,barMeters:{1:three,2:three}};
  const opts={sampleRate:sr,masterCompression:false};
  const starterRate=window.OfflineAudioContext;
  let excessiveAllocations=0, limitError;
  window.OfflineAudioContext=new Proxy(starterRate,{construct(target,args,newTarget){
   excessiveAllocations++;return Reflect.construct(target,args,newTarget);
  }});
  try{
   await renderProject({...legacy,bpm:60,bars:24,meter:{numerator:32,denominator:2}});
  }catch(error){
   if(!(error instanceof StudioOfflineRenderLimitError))throw error;
   limitError={name:error.name,seconds:error.seconds,maxSeconds:error.maxSeconds};
  }finally{window.OfflineAudioContext=starterRate;}
  const safeLegacy=await renderProject({...legacy,bpm:60,bars:24},0,24,opts);
  const [original,wav,part]=await Promise.all([renderProject(legacy,0,2,opts),renderProject(daw,0,2,opts),renderProject(daw,1,2,opts)]);
  const firstSignal=(buf)=>buf.getChannelData(0).findIndex(x=>Math.abs(x)>.012);
  const peak=(buf,a,b)=>buf.getChannelData(0).subarray(a,b).reduce((m,x)=>Math.max(m,Math.abs(x)),0);
  const pcm=new AudioBuffer({numberOfChannels:1,length:4000,sampleRate:sr});
  const tone=pcm.getChannelData(0);for(let i=0;i<tone.length;i++)tone[i]=.4*Math.sin(i*2*Math.PI*330/sr);
  const clip={id:'take',audio:toWav(pcm),start:4,duration:.25,trimStart:0,trimEnd:.25};
  const recTrack={...track,id:'take',instrument:'recording',clips:[clip]};
  const recorded=await renderProject({...mixed,tracks:[recTrack]},1,2,opts);
  const wavHeader=new DataView(await toWav(wav).arrayBuffer());

  const audio=new AudioContext();
  await audio.resume();
  const observed=[],steps=[],sources=[];
  const oscillator=audio.createOscillator.bind(audio),bufferSource=audio.createBufferSource.bind(audio);
  audio.createOscillator=()=>{
   const osc=oscillator(),start=osc.start.bind(osc);
   osc.start=(at)=>{observed.push({at,hz:osc.frequency.value});start(at);};
   return osc;
  };
  audio.createBufferSource=()=>{
   const source=bufferSource(),start=source.start.bind(source);
   source.start=(at)=>{sources.push({at,loop:source.loop,end:source.loopEnd});start(at);};
   return source;
  };
  let active={...mixed,tracks:[{...track,notes:[note(0),note(19,4)]}]};
  let live,changed=false;
  try{
   await new Promise((resolve,reject)=>{
    const timeout=setTimeout(()=>reject(new Error('Mixed sequence did not end')),7000);
    live=startLiveSequence({ctx:audio,readProject:()=>active,fromBar:0,toBar:2,loop:false,metronome:()=>true,
     onStep:(step)=>{
      steps.push(step);
      if(step>=15&&!changed){
       changed=true;
       const n=note(18,7),edited={...track,notes:[note(0),n]};
       active={...active,tracks:[edited]};
       live.updateNote(edited,19,4);
       live.updateNote(edited,n.step,n.pitch,n);
      }
     },onEnd:()=>{clearTimeout(timeout);resolve();}});
   });
   live.stop();
   const full=observed.splice(0);
   const loopSteps=[];
   const loopFrom=audio.currentTime;
   await new Promise((resolve,reject)=>{
    const timeout=setTimeout(()=>reject(new Error('Second bar did not loop')),4500);
    const stem=new AudioBuffer({numberOfChannels:1,length:Math.round(1.5*sr),sampleRate:sr});
    live=startLiveSequence({ctx:audio,readProject:()=>({...mixed,tracks:[recTrack]}),fromBar:1,toBar:2,loop:true,
     recordingStems:[{trackId:'take',buffer:stem}],metronome:()=>true,onEnd:()=>reject(new Error('Loop stopped unexpectedly')),
     onStep:(step)=>{
      loopSteps.push(step);
      if(step!==14||loopSteps.length<3)return;
      clearTimeout(timeout);resolve();
     }});
   });
   live.stop();
   return {
    lengths:[original.length,wav.length,part.length,recorded.length],wavBytes:wavHeader.getUint32(40,true),
    limitError,excessiveAllocations,legacyCeiling:safeLegacy.duration, ceiling48:maxStudioOfflineRenderSeconds(48000),
    noteOffset:firstSignal(part), recordingLeadPeak:peak(recorded,0,3950),recordingOffset:firstSignal(recorded),
    midi:Array.from(exportMidiData(daw)),legacyMidi:Array.from(exportMidiData(legacy)),another:Array.from(exportMidiData(another)),
    limit:[hasMidiMaterial({...mixed,tracks:[{...track,notes:[note(29)]}]}),hasMidiMaterial({...legacy,tracks:[{...track,notes:[note(29)]}]})],
    imports:[barsForImportedAudio(120,0,3.25),barsForImportedAudio(mixed,0,3.25),barsForImportedAudio(mixed,1,1.5),
     barsForImportedAudio(mixed,1,1.51),barsForImportedAudio(mixed,23,1.76)],
    full,loop:observed.slice(),steps,loopSteps,loopFrom,sources,changed,
   };
  }finally{live?.stop();await audio.close();}
 });

 function readMidi(bytes){
  const b=Uint8Array.from(bytes),v=new DataView(b.buffer),tracks=[];
  assert.equal(v.getUint16(12),480);
  const vlq=(p)=>{let value=0;do{value=(value<<7)|(b[p.i]&127);}while(b[p.i++]&128);return value;};
  for(let offset=14;offset<b.length;){
   const size=v.getUint32(offset+4),p={i:offset+8},end=p.i+size,events=[];let tick=0;
   while(p.i<end){
    tick+=vlq(p);
    const status=b[p.i++];
    if(status===255){
     const type=b[p.i++],length=vlq(p),data=Array.from(b.subarray(p.i,p.i+length));p.i+=length;
     events.push({tick,status,type,data});
    }else{
     const length=(status&240)===192?1:2,data=Array.from(b.subarray(p.i,p.i+length));p.i+=length;
     events.push({tick,status,data});
    }
   }
   tracks.push(events);offset=end;
  }
  return tracks;
 }
 const sigs=b=>readMidi(b)[0].filter(e=>e.type===88).map(e=>[e.tick,...e.data]);
 assert.deepEqual(sigs(measured.legacyMidi),[[0,4,2,24,8]],'legacy conductor is unchanged');
 assert.deepEqual(sigs(measured.midi),[[0,7,3,12,8],[1680,3,2,24,8]]);
 assert.deepEqual(sigs(measured.another),[[0,7,3,12,8],[1680,3,2,24,8],[4560,7,3,12,8]],'omit duplicate signatures, then emit the return');
 const midiNotes=readMidi(measured.midi)[1].filter(e=>(e.status&224)===128).map(e=>[e.tick,e.status&240]);
 assert.deepEqual(midiNotes,[[0,144],[240,128],[1680,144],[1800,128],[3000,144],[3120,128]],'absolute notes retain their ticks and truncate at the mixed-meter end');
 assert.deepEqual(measured.lengths,[64000,52000,24000,24000]);
 assert.equal(measured.wavBytes,52000*2*2);
 assert.deepEqual(measured.limitError,{name:'StudioOfflineRenderLimitError',seconds:1536,maxSeconds:300});
 assert.equal(measured.excessiveAllocations,0,'oversized project is rejected before allocating a Web Audio buffer');
 assert.equal(measured.legacyCeiling,96,'longest legacy common-time project still renders');
 assert.equal(measured.ceiling48,200,'high sample rates honor the same memory limit');
 assert(measured.noteOffset>=0&&measured.noteOffset<250,'selected bar starts at its own first note');
 assert.equal(measured.recordingLeadPeak,0);
 assert(measured.recordingOffset>=4000&&measured.recordingOffset<4250,'absolute recording placement is still in quarter beats');
 assert.deepEqual(measured.limit,[false,true]);assert.deepEqual(measured.imports,[2,2,2,3,null]);
 const metro=events=>events.filter(e=>e.hz===1260||e.hz===850);
 const clicks=metro(measured.full);
 assert.equal(clicks.length,10);
 const clickTime=clicks[0].at;
 for(const [i,dt] of [0,.25,.50,.75,1,1.25,1.50,1.75,2.25,2.75].entries()){
  assert(Math.abs(clicks[i].at-clickTime-dt)<.022,'each click falls on its denominator beat');
  assert.equal(clicks[i].hz,i===0||i===7?1260:850,'only downbeats are accented');
 }
 const notes=measured.full.filter(e=>e.hz!==1260&&e.hz!==850);
 assert(measured.changed&&notes.some(e=>Math.abs(e.at-clickTime-2.25)<.022),'live note replacement plays at absolute step 18');
 assert(!notes.some(e=>Math.abs(e.at-clickTime-2.375)<.022),'removed step 19 is silent');
 assert.equal(measured.steps[0],0);assert(measured.steps.includes(14));assert.equal(measured.steps.at(-1),25);
 const accents=metro(measured.loop).filter(e=>e.hz===1260);
 assert.equal(accents.length,2);
 assert(Math.abs(accents[1].at-accents[0].at-1.5)<.022,'selected 3/4 bar loops after 1.5 seconds');
 assert.equal(measured.loopSteps[0],14);assert.equal(measured.loopSteps.at(-1),14);
 assert(measured.loopSteps.every(x=>x>=14&&x<26));
 assert.equal(measured.sources.length,1);assert.equal(measured.sources[0].loop,true);assert.equal(measured.sources[0].end,1.5);
 assert.deepEqual(errors,[]);
 console.log('PASS: actual Web Audio 7/8 → 3/4, eighth/quarter clicks + accents, playback & live edits, 3/4 loop + stem, mixed/legacy WAV & MIDI, recording placement/fit.');
}finally{await browser?.close();await vite.close();}
