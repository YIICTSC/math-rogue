import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const authored=process.env.RPG_QA_AUTHORED_RACE==='1';
const verify3d=process.env.RPG_QA_RACE_3D==='1';
const output=process.env.RPG_SKY_RACE_QA||await mkdtemp(join(tmpdir(),'rpg-creative-foundation-'));
await mkdir(output,{recursive:true});
const vite=await createServer({appType:'custom',logLevel:'error',cacheDir:join(output,'vite'),
 optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react']},
 server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'rpg-creative-foundation-fixture',configureServer(s){
  s.middlewares.use('/__rpg_entry_fixture',async(_req,res)=>{
   res.setHeader('Content-Type','text/html');
   res.end(await s.transformIndexHtml('/__rpg_entry_fixture','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/rpg-creative-studio-title.tsx"></script>'));
  });
 }}]});
let browser;
try{
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 for(const q of [{label:'pc',w:1440,h:880},{label:'portrait',w:390,h:844},{label:'landscape',w:844,h:390}]){
  const touch=q.label!=='pc',context=await browser.newContext({viewport:{width:q.w,height:q.h},hasTouch:touch,locale:'ja-JP'});
  let page;
  try{
   await context.route(/^https:\/\//,r=>r.fulfill({status:404,body:''}));
   page=await context.newPage();page.setDefaultTimeout(18000);const errors=[];page.on('pageerror',e=>{errors.push(e.message);if(verify3d)console.error(e.stack);});
   if(verify3d)page.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,600));});
   const hit=l=>touch?l.tap():l.click(),title=page.locator('[data-game-title=rpg]');
   await page.goto('http://127.0.0.1:'+vite.httpServer.address().port+'/__rpg_entry_fixture?public=1',{waitUntil:'domcontentloaded'});

   const b=(name,scope=page)=>scope.getByRole('button',{name,exact:true});
   await hit(b('クリエイトモード'));await hit(b('ゲームをつくる（β）'));
   if(authored){
     await hit(b('天空サンプルを編集する'));
     const editor=page.getByRole('region',{name:'一人用レースのコース編集'});
     await editor.getByLabel('X',{exact:true}).fill('47.5');
     await hit(b('座標で置く',editor));
     await hit(b('変更を保存'));
     await page.getByText('設定を保存しました。',{exact:true}).waitFor();
     await editor.scrollIntoViewIfNeeded();
     await page.screenshot({path:join(output,'course-editor-'+q.label+'.png')});
     await page.reload({waitUntil:'domcontentloaded'});
     await hit(b('クリエイトモード'));await hit(b('ゲームをつくる（β）'));
     await page.getByText('自分の天空アスレチック',{exact:true}).waitFor();
     await hit(b('試運転'));
   }else await hit(b('天空アスレチックを試す'));
   await page.getByText('スタートの準備',{exact:true}).waitFor();
   await hit(b('スタート'));
   const trial=page.getByRole('region',{name:'ローカル試運転'});
   await trial.waitFor();
   if(verify3d){
     const canvas=page.getByTestId('rpg-world-3d');
     await page.waitForFunction(()=>document.querySelector('[data-testid=rpg-world-3d]')?.dataset.raceMarkers==='4',null,{timeout:35000});
     assert.equal(await canvas.getAttribute('data-race-passed'),'0');
     assert.equal(await trial.getAttribute('data-trial-view'),'3d');
     await page.screenshot({path:join(output,'race-world-3d-'+q.label+'.png')});
   }
   await hit(b('2D',trial));
   const coordinates=()=>trial.evaluate(el=>({x:Number(el.dataset.playerX),y:Number(el.dataset.playerY),z:Number(el.dataset.playerZ)}));
   const start=await coordinates();
   assert.equal(start.x,authored?47.5:46.5);
   assert.equal(await trial.getByRole('button',{name:'置く',exact:true}).count(),0);
   if(touch){
     await hit(b('ジャンプ',trial));
     await page.waitForFunction(y=>Number(document.querySelector('.rpg-project-trial')?.dataset.playerY)>y,start.y);
     await page.screenshot({path:join(output,'sky-race-'+q.label+'.png')});
   }else{
     // Dispatch normal DOM events to the same keyboard handler a player uses.
     // No trial state writes, teleport or time override.
     const result=await page.evaluate(async routes=>{
       const root=document.querySelector('.rpg-project-trial');const log=[];
       const pos=()=>({x:Number(root.dataset.playerX),y:Number(root.dataset.playerY),z:Number(root.dataset.playerZ)});
       const pulse=(key,code)=>{
         for(const type of ['keydown','keyup']) document.body.dispatchEvent(new KeyboardEvent(type,{bubbles:true,cancelable:true,key,code}));
       };
       const done=()=>!!root.querySelector('[data-race-status=finished]');
       for(const [target,jumpAt] of routes){
         let jumped=false;
         for(let step=0;step<96&&pos().x<target&&!done();step++){
           if(!jumped&&pos().x>=jumpAt){pulse(' ','Space');jumped=true;}
           await new Promise(resolve=>setTimeout(resolve,53));
           pulse('d','KeyD');
           await new Promise(resolve=>requestAnimationFrame(resolve));
         }
         log.push(pos());
         if(pos().x<target&&!done())return {ok:false,target,log};
       }
       return {ok:done(),log};
     },[[51.3,48.48],[55,51.48],[60.3,56.48],[65,60.48],[70.3,66.48],[74,70.48]]);
     assert(result.ok,JSON.stringify(result));
     await page.getByText('ゴール！',{exact:true}).waitFor();
     assert.equal((await page.getByTestId('race-checkpoints').innerText()).replace(/\s/g,''),'2/2');
     await page.screenshot({path:join(output,'sky-race-finish-pc.png')});
     await hit(b('もう一度挑戦'));
     await page.waitForFunction(x=>Number(document.querySelector('.rpg-project-trial')?.dataset.playerX)===x,start.x);
     assert.equal((await page.getByTestId('race-checkpoints').innerText()).replace(/\s/g,''),'0/2');
   }
   await hit(b('制作へ戻る',trial));
   await b('天空アスレチックを試す').waitFor();
   assert.deepEqual(errors,[]);
   console.log('PASS',q.label,'Sky Athletics, real input, isolated restart');
  }catch(err){if(page){console.error((await page.locator('body').innerText()).slice(0,2200));await page.screenshot({path:join(output,'failure-'+q.label+'.png')});}throw err;}finally{await context.close();}
 }
}finally{await browser?.close();await vite.close();}
