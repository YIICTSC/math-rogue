import {resumeLegacyFrontierFixture} from './frontier-legacy-save-fixture.mjs';
import assert from 'node:assert/strict';
import {mkdir,readFile} from 'node:fs/promises';
import {existsSync,createReadStream,statSync} from 'node:fs';
import {createServer} from 'node:http';
import {build} from 'esbuild';
import postcss from 'postcss';
import tailwindcss from 'tailwindcss';
import {chromium} from 'playwright';
const KEY='learning_rogue_school_trpg_adventure_v1';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd(),loader:'tsx',contents:`
import React from 'react';
import {createRoot} from 'react-dom/client';
import SchoolTrpgEntry from './src/mini-games/school-trpg/SchoolTrpgEntry';
import {GameMode} from './src/types';
window.mount=()=>createRoot(document.querySelector('main')).render(<SchoolTrpgEntry languageMode={new URLSearchParams(location.search).get("lang")||"ENGLISH"} onBack={()=>{}} problemMode={GameMode.ADDITION}/>);
`},bundle:true,write:false,loader:{'.css':'css','.svg':'dataurl','.png':'dataurl','.webp':'dataurl','.ogg':'dataurl','.mp3':'dataurl','.woff':'dataurl','.woff2':'dataurl','.ttf':'dataurl'},outfile:'out.js',define:{'import.meta.env':'{"BASE_URL":"/","MODE":"test","DEV":false,"PROD":true}',global:'globalThis'}});
const js=outputFiles.find(x=>x.path.endsWith('.js')).text,css=outputFiles.find(x=>x.path.endsWith('.css'))?.text??'';
const globalCSS=(await postcss([tailwindcss]).process(await readFile('src/styles.css','utf8'),{from:'src/styles.css'})).css;
// Serve the full real entry bundle without repeatedly transferring the large JS
// source as a Playwright protocol payload. Each browser context has independent
// localStorage; only static project assets and the two compiled files are served.
const origin='http://127.0.0.1';
const server=createServer((req,res)=>{
 const path=new URL(req.url,origin).pathname;
 const send=(type,body)=>{res.writeHead(200,{'Content-Type':type});res.end(body);};
 if(path==='/')return send('text/html; charset=utf-8','<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/test-journey.css"><main style="height:100dvh;position:relative;overflow:hidden"></main><script src="/test-journey.js"></script><script>window.mount()</script>');
 if(path==='/test-journey.js')return send('application/javascript; charset=utf-8',js);
 if(path==='/test-journey.css')return send('text/css; charset=utf-8',globalCSS+css);
 const types={webp:'image/webp',png:'image/png',jpg:'image/jpeg',ogg:'audio/ogg'};
 const type=types[path.split('.').at(-1)],file='public'+path;
 if(type&&existsSync(file)&&statSync(file).isFile()){
  res.writeHead(200,{'Content-Type':type,'Content-Length':statSync(file).size});
  createReadStream(file).pipe(res);return;
 }
 res.writeHead(404);res.end();
});
await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));
const url=origin+':'+server.address().port+'/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--mute-audio']});
const shots=process.env.SHOTS;if(shots)await mkdir(shots,{recursive:true});
try {

 for(const [width,height] of [[320,568],[390,844],[568,320],[844,390],[1200,850]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:width<1200});
  page.setDefaultTimeout(15000);
  await page.addInitScript(()=>{crypto.randomUUID=()=>'8feb957a-c6f6-4b4b-87f2-1c47b85a7942';});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
  const save=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key))?.slots[0],KEY);
  const btn=name=>page.getByRole('button',{name,exact:typeof name==='string'});
  const click=name=>btn(name).click();
  const shot=async name=>{if(shots)await page.screenshot({path:shots+'/'+name+'-'+width+'x'+height+'.jpg',type:'jpeg',quality:85});};
  const hit=async(tile,min=20)=>{
    await tile.evaluate(el=>{
      const grid=el.closest('.sa-atlas');
      if(grid&&grid.scrollWidth>grid.clientWidth){
        const b=el.getBoundingClientRect(),a=grid.getBoundingClientRect();
        grid.scrollLeft+=b.x-a.x+b.width/2-a.width/2;
        grid.scrollTop+=b.y-a.y+b.height/2-a.height/2;
      }
    });
    await tile.scrollIntoViewIfNeeded();
    const result=await tile.evaluate(el=>{
      const b=el.getBoundingClientRect(), at=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);
      const grid=el.closest('.sa-atlas'),box=grid?.getBoundingClientRect();
      return {x:b.x,y:b.y,w:b.width,h:b.height,hit:el.contains(at),actual:at?.outerHTML.slice(0,160),label:el.getAttribute('aria-label'),
        grid:box&&{x:box.x,y:box.y,w:box.width,h:box.height,scroll:[grid.scrollLeft,grid.scrollTop],extent:[grid.scrollWidth,grid.scrollHeight],overflow:getComputedStyle(grid).overflow,wrapperScroll:grid.parentElement.scrollLeft}};
    });
    assert(result.w>=min&&result.h>=min&&result.hit, width+'×'+height+' '+JSON.stringify(result));return result;
  };
  const tapTile=async(tile,min=20)=>{const result=await hit(tile,min);await tile.tap();assert.equal(await tile.getAttribute('aria-pressed'),'true');return result;};
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await click('New character');await page.locator('form.sa-create input').first().fill('Akira the Envoy');await click('Background');await click('Lantern Envoy');await page.locator('form.sa-create button[type=submit]').click();await resumeLegacyFrontierFixture(page);await btn('Map').waitFor();
  await click('Map');await shot('nearby-before');await hit(btn('Atlas'));await btn('Atlas').tap();
  let atlas=page.locator('.sa-atlas');await atlas.waitFor();assert.equal(await atlas.locator('.sa-map-tile').count(),25);
  await shot('atlas-before');
  const available=atlas.locator('.sa-map-tile:not(:disabled)');
  const first=await tapTile(available.first(),26),last=await tapTile(available.last(),26);await tapTile(atlas.locator('[data-here]'));
  await shot('atlas-five');
  if(width===320){
    // Installed fonts/large labels can add a whole line to the measured dock.
    // Keep all command centers tappable and all five rows >= 26 CSS px under
    // deliberately expanded text metrics rather than relying on local fonts.
    const textMetrics=await page.addStyleTag({content:'.sa-app .sa-travel-screen[data-world-map=atlas]>.sa-travel-actions .sa-atlas-visit{padding-block:14px;line-height:1.45}.sa-app .sa-travel-screen[data-world-map=atlas] .sa-atlas-visit strong{font-size:14px}'});
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
    for(const tile of await available.all())await tapTile(tile,26);
    await hit(page.locator('[data-map-city]'),26);
    await hit(page.locator('[data-atlas-tools]'),26);
    await shot('atlas-large-text');
    await textMetrics.evaluate(el=>el.remove());
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  }
  await hit(page.locator('[data-world-scale="5"]'));await page.locator('[data-world-scale="5"]').tap();
  const wide=atlas.locator('.sa-map-tile');await wide.last().waitFor();assert.equal(await wide.count(),225);
  await tapTile(wide.first());await tapTile(wide.last());await shot('atlas-wide');
  await hit(page.locator('[data-follow-pin]'));
  await tapTile(atlas.locator('[data-here]'));
  await hit(page.locator('[data-world-scale="15"]'));await page.locator('[data-world-scale="15"]').tap();assert.equal(await atlas.locator('.sa-map-tile').count(),25);
  await hit(btn('Nearby towns'));await btn('Nearby towns').tap();assert.equal(await page.locator('.sa-nearby .sa-town-piece').count(),5);
  await hit(btn('Atlas'));await btn('Atlas').tap();assert.equal(await atlas.locator('.sa-map-tile').count(),25);
  // Physical adjacent selection and actual arrival; continue through any mandatory
  // intermediate trail, then return to the original location via the map.
  const start=(await save()).location;
  await tapTile(available.last());const travel=page.locator('.sa-atlas-place button.sa-primary');await hit(travel);await travel.tap();
  const trail=page.locator('[data-trail]'),city=page.locator('[data-city-field]');
  await trail.or(city).first().waitFor();
  if(await trail.isVisible())await page.locator('[data-leave-trail]').click();
  await city.waitFor();assert.notDeepEqual((await save()).location,start);
  await click('Map');if(await btn('Atlas').isVisible())await click('Atlas');
  const old=page.locator('.sa-map-tile:not(:disabled)').filter({hasText:start.x+', '+start.y});
  assert.equal(await old.count(),1);await tapTile(old);await hit(travel);await travel.tap();await trail.or(city).first().waitFor();
  if(await trail.isVisible())await page.locator('[data-leave-trail]').click();await city.waitFor();assert.deepEqual((await save()).location,start);
  assert.deepEqual(errors,[]);console.log(width+'×'+height+' Atlas complete '+JSON.stringify({first:first.h,last:last.h}));
  await page.close();
 }
}finally{await browser.close();await new Promise(r=>server.close(r));}
