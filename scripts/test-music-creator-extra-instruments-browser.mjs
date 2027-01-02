import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.INSTRUMENT_SHOTS||await mkdtemp(join(tmpdir(),'music-instruments-'));
await mkdir(output,{recursive:true});
let vite,browser;
try{
 vite=await createServer({configFile:false,appType:'custom',logLevel:'error',cacheDir:join(output,'vite'),
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'instrument-proof',configureServer(s){
   s.middlewares.use('/instrument-test',async(_req,res)=>{
    res.setHeader('Content-Type','text/html');
    res.end(await s.transformIndexHtml('/instrument-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/music-creator.tsx"></script>'));
   });
  }}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
 const p=await browser.newPage({viewport:{width:1280,height:800},hasTouch:true});p.setDefaultTimeout(20000);
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{
  const original=AudioContext.prototype.createOscillator;
  window.__instrumentStarts=[];
  AudioContext.prototype.createOscillator=function(){
   const oscillator=original.call(this),start=oscillator.start.bind(oscillator),set=oscillator.setPeriodicWave.bind(oscillator);
   let custom=false;
   oscillator.setPeriodicWave=wave=>{custom=true;return set(wave);};
   oscillator.start=at=>{if(custom)window.__instrumentStarts.push(oscillator.frequency.value);return start(at);};
   return oscillator;
  };
 });
 // Wait for the actual launcher rather than unrelated image/media load events.
 const navigation={waitUntil:'domcontentloaded',timeout:90000};
 const b=name=>p.getByRole('button',{name,exact:true});
 const entry=b('学習ローグ ミュージッククリエイター');
 const ready=()=>entry.waitFor({state:'visible',timeout:90000});
 await p.goto('http://127.0.0.1:'+vite.httpServer.address().port+'/instrument-test?locale=JAPANESE',navigation);await ready();
 const data=await p.evaluate(async()=>{
  const defs=await import('/src/music-creator/extraInstrumentPresets.ts');
  const voices=await import('/src/music-creator/instrumentVoices.ts');
  const {renderProject}=await import('/src/music-creator/audio.ts');
  const {makeProject}=await import('/src/music-creator/project.ts');
  const {ACOUSTIC_INSTRUMENT_SAMPLES}=await import('/src/music-creator/acousticInstrumentSamples.ts');
  const synthIds=Object.keys(defs.EXTRA_INSTRUMENT_NAMES),base=makeProject('New instrument test','Keys');base.bars=1;base.bpm=120;
  const measure=async id=>{
   const t={...base.tracks[0],instrument:id,gain:.74,pan:0,notes:[{step:0,pitch:0,length:4,velocity:.85}]};
   const audio=await renderProject({...base,tracks:[t]},0,1,{sampleRate:16000,masterCompression:false});
   const x=audio.getChannelData(0).subarray(0,12800);
   let energy=0,peak=0,early=0;
   x.forEach((n,i)=>{energy+=n*n;peak=Math.max(Math.abs(n),peak);if(i<2000)early+=n*n;});
   return {peak,early:early/energy,clip:x};
  };
  const samples=await Promise.all(synthIds.map(measure));
  let similar=0,nearest;
  for(let a=0;a<samples.length;a++)for(let b=a+1;b<samples.length;b++){
   const x=samples[a].clip,y=samples[b].clip;
   let xy=0,xx=0,yy=0;
   for(let i=0;i<x.length;i++){xy+=x[i]*y[i];xx+=x[i]*x[i];yy+=y[i]*y[i];}
   const similarity=Math.abs(xy/Math.sqrt(xx*yy));
   if(similarity>similar){similar=similarity;nearest=[synthIds[a],synthIds[b]];}
  }
  return {synthIds,similar,nearest,families:synthIds.map(id=>voices.instrumentFamily(id)),
    labels:synthIds.map(id=>[0,1,2].map(lang=>voices.instrumentName(id,lang))),
    valid:synthIds.every(voices.isInstrument),matched:Object.keys(defs.EXTRA_INSTRUMENT_PRESETS).length,
    clips:samples.map(({peak,early})=>({peak,early})),all:voices.INSTRUMENTS,actual:Object.keys(ACOUSTIC_INSTRUMENT_SAMPLES)};
 });
 assert.equal(data.synthIds.length,18);assert.equal(data.matched,18);assert.equal(new Set(data.families).size,6);
 assert(data.valid&&data.synthIds.every(id=>!data.actual.includes(id)));
 assert(data.labels.every(([ja,en,hi])=>ja.endsWith('（合成）')&&en.endsWith(' (synthesized)')&&hi.endsWith('（ごうせい）')));
 assert(data.clips.every(({peak,early})=>Number.isFinite(peak)&&peak>.018&&peak<.85&&Number.isFinite(early)));
 assert(data.similar<.995,'Signals are not interchangeable gain-only variants: '+JSON.stringify([data.nearest,data.similar]));
 assert(data.clips[data.synthIds.indexOf('kalimba')].early>data.clips[data.synthIds.indexOf('reverse-tape-pad')].early*3,'Pluck and swell have distinctly different envelopes');
 assert.equal(data.actual.length,20);assert.equal(data.all.length,80); // 79 playable instruments and one recorder.
 const panel=name=>p.locator('.ms-nav').getByRole('button',{name,exact:true});
 const open=async()=>{await ready();await entry.click();await p.locator('.music-studio').waitFor({state:'visible',timeout:90000});};
 await open();
 const selector=p.getByLabel('追加する楽器',{exact:true});
 const started=()=>p.evaluate(()=>window.__instrumentStarts.length);
 for(const id of data.synthIds){
  await selector.selectOption(id);
  const n=await started();
  await b('追加する音色を試聴').click();
  await p.waitForFunction(n=>window.__instrumentStarts.length>n,n);
 }
 await panel('曲の管理').click();await p.getByLabel('曲名',{exact:true}).fill('新しい楽器の確認');
 await p.getByLabel('曲の長さ（小節）',{exact:true}).selectOption('1');
 const additions=['felt-keys','kalimba','koto','acid-bass','shakuhachi','reverse-tape-pad'];
 for(const [i,id] of additions.entries()){
  await panel('トラック').click();await selector.selectOption(id);await b('＋ トラックを追加').click();
  await panel('エディター').click();await b('ド 1:'+String(i+1)).click();
  assert.equal(await b('ド 1:'+String(i+1)).getAttribute('aria-pressed'),'true');
 }
 if(process.env.INSTRUMENT_SHOTS)await p.locator('.music-creator-dialog').screenshot({path:join(output,'instrument-tracks-desktop.png')});
 await p.getByRole('button',{name:/曲を保存/}).click();
 await p.waitForFunction(async()=> (await (await import('/src/music-creator/library.ts')).loadProjects()).some(project=>project.name==='新しい楽器の確認'));
 const prepared=await started();await b('▶ 曲を再生').click();
 await p.waitForFunction(n=>window.__instrumentStarts.length>=n+6,prepared);
 await b('■ 停止').click();
 await p.reload(navigation);await open();await panel('曲の管理').click();
 await p.getByLabel('保存した曲',{exact:true}).selectOption({label:'新しい楽器の確認'});
 const saved=await p.evaluate(async()=> (await (await import('/src/music-creator/library.ts')).loadProjects()).find(x=>x.name==='新しい楽器の確認').tracks);
 for(const [i,id] of additions.entries()){
  assert(saved.some(t=>t.instrument===id&&t.notes.some(n=>n.step===i&&n.pitch===0)),'Both note and exact instrument ID persist: '+id);
  await panel('トラック').click();
  const label=data.labels[data.synthIds.indexOf(id)][0];
  await p.locator('.ms-track-label').getByText(new RegExp(label.replace('（合成）',''))).last().click();
  await panel('エディター').click();
  assert.equal(await b('ド 1:'+String(i+1)).getAttribute('aria-pressed'),'true');
 }
 await p.setViewportSize({width:390,height:844});await panel('トラック').tap();
 await selector.selectOption('ocarina');
 const n=await started();await b('追加する音色を試聴').tap();
 await p.waitForFunction(n=>window.__instrumentStarts.length>n,n);
 if(process.env.INSTRUMENT_SHOTS)await p.locator('.music-creator-dialog').screenshot({path:join(output,'instrument-picker-phone.png')});
 assert.deepEqual(errors,[]);
 console.log('PASS 18 different audible synthesized instruments in 6 families; 20 recordings retained; maximum aligned waveform similarity',data.similar.toFixed(4),data.nearest);
 console.log('PASS real in-studio 18 auditions, 6 tracks edited/played/saved/reopened, phone touch audition');
}finally{await browser?.close();await vite?.close();}
