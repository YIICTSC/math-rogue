import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createServer } from 'vite';
import { chromium } from 'playwright';

process.env.VITE_WEB_PERFORMANCE_MODE = 'true';
const fixture = `.frostline-fixture-${process.pid}.tsx`;
const proofDir = process.env.QA_OUTPUT;
let server, browser, cache;
try {
  if (proofDir) await fs.mkdir(proofDir, { recursive: true });
  cache = await fs.mkdtemp(path.join(os.tmpdir(), 'frostline-vite-'));
  await fs.writeFile(fixture, `
    import React,{useState,useEffect} from 'react';
    import {createRoot} from 'react-dom/client';
    import {InstancedMesh} from 'three';
    import HobbyGamesPanel from './src/mini-games/gakuro-craft/HobbyGamesPanel';
    import {gameCommand,tickGames} from './src/mini-games/gakuro-craft/homeGames';
    import {GAME_BGM} from './src/mini-games/gakuro-craft/gameBgm';
    import {audioService} from './src/services/audioService';
    import './src/mini-games/gakuro-craft/craft.css';
    const probe={treeMatrices:0,tilted:0,trailMatrices:0,commands:[]};
    const original=InstancedMesh.prototype.setMatrixAt;
    InstancedMesh.prototype.setMatrixAt=function(index,matrix){
      if (this.material.alphaTest===0.42) {
        probe.treeMatrices++;
        const m=matrix.elements;
        if (Math.abs(m[4])>1e-6||Math.abs(m[6])>1e-6||m[5]<0.001) probe.tilted++;
      } else if (this.count<=88 && this.material.transparent) probe.trailMatrices++;
      return original.call(this,index,matrix);
    };
    const home={tile:9,level:1,furniture:[{slot:2,item:'snowboard'}]}, w={preview:true,tiles:[],homeViews:{9:home},players:{},games:{},time:10,paused:false};
    w.tiles[9]={homeOwner:'p0'};w.players.p0={id:'p0',name:'Player',indoors:true,homeTile:9,progress:{home}};
    function App(){
      const [,update]=useState(0);
      const step=(n=1)=>{for(let i=0;i<n;i++){w.time+=0.025;tickGames(w,0.025);}update(v=>v+1)};
      useEffect(()=>{const id=setInterval(()=>step(),25);return()=>clearInterval(id)},[]);
      window.probe=probe;window.w=w;window.tracks=GAME_BGM;window.audio=audioService;window.step=step;
      return <><button onClick={()=>void audioService.playBGM('map')}>Background</button><HobbyGamesPanel world={w} me={w.players.p0} home={home} t={s=>s} send={cmd=>{probe.commands.push(cmd);gameCommand(w,w.players.p0,cmd);update(v=>v+1);}}/></>;
    }
    createRoot(document.getElementById('root')).render(<App/>);
  `);
  server = await createServer({
    configFile:false, cacheDir:cache, esbuild:{jsx:'automatic'},
    optimizeDeps:{noDiscovery:true,entries:[],include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','three','lucide-react']},
    server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
    plugins:[{name:'frostline-browser',configureServer(s){s.middlewares.use('/__frostline',async(req,res)=>{
      res.setHeader('Content-Type','text/html');
      res.end(await s.transformIndexHtml(req.url,`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/${fixture}"></script>`));
    });}}],logLevel:'error'
  });
  await server.listen();
  browser = await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
  for (const [label,width,height,touch] of [['desktop',960,640,false],['mobile-landscape',844,390,true],['mobile-portrait',390,844,true]]) {
    const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,deviceScaleFactor:1});
    page.setDefaultTimeout(90000);
    const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.log('PAGE ERROR',e.message,e.stack,JSON.stringify(e))});page.on('console',m=>console.log('CONSOLE',m.type(),m.text().slice(0,300)));page.on('response',r=>{if(r.status()>=400)console.log('HTTP',r.status(),r.url().slice(0,400));});
    await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/__frostline',{waitUntil:'commit'});
    await page.getByRole('button',{name:'Background',exact:true}).waitFor();
    const mode=label==='mobile-landscape'?'OLD':'NEW';
    await page.evaluate(mode=>window.audio.setBgmMode(mode),mode);
    await page.getByRole('button',{name:'Background',exact:true}).click();
    await page.waitForFunction(()=>window.audio.currentHtmlAudio?.currentTime>0);
    await page.locator('.gc-party-lobby button').first().click();
    await page.getByText('FROSTLINE',{exact:true}).waitFor();
    await page.locator('.snow-actions button').first().click();
    await page.locator('.snow-dash').waitFor();
    await page.waitForFunction(()=>window.audio.getCurrentBgmType()==='paper_plane_vacation'&&window.audio.currentHtmlAudio?.currentTime>0);
    const music=await page.evaluate(()=>({src:window.audio.currentHtmlAudio.src,loop:window.audio.currentHtmlAudio.loop,muted:window.audio.currentHtmlAudio.muted}));
    assert.match(music.src,mode==='NEW'?/\/bgm-new\/paper_plane_vacation\./:/\/bgm\/paper_plane_vacation\./);assert.equal(music.loop,true);assert.equal(music.muted,false);
    if (touch) {await page.locator('.snow-left').tap();await page.locator('.snow-jump').tap();}
    else {await page.keyboard.down('ArrowLeft');await page.waitForTimeout(200);await page.keyboard.up('ArrowLeft');await page.keyboard.press('Space');}
    await page.waitForFunction(()=>window.probe.commands.some(c=>c.type==='game_snow'&&c.steer<0)&&window.probe.commands.some(c=>c.action==='jump'));
    await page.waitForFunction(()=>window.probe.trailMatrices>0);
    const start=await page.evaluate(()=>window.probe.treeMatrices);
    // Advance only via actual host ticks, not a fabricated scene position.
    await page.evaluate(()=>window.step(420));
    await page.waitForFunction(n=>window.probe.treeMatrices>n,start);
    await page.waitForTimeout(500);
    const result=await page.evaluate(()=>({trees:window.probe.treeMatrices,tilted:window.probe.tilted,trail:window.probe.trailMatrices,distance:window.w.games['9:2'].snow.d}));
    console.log(label,mode,result,music.src);
    assert(result.distance>96,'crossed the next terrain chunk');
    if (proofDir) await page.screenshot({path:path.join(proofDir,label+'.jpg'),type:'jpeg',quality:92});
    assert.equal(result.tilted,0,'all streamed pine matrices have positive world-Y up');
    if(touch) await page.locator('.snow-dash button').tap();else await page.keyboard.press('KeyP');
    await page.getByText('PAUSE',{exact:true}).waitFor();
    await page.locator('.snow-actions button').first().click();
    await page.locator('.snow-dash').waitFor();
    await page.locator('.snow-dash button').click();
    await page.locator('.snow-actions button').last().click();
    await page.waitForFunction(()=>window.audio.getCurrentBgmType()==='map'&&window.audio.currentHtmlAudio?.currentTime>0);
    assert.deepEqual(errors,[]);
    await page.close();
  }
} finally {
  await browser?.close();await server?.close();await fs.rm(fixture,{force:true});if(cache)await fs.rm(cache,{recursive:true,force:true});
}
