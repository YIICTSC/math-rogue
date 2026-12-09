import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const root=resolve(process.env.HOST_PROJECT_ROOT||process.cwd());
const out=process.env.HOST_PROJECT_PROOF||await mkdtemp(join(tmpdir(),'host-project-confirm-'));
await mkdir(out,{recursive:true});
const app=`import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import Confirm from '/src/rpg/createMode2/HostProjectConfirmation.tsx';
const lang=new URLSearchParams(location.search).get('lang')||'JAPANESE';
let writes=0;
function Fixture(){
 const [open,setOpen]=useState(false),[pending,setPending]=useState(false),[error,setError]=useState(''),[title,setTitle]=useState('星の工房');
 window.qa={count:()=>writes,fail:()=>{setError('接続を確認してください');setPending(false)},change:()=>setTitle('テストの森')};
 return <><button onClick={()=>{setOpen(true);setPending(false);setError('')}}>Open fixture</button>
  {open&&<Confirm open publication={{title,materials:'gather',seating:{minimum:2,maximum:8},actionPolicy:{actions:{blockPlace:true,blockBreak:false,itemGather:true}}}}
    languageMode={lang} pending={pending} error={error} onConfirm={()=>{writes++;setPending(true);setError('')}} onCancel={()=>setOpen(false)}/>}
 </>;
}
createRoot(document.getElementById('root')).render(<Fixture/>);`;
const vite=await createServer({root,configFile:false,appType:'custom',logLevel:'error',cacheDir:join(out,'vite'),
 optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime']},
 server:{host:'127.0.0.1',port:0,hmr:false,watch:null,fs:{allow:[resolve(root,'..'),'/tmp']}},plugins:[{name:'host-confirm-fixture',configureServer(s){
  s.middlewares.use('/__host_project',async(req,res)=>{res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml(req.url,'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><main id="root"></main><script type="module" src="/__host_project_fixture.tsx"></script>'));});
 },resolveId(id){if(id==='/__host_project_fixture.tsx')return id;},load(id){if(id==='/__host_project_fixture.tsx')return {code:app};}}]});
let browser;
try{
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
 for(const [device,width,height,lang,heading,btn] of [
  ['desktop',1440,880,'JAPANESE','作品をオンラインで開催','部屋を作る'],
  ['portrait',390,844,'HIRAGANA','さくひんを オンラインで ひらく','へやを つくる'],
  ['landscape',844,390,'ENGLISH','Host this project online','Create room'],
 ]){
  const context=await browser.newContext({viewport:{width,height},hasTouch:device!=='desktop',locale:'ja-JP'});
  try{
   const page=await context.newPage();
   const url='http://127.0.0.1:'+vite.httpServer.address().port+'/__host_project?lang='+lang;
   const hit=l=>device==='desktop'?l.click():l.tap();
   const errors=[];page.on('pageerror',ex=>errors.push(ex.message));
   await page.goto(url);const open=page.getByRole('button',{name:'Open fixture'});
   const modal=page.getByRole('dialog',{name:heading});const agreement=modal.getByRole('checkbox');
   const submit=modal.getByRole('button',{name:btn,exact:true});
   await hit(open);await modal.waitFor();
   assert.ok(await modal.getByText('星の工房').isVisible());assert.ok(await submit.isDisabled());
   assert.equal(await page.evaluate(()=>window.qa.count()),0);
   const box=await modal.boundingBox();assert.ok(box&&box.width<=width&&box.height<=height&&box.x>=0&&box.y>=0);
   assert.equal(await modal.locator('li[data-enabled=true]').count(),2);
   assert.equal(await modal.locator('li[data-enabled=false]').count(),1);
   await page.screenshot({path:join(out,device+'-host-confirmation.png')});
   await hit(agreement);assert.ok(await submit.isEnabled());
   await page.evaluate(()=>window.qa.change());await modal.getByText('テストの森').waitFor();await page.waitForFunction(()=>!document.querySelector('dialog input').checked);
   assert.ok(await submit.isDisabled());
   await page.keyboard.press('Escape');await modal.waitFor({state:'hidden'});
   assert.equal(await page.evaluate(()=>window.qa.count()),0);
   await hit(open);await hit(agreement);await hit(submit);
   await page.waitForFunction(()=>window.qa.count()===1);
   assert.equal(await modal.getByRole('button',{disabled:true}).count(),2);
   await page.keyboard.press('Escape');assert.ok(await modal.isVisible());
   await page.evaluate(()=>window.qa.fail());await modal.getByRole('alert').waitFor();assert.ok(await submit.isEnabled());
   assert.equal(await page.evaluate(()=>window.qa.count()),1);
   await hit(modal.getByRole('button',{name:lang==='ENGLISH'?'Cancel':'キャンセル',exact:true}));await modal.waitFor({state:'hidden'});
   assert.deepEqual(errors,[]);
   console.log('PASS',device,'bounded modal, consent, selection reset, Esc, callback, pending, failure and cancel');
  }finally{await context.close();}
 }
}finally{await browser?.close();await vite.close();}
