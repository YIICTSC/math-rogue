import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.RPG_STUDIO_QA||await mkdtemp(join(tmpdir(),'rpg-creative-studio-title-'));
await mkdir(output,{recursive:true});
const vite=await createServer({appType:'custom',logLevel:'error',cacheDir:join(output,'vite'),
 optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react']},
 server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'rpg-creative-studio-title-fixture',configureServer(s){
  s.middlewares.use('/__rpg_entry_fixture',async(_req,res)=>{
   res.setHeader('Content-Type','text/html');
   res.end(await s.transformIndexHtml('/__rpg_entry_fixture','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/rpg-creative-studio-title.tsx"></script>'));
  });
 }}]});
let browser;
try{
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
 for(const q of [{label:'pc',w:1440,h:880},{label:'portrait',w:390,h:844},{label:'landscape',w:844,h:390}]){
  const touch=q.label!=='pc',context=await browser.newContext({viewport:{width:q.w,height:q.h},hasTouch:touch,locale:'ja-JP'});
  try{
   await context.route(/^https:\/\//,r=>r.fulfill({status:404,body:''}));
   const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
   const hit=l=>touch?l.tap():l.click(),title=page.locator('[data-game-title=rpg]');
   await page.goto('http://127.0.0.1:'+vite.httpServer.address().port+'/__rpg_entry_fixture',{waitUntil:'domcontentloaded'});

   await page.evaluate(async()=>{
    const E=await import('/src/rpg/engine.ts'), C=await import('/src/rpg/creative.ts');
    const V=await import('/src/rpg/voxel.ts'), S=await import('/src/rpg/worldSave.ts');
    const world=E.createWorld(42,undefined,0);E.addPlayer(world,'local','緑の工房');
    const p=world.players.local;
    C.openCreativeWorld(world,p);
    outer:for(let z=5;z<40;z++)for(let x=5;x<85;x++){
     const y=V.floorAt(world,x,z,V.terrainHeight(world,x,z)+1);
     if(y===null||!Number.isInteger(y)||V.voxelWater(world,x,z)||V.protectedVoxel(world,x,z))continue;
     p.x=x;p.y=z;p.position3D={x:x+.5,y,z:z+.5};break outer;
    }
    p.life.bag={wood:31};
    const save={version:1,savedAt:42,selfId:'local',world,player:{id:'WARRIOR',deck:[],relics:[],currentHp:75,maxHp:75}};
    await S.writeWorldSave(save);
    localStorage.setItem('author-save-proof',JSON.stringify(await S.readWorldSave('creative')));
   });
   await page.reload({waitUntil:'domcontentloaded'});
   const b=(name)=>page.getByRole('button',{name,exact:true});
   await hit(b('クリエイトモード'));
   await hit(b('ルール付きワールドを作る'));
   await page.locator('[data-creative-scenario-setup]').waitFor();
   await page.locator('[name=game-title]').fill('森の建築練習');
   await hit(page.getByText('最初に配る',{exact:true}));
   await hit(b('リストに入れる'));
   await hit(page.getByText('ブロックの破壊を許可する',{exact:true}));
   assert.equal(await page.locator('[name=allow-break]').isChecked(),false);
   await hit(b('マイゲームに保存'));
   await page.getByRole('status').getByText('マイゲームに保存しました。').waitFor();
   await page.locator('h1').scrollIntoViewIfNeeded();
   await page.screenshot({path:join(output,'creative-studio-rules-'+q.label+'.png')});
   await hit(b('クリエイトモードへ'));await hit(b('マイゲーム'));
   await page.getByText('森の建築練習',{exact:true}).waitFor();
   await hit(b('複製'));
   assert.equal(await page.getByText('森の建築練習',{exact:true}).count(),2);
   await hit(b('削除…').first());await hit(b('このゲームを削除'));
   assert.equal(await page.getByText('森の建築練習',{exact:true}).count(),1);
   await page.screenshot({path:join(output,'creative-studio-my-games-'+q.label+'.png')});
   await hit(b('部屋を作る'));
   const launch=JSON.parse(await page.getByTestId('selected-scenario').innerText());
   assert.equal(launch.rules.materials,'starter');
   assert.equal(launch.rules.allowBreak,false);
   assert.deepEqual(launch.rules.startingItems,[{item:'wood',quantity:8}]);
   assert(await page.evaluate(async()=>JSON.stringify(await (await import('/src/rpg/worldSave.ts')).readWorldSave('creative'))===localStorage.getItem('author-save-proof')));
   assert.deepEqual(errors,[]);
   console.log('PASS',q.label,'rule editor, save, duplicate, delete, host handoff and source save byte equivalence');
  }finally{await context.close();}
 }
}finally{await browser?.close();await vite.close();}
