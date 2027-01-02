import assert from 'node:assert/strict';
import {createServer} from 'vite';
import {chromium} from 'playwright';
import sharp from 'sharp';

const found={lat:35.4434,lon:139.638};
const raw=Buffer.alloc(256*256*3);
for(let i=0;i<raw.length;i+=3){raw[i+1]=16;raw[i+2]=104;} // GSI RGB elevation 42 m
const png=await sharp(raw,{raw:{width:256,height:256,channels:3}}).png().toBuffer();
let server,browser;
try {
  server=await createServer({publicDir:false,appType:'custom',cacheDir:'tmp/vite-earth-spawn',logLevel:'error',
    optimizeDeps:{noDiscovery:true,entries:[],include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react','peerjs']},
    server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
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
  const page=await browser.newPage({viewport:{width:1240,height:900}});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.route('https://msearch.gsi.go.jp/**',route=>route.fulfill({
    json:[{geometry:{type:'Point',coordinates:[found.lon,found.lat]},properties:{title:'地点検索テスト'}}],
    headers:{'access-control-allow-origin':'*'},
  }));
  await page.route('https://cyberjapandata.gsi.go.jp/xyz/**',route=>route.fulfill({
    contentType:'image/png',body:png,headers:{'access-control-allow-origin':'*'},
  }));
  await page.route('https://download.versatiles.org/osm-vector/**',route=>route.fulfill({status:404,body:''}));
  await page.route('https://tile.openstreetmap.org/**',route=>route.fulfill({contentType:'image/png',body:png}));
  await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/__earth_spawn`,{waitUntil:'domcontentloaded'});
  await page.getByLabel('地名・施設名').fill('地点検索テスト');
  await page.getByRole('button',{name:'地名検索'}).click();
  await page.getByRole('button',{name:'地点検索テスト',exact:true}).click();
  const map=page.getByTestId('earth-atlas-map');
  await page.waitForFunction(()=>{
    const host=document.querySelector('[data-testid="earth-atlas-map"]');
    const pin=host?.querySelector('.earth-map-target');
    return host?.clientWidth>0&&pin&&Math.abs(parseFloat(pin.style.left)-host.clientWidth/2)<.01;
  });
  const before=await map.boundingBox();
  const from={x:before.x+before.width/2,y:before.y+before.height/2};
  await page.mouse.move(from.x,from.y);
  await page.mouse.down();
  await page.mouse.move(from.x+40,from.y+20,{steps:3});
  await page.mouse.up();
  assert.equal(Number(await page.getByLabel('緯度',{exact:true}).inputValue()),found.lat,'Dragging must not change the pin');
  assert.equal(Number(await page.getByLabel('経度',{exact:true}).inputValue()),found.lon,'Dragging must not change the pin');
  await page.getByRole('button',{name:'開始地点へ',exact:true}).click();
  await map.click({position:{x:Math.round(before.width*.65),y:Math.round(before.height*.40)}});
  const pin={lat:Number(await page.getByLabel('緯度',{exact:true}).inputValue()),
    lon:Number(await page.getByLabel('経度',{exact:true}).inputValue())};
  assert(pin.lat>found.lat&&pin.lon>found.lon,'Click must choose north/east of the result');
  const marker=await map.locator('.earth-map-target').boundingBox();
  assert(Math.abs(marker.x+marker.width/2-(before.x+Math.round(before.width*.65)))<1.1,'Pin is at the click, not the result');
  assert(Math.abs(marker.y+marker.height/2-(before.y+Math.round(before.height*.40)))<1.1,'Pin is aligned with the click');
  assert(await page.getByRole('button',{name:'ゲームを始める',exact:true}).count()===0,'No old prepared draft before launch');
  await page.getByRole('button',{name:'ピンの地点から始める',exact:true}).click();
  const result=page.getByTestId('earth-spawn-result');
  await page.waitForFunction(()=>!!document.querySelector('[data-testid="earth-spawn-result"]')?.textContent,{},{timeout:45000});
  const launched=JSON.parse(await result.textContent());
  assert.equal(launched.started,true,JSON.stringify(launched));
  assert(Math.abs(launched.project.lat-pin.lat)<.00000006);
  assert(Math.abs(launched.project.lon-pin.lon)<.00000006);
  const {x,y,z,surface2D,layered2D}=launched.position;
  assert.deepEqual({x,y,z,surface2D,layered2D},{x:.5,y:42,z:.5,surface2D:true,layered2D:true});

  // Import a building covering the new pin. The UI must ask before relocating
  // and the player must start just outside the footprint instead of inside it.
  await page.setViewportSize({width:390,height:844});
  const compact=await map.boundingBox();
  await map.click({position:{x:Math.round(compact.width*.46),y:Math.round(compact.height*.51)}});
  const blocked={lat:Number(await page.getByLabel('緯度',{exact:true}).inputValue()),
    lon:Number(await page.getByLabel('経度',{exact:true}).inputValue())};
  const a=.000019,b=.000025;
  const area=[[blocked.lon-b,blocked.lat-a],[blocked.lon+b,blocked.lat-a],[blocked.lon+b,blocked.lat+a],
    [blocked.lon-b,blocked.lat+a],[blocked.lon-b,blocked.lat-a]];
  await page.getByText('データ・インポート・旧ワールド',{exact:true}).click();
  await page.getByLabel(/地域地物を追加/).setInputFiles({name:'blocking-building.geojson',mimeType:'application/geo+json',
    buffer:Buffer.from(JSON.stringify({type:'FeatureCollection',features:[{type:'Feature',properties:{building:'yes',height:'8'},
      geometry:{type:'Polygon',coordinates:[area]}}]}))});
  await page.getByText('blocking-building.geojson',{exact:true}).waitFor();
  await page.getByRole('button',{name:'ピンの地点から始める',exact:true}).click();
  const safe=page.getByRole('button',{name:'近くの安全な地点から始める',exact:true});
  await safe.waitFor();
  const warning=page.locator('.earth-atlas-map-panel').getByRole('alert');
  assert.match(await warning.innerText(),/ピンの位置に立てないため、約/);
  const warningBox=await warning.boundingBox(),actionBox=await safe.boundingBox();
  assert(warningBox.y>=actionBox.y&&warningBox.y-actionBox.y<90,'Fallback distance is next to the map action on mobile');
  assert.equal(JSON.parse(await result.textContent()).project.id,launched.project.id,'Do not relocate without confirmation');
  await safe.click();
  await page.waitForFunction(id=>{
    const data=JSON.parse(document.querySelector('[data-testid="earth-spawn-result"]').textContent);
    return !!data.error||data.project.id!==id;
  },launched.project.id,{timeout:45000});
  const relocated=JSON.parse(await result.textContent());
  assert.equal(relocated.started,true,JSON.stringify(relocated));
  assert(Math.abs(relocated.project.lat-blocked.lat)<.00000006,'Fallback preserves the selected world anchor');
  assert(Math.abs(relocated.project.lon-blocked.lon)<.00000006);
  assert(Math.hypot(relocated.position.x,relocated.position.z)>2&&Math.hypot(relocated.position.x,relocated.position.z)<8,
    'Fallback starts outside the building and near the pin');
  assert.deepEqual(errors,[]);
  console.log('PASS: place search, map pan vs click, pin accuracy, direct start, actual RPG spawn at the selected origin, and confirmed safe relocation');
} finally {
  await browser?.close();
  await server?.close();
}
