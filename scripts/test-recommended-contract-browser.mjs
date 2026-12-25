import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createServer} from 'vite';
import {chromium,webkit} from 'playwright';
const file='.recommended-contract-'+process.pid+'.tsx';
let server,browser;
try {
 await fs.writeFile(file,`import React from 'react';import {createRoot} from 'react-dom/client';import CardClub from './src/mini-games/card-club/CardClub';import {audioService} from './src/services/audioService';audioService.playBGM=async()=>{};audioService.playCardClubVoice=async()=>false;audioService.playCardClubScoreVoice=async()=>false;createRoot(document.getElementById('root')!).render(<CardClub languageMode="ENGLISH" onBack={()=>{}}/>);`);
 server=await createServer({optimizeDeps:{noDiscovery:true,include:['react','react-dom/client','react/jsx-runtime','peerjs']},server:{host:'127.0.0.1',port:0,hmr:false},plugins:[{name:'recommended-contract-browser',enforce:'pre',transform(code,id){if(id.endsWith('/card-club/CardClub.tsx'))return code.replace('  return <main','  (window as any).__contractView=()=>room.current?.last?.view;\n  return <main');},configureServer(s){s.middlewares.use('/__contract',async(req,res)=>{res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/__contract',`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/${file}"></script>`));});}}],logLevel:'error'});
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
   let declared=false,played=false,interactions=0,lastLabel='';
   while(!played&&interactions<18){
     await page.waitForFunction(()=>{const v=window.__contractView?.();return v&&(v.phase==='round'||v.phase==='result'||v.turn===v.self&&v.actions.length>0);},{},{timeout:65000});
     const v=await page.evaluate(()=>window.__contractView());
     assert.notEqual(v.phase,'result',id+' ended before a human played a card');
     if(v.phase==='round'){
       await page.getByRole('button',{name:'Next deal',exact:true}).click();
       await page.waitForFunction(old=>window.__contractView()?.revision>old,v.revision);interactions++;continue;
     }
     const choices=v.actions,get=type=>choices.find(a=>a.type===type);
     let a;
     if(v.phase==='bid'){
       a=!declared?(get('bid')??get('accept')??get('challenge')??get('pass')):(get('pass')??get('bid')??get('accept'));
       if(a?.type==='bid'||a?.type==='accept'||a?.type==='challenge')declared=true;
     }else {
       a=get('play')??get('meld')??get('draw')??get('trump')??get('continue')??get('discard')??get('bid')??choices[0];
     }
     assert(a,id+' no interaction');
     const info=v.extra.recommendedView.actionLabels.find(x=>x.key===JSON.stringify(a));
     assert(info,id+' missing action copy');
     if(a.cards?.length===1){
       const playerCard=page.locator('.cc-hand [data-card="'+a.cards[0]+'"]:not([disabled]),[data-recommended-table] [data-card="'+a.cards[0]+'"]:not([disabled])').first();
       if(await playerCard.count()&&await playerCard.isVisible())await playerCard.click();
     }
     const target=page.locator('.cc-actions').getByRole('button',{name:info.label[1],exact:true}).first();
     for(let i=0;i<6&&!await target.count();i++){const next=page.getByRole('button',{name:'Next actions',exact:true});if(!await next.count()||await next.isDisabled())break;await next.click();}
     await target.waitFor();await target.click();
     await page.waitForFunction(old=>window.__contractView()?.revision>old,v.revision);
     interactions++;played=a.type==='play';lastLabel=info.label[1];
   }
   assert(played,id+' failed to reach actual human trick play');
   assert.deepEqual(errors,[],id+' page errors');
   console.log('PASS normal menu / CPU table / real contract and human trick '+id+' '+lastLabel+' / '+interactions+' interactions');
   await page.close();
 }
} finally {if(browser)await browser.close();if(server)await server.close();await fs.rm(file,{force:true});}
