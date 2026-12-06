import assert from 'node:assert/strict';
import {mkdir,mkdtemp} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT||await mkdtemp(join(tmpdir(),'gakuro-island-browser-'));
await mkdir(output,{recursive:true});
let vite,browser;

try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:[{name:'gakuro-island-test',configureServer(s){s.middlewares.use('/island-test',async(req,res)=>{
   res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
  });}}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1','--renderer-process-limit=1']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test',key='gakuro-island-save-v1';
 const langs=[
  {lang:'ja',width:1200,height:760,math:'計算',unit:/1(?:けた|ケタ)のたし算/,start:/この条件で開始/,resume:/つづきから/,work:'工作台を開く',fail:'料理もコインも変えていません'},
  {lang:'en',width:390,height:844,math:'Math',unit:/Math G1: Addition and Subtraction/,start:/Start with These Settings/,resume:/Continue/,work:'Open workshop',fail:'Meals and coins are unchanged'},
  {lang:'hi',width:844,height:390,math:'けいさん',unit:/1(?:けた|ケタ)のたし算/,start:/この\s*じょうけんで\s*(?:はじめる|かいし)/,resume:/つづきから/,work:'こうさくだいを ひらく',fail:'りょうりも コインも そのままです'},
 ];
 for(const spec of langs){
  if(process.env.CONSULT_CASE&&spec.lang!==process.env.CONSULT_CASE)continue;
  const context=await browser.newContext({locale:spec.lang==='en'?'en-US':'ja-JP',viewport:{width:spec.width,height:spec.height},hasTouch:spec.lang!=='ja'});
  const page=await context.newPage(),errors=[];
  page.setDefaultTimeout(26000);page.on('pageerror',e=>errors.push(e.message));
  const act=loc=>spec.lang==='ja'?loc.click():loc.tap();
  const time=new Date(2026,11,5,11).valueOf(),payload=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).state,key);
  try{
   await page.clock.setFixedTime(time);
   await page.goto(url+'?lang='+spec.lang,{waitUntil:'domcontentloaded'});
   await page.evaluate(async({key,time,lang})=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts'),f=await import('/src/mini-games/gakuro-island/friendshipCatalog.ts'),c=await import('/src/mini-games/gakuro-island/islandCafeData.ts');
    const s=e.createIsland({seed:'ribbon-river',name:'こはく島',playerName:'旅人',mode:'real'},time);
    const w=e.getIslandForState(s),hall=w.entities.find(p=>p.id==='hall'),p=w.tiles.find(p=>e.canWalk(w,p)&&Math.abs(p.x-hall.x)+Math.abs(p.z-hall.z)===1);
    const day=e.getConditions(s).day;s.position={x:p.x,z:p.z};s.coins=40;s.energy=17;s.inventory.stone=8;
    const tree={fruit:'apple',planted:day,watered:0,lastWater:0,harvested:0};
    s.orchard={version:1,maxDay:day,trees:{0:tree,1:tree}};
    s.flowerGarden={version:1,maxDay:day,plants:{0:{species:'cosmos',color:'red',planted:day,watered:0,firstWater:0,parent:false}},discovered:[]};
    s.friendships=Object.fromEntries(f.RESIDENT_IDS.slice(0,2).map(id=>[id,{points:1,lastTalkDay:day,lastGiftDay:0}]));
    s.cafe={version:1,day,receipts:[c.cafeRecipe(0,1)]};
    localStorage.setItem(key,e.writeIslandSave(s));localStorage.setItem('learning-rogue:gakuro-island:quality:v2',lang==='ja'?'normal':'low');
   },{key,time,lang:spec.lang});
   const consult=page.locator('[data-island-consultation]'),confirm=consult.locator('[data-consultation-confirm]');
   const openHall=async()=>{await act(page.getByRole('button',{name:spec.work,exact:true}));await act(page.locator('[data-island-open-consultation]'));};
   const open=async()=>{
    await page.reload({waitUntil:'domcontentloaded'});
    await act(page.locator('button[data-mini-game-id=GAKURO_ISLAND]'));
    const picker=page.locator('[data-island-problem-entry]');
    await act(picker.getByRole('button',{name:spec.math,exact:true}));
    await act(picker.getByRole('button',{name:spec.unit}).first());
    await act(picker.getByRole('button',{name:spec.start}));
    await act(page.getByRole('button',{name:spec.resume}));

   };
   const unlocked=(style,value)=>consult.locator('[data-consultation-perk="'+style+'"][data-unlocked="'+value+'"]').waitFor();
   const status=value=>consult.locator('[data-consultation-result="'+value+'"]').waitFor();
   const review=id=>act(consult.locator('[data-consultation-review="'+id+'"]'));
   const words={ja:{map:'島の地図',close:'閉じる'},en:{map:'Island map',close:'Close'},hi:{map:'しまの ちず',close:'とじる'}}[spec.lang];
   const close=()=>act(page.getByRole('button',{name:words.close,exact:true}));
   const paths=async()=>{await act(page.getByRole('button',{name:words.map,exact:true}));await act(page.locator('[data-open-island-paths]'));};
   const glass=page.locator('[data-path-tool=seaglass]'),leaf=page.locator('[data-path-tool=sproutMosaic]');
   await open();await paths();assert(await glass.isDisabled()&&await leaf.isDisabled());await close();
   await openHall();await unlocked('seaglass','false');await unlocked('sproutMosaic','false');
   assert(await consult.locator('[data-consultation-review=museum]').isDisabled());
   await review('growing');await act(consult.locator('[data-consultation-cancel]'));
   assert.equal((await payload()).consultation,undefined);
   await review('growing');
   if(spec.lang==='ja'){
    await page.evaluate(key=>{
     const set=Storage.prototype.setItem;window.restoreConsultQA=()=>{Storage.prototype.setItem=set;};
     Storage.prototype.setItem=function(k,v){if(k===key&&JSON.parse(v).state.consultation)throw new DOMException('QA','QuotaExceededError');return set.call(this,k,v);};
    },key);
    await act(confirm);await status('save-failed');assert.equal((await payload()).consultation,undefined);
    await unlocked('seaglass','false');await page.evaluate(()=>window.restoreConsultQA());
   }
   await act(confirm);await status('stamped');await unlocked('seaglass','true');await unlocked('sproutMosaic','false');
   assert.deepEqual((await payload()).consultation.stamps,['growing']);
   await review('welcome');await act(confirm);await unlocked('sproutMosaic','true');
   assert.deepEqual((await payload()).consultation.stamps,['growing','welcome']);
   assert.equal((await payload()).energy,17);assert.equal((await payload()).coins,40);
   await consult.scrollIntoViewIfNeeded();await page.screenshot({path:join(output,'consultation-'+spec.lang+'.png')});
   await open();
   await paths();assert(!await glass.isDisabled()&&!await leaf.isDisabled());
   await close();
   if(spec.lang==='ja'){
    const plan=await page.evaluate(async key=>{
     const e=await import('/src/mini-games/gakuro-island/engine.ts'),p=await import('/src/mini-games/gakuro-island/islandPaths.ts'),
       s=e.readIslandSave(localStorage.getItem(key));
     const keyOf=p=>p.x+','+p.z,world=e.getIslandForState(s);
     const moves=[['ArrowRight',1,0],['ArrowLeft',-1,0],['ArrowDown',0,1],['ArrowUp',0,-1]];
     const q=[[s.position,[]]],seen=new Set([keyOf(s.position)]);
     for(const [position,trace]of q){
      const site={...s,position};
      const targets=[[null,0,0],...moves].map(([,dx,dz])=>({x:position.x+dx,z:position.z+dz})).filter(pt=>p.previewIslandPath(site,pt,'seaglass').code==='placeable');
      if(targets.length>=2&&!targets.some(t=>keyOf(t)===keyOf(position))&&world.entities.every(e=>Math.abs(e.x-position.x)+Math.abs(e.z-position.z)>3))return {trace,tile:targets.slice(0,2).map(keyOf)};
      for(const [arrow,dx,dz]of moves){
       const n={x:position.x+dx,z:position.z+dz},id=keyOf(n);
       if(!seen.has(id)&&e.canStepIslandSurface(s,position,n)){seen.add(id);q.push([n,[...trace,[arrow,id]]]);}
      }
     }
     return null;
    },key);
    assert(plan);
    for(const [arrow,id]of plan.trace){await page.keyboard.press(arrow);await page.locator('[data-island-position="'+id+'"]').waitFor();}
    await paths();
    for(const [style,i]of [['seaglass',0],['sproutMosaic',1]]){
     await act(page.locator('[data-path-tool="'+style+'"]'));
     await act(page.locator('[data-path-target="'+plan.tile[i]+'"]'));await act(page.locator('[data-path-confirm]'));
     assert.equal((await payload()).customPaths[plan.tile[i]],style);
    }
    assert.equal((await payload()).inventory.stone,6);assert.equal((await payload()).energy,15);
    await close();await page.locator('[data-island-laid-paths="2"]').waitFor();
    await page.screenshot({path:join(output,'consultation-paths-ja.png')});
   }
   assert.deepEqual(errors,[]);
   console.log('PASS consultation '+spec.lang+' '+spec.width+'×'+spec.height+': optional themes, cancellation, two staged unlocks and reload'+(spec.lang==='ja'?', both paths placed and rendered':'')+'.');
  }finally{await context.close();}
 }
}finally{await browser?.close();await vite?.close();}
