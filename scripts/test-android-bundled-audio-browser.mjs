import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { resolveAndroidFfmpeg } from './optimize-android-assets.mjs';
const temp=await mkdtemp(path.join(os.tmpdir(),'android-bundled-audio-'));
const ffmpeg=await resolveAndroidFfmpeg();
const mp3=path.join(temp,'fixture.mp3'),opus=path.join(temp,'fixture.ogg');
const ff=(args)=>{
  const r=spawnSync(ffmpeg,['-hide_banner','-loglevel','error','-y',...args],{encoding:'utf8'});
  assert.equal(r.status,0,r.stderr);
};
let browser;
const sourceRoot=process.env.ANDROID_SIZE_TEST_SOURCE_ROOT||process.cwd();
try{
  ff(['-f','lavfi','-i','sine=frequency=440:sample_rate=44100','-ac','2','-t','5','-c:a','libmp3lame','-b:a','192k',mp3]);
  ff(['-i',mp3,'-c:a','libopus','-b:a','96k',opus]);
  const m=await readFile(mp3),o=await readFile(opus);
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
  for(const mode of ['bundled','legacy','web']){
    const bundled=mode==='bundled',platform=mode==='web'?'web':'android';
    const server=await createServer({
      root:sourceRoot,configFile:false,publicDir:false,cacheDir:path.join(temp,'vite-'+mode),logLevel:'error',
      optimizeDeps:{noDiscovery:true,include:[]},
      define:{
        'import.meta.env.VITE_APP_PLATFORM':JSON.stringify(platform),
        'import.meta.env.VITE_ANDROID_BUNDLED_ASSETS':JSON.stringify(bundled?'true':'false'),
        'import.meta.env.VITE_WEB_PERFORMANCE_MODE':JSON.stringify(mode==='web'?'true':'false')
      },
      server:{host:'127.0.0.1',port:0,hmr:false,watch:null,fs:{allow:[sourceRoot,process.cwd()]}}
    });
    const context=await browser.newContext({serviceWorkers:'block'});
    try{
      await server.listen();const p=await context.newPage(),requests=[],errors=[];
      p.on('request',r=>requests.push(new URL(r.url()).pathname));
      p.on('pageerror',error=>errors.push(error.message));
      const origin='http://127.0.0.1:'+server.httpServer.address().port;
      await p.route('**/_android_size_fixture',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><button id="start">Start</button><script type="module">import{audioService as a}from "/src/services/audioService.ts"; window.audioFixture=a; document.querySelector("#start").onclick=async()=>{a.setBgmMode("NEW");a.setBgmVolume(.5);await a.unlockAudio();window.audioReady=true};</script>'}));
      await p.route('**/android-bundled-assets.json',r=>r.fulfill({contentType:'application/json',body:JSON.stringify({delivery:'install-time',omittedWebAudio:['bgm-new/size-fixture/pruned.mp3']})}));
      await p.route('**/bgm-new/size-fixture/*.mp3*',r=>r.fulfill({contentType:'audio/mpeg',body:m}));
      await p.route('**/web-audio/bgm-new/size-fixture/*.ogg*',r=>{
        const name=new URL(r.request().url()).pathname;
        return bundled&&name.endsWith('/pruned.ogg') ? r.fulfill({status:404}) : r.fulfill({contentType:'audio/ogg',body:o});
      });
      await p.goto(origin+'/_android_size_fixture',{waitUntil:'domcontentloaded'});
      await p.waitForFunction(()=>window.audioFixture);
      await p.locator('#start').click();
      await p.waitForFunction(()=>window.audioReady);
      async function play(name,expected){
        await p.evaluate(async name=>{const a=window.audioFixture;await a.playBGM('menu',true,{theme:'elementary',newModeAsset:'bgm-new/size-fixture/'+name+'.mp3'})},name);
        await p.waitForFunction(expected=>{
          const a=window.audioFixture,h=a.currentHtmlAudio;
          return h&&!h.paused&&h.readyState>=2&&h.duration>4&&h.currentTime>0&&new URL(h.currentSrc).pathname===expected;
        },expected,{timeout:30000});
      }
      await play('pruned',bundled?'/bgm-new/size-fixture/pruned.mp3':'/web-audio/bgm-new/size-fixture/pruned.ogg');
      await play('retained','/web-audio/bgm-new/size-fixture/retained.ogg');
      if(bundled){
        assert.equal(requests.filter(x=>x==='/android-bundled-assets.json').length,1);
        assert(!requests.includes('/web-audio/bgm-new/size-fixture/pruned.ogg'),'proved omitted alternate must not be fetched');
        assert(!requests.includes('/bgm-new/size-fixture/retained.mp3'),'retained alternate remains preferred');
      }else assert(!requests.includes('/android-bundled-assets.json'),'non-bundled and web clients retain their original behavior');
      assert.deepEqual(errors,[]);
      console.log('PASS real Chromium AudioService '+mode+': canonical and retained Opus playback, no missing-path requests, no JS errors.');
    }finally{await context.close();await server.close();}
  }
}finally{await browser?.close();await rm(temp,{recursive:true,force:true});}
