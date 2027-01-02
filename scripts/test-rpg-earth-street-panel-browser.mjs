import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {chromium} from 'playwright';
import sharp from 'sharp';
import {mkdir} from 'node:fs/promises';
const out=process.env.QA_OUTPUT??'tmp/earth-panel',entry='/__earth_street_panel';await mkdir(out,{recursive:true});
const testPhoto=await sharp({create:{width:640,height:360,channels:3,background:'#6a8b9b'}}).png().toBuffer();
const server=await createServer({appType:'custom',cacheDir:out+'/vite',logLevel:'error',optimizeDeps:{noDiscovery:true,entries:[],include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','three']},server:{host:'127.0.0.1',port:0,hmr:false,watch:null},plugins:[{name:'street-panel-test',configureServer(s){s.middlewares.use(entry,async(req,res)=>{res.setHeader('Content-Type','text/html');res.end(await s.transformIndexHtml(req.originalUrl||req.url,'<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/earth-street-panel.tsx"></script>'));});}}]});
await server.listen();const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
const url='http://127.0.0.1:'+server.httpServer.address().port+entry;
try{
 for(const [name,width,height] of [['pc',1200,720],['portrait',390,844],['landscape',844,390]]){
  const page=await browser.newPage({viewport:{width,height}});let queries=0,images=0;const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error(e);});
  await page.route('https://api.kartaview.org/**',async r=>{
   queries++;const q=new URL(r.request().url()).searchParams;
   assert(Number(q.get('radius'))<=300);const lat=+q.get('lat'),lng=+q.get('lng');
   const row={id:'1001',lat,lng,sequenceId:'987',sequenceIndex:'2',visibility:'public',status:'active',autoImgProcessingStatus:'FINISHED',autoImgProcessingResult:'BLURRED',fileurlTh:'https://storage13.openstreetcam.org/fixture.png',heading:'90',username:'CI fixture'};
   return r.fulfill({json:{status:{apiCode:600},result:{data:[row,{...row,id:'1002',lng:lng+.0001},{...row,id:'1003',visibility:'private'}]}},headers:{'access-control-allow-origin':'*'}});
  });
  await page.route('https://storage13.openstreetcam.org/**',r=>{images++;return r.fulfill({body:testPhoto,contentType:'image/png'});});
  await page.goto(url);const button=page.getByRole('button',{name:'📷 周辺の実写・地物',exact:true});await button.click().catch(async e=>{console.log(await page.locator('body').innerText(),errors);throw e;});
  const actual=JSON.parse(await page.locator('html').getAttribute('data-scene-proof'));assert.equal(actual.count,2);assert.equal(actual.mapped,1);
  const modal=page.getByRole('dialog',{name:'実際の風景と地物'});await modal.waitFor();
  assert.match(await modal.innerText(),/Fixture bus stop/);assert.match(await modal.innerText(),/Fixture named guide/);
  assert.equal(queries,0);assert.equal(images,0);assert.equal(await modal.locator('img').count(),0);
  await modal.getByRole('button',{name:'現地写真を検索'}).click();
  await page.waitForFunction(()=>{const e=document.querySelector('.earth-street-overlay img');return e?.complete&&e.naturalWidth===640;});
  assert.equal(queries,1);assert.equal(images,1);
  assert.match(await modal.innerText(),/CC BY-SA 4.0/);assert.match(await modal.innerText(),/0m/);assert.match(await modal.innerText(),/Grab and CI fixture/);
  assert.equal(await modal.locator('figure').getAttribute('data-earth-street-photo'),'kv:1001');
  const bounds=await modal.boundingBox();assert(bounds.x>=0&&bounds.y>=0&&bounds.x+bounds.width<=width&&bounds.y+bounds.height<=height);
  await page.screenshot({path:out+'/'+name+'.png'});
  await modal.getByRole('button',{name:'→',exact:true}).click();assert.equal(await modal.locator('figure').getAttribute('data-earth-street-photo'),'kv:1002');
  await modal.getByRole('button',{name:'閉じる'}).click();await button.click();assert.equal(await modal.locator('img').count(),0);
  await modal.getByRole('button',{name:'現地写真を検索'}).click();await modal.locator('figure').waitFor();assert.equal(queries,1,'explicit repeated query reuses metadata cache');
  assert.deepEqual(errors,[]);await page.close();console.log('PASS actual street panel and scene',name,actual,'manual only, bounded, source, cache');
 }
 for(const outcome of ['empty','error','cancel']){
  const p=await browser.newPage();let q=0,img=0;
  await p.route('https://api.kartaview.org/**',async r=>{q++;if(outcome==='cancel')await new Promise(resolve=>setTimeout(resolve,800));return r.fulfill({json:{status:{apiCode:600},result:{data:[]}},headers:{'access-control-allow-origin':'*'}}).catch(()=>{});});
  await p.route('https://commons.wikimedia.org/w/api.php**',r=>{q++;return outcome==='error'?r.fulfill({status:503,body:''}):r.fulfill({json:{query:{pages:[]}},headers:{'access-control-allow-origin':'*'}});});
  await p.route('https://storage13.openstreetcam.org/**',r=>{img++;return r.abort();});
  await p.goto(url);const open=p.getByRole('button',{name:'📷 周辺の実写・地物'});await open.click();
  const modal=p.getByRole('dialog');await modal.getByRole('button',{name:'現地写真を検索'}).click();
  if(outcome==='cancel'){
   await modal.getByRole('button',{name:'閉じる'}).click();await p.waitForTimeout(1200);assert.equal(q,1,'Closing cancels fallback query');
   await open.click();assert.equal(await p.getByRole('dialog').locator('img').count(),0);assert(!((await p.getByRole('dialog').innerText()).includes('検索中')));
  }else{
   await modal.getByText(outcome==='empty'?'公開許諾された周辺の実写は見つかりませんでした。':'外部の写真サイトに接続できませんでした。地図の冒険は続けられます。',{exact:true}).waitFor();
   assert.equal(q,2);assert.equal(await modal.locator('img').count(),0);
  }
  assert.equal(img,0);await p.close();console.log('PASS no invented imagery',outcome);
 }
 {
  const p=await browser.newPage();let q=0,images=0;
  await p.route('https://api.kartaview.org/**',r=>{q++;return r.fulfill({json:{status:{apiCode:600},result:{data:[]}},headers:{'access-control-allow-origin':'*'}});});
  await p.route('https://commons.wikimedia.org/w/api.php**',r=>{
   q++;const search=new URL(r.request().url()).searchParams,[lat,lon]=search.get('ggscoord').split('|').map(Number);
   assert(+search.get('ggsradius')<=850);
   const base={pageid:4001,title:'File:Fixture station exterior.jpg',coordinates:[{lat,lon,primary:true,globe:'earth'}],imageinfo:[{mime:'image/jpeg',thumburl:'https://upload.wikimedia.org/wikipedia/commons/fixture.jpg',thumbwidth:640,thumbheight:360,extmetadata:{Artist:{value:'<b>Fixture photographer</b>'},LicenseShortName:{value:'CC BY 4.0'},LicenseUrl:{value:'https://creativecommons.org/licenses/by/4.0/'},Restrictions:{value:''}}}]};
   const invalid=[
    a=>a.imageinfo[0].extmetadata.LicenseShortName.value='CC BY-NC 4.0',
    a=>a.imageinfo[0].extmetadata.Artist.value='',
    a=>a.imageinfo[0].extmetadata.Restrictions.value='personality rights',
    a=>a.imageinfo[0].thumburl='https://example.invalid/x.jpg',
    a=>a.imageinfo[0].thumbwidth=9999,
    a=>a.coordinates[0].lat=lat+1,
    a=>a.title='File:Station platform interior.jpg'
   ].map((fn,i)=>{const a=structuredClone(base);a.pageid+=i+1;fn(a);return a;});
   return r.fulfill({json:{query:{pages:[base,...invalid]}},headers:{'access-control-allow-origin':'*'}});
  });
  await p.route('https://upload.wikimedia.org/wikipedia/commons/**',r=>{images++;return r.fulfill({body:testPhoto,contentType:'image/png'});});
  await p.goto(url);await p.getByRole('button',{name:'📷 周辺の実写・地物'}).click();const modal=p.getByRole('dialog');await modal.getByRole('button',{name:'現地写真を検索'}).click();
  await p.waitForFunction(()=>document.querySelector('.earth-street-overlay img')?.naturalWidth===640);
  assert.equal(q,2);assert.equal(images,1);assert.match(await modal.innerText(),/周辺の実写写真 \(1\)/);assert.match(await modal.innerText(),/Fixture photographer/);assert.match(await modal.innerText(),/CC BY 4.0/);
  assert.equal(await modal.locator('figure').getAttribute('data-earth-street-photo'),'commons:4001');
  await p.close();console.log('PASS explicit Commons fallback and seven license/location/size/content rejections');
 }
 const page=await browser.newPage();await page.goto(url+'?offline=1');await page.getByRole('button',{name:'📷 周辺の実写・地物'}).click();const offline=page.getByRole('button',{name:'現地写真を検索'});assert(await offline.isDisabled());assert.match(await page.getByRole('dialog').innerText(),/オフライン/);await page.close();console.log('PASS offline no photo network');
}finally{await browser.close();await server.close();}
