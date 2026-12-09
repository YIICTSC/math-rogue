import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.RPG_FOUNDATION_QA||await mkdtemp(join(tmpdir(),'rpg-creative-foundation-'));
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
   await hit(b('制作プロジェクト（開発版）'));
   await hit(b('保存済みワールドをコピー'));
   const panel=page.getByRole('region',{name:'ゲーム設定（開発版）'});
   await panel.waitFor();
   await panel.getByLabel('ゲーム名',{exact:true}).fill('森の遠足');
   await panel.getByLabel('説明',{exact:true}).fill('友だちと建築を練習');
   await panel.getByLabel('最大参加人数',{exact:true}).fill('16');
   assert.equal(await panel.getByRole('checkbox').count(),20);
   await hit(panel.getByText('飛行',{exact:true}));
   await hit(panel.getByText('ジャンプ',{exact:true}));
   await hit(panel.getByText('二段ジャンプ',{exact:true}));
   await hit(panel.getByText('ジャンプ',{exact:true}));
   assert(await panel.getByLabel('二段ジャンプ',{exact:true}).isDisabled());
   assert.equal(await panel.getByLabel('二段ジャンプ',{exact:true}).isChecked(),false);
   await hit(b('変更を保存'));await panel.getByRole('status').getByText('設定を保存しました。').waitFor();
   await panel.locator('h1').scrollIntoViewIfNeeded();
   await page.screenshot({path:join(output,'creative-foundation-'+q.label+'.png')});
   await page.reload({waitUntil:'domcontentloaded'});
   await hit(b('クリエイトモード'));await hit(b('制作プロジェクト（開発版）'));
   const row=page.locator('li').filter({hasText:'森の遠足'});
   await hit(row.getByRole('button',{name:'設定を開く',exact:true}));
   await panel.waitFor();assert.equal(await panel.getByLabel('最大参加人数',{exact:true}).inputValue(),'16');
   assert.equal(await panel.getByLabel('飛行',{exact:true}).isChecked(),true);
   assert(await page.evaluate(async()=>JSON.stringify(await (await import('/src/rpg/worldSave.ts')).readWorldSave('creative'))===localStorage.getItem('author-save-proof')));
   assert.deepEqual(errors,[]);
   console.log('PASS',q.label,'save v2 author definitions, dependencies, reload and original preservation');
  }finally{await context.close();}
 }
}finally{await browser?.close();await vite.close();}
