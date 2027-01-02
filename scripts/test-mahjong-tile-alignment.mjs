import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {createServer} from 'vite';
import {chromium} from 'playwright';

const output = process.env.QA_OUTPUT;
if (output) await mkdir(output, {recursive:true});
const route = '/mahjong-tile-test';
const server = await createServer({cacheDir:'tmp/mahjong-tile-vite',appType:'custom',logLevel:'error',
  optimizeDeps:{noDiscovery:true,entries:[],include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{
  name:'mahjong-tile-test',enforce:'pre',
  configureServer(app){app.middlewares.use(route,async(_req,res)=>{
    res.setHeader('Content-Type','text/html');
    res.end(await app.transformIndexHtml(route,'<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root" style="height:100dvh"></div><script type="module" src="/scripts/fixtures/mahjong.tsx"></script>'));
  });},
  transform(source,id){
    if(!id.endsWith('/mahjong/MahjongGame.tsx'))return;
    const anchor='  const title = mode';
    assert(source.includes(anchor));
    return source.replace(anchor,'  Object.assign(window,{mahjongTileProbe:{setTable,setRogue,table,rogue}});\n'+anchor);
  },
}]});
let browser;
try {
  await server.listen();
  const base='http://127.0.0.1:'+server.httpServer.address().port+route;
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
  for (const [key,width,height,lang,touch] of [['desktop',1200,830,'ja',false],['portrait',390,844,'en',true],['portrait-ja',390,844,'ja',true],['landscape',844,390,'hi',true]]) {
    const context=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch});
    try {
      await context.route(/^https?:\/\/(?!127\.0\.0\.1(?::|\/))/,r=>r.abort());
      const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(18000);
      const hit=el=>touch?el.tap():el.click();
      await page.goto(base+'?lang='+lang,{waitUntil:'commit'});
      const modes=page.locator('.mj-mode-cards article');
      // Cold Vite dependency compilation may outlast the normal interaction timeout.
      await modes.first().waitFor({timeout:90000});
      await hit(modes.first().locator('button').first());
      const hand=page.locator('.mj-hand');
      await hand.waitFor();
      await page.evaluate(async()=>{
        const {createTable}=await import('/src/mini-games/mahjong/table.ts');
        const t=createTable();t.phase='discard';t.turn=0;t.interrupted=true;
        t.players[0].hand=[0,8,9,12,17,18,23,24,25,26,27,30,31,33].map((type,i)=>({type,id:'alignment-'+i}));
        t.drawn='alignment-13';mahjongTileProbe.setTable(t);
      });
      await hand.locator('button').nth(13).waitFor();
      const measure=async(selector,normalized)=>page.locator(selector).evaluateAll(async (frames,normalized)=>{
        await Promise.all(frames.map(e=>e.querySelector('img').decode()));
        return frames.map(e=>{
          const im=e.querySelector('img'),r=e.getBoundingClientRect(),q=im.getBoundingClientRect();
          const cv=document.createElement('canvas');cv.width=im.naturalWidth;cv.height=im.naturalHeight;
          const ctx=cv.getContext('2d',{willReadFrequently:true});ctx.drawImage(im,0,0);
          const {data}=ctx.getImageData(0,0,cv.width,cv.height);
          let l=cv.width,t=cv.height,ri=0,b=0;
          for(let y=0;y<cv.height;y++)for(let x=0;x<cv.width;x++)if(data[(y*cv.width+x)*4+3]>128){
            l=Math.min(l,x);t=Math.min(t,y);ri=Math.max(ri,x+1);b=Math.max(b,y+1);
          }
          const box=normalized?q:r, sx=box.width/cv.width,sy=box.height/cv.height;
          return {x:r.x,y:r.y,w:r.width,h:r.height,spriteWidth:box.width,spriteHeight:box.height,
            l:box.left+l*sx-r.left,t:box.top+t*sy-r.top,r:r.right-box.left-ri*sx,b:r.bottom-box.top-b*sy};
        });
      },normalized);
      const sel='.mj-hand .mj-tile-art';
      const baseline=await measure(sel,false),aligned=await measure(sel,true);
      assert.ok(Math.max(...baseline.map(x=>x.t))-Math.min(...baseline.map(x=>x.t))>1, 'The old letterbox is measurably uneven');
      assert.equal(aligned.length,14);
      for(const q of aligned)for(const side of ['l','t','r','b'])assert.ok(Math.abs(q[side])<.24,key+': face edge '+side+': '+JSON.stringify(q));
      const rows=new Map();
      for(const q of aligned){assert(q.w>20&&q.h>30);const y=q.y.toFixed(2);rows.set(y,[...(rows.get(y)||[]),q]);}
      assert.deepEqual([...rows.values()].map(x=>x.length),width<=560?[7,7]:[14]);
      for(const row of rows.values()){
        assert.ok(Math.max(...row.map(x=>x.w))-Math.min(...row.map(x=>x.w))<.08);
        assert.ok(Math.max(...row.map(x=>x.h))-Math.min(...row.map(x=>x.h))<.08);
      }
      assert(await hand.locator('button').evaluateAll(b=>b.every(e=>e.getBoundingClientRect().height>=44&&!!e.getAttribute('aria-label'))));
      if(output){
        await hand.scrollIntoViewIfNeeded();
        await hand.screenshot({path:join(output,'tiles-'+key+'.png')});
      }
      await hit(hand.locator('button').first());
      assert.equal(await hand.locator('button[aria-pressed="true"]').count(),1);
      await hit(page.locator('.mj-header>button').first());
      await hit(modes.nth(2).locator('button').first());
      // A tap resolves after the input event, not necessarily the React mode
      // commit. Wait for the actual rogue view before replacing its fixture.
      await page.locator('.mj-flower-row').waitFor();
      await page.evaluate(()=>{
        const r=mahjongTileProbe.rogue;
        mahjongTileProbe.setRogue({...r,flowers:Array.from({length:8},(_,i)=>({type:34+i,id:'flower-'+i})),
          hand:r.hand.map((t,i)=>i===0?{...t,foil:true}:t)});
      });
      // setRogue schedules a React render. evaluateAll itself is an immediate
      // snapshot, so it can observe the previous empty flower row on mobile.
      // Require the exact committed fixture, eight real DOM tiles and foil
      // before measuring their images. Missing flowers still time out/fail.
      await page.waitForFunction(()=>{
        const rogue=window.mahjongTileProbe?.rogue;
        return rogue?.flowers.length===8&&rogue.flowers.every((t,i)=>t.id===`flower-${i}`&&t.type===34+i)&&
          document.querySelectorAll('.mj-flower-row .mj-tile-art').length===8&&
          document.querySelectorAll('.mj-hand .mj-foil-star').length===1;
      });
      const flowers=await measure('.mj-flower-row .mj-tile-art',true);
      assert.equal(flowers.length,8);
      assert(flowers.every(q=>['l','t','r','b'].every(k=>Math.abs(q[k])<.24)));
      assert.equal(await page.locator('.mj-hand .mj-foil-star').count(),1);
      assert.deepEqual(errors,[]);
      console.log('PASS '+key+': same visible frame/baseline across suits, honors and flowers; touch target, foil and selection preserved.');
    } finally {await context.close();}
  }
} finally {await browser?.close();await server.close();}
