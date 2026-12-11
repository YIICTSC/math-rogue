import assert from 'node:assert/strict';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { join, basename } from 'node:path';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const fixture=await mkdtemp(join(process.cwd(),'pixel-rpg-job-art-qa-'));
let server,browser;
try {
  await writeFile(join(fixture,'index.html'),'<html><body><div id="root"></div><script type="module" src="./fixture.tsx"></script></body></html>');
  await writeFile(join(fixture,'fixture.tsx'),`
    import React from 'react';
    import {createRoot} from 'react-dom/client';
    import {JOB_LIST} from '/src/mini-games/pixel-rpg/catalog';
    import {TechniqueArtwork} from '/src/mini-games/pixel-rpg/CardArtwork';
    createRoot(document.getElementById('root')!).render(<main>{JOB_LIST.flatMap(job=>[job.signature,job.mastery]).map(technique=>
      <section key={technique.id} data-technique={technique.id}><TechniqueArtwork technique={technique}/></section>)}</main>);
  `);
  server=await createServer({logLevel:'error',server:{port:0,host:'127.0.0.1',hmr:false,watch:null},optimizeDeps:{entries:[join(fixture,'index.html')]}});
  await server.listen();
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||chromium.executablePath(),args:['--no-sandbox']});
  const page=await browser.newPage();
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/'+basename(fixture)+'/index.html');
  await page.waitForFunction(()=>document.querySelectorAll('[data-technique] img').length===52&&Array.from(document.querySelectorAll('[data-technique] img')).every(img=>img.complete&&img.naturalWidth===1024&&img.naturalHeight===559),null,{timeout:90000});
  const paths=await page.locator('[data-technique]').evaluateAll(nodes=>nodes.map(n=>({id:n.dataset.technique,path:new URL(n.querySelector('img').src).pathname})));
  assert.equal(paths.length,52);
  for(const {id,path} of paths)assert.ok(path.endsWith('/sprites/pixel-rpg/cards/pixel-rpg-'+id.replace(':','-')+'.webp'),id+' fell back to the wrong image: '+path);
  assert.equal(new Set(paths.map(x=>x.path)).size,52);
  assert.deepEqual(errors,[]);
  console.log('PASS: all 52 dedicated cards rendered and decoded by Chromium');
}finally{await browser?.close();await server?.close();await rm(fixture,{recursive:true,force:true});}
