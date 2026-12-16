import assert from 'node:assert/strict';
import {mkdir,writeFile,rm} from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const entry = '.test-lantern-camp-'+process.pid+'.tsx';
const output = process.env.QA_OUTPUT || 'tmp/lantern-war-camp-layout';
let vite, browser;
try {
 await mkdir(output,{recursive:true});
 await writeFile(entry,`import React from 'react';
import {createRoot} from 'react-dom/client';
import Game from './src/mini-games/lantern-war/LanternWar';
import {GameMode} from './src/types';
import './src/styles.css';
createRoot(document.getElementById('root')).render(<Game onBack={()=>{}} isUiPreview problemMode={GameMode.ADDITION} languageMode={location.search.includes('en')?'ENGLISH':'JAPANESE'}/>);`);
 vite=await createServer({configFile:false, logLevel:'error', cacheDir:'node_modules/.vite-camp-layout', optimizeDeps:{
  noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime']
 },server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'camp-fixture',configureServer(server){
  server.middlewares.use('/__camp',async(_req,res)=>{
   res.setHeader('Content-Type','text/html');
   res.end(await server.transformIndexHtml('/__camp','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>html,body,#root{margin:0;width:100%;height:100%;overflow:hidden}</style><div id="root"></div><script type="module" src="/'+entry+'"></script>'));
  });
 }}]});
 await vite.listen();
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/__camp';
 for(const [width,height] of [[320,568],[390,844],[568,320],[844,390],[1280,800]]){
  const touch=width<1000, context=await browser.newContext({viewport:{width,height},hasTouch:touch});
  const page=await context.newPage(), errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(35000);
  try {
   await page.addInitScript(()=>{for(const tab of ['tactics','bonds','forge','journal'])localStorage.setItem('learning-rogue:lantern-war:guide:v1:'+tab,'seen');});
   await page.goto(url,{waitUntil:'domcontentloaded'});
   const hit=loc=>touch?loc.tap():loc.click();
   await hit(page.getByRole('button',{name:'新しい旅を始める',exact:true}));
   await hit(page.getByRole('button',{name:'選んだ主人公で始める',exact:true}));
   await hit(page.getByRole('button',{name:'焚き火のキャンプへ',exact:true}));
   const guide=page.getByRole('dialog',{name:/編成/});
   await guide.waitFor();
   const dismiss=guide.getByRole('button',{name:'あとで読む'});
   await dismiss.scrollIntoViewIfNeeded();
   const closeBox=await dismiss.boundingBox();
   assert(closeBox&&closeBox.y>=0&&closeBox.y+closeBox.height<=height+1,'Guide dismissal stays reachable at '+width+'×'+height);
   await hit(dismiss);
   assert.equal(await guide.count(),0);
   const panel=page.locator('.lw-camp-main'), main=page.locator('.lw-screen');
   const vp=async loc=>{
    const b=await loc.boundingBox();
    assert(b&&b.x>=-1&&b.y>=-1&&b.x+b.width<=width+1&&b.y+b.height<=height+1,JSON.stringify({width,height,b,selector:loc.toString()}));
   };
   const f=page.getByRole('button',{name:'この部隊をおすすめ編成に',exact:true});
   if(touch){
    const slots=await page.locator('.lw-formation>button').all();
    for(const el of [page.locator('.lw-compact-roster select'),f,...slots])await vp(el);
    assert(await panel.evaluate(el=>el.scrollTop===0));
    const characters=page.locator('.lw-compact-roster select');
    const names=await characters.locator('option').evaluateAll(os=>os.map(o=>o.value));
    assert(names.length>=2);
    await characters.selectOption(names.at(-1));
    assert.equal(await characters.inputValue(),names.at(-1));
    await characters.selectOption(names[0]);
    for(const b of await page.locator('.lw-camp .lw-tabs>button').all()){
     await vp(b);
     assert((await b.boundingBox()).height>=44);
    }
   }
   await hit(f);
   await page.screenshot({path:join(output,'formation-'+width+'x'+height+'.png')});
   for(const [label,tab] of [['作戦設定','tactics'],['支援会話','bonds'],['育成・鍛冶','forge'],['旅の記録','journal']]){
    await hit(page.getByRole('button',{name:label,exact:true}));
    assert.equal(await panel.getAttribute('data-camp-tab'),tab);
    if(touch){
     await vp(page.getByRole('button',{name:'世界地図へ戻る'}));
     await vp(page.getByRole('button',{name:'遊び方'}));
     assert(await main.evaluate(el=>el.scrollHeight<=el.clientHeight+1&&el.scrollWidth<=el.clientWidth+1));
     assert(await panel.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    }
    if(touch&&tab==='forge'){
     for(const name of [/合同訓練/,/武器強化/]) {
      const button=page.getByRole('button',{name});
      await button.scrollIntoViewIfNeeded();
      await vp(button);
     }
    }
    if(touch&&tab==='tactics'){
     await vp(page.getByRole('button',{name:'基本作戦',exact:true}));
     const skill=page.locator('.lw-rules select').first();
     await skill.selectOption('row');
     assert.equal(await skill.inputValue(),'row');
     await panel.evaluate(el=>el.scrollTop=el.scrollHeight);
     assert(await panel.evaluate(el=>el.scrollTop>0),'Long tactics are scrollable within the camp panel');
     assert.equal(await main.evaluate(el=>el.scrollTop),0);
     await vp(page.getByRole('button',{name:'世界地図へ戻る'}));
     const last=panel.locator('.lw-tactics-reference details summary').last();
     await last.scrollIntoViewIfNeeded();
     await vp(last);
     await hit(last);
     assert(await last.evaluate(x=>x.parentElement.open));
     assert.equal(await main.evaluate(el=>el.scrollTop),0);
     await panel.evaluate(el=>el.scrollTop=0);
    }
    if([390,844].includes(width))await page.screenshot({path:join(output,tab+'-'+width+'x'+height+'.png')});
   }
   await hit(page.getByRole('button',{name:'世界地図へ戻る'}));
   await page.getByRole('button',{name:'焚き火のキャンプへ',exact:true}).waitFor();
   assert.deepEqual(errors,[]);
   console.log('PASS',width+'x'+height,'title → camp; all five tabs; help, roster, formation, tactics and return');
  }finally{await context.close();}
 }
} finally{await browser?.close();await vite?.close();await rm(entry,{force:true});}
