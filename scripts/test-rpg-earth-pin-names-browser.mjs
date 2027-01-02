import {routeEarthRanges} from './fixtures/earth-stream-replay.mjs';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {chromium} from 'playwright';
import sharp from 'sharp';
import {readFile} from 'node:fs/promises';

let found={lat:35.72694087058824,lon:140.3387056};
const raw=Buffer.alloc(256*256*3);
for(let i=0;i<raw.length;i+=3){raw[i+1]=16;raw[i+2]=104;} // GSI RGB elevation 42 m
const png=await sharp(raw,{raw:{width:256,height:256,channels:3}}).png().toBuffer();
let server,browser;
try {
  server=await createServer({publicDir:false,appType:'custom',cacheDir:'tmp/vite-earth-spawn',logLevel:'error',
    optimizeDeps:{noDiscovery:true,entries:[],include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','peerjs']},
    server:{host:'127.0.0.1',port:0,hmr:false,watch:null,...(process.env.EARTH_QA_FS_ALLOW?{fs:{allow:[process.cwd(),process.env.EARTH_QA_FS_ALLOW]}}:{})},
    plugins:[{name:'earth-spawn-test',configureServer(s){
      s.middlewares.use('/__earth_spawn',async(req,res)=>{
        res.setHeader('Content-Type','text/html');
        res.end(await s.transformIndexHtml(req.originalUrl||req.url,
          '<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/earth-spawn.tsx"></script>'));
      });
    }}],
  });
  await server.listen();
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined});
  const page=await browser.newPage({viewport:{width:1240,height:900},hasTouch:true});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  let searchRequests=0;
  await page.route('https://msearch.gsi.go.jp/**',route=>{searchRequests++;return route.fulfill({
    json:[{geometry:{type:'Point',coordinates:[found.lon,found.lat]},properties:{title:'地点検索テスト'}}],
    headers:{'access-control-allow-origin':'*'},
  });});
  await page.route('https://cyberjapandata.gsi.go.jp/xyz/**',route=>route.fulfill({
    contentType:'image/png',body:png,headers:{'access-control-allow-origin':'*'},
  }));
  await routeEarthRanges(page);
  await page.route('https://tile.openstreetmap.org/**',route=>route.fulfill({contentType:'image/png',body:png}));
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/__earth_spawn?persist=1`,{waitUntil:'domcontentloaded'});

  // At zoom 14 each pixel is several metres; zoom before exercising exact POI names.
  for(let i=0;i<4;i++)await page.getByRole('button',{name:'拡大',exact:true}).click();
  const choose=async(target,expected,touch=false)=>{
    found=target;
    await page.getByLabel('緯度',{exact:true}).fill(String(target.lat));
    await page.getByLabel('経度',{exact:true}).fill(String(target.lon));
    await page.getByRole('button',{name:'地図に表示',exact:true}).click();
    const map=page.getByTestId('earth-atlas-map');
    await page.waitForFunction(()=>{const host=document.querySelector('[data-testid="earth-atlas-map"]'),pin=host?.querySelector('.earth-map-target');return host?.clientWidth>0&&pin&&Math.abs(parseFloat(pin.style.left)-host.clientWidth/2)<.01&&Math.abs(parseFloat(pin.style.top)-host.clientHeight/2)<.01;});
    const box=await map.boundingBox(),marker=await map.locator('.earth-map-target').boundingBox(),position={x:Math.round(marker.x+marker.width/2-box.x),y:Math.round(marker.y+marker.height/2-box.y)};
    if(touch)await map.tap({position});else await map.click({position});
    const actualLat=Number(await page.getByLabel('緯度',{exact:true}).inputValue()),actualLon=Number(await page.getByLabel('経度',{exact:true}).inputValue());
    assert(Math.hypot(actualLat-target.lat,actualLon-target.lon)<.00004,'Tap must select the intended geographic point');
    await page.waitForFunction(name=>document.querySelector('.earth-atlas-pin-action output')?.textContent.includes(name),expected,{timeout:8500}).catch(async error=>{console.error(expected,await page.locator(".earth-atlas-pin-action output").textContent());throw error});
    assert.equal(await page.getByLabel('地名・施設名',{exact:true}).inputValue(),expected==='地名・施設名を確認できません'?'':expected);
    assert((await page.getByLabel('ワールド名',{exact:true}).inputValue()).includes(expected==='地名・施設名を確認できません'?'地球ワールド':expected));
  };
  await choose({lat:35.72694087058824,lon:140.3387056},'富里市立図書館');
  if(process.env.RPG_PIN_SCREENSHOT)await page.screenshot({path:process.env.RPG_PIN_SCREENSHOT});
  await page.setViewportSize({width:390,height:844});
  await choose({lat:35.75971941,lon:140.29660222},'ユアエルム 成田店',true);
  await choose({lat:35.4434,lon:139.638},'地名・施設名を確認できません',true);
  await choose({lat:35.72694087058824,lon:140.3387056},'富里市立図書館',true);
  const worldName=await page.getByLabel('ワールド名',{exact:true}).inputValue();
  await page.getByRole('button',{name:'ピンの地点から始める',exact:true}).click();
  const result=page.getByTestId('earth-spawn-result');
  const nearby=page.getByRole('button',{name:'近くの安全な地点から始める',exact:true});
  await Promise.race([nearby.waitFor({timeout:45000}),page.waitForFunction(()=>!!document.querySelector('[data-testid="earth-spawn-result"]')?.textContent,undefined,{timeout:45000})]);
  if(await nearby.isVisible())await nearby.click();
  await page.waitForFunction(()=>!!document.querySelector('[data-testid="earth-spawn-result"]')?.textContent,undefined,{timeout:45000});
  const started=JSON.parse(await page.getByTestId('earth-spawn-result').textContent());
  assert.equal(started.started,true,JSON.stringify(started));assert.equal(started.project.name,worldName);assert.equal(started.persistedName,worldName);
  assert.equal(searchRequests,0,'A map pin must not submit a place search');
  assert.deepEqual(errors,[]);
  console.log('PASS PC/touch: two genuine named footprints, unmapped clears previous facility, pin-derived project name retained at launch');
}finally{await browser?.close();await server?.close();}
