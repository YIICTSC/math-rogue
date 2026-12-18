// Real Chromium play/metadata proof. Set RECHRONICLE_REQUIRE_ALL_VOICES=1 in voice-inclusive release QA.
import { createServer } from 'vite';import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const s=await createServer({configFile:false,appType:'custom',server:{host:'127.0.0.1',port:0},logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['@capacitor/core','@capacitor-community/text-to-speech']},plugins:[{name:'rechronicle-voice-harness',configureServer(server){
    server.middlewares.use('/__rechronicle_voice',(_req,res)=>{
      res.setHeader('Content-Type','text/html; charset=utf-8');
      res.end(`<!doctype html><meta charset=utf-8><button id=ready>Audio</button><script type=module>
        import * as v from '/src/mini-games/re-chronicle/chronicleVoices.ts';
        import {audioService as s} from '/src/services/audioService.ts';window.v=v;window.s=s;
        document.querySelector('#ready').onclick=()=>s.init();</script>`);
    });
  }}]});
let b;
try{
 await s.listen(); const base=s.resolvedUrls.local[0], path='/__rechronicle_voice';
 b=await chromium.launch({headless:true,...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH?{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH}:{}),args:['--no-sandbox','--disable-dev-shm-usage','--autoplay-policy=no-user-gesture-required']});let page=await b.newPage();
 const errors=[];page.on('pageerror',e=>errors.push(e.message));const hits=[];page.on('request',r=>{if(r.url().includes('/sfx/rechronicle/'))hits.push(r.url())});
 await page.addInitScript(()=>{window.records=[];window.Audio=class extends window.Audio{constructor(path){super(path);if(String(path).includes('/sfx/rechronicle/'))window.records.push(this);}}});
 await page.goto(new URL(path,base).href,{timeout:120000});await page.waitForFunction(()=>Boolean(window.v&&window.s),null,{timeout:12000}).catch(e=>{throw Error(e.message+' '+errors.join('; '))});await page.click('#ready');
 const names=await page.evaluate(()=>[...v.chronicleVoiceFiles]);console.log('available',names.length);
 if (process.env.RECHRONICLE_REQUIRE_ALL_VOICES==='1')assert.equal(names.length,46);
 const results=await page.evaluate(async (names)=>{
 const sleep=ms=>new Promise(r=>setTimeout(r,ms)),wait=async(fn,ms)=>{const start=performance.now();while(!fn()&&performance.now()-start<ms)await sleep(40);return Boolean(fn());};
 Math.random=()=>0;
 const answer=[];
 for(const name of names){
    const [hero,key]=name.split('/');
    v.stopChronicleVoice();
    const prev=window.records.length;const joins={'join-akari-ronin':'akariJoinRonin','join-akari-akari':'akariJoinAkari','join-ren-ronin':'renJoinRonin','join-ren-ren':'renJoinRen'},spells=['dawnSigil','paperMoon','hushVeil'],finishers=['dawnCleave','meridianBloom','echoLance'];
    if(joins[key])v.playChronicleJoinVoice(joins[key]);else if(spells.includes(key))v.playChronicleVoice(hero,'spell',key);else if(finishers.includes(key))v.playChronicleVoice(hero,'finisher',key);else v.playChronicleVoice(hero,key);
    const active=()=>window.records[prev];
    if(!await wait(()=>active()?.readyState>=2&&active().currentTime>0,4000)){throw Error('no play '+name+' '+active()?.readyState+' '+active()?.error?.message);}
    const el=active();if(!el.src.includes('/sfx/rechronicle/'+name+'.ogg'))throw Error('speaker mixup');if(!Number.isFinite(el.duration)||el.duration<.1)throw Error('invalid duration');
    if(el.duration>(joins[key]?30:8))throw Error('cutoff: '+name+' '+el.duration);
    answer.push({name,duration:el.duration});
 }
 v.stopChronicleVoice();
 // A nonexistent or mismatched spell must not make a network request.
 v.playChronicleVoice('ronin','spell','meridianBloom');
 return answer;
 },names);
 assert.equal(errors.length,0,JSON.stringify(errors));assert.equal(new Set(hits).size,names.length);
 console.log(JSON.stringify(results));
}finally{await b?.close();await s.close();}
