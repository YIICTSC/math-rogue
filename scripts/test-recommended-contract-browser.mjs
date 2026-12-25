import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createServer} from 'vite';
import {chromium,webkit} from 'playwright';
const file='.recommended-contract-'+process.pid+'.tsx';
let server,browser;
try {
 await fs.writeFile(file,`import React from 'react';import {createRoot} from 'react-dom/client';import CardClub from './src/mini-games/card-club/CardClub';import {audioService} from './src/services/audioService';audioService.playBGM=async()=>{};audioService.playCardClubVoice=async()=>false;audioService.playCardClubScoreVoice=async()=>false;createRoot(document.getElementById('root')!).render(<CardClub languageMode="ENGLISH" onBack={()=>{}}/>);`);
 server=await createServer({optimizeDeps:{noDiscovery:true,include:['react','react-dom/client','react/jsx-runtime','peerjs']},server:{host:'127.0.0.1',port:0,hmr:false},plugins:[{name:'recommended-contract-browser',configureServer(s){s.middlewares.use('/__contract',async(req,res)=>{res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/__contract',`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/${file}"></script>`));});}}],logLevel:'error'});
 await server.listen();const addr=server.httpServer.address(),url='http://127.0.0.1:'+addr.port+'/__contract';
 browser=process.env.CONTRACT_BROWSER==='webkit'?await webkit.launch():await chromium.launch({args:['--no-sandbox']});
 for(const id of ['500','bridge','hombre','solow','skat2','ulti','coinche']){
   const page=await browser.newPage({viewport:{width:1280,height:900},reducedMotion:'reduce'}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.goto(url);
   await page.getByRole('button',{name:'Play with CPU',exact:true}).click();
   await page.getByRole('button',{name:'Choose a game with this character',exact:false}).click();
   const tile=page.locator('[data-game-id="'+id+'"]');await tile.waitFor();
   await tile.click();
   await page.getByRole('button',{name:'Play with CPU',exact:true}).click();
   await page.getByRole('button',{name:'Start this table',exact:true}).click();
   await page.locator('.cc-match').waitFor();
   const table=page.locator('[data-recommended-table]');
   await table.waitFor();assert.match(await table.innerText(),/Deal/);
   const action=page.locator('.cc-actions button:visible:not([disabled])').first();
   await action.waitFor({timeout:45000});
   for(const [width,height] of [[1280,900],[390,844],[844,390]]){
     await page.setViewportSize({width,height});await action.scrollIntoViewIfNeeded();
     const b=await action.boundingBox();assert(b&&b.width>0&&b.height>0&&b.x>=-1&&b.y>=-1&&b.x+b.width<=width+1&&b.y+b.height<=height+1,id+' clipped '+width+'x'+height);
     assert.equal(await table.count(),1);
   }
   const name=await action.innerText();assert(name.trim().length>0);
   await action.click();
   await page.waitForTimeout(350);
   assert.deepEqual(errors,[],id+' page errors');
   console.log('PASS normal menu / CPU table / actual rendered action '+id+' '+name);
   await page.close();
 }
} finally {if(browser)await browser.close();if(server)await server.close();await fs.rm(file,{force:true});}
