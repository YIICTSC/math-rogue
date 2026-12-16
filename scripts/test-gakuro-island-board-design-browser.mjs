import assert from 'node:assert/strict';
import {writeFile,rm,mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createServer} from 'vite';
import {chromium} from 'playwright';
import {randomUUID} from 'node:crypto';

const route='/__island-board-art';
const file='.island-board-art-'+randomUUID()+'.tsx';
const out=process.env.QA_OUTPUT??await mkdtemp(join(tmpdir(),'island-board-art-'));
const id={mode:'real',seed:'ribbon-river',createdAt:12};
let vite,browser;
try{
 await writeFile(file,`import React from 'react';import {createRoot} from 'react-dom/client';import {IslandLearningBoard} from './src/mini-games/gakuro-island/IslandLearningBoard';import {serializeIslandDesign,islandDesignCanvasKey} from './src/mini-games/gakuro-island/islandDesignCanvasData'; const identity=${JSON.stringify(id)} as const;(window as any).writeArt=(pixels:string)=>localStorage.setItem(islandDesignCanvasKey(identity),serializeIslandDesign(pixels));document.body.style.margin='1rem';createRoot(document.getElementById('root')!).render(<IslandLearningBoard identity={identity} lang={location.search.includes('touch')?1:0}/>);`);
 vite=await createServer({configFile:false,esbuild:{jsx:'automatic'},publicDir:false,appType:'custom',server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:[{name:'board-art-fixture',configureServer(v){v.middlewares.use(route,async(q,r)=>{r.setHeader('Content-Type','text/html');r.end(await v.transformIndexHtml(route,`<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><div id="root"></div><script type="module" src="/${file}"></script>`))})}}]});
 await vite.listen();
 const url='http://127.0.0.1:'+vite.httpServer.address().port+route;
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
 for(const touch of [false,true]){
  const page=await browser.newPage(touch?{hasTouch:true,isMobile:true,viewport:{width:390,height:844}}:{viewport:{width:960,height:680}});
  const go=async(locator)=>touch?locator.tap():locator.click();
  await page.goto(url+(touch?'?touch':''));const panel=page.locator('[data-island-board-design]');
  await panel.waitFor();
  const post=panel.locator('[data-island-board-design-post]');
  await go(post);
  await panel.locator('[data-island-board-design-result=no-design]').waitFor();
  const size=touch?64:32;
  const pixels=Array.from({length:size*size},(_,i)=>((i%size+.5-size/2)**2+(Math.floor(i/size)+.5-size/2)**2)<(size*.36)**2?String((i%size)<size/2?1:4):'.').join('');
  await page.evaluate(p=>window.writeArt(p),pixels);
  await go(post);
  const artwork=panel.locator('canvas[data-island-board-design-size="'+size+'"]');
  await artwork.waitFor();
  const color=()=>artwork.evaluate((c,s)=>[...c.getContext('2d').getImageData(s/2,s/2,1,1).data],size);
  assert.equal((await color())[3],255);
  await page.evaluate(p=>window.writeArt(p),'.'.repeat(size*size));
  await page.reload();
  await artwork.waitFor();
  assert.equal((await color())[3],255,'Re-editing source does not change the framed snapshot');
  await page.screenshot({path:join(out,touch?'board-touch.png':'board-pc.png')});
  await go(panel.locator('[data-island-board-design-remove]'));
  assert.equal(await artwork.count(),0);
  await page.reload();
  await panel.waitFor();
  assert.equal(await artwork.count(),0);
  await page.close();
 }
 console.log('PASS actual Learning Board panel: PC 32, touch 64, visible canvas, saved-copy reload and removal',out);
}finally{await browser?.close();await vite?.close();await rm(file,{force:true});}
