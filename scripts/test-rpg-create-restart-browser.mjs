import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const root=resolve(process.env.RPG_RESTART_REPO||process.cwd());
const out=process.env.RPG_RESTART_PROOF||await mkdtemp(join(tmpdir(),'rpg-create-restart-'));
await mkdir(out,{recursive:true});
const app=`import React from 'react';
import {createRoot} from 'react-dom/client';
import RpgTitle from '/src/rpg/RpgTitle.tsx';
import '/src/rpg/rpg.css';
window.qa={calls:[]};
createRoot(document.getElementById('root')).render(<RpgTitle languageMode="JAPANESE" onClose={()=>{}} onNew={async mode=>{
 const s=await import('/src/rpg/worldSave.ts');
 window.qa.calls.push([mode,await s.readWorldSave('creative')]);
}} onContinue={s=>window.qa.calls.push(['resume',s.savedAt])} />);`;
const server=await createServer({root,configFile:false,appType:'custom',logLevel:'error',cacheDir:join(out,'vite'),
 optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react']},
 server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'rpg-restart-fixture',configureServer(s){
  s.middlewares.use('/__rpg_restart_app',async(req,res)=>{res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml(req.url,'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/__rpg_restart_entry.tsx"></script>'));});
 },resolveId(id){if(id==='/__rpg_restart_entry.tsx')return id;},load(id){if(id==='/__rpg_restart_entry.tsx')return {code:app};}}]});
let browser;
try{
 await server.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
 for(const [device,width,height] of [['desktop',1440,880],['portrait',390,844],['landscape',844,390]]){
  const context=await browser.newContext({viewport:{width,height},hasTouch:device!=='desktop',locale:'ja-JP'});
  try{
   await context.route(/^https:\/\//,r=>r.abort());
   const page=await context.newPage();
   const url='http://127.0.0.1:'+server.httpServer.address().port+'/__rpg_restart_app';
   const hit=l=>device==='desktop'?l.click():l.tap();
   const b=label=>page.getByRole('button',{name:label,exact:true});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   const worlds=()=>page.evaluate(async()=>{const s=await import('/src/rpg/worldSave.ts');const [c,r]=await Promise.all([s.readWorldSave('creative'),s.readWorldSave('latest')]);return {creative:c?.savedAt??null,regular:r?.savedAt??null,projects:localStorage.getItem('rpg-create-mode-projects-v2')};});
   await page.goto(url);
   await hit(b('クリエイトモード'));
   await hit(b('はじめから'));
   assert.equal(await page.locator('dialog.rpg-local-save-dialog').count(),0);
   await page.waitForFunction(()=>window.qa.calls.some(([mode,save])=>mode==='creative'&&save===null));
   await page.evaluate(async()=>{
    const e=await import('/src/rpg/engine.ts'),c=await import('/src/rpg/creative.ts'),s=await import('/src/rpg/worldSave.ts');
    for(const [creative,savedAt,seed,name] of [[false,20,41,'冒険の記録'],[true,22,42,'緑の工房']]){
     const world=e.createWorld(seed,undefined,0);e.addPlayer(world,'local',name);
     if(creative)c.openCreativeWorld(world,world.players.local);
     await s.writeWorldSave({version:1,savedAt,selfId:'local',world,player:{id:'WARRIOR',deck:[],relics:[],currentHp:75,maxHp:75}});
    }
    localStorage.setItem('rpg-create-mode-projects-v2',JSON.stringify({version:2,projects:[]}));
   });
   await page.reload();await hit(b('クリエイトモード'));
   await b('再開').waitFor();
   const menu=page.locator('.game-launch-menu');
   const normal=await menu.locator(':scope > button').evaluateAll(els=>els.slice(0,-1).map(el=>{const r=el.getBoundingClientRect();return {bottom:r.bottom,w:r.width,h:r.height};}));
   assert.ok(normal.every(x=>Math.abs(x.w-normal[0].w)<1&&Math.abs(x.h-normal[0].h)<1&&x.h>=44),JSON.stringify(normal));
   const betaBox=await b('ゲームをつくる（β）').boundingBox();
   assert.ok(betaBox&&betaBox.y>=Math.max(...normal.map(x=>x.bottom)));
   await page.screenshot({path:join(out,device+'-menu.png')});
   await hit(b('再開'));await page.waitForFunction(()=>window.qa.calls.some(([mode,savedAt])=>mode==='resume'&&savedAt===22));
   await hit(b('はじめから'));
   const yesName='削除してはじめる';
   const dialog=page.getByRole('dialog',{name:'はじめから遊びますか？'});
   await dialog.waitFor();
   await page.screenshot({path:join(out,device+'-confirmation.png')});
   await hit(dialog.getByRole('button',{name:'キャンセル',exact:true}));
   await dialog.waitFor({state:'hidden'});
   const initial={creative:22,regular:20,projects:JSON.stringify({version:2,projects:[]})};
   assert.deepEqual(await worlds(),initial);
   assert.deepEqual(await page.evaluate(()=>window.qa.calls),[['resume',22]]);
   await hit(b('はじめから'));await dialog.waitFor();
   // A concurrently updated save must fail the atomic compare-and-delete.
   await page.evaluate(async()=>{const s=await import('/src/rpg/worldSave.ts');const updated=await s.readWorldSave('creative');updated.savedAt=23;await s.writeWorldSave(updated);});
   await hit(dialog.getByRole('button',{name:yesName,exact:true}));await dialog.getByRole('alert').waitFor();
   assert.deepEqual(await worlds(),{...initial,creative:23});
   assert.deepEqual(await page.evaluate(()=>window.qa.calls),[['resume',22]]);
   await page.reload();await hit(b('クリエイトモード'));await b('再開').waitFor();
   await hit(b('はじめから'));await dialog.waitFor();await hit(dialog.getByRole('button',{name:yesName,exact:true}));
   await page.waitForFunction(()=>window.qa.calls.some(([mode,save])=>mode==='creative'&&save===null));
   assert.deepEqual(await worlds(),{...initial,creative:null});
   assert.deepEqual(errors,[]);
   console.log('PASS',device,'menu geometry, no save, resume, cancel, concurrent save protects, confirmation starts only after deletion');
  } finally {await context.close();}
 }
} finally {await browser?.close();await server.close();}
