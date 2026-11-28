import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';

const target=process.env.LEARNING_ROGUE_URL??'http://127.0.0.1:5173/';
const output=process.env.RPG_CODE_LAB_QA??'tmp/code-lab';
let browser,page;
const errors=[];
try{
  await mkdir(output,{recursive:true});
  browser=await chromium.launch({headless:true,executablePath:process.env.RPG_QA_BROWSER,
    args:['--use-gl=angle','--use-angle=swiftshader-webgl','--enable-unsafe-swiftshader']});
  page=await browser.newPage({viewport:{width:1280,height:800},locale:'ja-JP',hasTouch:true});
  const outside=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',async route=>{
    const url=route.request().url();
    if(!url.startsWith(new URL(target).origin)&&!url.startsWith('data:')&&!url.startsWith('blob:')){
      outside.push(url);return route.abort();
    }
    await route.continue();
  });
  await page.addInitScript(()=>{
    localStorage.setItem('pixel_spire_language_mode_v1','JAPANESE');
    localStorage.setItem('pixel_spire_student_profile_v1',JSON.stringify({grade:'小学1年',schoolYear:'2026',dailyAssignmentLanguageMode:'JAPANESE'}));
    localStorage.setItem('learning_rogue_online_ranking_initial_prompt_declined_v1','1');
    localStorage.setItem('rpg-preferences-v1',JSON.stringify({mapView:'2D',mapQuality:'low'}));
  });
  page.setDefaultTimeout(40_000);
  await page.goto(target,{waitUntil:'domcontentloaded',timeout:120_000});
  await page.getByRole('button',{name:'RPG',exact:true}).click();
  const title=page.locator('[data-game-title="rpg"]'),later=page.getByRole('button',{name:'あとで',exact:true});
  await title.or(later).first().waitFor();
  if(await later.isVisible())await later.click();
  await page.getByRole('button',{name:'創造工房',exact:true}).click();
  await page.locator('.rpg-hero-content .character-selection-card[role="button"]').first().press('Enter');
  await page.getByRole('button',{name:'Code Lab',exact:true}).click();
  const lab=page.getByRole('dialog',{name:'Code Lab'});
  const button=name=>lab.getByRole('button',{name,exact:true});
  const workspace=lab.getByTestId('code-lab-workspace');
  await workspace.locator('[data-id="first-call"]').waitFor();
  assert.equal(await lab.locator('.code-lab-workspace svg.blocklySvg').count(),1);
  const add=async(kind,search)=>{
    await lab.getByPlaceholder('ブロック検索').fill(search);
    await lab.getByLabel('追加するブロック').selectOption('lab_op_'+kind);
    await button('追加').click();
  };
  await button('教材').click();
  await lab.getByRole('button',{name:/はじめの一歩/}).click();
  await workspace.locator('g.blocklyDraggable[data-id]').first().click({position:{x:22,y:14}});
  await add('summon','ガクロイドを呼ぶ');
  await add('move','移動（前');
  await button('実行').click();
  await lab.locator('.code-lab-agent-status').getByText(/X 30 · Y 0 · Z 28/).waitFor();
  await button('JavaScript').click();
  assert.match(await lab.getByLabel('JavaScript',{exact:true}).inputValue(),/lab\.move\(1, 0, 0\)/);
  await button('Python').click();
  assert.match(await lab.getByLabel('Python',{exact:true}).inputValue(),/@lab\.on/);
  await button('ブロック').click();
  await page.screenshot({path:join(output,'code-lab-desktop-2d.png')});
  await button('3D').click();
  const scene=lab.locator('canvas[data-testid="rpg-world-3d"]');
  await scene.waitFor();
  await scene.and(lab.locator('canvas[data-gakuroids="1"]')).waitFor();
  await page.screenshot({path:join(output,'code-lab-desktop-3d.png')});
  await button('2D').click();
  await button('ワールド').click();
  await button('実行').click();
  await lab.locator('.code-lab-agent-status').getByText(/X -?\d+ · Y .* · Z -?\d+/).waitFor();
  await button('ゲームへ').click();
  await page.getByRole('button',{name:'Code Lab',exact:true}).waitFor();
  await page.setViewportSize({width:390,height:844});
  await page.getByRole('button',{name:'Code Lab',exact:true}).click();
  await workspace.locator('svg.blocklySvg').waitFor();
  await button('JavaScript').click();
  assert.match(await lab.getByLabel('JavaScript',{exact:true}).inputValue(),/lab\.move\(1, 0, 0\)/);
  await button('ブロック').click();
  await button('実行').tap();
  await button('ワールドを見る').tap();
  await lab.locator('.code-lab-agent-status').getByText(/X 30 · Y 0 · Z 28/).waitFor();
  await page.screenshot({path:join(output,'code-lab-phone-world.png')});
  await button('編集').tap();
  await page.screenshot({path:join(output,'code-lab-phone-editor.png')});
  await page.setViewportSize({width:844,height:390});
  await page.screenshot({path:join(output,'code-lab-phone-landscape.png')});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  await page.setViewportSize({width:1280,height:800});
  await button('ワールド').click();
  await button('JavaScript').click();
  const source=lab.getByLabel('JavaScript',{exact:true});
  await source.fill('lab.placeAt(lab.relative(-1, 0, 0), "crystal_controller");');
  await button('実行').click();
  await lab.locator('.code-lab-runtime-state').filter({hasText:'完了'}).waitFor();
  await source.fill('lab.portOut(lab.relative(-1, 0, 0), 0, 6);\nlab.wait(20);');
  await button('制御器').click();
  await button('今の作品を登録').click();
  await button('登録作品を実行').waitFor();
  await page.waitForTimeout(500);
  await button('登録作品を実行').click();
  await lab.getByText(/出力 6 · 0 · 0/).waitFor();
  await page.screenshot({path:join(output,'code-lab-controller.png')});
  await button('閉じる').click();
  await button('停止').click();
  await button('制御器').click();
  await lab.getByText(/出力 0 · 0 · 0/).waitFor();
  await button('閉じる').click();
  await button('ゲームへ').click();
  await page.getByRole('button',{name:'詳細',exact:true}).click();
  await page.getByRole('button',{name:'保存してRPGタイトルへ',exact:true}).click();
  await page.locator('[data-game-title="rpg"]').waitFor();
  const creativeSave=()=>page.evaluate(()=>new Promise((resolve,reject)=>{
    const opening=indexedDB.open('learning-rogue-rpg-world',1);
    opening.onerror=()=>reject(opening.error);
    opening.onsuccess=()=>{
      const db=opening.result, reading=db.transaction('saves','readonly').objectStore('saves').get('creative');
      reading.onerror=()=>{db.close();reject(reading.error);};
      reading.onsuccess=()=>{const save=reading.result;db.close();resolve({seed:save.world.seed,savedAt:save.savedAt});};
    };
  }));
  const earlier=await creativeSave();
  const task={id:'qa-lab-first-step',title:'最初の校外実習',version:1,unitId:'code-lab:lab-001',unitLabel:'はじめの一歩',
    subject:'Code Lab',answerMode:'INPUT',gameMode:'RPG',targetCorrect:1,correctCount:0,answeredCount:0,retryCorrectCount:0,
    rewardEnabled:false,enforcementLevel:'launch_lock',status:'unopened'};
  let submitted;
  await page.route('**/code-lab-qa-api/**',route=>{
    const path=new URL(route.request().url()).pathname;
    if(path.endsWith('/assignments'))return route.fulfill({json:{assignments:[task]}});
    if(path.endsWith('/relationships'))return route.fulfill({json:{relationships:[]}});
    if(path.endsWith('/progress/batch')){
      submitted=route.request().postDataJSON();
      return route.fulfill({json:{accepted:1,duplicates:0}});
    }
    return route.fulfill({status:404,json:{error:'unexpected local test request'}});
  });
  await page.evaluate(()=>{
    localStorage.setItem('learning_rogue_management_api_v1',location.origin+'/code-lab-qa-api');
    localStorage.setItem('learning_rogue_management_profile_v1',JSON.stringify({learnerId:'qa-local',token:'qa-local',linkedAt:new Date().toISOString()}));
    localStorage.setItem('learning_rogue_child_safety_v1',JSON.stringify({version:1,ageBand:'9_12',learningAggregationAuthorizedAt:new Date().toISOString(),learningAggregationAuthority:'school'}));
  });
  await page.reload({waitUntil:'domcontentloaded'});
  await page.getByRole('button',{name:'課題受信箱',exact:true}).click();
  await page.getByRole('button',{name:'Code Labを開く',exact:true}).click();
  await page.locator('.rpg-hero-content .character-selection-card[role="button"]').first().press('Enter');
  await lab.getByRole('button',{name:'最初の校外実習 · はじめの一歩',exact:true}).click();
  await workspace.locator('g.blocklyDraggable[data-id]').first().click({position:{x:22,y:14}});
  await add('summon','ガクロイドを呼ぶ');
  await add('move','移動（前');
  await button('実行').click();
  await Promise.all([
    page.waitForResponse(response=>response.url().includes('/code-lab-qa-api/api/v1/learner/progress/batch')),
    button('課題の達成を提出').click(),
  ]);
  assert.equal(submitted.events[0].assignmentId,task.id);
  assert.equal(submitted.events[0].unitId,task.unitId);
  assert.equal('program' in submitted.events[0],false);
  await button('ゲームへ').click();
  await page.getByRole('button',{name:'詳細',exact:true}).click();
  await page.getByRole('button',{name:'学習ローグへ',exact:true}).filter({visible:true}).first().click();
  assert.deepEqual(await creativeSave(),earlier,'the classroom did not overwrite the creative workshop');
  assert.deepEqual(errors,[]);
  assert(!outside.some(url=>/blockly|unpkg|jsdelivr/i.test(url)));
  console.log('PASS RPG entrance, Blockly, 2D/3D, phone layout, local assets, installed controller, coursework inbox and isolated submission');
} catch (error) {
  if(page){
    await page.screenshot({path:join(output,'last-browser-state.png')}).catch(()=>{});
    console.error(await page.locator('body').innerText({timeout:1000}).then(text=>text.slice(0,1200)).catch(()=>''),errors);
  }
  throw error;
} finally {
  await browser?.close();
}
