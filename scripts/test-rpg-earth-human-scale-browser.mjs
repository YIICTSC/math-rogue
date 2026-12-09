import assert from 'node:assert/strict';
import {mkdir,readFile,mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createServer} from 'vite';
import {chromium} from 'playwright';
import sharp from 'sharp';

const output=process.env.QA_OUTPUT??await mkdtemp(join(tmpdir(),'earth-human-scale-'));
await mkdir(output,{recursive:true});
const raw=Buffer.alloc(256*256*3);
for(let i=0;i<raw.length;i+=3){raw[i+1]=16;raw[i+2]=104;}
const png=await sharp(raw,{raw:{width:256,height:256,channels:3}}).png().toBuffer();
const avatarId='/scripts/fixtures/earth-human-scale-avatar.ts';
const html=(entry)=>'<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><div id="root"></div><script type="module" src="'+entry+'"></script>';
const vite=await createServer({publicDir:false,appType:'custom',cacheDir:join(output,'vite'),logLevel:'error',
 optimizeDeps:{noDiscovery:true,entries:[],include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','peerjs','three']},
 server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
 plugins:[{name:'earth-metric-fixture',configureServer(s){
  for(const [route,entry] of [['/__earth_metric_menu','/scripts/fixtures/earth-spawn.tsx'],['/__earth_metric_avatar',avatarId]])s.middlewares.use(route,async(req,res)=>{
   res.setHeader('Content-Type','text/html; charset=utf-8');res.end(await s.transformIndexHtml(route,html(entry)));
  });
 }}]});
let browser;
try{
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--disable-dev-shm-usage']});
 const base='http://127.0.0.1:'+vite.httpServer.address().port;
 for(const real of [false,true]){
  const page=await browser.newPage({viewport:real?{width:430,height:920}:{width:1200,height:900},isMobile:real,hasTouch:real});
  await page.route('https://cyberjapandata.gsi.go.jp/xyz/**',route=>route.fulfill({contentType:'image/png',body:png,headers:{'access-control-allow-origin':'*'}}));
  await page.route('https://tile.openstreetmap.org/**',route=>route.fulfill({contentType:'image/png',body:png}));
  await page.route('**/earth-world/kanto-v1/**',async route=>{
   const name=new URL(route.request().url()).pathname.split('/').at(-1);
   if(!['manifest.json','tomisato.geojson.gz','narita.geojson.gz'].includes(name))return route.fulfill({status:404,body:''});
   return route.fulfill({body:await readFile(join(process.env.EARTH_PACK??'public/earth-world/kanto-v1',name)),contentType:name.endsWith('.json')?'application/json':'application/gzip'});
  });
  await page.goto(base+'/__earth_metric_menu?persist=1');
  page.on('pageerror',error=>console.error('fixture',error));
  const scale=page.getByLabel('再現の縮尺',{exact:true});assert.equal(await scale.inputValue({timeout:15000}).catch(async e=>{console.error((await page.locator('body').innerText()).slice(0,1700));throw e;}),'standard');
  if(real){await scale.selectOption('real');await page.getByText('地図の距離・標高と',{exact:false}).waitFor();}
  await scale.scrollIntoViewIfNeeded();
  await page.screenshot({path:join(output,'earth-scale-'+(real?'real':'standard')+'.png')});
  await page.getByRole('button',{name:'ピンの地点から始める',exact:true}).click();
  const ready=page.getByTestId('earth-spawn-result');
  const nearby=page.getByRole('button',{name:'近くの安全な地点から始める',exact:true});
  const text=page.waitForFunction(()=>!!document.querySelector('[data-testid="earth-spawn-result"]')?.textContent,undefined,{timeout:60_000});
  await Promise.race([text,nearby.waitFor({timeout:60_000})]);
  if(await nearby.isVisible())await nearby.click();
  await text;
  const result=JSON.parse(await ready.textContent());
  assert.equal(result.started,true,JSON.stringify(result));assert.equal(result.project.scale??'standard',real?'real':'standard');
  assert.equal(result.persistedScale,real?'real':'standard');
  await page.close();console.log('PASS actual start menu and save/reload',real?'portrait life-size':'desktop default');
 }
 const page=await browser.newPage();
 page.on('pageerror',error=>console.error('avatar fixture',error));
 page.on('response',r=>{if(r.status()>=400)console.error(r.status(),r.url());});
 await page.route('**/models/protagonists/*.glb',async r=>{
  const name=new URL(r.request().url()).pathname.split('/').at(-1);
  await r.fulfill({contentType:'model/gltf-binary',body:await readFile(join('public/models/protagonists',name))});
 });
 await page.goto(base+'/__earth_metric_avatar');
 await page.waitForFunction(()=>typeof window.verifyAvatar==='function',undefined,{timeout:15000});
 for(const id of ['high-school-warrior','magic-minato']){
  const {authored,lifeSize,reset}=await page.evaluate(id=>window.verifyAvatar(id),id);
  assert(Math.abs(lifeSize.height-1.78)<.00001,JSON.stringify({id,authored,lifeSize}));
  assert(Math.abs(lifeSize.min-42)<.00001,JSON.stringify(lifeSize));
  assert(Math.abs(authored.height-reset.height)<.00001);
  console.log('PASS calibrated real GLB height and foot level',id,authored.height,lifeSize.height);
 }
}finally{await browser?.close();await vite.close();}
