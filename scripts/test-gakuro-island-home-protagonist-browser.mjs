import assert from 'node:assert/strict';
import {mkdir,mkdtemp,readFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const output=process.env.QA_OUTPUT?resolve(process.env.QA_OUTPUT):await mkdtemp(join(tmpdir(),'island-home-protagonist-'));
await mkdir(output,{recursive:true});
const id='magic-minato',name='白石 湊';
const assets=process.env.ISLAND_HOME_HERO_ASSETS;
const getAsset=async ext=>readFile(join(assets??'public/models/protagonists',id+'.'+ext));
const [glb,png]=await Promise.all(['glb','png'].map(getAsset));
assert.equal(glb.toString('ascii',0,4),'glTF');
assert.equal(png.toString('hex',0,8),'89504e470d0a1a0a');
let vite,browser;
try{
 vite=await createServer({configFile:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
  optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','three']},
  server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
  plugins:[{name:'gakuro-island-home-protagonist-test',configureServer(s){s.middlewares.use('/island-test',async(req,res)=>{
   res.setHeader('Content-Type','text/html');
   res.end(await s.transformIndexHtml('/island-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0}</style><div id="root"></div><script type="module" src="/scripts/fixtures/gakuro-island.tsx"></script>'));
  });}}]});
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--num-raster-threads=1']});
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/island-test';
 for(const {label,width,height,touch,level,low,blocked} of [
   {label:'model',width:1280,height:800,touch:false,level:0,low:false,blocked:false},
   {label:'portrait',width:390,height:844,touch:true,level:0,low:false,blocked:true},
   {label:'light',width:390,height:844,touch:true,level:1,low:true,blocked:false},
 ]){
  if(process.env.ISLAND_HOME_HERO_CASE&&process.env.ISLAND_HOME_HERO_CASE!==label)continue;
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch,locale:'ja-JP'}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(35000);
  const requests={glb:0,png:0};
  await page.route('**/models/protagonists/'+id+'.*',async route=>{
   const ext=route.request().url().split('.').at(-1);
   if(ext!=='glb'&&ext!=='png')return route.continue();
   requests[ext]++;
   if(ext==='glb'&&blocked)return route.fulfill({status:404,body:'unavailable in test'});
   return route.fulfill({contentType:ext==='glb'?'model/gltf-binary':'image/png',body:ext==='glb'?glb:png});
  });
  try{
   await page.goto(url,{waitUntil:'domcontentloaded'});
   const before=await page.evaluate(async ({low,level,id})=>{
    const e=await import('/src/mini-games/gakuro-island/engine.ts'),h=await import('/src/mini-games/gakuro-island/home.ts');
    const state=e.createIsland({mode:'real',name:'こもれび島',playerName:'ひなた',seed:'ribbon-river',avatar:id});
    state.position=h.homeEntrance(state);state.homeLevel=level;
    state.homeFurnishings=[{item:'bench',x:2,z:3,rotation:0}];
    localStorage.setItem(e.ISLAND_SAVE_KEY,e.writeIslandSave(state));
    localStorage.setItem('learning-rogue:gakuro-island:quality:v2',low?'low':'normal');
    return {energy:state.energy,position:state.position.x+','+state.position.z,id:state.avatar,saveKey:e.ISLAND_SAVE_KEY};
   },{low,level,id});
   assert.equal(before.id,id);
   const choose=async()=>{
    await page.locator('button[data-mini-game-id=GAKURO_ISLAND]').click();
    const entry=page.locator('[data-island-problem-entry]');
    await entry.getByRole('button',{name:'計算',exact:true}).click();
    await entry.getByRole('button',{name:/1(?:けた|ケタ)のたし算/}).first().click();
    await entry.getByRole('button',{name:'この条件で開始',exact:true}).click();
    await page.getByRole('button',{name:/つづきから/}).click();
   };
   await choose();
   await page.locator('[data-island-enter-home]').click();
   const home=page.getByRole('dialog',{name:level?'マイハウス':'マイテント'});
   const room=home.locator('.island-home');
   const pose=async()=>(await room.getAttribute('data-island-home-pose')).split(',').map(Number);
   assert.equal(await room.getAttribute('data-island-home-character'),id);
   assert.equal(await room.locator('[data-island-home-character-name]').innerText(),name);
   const hero=low?room.locator('[data-island-home-map-character='+id+'] [data-island-indoor-portrait='+id+'] img'):room.locator('[data-island-home-avatar='+id+'][data-island-home-avatar-render='+label+'] canvas');
   await hero.waitFor({state:'visible'});
   if(low){
    await page.waitForFunction(id=>document.querySelector('[data-island-home-map-character='+id+'] img')?.naturalWidth>0,id);
    assert.equal(await room.locator('canvas').count(),0,'the lightweight interior never starts a WebGL renderer');
   }else assert(requests.glb>0,'normal quality attempted the real protagonist GLB');
   if(blocked)assert(requests.png>0,'model failure requested the real protagonist portrait');
   const initial=await pose(),stick=home.getByRole('group',{name:'室内の移動'});
   if(touch){
    const bounds=await stick.boundingBox();
    assert(bounds&&bounds.y>=0&&bounds.y+bounds.height<=height,'touch stick remains on screen');
    const cdp=await page.context().newCDPSession(page);
    const x=bounds.x+bounds.width*.68,y=bounds.y+bounds.height*.29;
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y,id:1}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+20,y:y-20,id:1}]});
    try{await page.waitForFunction(initial=>{
      const [x,z]=document.querySelector('.island-home').dataset.islandHomePose.split(',').map(Number);
      return x>initial[0]+.22&&z<initial[1]-.22;
     },initial,{timeout:7000});}finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await cdp.detach();}
   }else{
    await page.keyboard.down('KeyW');
    try{await page.waitForFunction(initial=>Number(document.querySelector('.island-home').dataset.islandHomePose.split(',')[1])<initial[1]-.35,initial,{timeout:7000});}
    finally{await page.keyboard.up('KeyW');}
   }
   await home.getByRole('button',{name:'ビルド',exact:true}).click();
   const inBuild=home.locator('[data-home-tile-kind=player]');
   await inBuild.getByRole('img',{name,exact:true}).waitFor();
   await home.getByRole('button',{name:'室内を歩く',exact:true}).click();
   await hero.waitFor({state:'visible'});
   const current=await page.evaluate(saveKey=>JSON.parse(localStorage.getItem(saveKey)).state,before.saveKey);
   assert.equal(current.avatar,id);assert.equal(current.energy,before.energy);
   assert.equal(current.position.x+','+current.position.z,before.position);
   if(process.env.ISLAND_HOME_HERO_REQUIRE_FULLSCREEN){
    const box=await home.boundingBox();
    assert(box&&box.width>=width-4&&box.height>=height-4,'room fills viewport without a small modal');
   }
   assert.deepEqual(errors,[]);
   console.log('PASS '+label+' '+width+'×'+height+': selected protagonist, walking, build avatar, unchanged save');
   await page.screenshot({path:join(output,'island-home-protagonist-'+label+'.png'),timeout:18000});
  }finally{await page.close();}
 }
}finally{await browser?.close();await vite?.close();}
