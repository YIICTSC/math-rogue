import {chooseRpgLearning} from './fixtures/rpg-learning-selection.mjs';
import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium,devices} from 'playwright';

const url=process.env.EARTH_ATLAS_URL??'http://127.0.0.1:5185';
const output=process.env.EARTH_ATLAS_QA??'tmp/earth-atlas';
const demo=process.env.EARTH_ATLAS_DEMO??'富里市役所';
const mobile=process.env.EARTH_ATLAS_MOBILE==='1';
const survey=process.env.EARTH_ATLAS_SURVEY_ONLY==='1';
const search=process.env.EARTH_ATLAS_SEARCH;
const globalSearch=process.env.EARTH_ATLAS_WORLD_SEARCH==='1';
const travelSearch=process.env.EARTH_ATLAS_TRAVEL_SEARCH;
const cacheArea=process.env.EARTH_ATLAS_CACHE_AREA==='1';
const airborne=process.env.EARTH_ATLAS_AIR==='1'||process.env.EARTH_ATLAS_WALK==='1';
const browser=await chromium.launch({
  headless:true,executablePath:process.env.RPG_QA_BROWSER,
  args:['--use-gl=angle','--use-angle=swiftshader-webgl','--enable-unsafe-swiftshader'],
});
const viewport=mobile?{...devices['iPhone 13'],deviceScaleFactor:1,defaultBrowserType:undefined}:{viewport:{width:1360,height:880}};
const page=await browser.newPage(viewport);
const steps=[];
const errors=[],responseFamilies=new Set();
let status='';
let destination;
const name=mobile?'mobile':demo;
const shot=suffix=>page.screenshot({path:join(output,`${name}-${suffix}.png`),timeout:30000});
const button=(n,container=page)=>container.getByRole('button',{name:n,exact:true});
const startPrepared=()=>button('ゲームを始める').or(button('近くの安全な地点でゲームを始める'));
async function step(name, run) {
  const start=performance.now();
  const result=await run();
  console.log(JSON.stringify({name,ms:Math.round(performance.now()-start),result}));
  steps.push(name);
  return result;
}

try {
  await mkdir(output,{recursive:true});
  if(process.env.EARTH_ATLAS_WASM_BROTLI==='1')await page.addInitScript(()=>{
    const NativeDecoder=globalThis.DecompressionStream;
    globalThis.DecompressionStream=class extends NativeDecoder {
      constructor(format){if(format==='brotli')throw new TypeError('Brotli is unavailable');super(format);}
    };
  });
  page.on('pageerror',error=>{errors.push(error.message);console.error('PAGE ERROR',error.message);});
  page.on('response',response=>{
    if(response.ok()&&/cyberjapandata\.gsi\.go\.jp\/xyz\/.+_png/.test(response.url()))responseFamilies.add('live elevation');
    if(response.ok()&&response.url().includes('elevation-tiles-prod/terrarium/'))responseFamilies.add('live elevation');
    if(response.ok()&&response.url().includes('/earth-world/kanto-v1/')&&response.url().endsWith('.gz'))responseFamilies.add('packaged OSM');
    if(response.status()===206&&response.url().includes('download.versatiles.org/osm-vector/'))responseFamilies.add('streamed OSM');
    if(response.ok()&&/msearch\.gsi\.go\.jp\/|geocode\.versatiles\.org\/api\//.test(response.url()))responseFamilies.add('live search');
  });
  page.setDefaultTimeout(25000);
  await page.addInitScript(()=>{
    localStorage.setItem('pixel_spire_language_mode_v1','JAPANESE');
    localStorage.setItem('pixel_spire_first_adventure_started_v1','true');
    localStorage.setItem('pixel_spire_student_profile_v1',JSON.stringify({grade:'小学1年',schoolYear:'2026',dailyAssignmentLanguageMode:'JAPANESE'}));
    localStorage.setItem('learning_rogue_online_ranking_initial_prompt_declined_v1','1');
    if(!localStorage.getItem('rpg-preferences-v1'))localStorage.setItem('rpg-preferences-v1',JSON.stringify({mapView:'2D',mapQuality:'low'}));
  });
  const openEarth=async()=>{
    await page.locator('#startup-status').waitFor({state:'hidden',timeout:120000});
    const notice=page.locator('[aria-labelledby="web-play-limit-title"]');
    if(await notice.isVisible())await notice.getByRole('button',{name:'わかった！',exact:true}).click();
    await button('RPG').click({timeout:60000});
    const later=button('あとで');
    await page.locator('[data-game-title="rpg"]').or(later).first().waitFor();
    if(await later.isVisible())await later.click();
    await button('地球ワールド 2.0 β').click();
  };
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await step('Public entry and real map',async()=>{
    await openEarth();
    if(search){
      if(globalSearch)await page.getByLabel('検索範囲').selectOption('world');
      await page.getByLabel('地名・施設名').fill(search);
      await button('地名検索').click();
      await page.getByRole('button',{name:demo,exact:!globalSearch}).first().click();
    }else if(demo!=='富里市役所')await button(demo).click();
    await page.getByTestId('earth-atlas-map').locator('img').first().waitFor();
    await shot('entry');
    assert.equal(await page.getByLabel('ワールドの広さ').inputValue(),'4000');
  });
  await step('Generate real terrain and regional features',async()=>{
    await button('開始地点を生成').click();
    await startPrepared().waitFor({timeout:65000});
    status=await page.locator('.earth-atlas-data[role="status"]').innerText();
    assert.match(status,/標高取得 ([\d,]+) \/ \1\s/);
    assert.match(status,/開始地点の地物を生成/);
    assert.deepEqual([...responseFamilies].sort(),search?['live elevation','live search','streamed OSM']:['live elevation','packaged OSM']);
    if(search){
      assert.match(status,/建物のマス [1-9][\d,]*/);
      assert.match(status,/道路・鉄道のマス [1-9][\d,]*/);
    }
    return status;
  });
  if(cacheArea)await step('Cache terrain and map features together',async()=>{
    const details=page.locator('summary').filter({hasText:'データ・インポート・旧ワールド'});
    await details.click();
    await page.getByRole('button',{name:/標高と地物を先に取得/}).click();
    const report=page.getByRole('alert').filter({hasText:'保存した標高サンプル'});
    await report.waitFor({timeout:90000});
    const values=await report.innerText();
    assert.match(values,/保存した地物タイル [1-9][\d]*/);
    await details.click();
    return values;
  });
  await step('Launch shared 2D world',async()=>{
    await startPrepared().click();
    await chooseRpgLearning(page);
    await page.locator('.rpg-hero-content .character-selection-card[role="button"]').first().press('Enter');
    await button('2D / 3D').waitFor({timeout:50000});
    assert.equal(await page.locator('.rpg-connection-error').count(),0);
    await shot('2d');
  });
  async function openMap() {
    const control=await button('地図').isVisible()?button('地図'):button('地球ワールド地図');
    if(mobile)await control.tap();else await control.click();
    return page.getByRole('dialog',{name:'地球ワールド地図'});
  }
  if(airborne)await step('Fly above the starting area',async()=>{
    await button('飛行').click();
    await button('着地').waitFor();
    for(let i=0;i<38;i++){await page.keyboard.press('Space');await page.waitForTimeout(118);}
    if(process.env.EARTH_ATLAS_WALK==='1'){
      for(let i=0;i<1040;i++){await page.keyboard.press('d');await page.waitForTimeout(123);}
      const map=await openMap();
      const position=await map.getByText(/X -?\d+ · Z -?\d+ · Y/).innerText();
      assert.ok(Number(position.match(/X (-?\d+)/)?.[1])>=1000,position);
      await shot('one-kilometre');
      await button('探索に戻る',map).click();
      return position;
    }
  });
  await step('Real map and voxel comparison',async()=>{
    const map=await openMap();
    await map.locator('canvas').waitFor();
    await map.getByText(/X -?\d+ · Z -?\d+ · Y/).waitFor();
    const summary=await map.locator('.earth-atlas-data').innerText();
    await shot('compare');
    await button('探索に戻る',map).click();
    return summary;
  });
  if(travelSearch)await step('Travel to a named destination',async()=>{
    const map=await openMap();
    await map.getByText('地名で行き先を探す',{exact:true}).click();
    await map.getByLabel('地名・施設名').fill(travelSearch);
    await button('地名検索',map).click();
    await button(travelSearch,map).first().click();
    await button('行き先へ移動',map).click();
    await map.waitFor({state:'hidden',timeout:30000});
    const after=await openMap();
    const position=await after.getByText(/X -?\d+ · Z -?\d+ · Y/).innerText();
    assert.ok(Math.abs(Number(position.match(/X (-?\d+)/)?.[1]))>500,position);
    destination=position.match(/X -?\d+ · Z -?\d+/)?.[0];
    await shot('named-travel');
    await button('探索に戻る',after).click();
    return position;
  });
  if(!survey)await step('3D on the same world',async()=>{
    await button('2D / 3D').click();
    const scene=page.getByTestId('rpg-world-3d');
    await scene.waitFor();
    await page.waitForFunction(()=>Number(document.querySelector('[data-testid="rpg-world-3d"]')?.dataset.earthMeshes)>=9,{},{timeout:45000});
    await page.waitForFunction(()=>Number(document.querySelector('[data-testid="rpg-world-3d"]')?.dataset.earthFrames)>=3,{},{timeout:45000});
    if(airborne&&!mobile){await page.mouse.move(620,430);await page.mouse.down();await page.mouse.move(620,350,{steps:8});await page.mouse.up();}
    await shot(airborne?'aerial-3d':'3d');
    const perf=await scene.evaluate(async canvas=>{
      const initial=Number(canvas.dataset.earthFrames??0);
      const start=performance.now();
      let frames=0;
      await new Promise(resolve=>{
        function frame(now){frames++; if(now-start>=1200)resolve();else requestAnimationFrame(frame);}
        requestAnimationFrame(frame);
      });
      return {animationFramesPerSecond:Math.round(frames*1000/(performance.now()-start)),rendered:Number(canvas.dataset.earthFrames??0)-initial,
        meshes:Number(canvas.dataset.earthMeshes),farTiles:Number(canvas.dataset.earthRelief),
        jsHeapMiB:performance.memory?Math.round(performance.memory.usedJSHeapSize/1048576):null};
    });
    return perf;
  });
  if(mobile)await step('Rotate mobile layout',async()=>{
    await page.setViewportSize({width:844,height:390});
    await shot('landscape');
    assert.equal(await button('2D / 3D').isVisible(),true);
  });
  if(!survey)await step('Code Lab geodesy in the live world',async()=>{
    if(mobile){
      await page.setViewportSize(viewport.viewport);
      await button('2D / 3D').click();
    }
    if(airborne){await button('着地').click();await button('飛行').waitFor();}
    await button('Code Lab').click();
    const lab=page.getByRole('dialog',{name:'Code Lab'});
    await button('ワールド',lab).click();
    await button('JavaScript',lab).click();
    await lab.getByLabel('JavaScript',{exact:true}).fill([
      'lab.on("run", (v_event_args, v_event_position) => {',
      '  lab.summon();',
      '  let v_height = lab.geoElevation(lab.playerCell());',
      '  for (const v_direction of [lab.pos(0, 0, 1), lab.pos(1, 0, 0), lab.pos(-1, 0, 0)]) {',
      '    let v_target = lab.offset(lab.playerCell(), v_direction);',
      '    if (lab.empty(v_target)) {',
      '      lab.placeAt(v_target, "wood");',
      '      break;',
      '    }',
      '  }',
      '  lab.message("Earth survey");',
      '});',
    ].join('\n'));
    await button('ブロックに変換',lab).click();
    await button('実行',lab).click();
    await lab.locator('.code-lab-runtime-state.state-done').waitFor({timeout:30000});
    await shot('codelab');
    await button('ゲームへ',lab).click();
  });
  if(!survey)await step('Save and reopen cached terrain from title',async()=>{
    const saveButton=button('保存してRPGタイトルへ');
    if(!await saveButton.isVisible()&&await button('詳細').isVisible())await button('詳細').click();
    await saveButton.click();
    if(cacheArea){
      await button('地球ワールド 2.0 β').waitFor();
      await page.goto(url,{waitUntil:'domcontentloaded'});
      await openEarth();
    }else await button('地球ワールド 2.0 β').click();
    await page.locator('summary').filter({hasText:'データ・インポート・旧ワールド'}).click();
    await page.getByLabel('保存済みの地形をオフラインで利用').check();
    await page.route(/^https:\/\/(?:cyberjapandata\.gsi\.go\.jp|s3\.amazonaws\.com|download\.versatiles\.org)\//,request=>request.abort());
    const row=page.locator('.earth-atlas-saves li').filter({hasText:demo}).first();
    const edits=await page.evaluate(()=>new Promise((resolve,reject)=>{
      const open=indexedDB.open('learning-rogue-rpg-world');
      open.onerror=()=>reject(open.error);
      open.onsuccess=()=>{
        const db=open.result;
        const tx=db.transaction('earth-chunk-edits');
        const req=tx.objectStore('earth-chunk-edits').getAll();
        req.onsuccess=()=>resolve(req.result.flatMap(chunk=>Object.values(chunk.edits||{})));
        req.onerror=()=>reject(req.error);
        tx.oncomplete=()=>db.close();
      };
    }));
    assert.ok(edits.includes('wood'),'Last save keeps the block placed by Code Lab');
    await button('再開',row).click();
    await button('2D / 3D').waitFor();
    await shot('resumed');
    const map=await openMap();
    await map.getByText(/地表の標高 -?\d+ m/).waitFor();
    if(search)await map.getByText('OpenStreetMapの地物あり',{exact:true}).waitFor();
    if(destination)assert.ok((await map.getByText(/X -?\d+ · Z -?\d+ · Y/).innerText()).startsWith(destination));
    await button('探索に戻る',map).click();
  });
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({demo,mobile,steps,responses:[...responseFamilies]}));
} catch(error) {
  console.error((await page.locator('body').innerText().catch(()=>'')).slice(-1200));
  await shot('failure').catch(()=>{});
  throw error;
} finally {await browser.close();}
