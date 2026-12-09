import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'island-facility-menu-'));
await mkdir(output,{recursive:true});
const key='gakuro-island-save-v1',time=new Date(2026,11,5,11).valueOf();
const server=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
 optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
 server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'facility-menu-test',configureServer(s){
  s.middlewares.use('/island-test',async(_req,res)=>{res.setHeader('Content-Type','text/html');
   res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
  });
 }}]});
await server.listen();
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1']});
const configs=[
 {lang:'ja',width:1200,height:770,touch:false,math:'計算',unit:/1(?:けた|ケタ)のたし算/,start:/この条件で開始/,resume:/つづきから/},
 {lang:'en',width:390,height:844,touch:true,math:'Math',unit:/Math G1: Addition and Subtraction/,start:/Start with These Settings/,resume:/Continue/},
 {lang:'hi',width:844,height:390,touch:true,math:'けいさん',unit:/1(?:けた|ケタ)のたし算/,start:/この\s*じょうけんで\s*(?:はじめる|かいし)/,resume:/つづきから/},
 {lang:'en',width:568,height:320,touch:true,math:'Math',unit:/Math G1: Addition and Subtraction/,start:/Start with These Settings/,resume:/Continue/},
];
try{
 for(const q of configs){
  const page=await browser.newPage({viewport:{width:q.width,height:q.height},hasTouch:q.touch,locale:q.lang==='en'?'en-US':'ja-JP'});
  const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack);});page.setDefaultTimeout(35000);
  try{
   await page.clock.setFixedTime(time);
   await page.goto('http://127.0.0.1:'+server.httpServer.address().port+'/island-test?lang='+q.lang);
   const initial=await page.evaluate(async({key,time,low})=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts');
    const s=e.createIsland({seed:'ribbon-river',mode:'real',name:'こもれび島',playerName:'ひなた',avatar:'magic-minato'},time);
    const w=e.getIslandForState(s),market=w.entities.find(x=>x.id==='shop'||x.kind==='shop');
    if(!market)throw Error('No market in '+w.entities.map(x=>x.id));
    const tile=w.tiles.find(p=>e.canWalk(w,p)&&Math.abs(market.x-p.x)+Math.abs(market.z-p.z)===1&&e.interact({...s,position:p}).code==='shop');
    s.position={x:tile.x,z:tile.z};s.coins=100;s.inventory.wood=2;
    localStorage.setItem(key,e.writeIslandSave(s));localStorage.setItem('learning-rogue:gakuro-island:quality:v2',low?'low':'normal');
    return {position:s.position,coins:s.coins,energy:s.energy};
   },{key,time,low:q.touch});
   await page.reload();
   const act=loc=>q.touch?loc.tap():loc.click();
   await act(page.locator('[data-mini-game-id=GAKURO_ISLAND]'));
   const picker=page.locator('[data-island-problem-entry]');
   await act(picker.getByRole('button',{name:q.math,exact:true}));
   await act(picker.getByRole('button',{name:q.unit}).first());
   await act(picker.getByRole('button',{name:q.start}));await act(page.getByRole('button',{name:q.resume}));
   await act(page.locator('.island-use'));
   const room=page.locator('[data-island-interior=market]');await room.waitFor();
   const menu=room.locator('[data-island-service-menu]'),notebook=room.locator('[data-island-facility-notebook]');
   const open=room.locator('[data-island-facility-note-open]'),seeds=menu.locator('[data-island-service=seeds]'),pane=menu.locator('.island-service-details');
   const marketServices=['seeds','pantry','sell','meals','ship','harvest-board'];
   const serviceIds=scope=>scope.locator('[data-island-service]').evaluateAll(items=>items.map(item=>item.getAttribute('data-island-service')));
   assert.deepEqual(await serviceIds(menu),marketServices,'Keep all five market services and the seasonal board');
   assert.equal(await pane.isVisible(),false);assert.equal(await notebook.isVisible(),false);
   for(const item of await menu.locator('[data-island-service]').all()){
    const b=await item.boundingBox();
    assert(b&&b.width>=44&&b.height>=44&&b.x>=0&&b.x+b.width<=q.width+1,'Reachable touch targets');
   }
   await act(open);await notebook.waitFor();
   assert.match(await notebook.innerText(),q.lang==='en'?/Buy seeds and ingredients/:q.lang==='hi'?/たねや ざいりょう/:/種と食材/);
   assert.equal(await notebook.evaluate(el=>el.matches(':modal')),true);
   const beforeMove=await room.locator('[data-foyer-pose]').getAttribute('data-foyer-pose');
   await page.keyboard.down('KeyS');await page.waitForTimeout(400);await page.keyboard.up('KeyS');
   assert.equal(await room.locator('[data-foyer-pose]').getAttribute('data-foyer-pose'),beforeMove,'Movement must pause behind the notebook');
   if(!q.touch){await page.screenshot({path:join(output,'facility-notebook-ja.png')});await page.keyboard.press('Escape');}
   else await act(notebook.locator('button[aria-label]'));
   assert.equal(await notebook.isVisible(),false);assert.equal(await room.isVisible(),true);
   const action=room.locator('[data-island-service-interact]'),dialog=room.locator('[data-island-service-dialog]'),close=dialog.locator('[data-island-service-close]');
   if(q.touch)await act(action);else await page.keyboard.press('KeyE');
   await dialog.waitFor();
   assert.equal(await dialog.evaluate(el=>el.matches(':modal')&&el.scrollWidth<=el.clientWidth+1&&el.scrollHeight<=el.clientHeight+1),true);
   const bounds=await dialog.boundingBox();
   assert(bounds&&Math.abs(bounds.x)<2&&Math.abs(bounds.y)<2&&Math.abs(bounds.width-q.width)<2&&Math.abs(bounds.height-q.height)<2,'modal fits the full screen on '+q.lang);
   assert.equal(await seeds.getAttribute('aria-expanded'),'true');
   assert.deepEqual(await serviceIds(dialog),marketServices,'All services remain available in the full-screen modal');
   if(q.touch&&q.width>q.height){
    const allFit=await dialog.locator('.island-service-tabs').evaluate(tabs=>{
     const frame=tabs.getBoundingClientRect();
     return [...tabs.querySelectorAll('[data-island-service]')].every(button=>{
      const b=button.getBoundingClientRect();
      return b.height>=44&&b.width>=44&&b.top>=frame.top-1&&b.bottom<=frame.bottom+1&&
        b.left>=frame.left-1&&b.right<=frame.right+1;
     });
    });
    assert(allFit,'Every market service fits without category scrolling on '+q.width+'×'+q.height);
   }
   const modalPose=await room.locator('[data-foyer-pose]').getAttribute('data-foyer-pose');
   await page.keyboard.down('KeyA');await page.waitForTimeout(220);await page.keyboard.up('KeyA');
   assert.equal(await room.locator('[data-foyer-pose]').getAttribute('data-foyer-pose'),modalPose,'Keyboard cannot move the hero underneath the full screen');
   assert(await room.locator('[data-farm-buy]').count()>3);
   await act(menu.locator('[data-island-service=pantry]'));
   assert.equal(await seeds.getAttribute('aria-expanded'),'false');
   assert.equal(await room.locator('[data-farm-buy]').count(),0);
   await act(dialog.locator('[data-island-service=harvest-board]'));
   await dialog.locator('[data-market-harvest]').waitFor({state:'visible'});
   if(q.touch&&q.width>q.height)await page.screenshot({path:join(output,'facility-harvest-'+q.width+'.png')});
   const viewed=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key);
   assert.equal(viewed.coins,initial.coins,'Reading the seasonal board is free');
   assert.equal(viewed.energy,initial.energy,'Reading the seasonal board does not spend energy');
   await act(seeds);await act(room.locator('[data-farm-buy]').first());
   const after=await page.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key);
   assert(after.coins<initial.coins);assert.equal(after.energy,initial.energy-1);
   assert.equal(await dialog.locator('.island-service-status [role=status]').count(),1);
   if(!q.touch){
    await room.locator('[data-store-room=market][data-store-renderer=webgl] [data-room-hero=magic-minato][data-room-hero-render=model]').waitFor({state:'attached'});
    await page.screenshot({path:join(output,'facility-services-ja.png')});
   }
   if(q.touch)await page.screenshot({path:join(output,'facility-services-'+q.lang+'.png')});
   if(q.touch)await act(close);else await page.keyboard.press('Escape');
   await dialog.waitFor({state:'hidden'});
   assert.equal(await room.locator('[data-foyer-pose]').getAttribute('data-foyer-pose'),modalPose);
   assert.equal(await action.evaluate(el=>document.activeElement===el),true);
   await page.screenshot({path:join(output,'facility-return-'+q.lang+'.png')});
   await page.keyboard.down('KeyS');try{await room.waitFor({state:'hidden'});}finally{await page.keyboard.up('KeyS');}
   assert.deepEqual(errors,[]);
   console.log('PASS '+q.lang+': notebook, focus, paused movement, progressive categories, seed purchase and doorway exit');
  }catch(error){console.error('FAIL',q.lang,error);console.error((await page.locator('body').innerText({timeout:2000}).catch(()=>'<unresponsive>')).slice(0,1500));await page.screenshot({timeout:3000,path:join(output,'diagnostic-'+q.lang+'.png')}).catch(()=>{});throw error;}finally{await page.close();}
 }
}finally{await browser.close();await server.close();}
