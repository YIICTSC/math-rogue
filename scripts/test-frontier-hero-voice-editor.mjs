import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync,existsSync,readdirSync,mkdirSync} from 'node:fs';
import {resolve,extname,dirname,normalize} from 'node:path';
import {createServer} from 'node:http';
import {pathToFileURL} from 'node:url';
import {setTimeout as delay} from 'node:timers/promises';
const root=process.cwd();
const packageRoot=resolve(root,'package.json');const req=createRequire(packageRoot),{build}=await import(pathToFileURL(req.resolve('esbuild'))),{chromium}=req('playwright');
const model=resolve(root,'public');
assert(existsSync(resolve(model,'kotoba-chibi/worker.js')),'existing production ChibiTTS assets are required');
const entry=`
import React from 'react';
import {createRoot} from 'react-dom/client';
import SchoolTrpgEntry from './src/mini-games/school-trpg/SchoolTrpgEntry';
import {GameMode} from './src/types';
import {loadAdventures,saveAdventure} from './src/mini-games/school-trpg/adventure/save';
import {startAdventure,defaultCharacter} from './src/mini-games/school-trpg/adventure/state';
import {adventureTransition} from './src/mini-games/school-trpg/adventure/engine';
import {audioService} from './src/services/audioService';
import {heroVoiceFor,validFrontierHeroVoice,FrontierHeroVoiceSpeaker,unlockFrontierHeroVoice,colorFrontierVoice} from './src/mini-games/school-trpg/adventure/frontierHeroVoice';
window.voiceProof={messages:[],replies:[],started:[],errors:[]};
const NativeWorker=window.Worker;
window.Worker=class extends NativeWorker{
 constructor(url,opts){super(url,opts);this.chibi=String(url).includes('kotoba-chibi');if(this.chibi)this.addEventListener('message',e=>{const x=e.data;if(x.audio instanceof Float32Array){let peak=0,sum=0;for(let i=0;i<x.audio.length;i++){peak=Math.max(peak,Math.abs(x.audio[i]));sum+=x.audio[i]*x.audio[i]}window.voiceProof.replies.push({id:x.id,size:x.audio.length,sampleRate:x.sampleRate,peak,rms:Math.sqrt(sum/x.audio.length)})}});}
 postMessage(data,...args){if(this.chibi)window.voiceProof.messages.push({...data});return super.postMessage(data,...args);}
};
const start=AudioBufferSourceNode.prototype.start;AudioBufferSourceNode.prototype.start=function(...args){
 const b=this.buffer;if(b&&b.numberOfChannels===1){const x=b.getChannelData(0);let peak=0,rms=0;for(let i=0;i<x.length;i++){peak=Math.max(peak,Math.abs(x[i]));rms+=x[i]*x[i]}window.voiceProof.started.push({rate:this.playbackRate.value,sampleRate:b.sampleRate,size:x.length,peak,rms:Math.sqrt(rms/x.length)})}
 return start.apply(this,args);
};
window.getSaved=()=>loadAdventures();
window.setVoiceVolume=n=>audioService.setVoiceVolume(n);
window.modelProof=()=>{
 const c={...defaultCharacter(),name:'Voice Test',portrait:'m1'},a=startAdventure(c,'voice-proof',true);
 if(!a||a.character.voice!==undefined||heroVoiceFor(a.character).voice!=='yamato')throw Error('legacy defaults');
 const p={version:1,enabled:true,voice:'mio',pitch:1.2,tempo:.85,tone:.6,volume:.7};
 if(!validFrontierHeroVoice(p)||validFrontierHeroVoice({...p,pitch:99})||validFrontierHeroVoice({...p,tempo:NaN}))throw Error('schema');
 const b=adventureTransition(a,{type:'hero-voice',voice:p,revision:a.revision});
 if(!b||b===a||b.revision!==a.revision+1||JSON.stringify(b.character.voice)!==JSON.stringify(p))throw Error('presentation save');
 const expected={...a,revision:a.revision+1,character:{...a.character,voice:p}};
 if(JSON.stringify(b)!==JSON.stringify(expected))throw Error('voice edit alters other game state');
 if(adventureTransition(b,{type:'hero-voice',voice:p,revision:b.revision})!==b)throw Error('no-op must not tick');
 if(adventureTransition(b,{type:'hero-voice',voice:{...p,pitch:99},revision:b.revision})!==b)throw Error('invalid preferences');
 if(adventureTransition(b,{type:'hero-voice',voice:{...p,pitch:1},revision:b.revision-1})!==b)throw Error('stale revision');
 const raw=Float32Array.of(.4,.1,-.25,-.11,.5,-.5,.05);if(colorFrontierVoice(raw,24000,0,1)!==raw)throw Error('neutral PCM altered');
 if(colorFrontierVoice(raw,24000,1,.5).every((n,i)=>n===raw[i]))throw Error('tone/strength no effect');
 return {legacy:heroVoiceFor(a.character),new:b.character.voice,allStateExact:true};
};
createRoot(document.querySelector('#root')).render(<SchoolTrpgEntry onBack={()=>{}} problemMode={GameMode.ADDITION} languageMode={new URLSearchParams(location.search).get('lang')??'ENGLISH'}/>);
`;
const {outputFiles}=await build({stdin:{contents:entry,loader:'tsx',resolveDir:root},bundle:true,resolveExtensions:['.ts','.tsx','.js','.jsx','.json','.css'],write:false,outfile:resolve(root,'w94-app.js'),format:'iife',jsx:'automatic',define:{'import.meta.env':'{"BASE_URL":"/","MODE":"test"}'},loader:{'.woff':'dataurl','.ttf':'dataurl','.woff2':'dataurl','.png':'dataurl','.webp':'dataurl','.svg':'dataurl'},logLevel:'warning'});
const assets=new Map(outputFiles.map(f=>['/'+f.path.split('/').pop(),f.contents]));
const mimes={'.js':'text/javascript;charset=utf-8','.mjs':'text/javascript;charset=utf-8','.css':'text/css','.wasm':'application/wasm','.gguf':'application/octet-stream','.tsv':'text/plain','.webp':'image/webp','.png':'image/png','.ogg':'audio/ogg','.mp3':'audio/mpeg'};
const server=createServer((req,res)=>{
 const path=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
 if(path==='/'){res.setHeader('Content-Type','text/html');res.end('<!doctype html><meta charset=utf-8><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#182521;color:white}#root{width:100vw;height:100dvh}</style><link rel="stylesheet" href="/w94-app.css"><div id="root"></div><script src="/w94-app.js"></script>');return}
 const data=assets.get(path);
 if(data){res.setHeader('Content-Type',mimes[extname(path)]??'application/octet-stream');res.end(data);return}
 if(path.includes('..')){res.statusCode=400;res.end();return}
 const file=resolve(path.startsWith('/kotoba-chibi/')?model:root+'/public','.'+path);
 try{const body=readFileSync(file);res.setHeader('Content-Type',mimes[extname(path)]??'application/octet-stream');res.end(body)}catch{res.statusCode=404;res.end('Not found')}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const url='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
try {
 const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});page.setDefaultTimeout(25000);
 const pageErrors=[];page.on('pageerror',e=>{pageErrors.push(e.message);console.error('pageerror',e.message);});
 await page.goto(url+'/?lang=ENGLISH');console.log('entry loaded',await page.locator('body').innerText().catch(()=>''),pageErrors);await page.getByRole('button',{name:'New character',exact:true}).click();
 const modelCheck=await page.evaluate(()=>window.modelProof());assert(modelCheck.allStateExact);console.log('PASS legacy/default, strict schema, no-op/stale/malformed, no gameplay state change');
 await page.getByRole('textbox',{name:'Name',exact:true}).fill('Voice Aoi');await page.getByRole('button',{name:'Voice',exact:true}).click();
 const editor=page.getByRole('region',{name:'Hero voice editor',exact:true});await editor.waitFor();
 await editor.getByRole('button',{name:'Masculine · Yamato',exact:true}).click();
 const sliders=editor.locator('input[type=range]');assert.equal(await sliders.count(),4);
 async function shift(i,n){await sliders.nth(i).focus();for(let j=0;j<Math.abs(n);j++)await sliders.nth(i).press(n>0?'ArrowRight':'ArrowLeft')}
 await shift(0,3);await shift(1,-2);await shift(2,8);await shift(3,-3);
 const values=await sliders.evaluateAll(xs=>xs.map(x=>Number(x.value)));assert.deepEqual(values,[1.15,.9,.4,.85]);
 const bounds=await editor.evaluate(e=>({left:e.getBoundingClientRect().left,right:e.getBoundingClientRect().right,sw:e.scrollWidth,cw:e.clientWidth}));assert(bounds.left>=0&&bounds.right<=391&&bounds.sw<=bounds.cw+1,'portrait voice panel overflow');
 if(process.env.SHOTS){mkdirSync(process.env.SHOTS,{recursive:true});await page.screenshot({path:resolve(process.env.SHOTS,'creator-portrait.png'),fullPage:false});}
 await editor.getByRole('button',{name:'Preview',exact:true}).click();
 await editor.getByRole('status').filter({hasText:'Preview complete'}).waitFor({timeout:45000});
 const first=await page.evaluate(()=>window.voiceProof);assert(first.replies.length>=1,'real Chibi PCM reply');const message=first.messages.at(-1);assert.equal(message.voice,'yamato');assert(Math.abs(message.speed-.9/1.15)<.000001);const pcm=first.replies.at(-1),played=first.started.find(x=>x.sampleRate===pcm.sampleRate&&x.size===pcm.size&&Math.abs(x.rate-1.15)<.001);assert(played&&pcm.peak>.01&&played.peak>.005,'actual audible selected voice buffer');
 console.log('PASS real Chibi preview masculine',JSON.stringify({message,pcm,played}));
 await editor.getByRole('button',{name:'Feminine · Mio',exact:true}).click();await editor.getByRole('button',{name:'Preview',exact:true}).click();
 await editor.getByRole('status').filter({hasText:'Preview complete'}).waitFor({timeout:45000});
 const second=await page.evaluate(()=>window.voiceProof);assert.equal(second.messages.at(-1).voice,'mio');assert(second.replies.length>=2);assert.notDeepEqual(second.replies.at(-1),pcm);console.log('PASS feminine second actual PCM');
 await editor.getByRole('button',{name:'Preview',exact:true}).click();await editor.getByRole('button',{name:'Stop',exact:true}).click();await delay(200);assert.equal(await editor.getByRole('button',{name:'Preview',exact:true}).count(),1);
 await page.getByRole('button',{name:'Begin the adventure',exact:true}).click();await page.locator('[data-frontier-screen=play]').waitFor();
 const before=await page.evaluate(()=>window.getSaved()[0]);assert.deepEqual(before.character.voice,{version:1,enabled:true,voice:'mio',pitch:1.15,tempo:.9,tone:.4,volume:.85});
 await page.getByRole('button',{name:'Abilities and techniques',exact:true}).click();await page.getByRole('button',{name:'Voice',exact:true}).click();
 const dialog=page.getByRole('dialog');await dialog.getByRole('button',{name:'Masculine · Yamato',exact:true}).click();await dialog.getByRole('button',{name:'Save voice settings',exact:true}).click();
 await page.waitForFunction(()=>window.getSaved()[0]?.character.voice?.voice==='yamato');
 const after=await page.evaluate(()=>window.getSaved()[0]);assert.deepEqual(after,{...before,revision:before.revision+1,character:{...before.character,voice:{...before.character.voice,voice:'yamato'}}});
 if(process.env.SHOTS)await page.screenshot({path:resolve(process.env.SHOTS,'saved-editor-portrait.png')});
 await page.reload();await page.getByRole('button',{name:/Continue/}).click();await page.getByRole('button',{name:'Abilities and techniques',exact:true}).click();await page.getByRole('button',{name:'Voice',exact:true}).click();assert.equal(await page.getByRole('button',{name:'Masculine · Yamato',exact:true}).getAttribute('aria-pressed'),'true');
 assert.deepEqual(await page.evaluate(()=>window.getSaved()[0]),after);console.log('PASS actual Frontier title→Creator→new adventure→voice saved on existing hero→reload exact');
 // Global mute is honored; no model request or playback for an attempted preview.
 await page.evaluate(()=>window.setVoiceVolume(0));const proofBefore=await page.evaluate(()=>window.voiceProof.messages.length);await page.getByRole('button',{name:'Preview',exact:true}).click();await page.getByRole('status').filter({hasText:'Stopped'}).waitFor();assert.equal(await page.evaluate(()=>window.voiceProof.messages.length),proofBefore);await page.evaluate(()=>window.setVoiceVolume(1));console.log('PASS global voice mute suppresses request');
 assert.deepEqual(pageErrors,[]);await page.close();
 for(const [w,h,lang] of [[568,320,'ENGLISH'],[844,390,'JAPANESE'],[1200,850,'HIRAGANA']]){
  const p=await browser.newPage({viewport:{width:w,height:h},hasTouch:w<1000,isMobile:w<1000});await p.goto(url+'/?lang='+lang);
  await p.getByRole('button',{name:lang==='ENGLISH'?'New character':lang==='JAPANESE'?'新しい主人公':'あたらしい しゅじんこう',exact:true}).click();await p.getByRole('button',{name:lang==='ENGLISH'?'Voice':lang==='JAPANESE'?'声':'こえ',exact:true}).click();
  const el=p.locator('.sa-hero-voice');await el.waitFor();const geometry=await el.evaluate(e=>({left:e.getBoundingClientRect().left,right:e.getBoundingClientRect().right,cw:e.clientWidth,sw:e.scrollWidth,controls:[...e.querySelectorAll('button,input[type=range],select')].map(x=>({w:x.getBoundingClientRect().width,h:x.getBoundingClientRect().height}))}));
  assert(geometry.left>=-1&&geometry.right<=w+1&&geometry.sw<=geometry.cw+1,'viewport overflow');assert(geometry.controls.every(x=>x.w>25&&x.h>=26),'touch targets');if(process.env.SHOTS)await p.screenshot({path:resolve(process.env.SHOTS,'creator-'+w+'x'+h+'.png')});
  console.log('PASS voice UI',w,h,lang,JSON.stringify(geometry));await p.close();
 }
}finally{await browser.close();await new Promise(r=>server.close(r));}
