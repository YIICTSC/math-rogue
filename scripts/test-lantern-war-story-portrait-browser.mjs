import assert from 'node:assert/strict';
import {mkdir,writeFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {createServer} from 'vite';
const before=process.env.PORTRAIT_BASELINE==='1',out=process.env.QA_OUTPUT||'tmp/story-portraits';
const fixture='.lantern-portrait-proof-'+process.pid+'.tsx';
let vite,browser;
try{
 await mkdir(out,{recursive:true});
 await writeFile(fixture,`import React from 'react';
import {createRoot} from 'react-dom/client';
import Game from './src/mini-games/lantern-war/LanternWar';
import {BattleArt,Portrait} from './src/mini-games/lantern-war/art';
import {StoryPortraitCast} from './src/mini-games/lantern-war/StoryPortraitCast';
import {LanternVacation} from './src/mini-games/lantern-war/vacationArt';
import {GameMode} from './src/types';
import './src/styles.css';
import './src/mini-games/lantern-war/lantern-war.css';
const params=new URLSearchParams(location.search), left=params.get('left'), right=params.get('right');
createRoot(document.getElementById('root')).render(params.has('plain')?<section className="lw-root"><Portrait id="nagi"/><BattleArt id="aster"/></section>:left&&right?<LanternVacation.Provider value={params.has('costume')}><section className="lw-root"><div className="lw-story"><header><h2>会話表示の検証</h2></header><StoryPortraitCast><figure className="is-speaking"><Portrait story id={left} facing="right"/></figure><figure className="is-speaking"><Portrait story id={right} facing="left"/></figure></StoryPortraitCast><div className="lw-story-script"><b>会話表示の検証</b><p>各素材の向きと大きさを比較。</p><div><button>次の言葉</button></div></div></div></section></LanternVacation.Provider>:<Game onBack={()=>{}} isUiPreview problemMode={GameMode.ADDITION} languageMode="JAPANESE"/>);`);
 vite=await createServer({configFile:false,logLevel:'error',cacheDir:'node_modules/.vite-portrait-proof',optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'portrait-proof',configureServer(server){server.middlewares.use('/__portraits',async(_req,res)=>{
   res.setHeader('Content-Type','text/html');res.end(await server.transformIndexHtml('/__portraits','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>html,body,#root{margin:0;width:100%;height:100%;overflow:hidden}</style><div id="root"></div><script type="module" src="/'+fixture+'"></script>'));
  });}}]});
 await vite.listen();
 browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/__portraits';
 const tag=before?'before':'after';
 const scenarios=[['aster','nagi',390,844],['lyra','mio',844,390],['aster','sena',568,320],['lyra','nagi',1200,760]];
 const asset=async(page,locator)=>{
  const uri=await locator.locator('image').getAttribute('href');
  assert(uri?.includes('sprites/lantern-war/'),uri);
  // Require decoded actual image, not a blank portrait container.
  assert(await page.evaluate(async uri=>{const img=new Image();img.src=uri;await img.decode();return img.naturalWidth>=1700&&img.naturalHeight>=700;},uri));
 };
 for(const [hero,id,width,height] of scenarios){
  const ctx=await browser.newContext({hasTouch:width<1000,viewport:{width,height}});
  const page=await ctx.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(40000);
  await page.goto(url);
  await page.evaluate(async({hero,id})=>{
   const {newCampaign,saveCampaign}=await import('/src/mini-games/lantern-war/engine.ts');
   const {FIELD_QUESTS}=await import('/src/mini-games/lantern-war/world.ts');
   const s=newCampaign(hero), quest=FIELD_QUESTS.find(q=>q.hero===id);
   if(!quest)throw Error('No real side story '+id);
   Object.assign(s,{phase:'story',storyKind:'side',fieldQuest:quest.id,chapter:quest.chapter??6,storyIndex:1});
   if(!saveCampaign(s))throw Error('Fixture save');
  },{hero,id});
  await page.reload();
  const resume=page.getByRole('button',{name:/旅の続きを開く/});
  await resume.click();
  const portraits=page.locator('.lw-story-cast figure>.lw-dialogue-portrait');
  await portraits.nth(1).waitFor();
  for(const q of await portraits.all())await asset(page,q);
  const cuts=await portraits.evaluateAll(els=>els.map(e=>{const b=e.getBoundingClientRect();return {y:b.y,x:b.x,width:b.width,headY:b.y+b.width*32/448,mask:getComputedStyle(e).maskImage}}));
  const script=await page.locator('.lw-story-script').boundingBox();
  assert(script&&script.y+script.height<=height+1);
  if(!before){
   assert.equal(await portraits.nth(1).getAttribute('data-story-portrait'),id);
   assert(cuts[1].y-cuts[0].y>=4&&cuts[1].y-cuts[0].y<=17,'compact characters stand a little lower, not a full tier down '+JSON.stringify(cuts));
   assert(Math.abs(cuts[0].width-cuts[1].width)<1,'identical horizontal visual scale');
   assert(cuts[1].headY+25<script.y,'head remains above dialogue');
   assert(cuts.every(c=>c.mask==='none'),'neither figure may fade independently');
   const edge=await page.locator('.lw-story-cast').evaluate(el=>{
    const s=getComputedStyle(el),b=el.getBoundingClientRect();
    return {mask:s.maskImage,start:b.top+parseFloat(s.getPropertyValue('--lw-story-cast-fade-from')),end:b.top+parseFloat(s.getPropertyValue('--lw-story-cast-fade-to'))};
   });
   assert.match(edge.mask,/gradient/);
   assert(cuts.every(c=>edge.start>c.headY+25),'shared fade must leave both heads opaque');
   assert(edge.end<=script.y+13&&edge.end-edge.start>=13&&edge.end-edge.start<=25,'shared subtle edge remains at or above the caption');
  }
  assert.deepEqual(errors,[]);
  await page.screenshot({path:join(out,tag+'-'+id+'-'+width+'x'+height+'.png'),animations:'disabled'});
  console.log('REAL '+tag+' '+id+' '+width+'×'+height+' '+JSON.stringify(cuts));
  await ctx.close();
 }
 for(const [left,right,source] of [['aster','magic-riku','vacation'],['aster','end-vesper','voyage'],['lyra','end-sable','voyage'],['aster','end-hikari','voyage'],['lyra','end-ren','voyage']]){
  const page=await browser.newPage({viewport:{width:844,height:390}}),params=new URLSearchParams({left,right});
  if(source==='vacation')params.set('costume','1');
  await page.goto(url+'?'+params);
  const art=page.locator('.lw-story-cast figure>.lw-dialogue-portrait').nth(1);
  await art.waitFor();
  await asset(page,art);
  if(!before){
   assert.equal(await art.getAttribute('data-story-source'),source);
   assert.equal(await art.evaluate(el=>getComputedStyle(el).maskImage),'none');
   assert.match(await page.locator('.lw-story-cast').evaluate(el=>getComputedStyle(el).maskImage),/gradient/);
   if(source==='vacation')assert.match(await art.locator('g').getAttribute('transform'),/scale\(1\.16\)/);
   else assert(Number(await art.locator('g>svg').getAttribute('width'))>336);
  }
  await page.screenshot({path:join(out,tag+'-'+source+'-'+right+'.png'),animations:'disabled'});
  await page.close();
 }
 const legacy=await browser.newPage({viewport:{width:844,height:390}});
 await legacy.goto(url+'?left=aster&right=lyra');
 await legacy.locator('.lw-story-cast figure>.lw-dialogue-portrait').nth(1).waitFor();
 if(!before){
  const cast=legacy.locator('.lw-story-cast');
  const initial=await cast.evaluate(el=>el.style.getPropertyValue('--lw-story-cast-fade-to'));
  assert(initial);
  await legacy.setViewportSize({width:390,height:844});
  await legacy.waitForFunction(value=>document.querySelector('.lw-story-cast')?.style.getPropertyValue('--lw-story-cast-fade-to')!==value,initial);
  await legacy.goto(url+'?plain=1');
  await legacy.locator('.lw-dialogue-portrait + .lw-atlas').waitFor();
  assert.equal(await legacy.locator('[data-shared-portrait-edge],[data-story-lower-edge]').count(),0);
  assert(await legacy.locator('.lw-dialogue-portrait,.lw-atlas').evaluateAll(nodes=>nodes.every(el=>getComputedStyle(el).maskImage==='none')));
 }
 await legacy.close();
}finally{await browser?.close();await vite?.close();await rm(fixture,{force:true});}
