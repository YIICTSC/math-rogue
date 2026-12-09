import {chooseRpgLearning} from './fixtures/rpg-learning-selection.mjs';
import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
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
    localStorage.setItem('rpg-construction-blueprints-v1',JSON.stringify([{version:1,name:'回路の初期配置',cells:[
      {x:0,y:0,z:0,rotation:0,block:'crystal_lamp'},{x:0,y:0,z:1,rotation:0,block:'crystal_controller'},
    ]}]));
  });
  page.setDefaultTimeout(40_000);
  await page.goto(target,{waitUntil:'domcontentloaded',timeout:120_000});
  await page.getByRole('button',{name:'RPG',exact:true}).click();
  const title=page.locator('[data-game-title="rpg"]'),later=page.getByRole('button',{name:'あとで',exact:true});
  await title.or(later).first().waitFor();
  if(await later.isVisible())await later.click();
  await page.getByRole('button',{name:'クリエイトモード',exact:true}).click();
  await page.getByRole('button',{name:'はじめから',exact:true}).click();
  await chooseRpgLearning(page);
  await page.locator('.rpg-hero-content .character-selection-card[role="button"]').first().press('Enter');
  await page.getByRole('button',{name:'Code Lab',exact:true}).click();
  const lab=page.getByRole('dialog',{name:'Code Lab'});
  const clear=page.getByRole('dialog',{name:'教材クリア！',exact:true});
  const dismissClear=()=>clear.getByRole('button',{name:'閉じる',exact:true}).click();
  const button=name=>lab.getByRole('button',{name,exact:true});
  const workspace=lab.getByTestId('code-lab-workspace');
  await workspace.locator('[data-id="first-call"]').waitFor();
  assert.equal(await lab.locator('.code-lab-workspace svg.blocklySvg').count(),1);
  const add=async(kind,search)=>{
    await lab.getByPlaceholder('ブロック検索').fill(search);
    await lab.getByLabel('追加するブロック').selectOption('lab_op_'+kind);
    await button('追加').click();
  };
  await button('ガクロイド').click();
  const tray=lab.locator('.blocklyFlyout').first();
  await tray.waitFor({state:'visible'});
  await button('作品').click();
  await lab.getByRole('dialog',{name:'作品'}).waitFor();
  await tray.waitFor({state:'hidden'});
  assert.equal(await lab.locator('.code-lab-main').getAttribute('inert'),'');
  await button('閉じる').click();
  assert.equal(await lab.locator('.code-lab-main').getAttribute('inert'),null);
  await button('ブロック一覧').click();await tray.waitFor({state:'visible'});
  await button('ブロック一覧').click();await tray.waitFor({state:'hidden'});
  await add('moveDirection','方向に移動する');
  const direction=workspace.getByText('前',{exact:true}).first();
  await direction.click();
  const menu=page.locator('.blocklyDropDownDiv:visible,.blocklyWidgetDiv:visible').filter({hasText:'後ろ'}).first();
  for(const name of ['前','後ろ','上','下','左','右'])await menu.getByText(name,{exact:true}).waitFor();
  await menu.getByText('右',{exact:true}).click();
  await button('JavaScript').click();
  assert.match(await lab.getByLabel('JavaScript',{exact:true}).inputValue(),/lab\.moveDirection\("right", 1\)/);
  await button('ブロック').click();
  await button('教材').click();
  await lab.getByRole('button',{name:/はじめの一歩/}).click();
  const editorScale=()=>workspace.locator('svg.blocklySvg .blocklyBlockCanvas').evaluate(canvas=>{
    const c=canvas.getCTM(); return c?.a??0;
  });
  assert((await editorScale())<=.85,'lesson starts at a readable capped zoom');
  await button('ガクロイド').click();
  const pick=tray.locator('g.blocklyDraggable').filter({hasText:'ガクロイドを呼ぶ'}).first();
  await pick.tap({position:{x:28,y:12}});
  await workspace.locator('svg.blocklySvg .blocklyBlockCanvas').getByText('ガクロイドを呼ぶ',{exact:true}).waitFor();
  assert.equal(await workspace.locator('svg.blocklySvg .blocklyBlockCanvas').getByText('ガクロイドを呼ぶ',{exact:true}).count(),1);
  await button('ブロック一覧').click();
  await add('move','移動（前');
  await button('実行').click();
  await lab.locator('.code-lab-agent-status').getByText(/X 30 · Y -28 · Z 0/).waitFor();
  await dismissClear();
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
  await workspace.getByText(/移動（前/).first().click();
  await add('place','選んだ素材を前に置く');
  await add('mine','前のブロックを採掘');
  await scene.evaluate(canvas=>{
    window.robotMotions=new Set();
    new MutationObserver(()=>window.robotMotions.add(canvas.dataset.gakuroidAction))
      .observe(canvas,{attributeFilter:['data-gakuroid-action']});
  });
  await button('実行').click();
  await page.waitForFunction(()=>['walk','build','mine'].every(pose=>window.robotMotions.has(pose)));
  assert.equal(await scene.getAttribute('data-lab-camera-target'),'player','Executing Gakuroid jobs keeps the player as the camera anchor');
  const originalOrbit=await scene.getAttribute('data-lab-camera');
  const region=await scene.boundingBox();
  const dragX=region.x+region.width*.4, dragY=region.y+region.height*.45;
  await page.mouse.move(dragX,dragY);
  await page.mouse.down();
  await page.mouse.move(dragX+32,dragY+16,{steps:4});
  await page.mouse.up();
  await page.waitForFunction(before=>document.querySelector('[role="dialog"] [data-testid="rpg-world-3d"]')?.dataset.labCamera!==before,originalOrbit);
  assert.equal(await page.evaluate(()=>document.pointerLockElement),null,'preview camera never captures the pointer');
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
  await lab.locator('.code-lab-agent-status').getByText(/X 30 · Y -28 · Z 0/).waitFor();
  await dismissClear();
  await page.screenshot({path:join(output,'code-lab-phone-world.png')});
  await button('編集').tap();
  await page.screenshot({path:join(output,'code-lab-phone-editor.png')});
  await page.setViewportSize({width:844,height:390});
  await page.screenshot({path:join(output,'code-lab-phone-landscape.png')});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  console.log('PASS Blockly block entry, 2D and 3D, camera orbit, and both touch layouts');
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
  const [controllerExport]=await Promise.all([page.waitForEvent('download'),button('登録作品を書き出す').click()]);
  const installed=JSON.parse(await readFile(await controllerExport.path(),'utf8'));
  assert.match(JSON.stringify(installed.workspace),/lab_op_portOut/);
  await button('閉じる').click();
  await button('停止').click();
  await button('制御器').click();
  await lab.getByText(/出力 0 · 0 · 0/).waitFor();
  await button('閉じる').click();
  await lab.getByRole('textbox',{name:'作品名'}).fill('放課後コース');
  await source.fill('lab.gameStart(60);\nlab.checkpoint(lab.relative(0, 0, 0), "地図の印");');
  await button('実行').click();
  await lab.locator('.code-lab-runtime-state').filter({hasText:'完了'}).waitFor();
  await button('共同ゲーム').click();
  await button('ルームで公開').click();
  await lab.getByText(/放課後コース · ゲーム画面から参加/).waitFor();
  await button('閉じる').click();
  await button('ゲームへ').click();
  const course=page.locator('.rpg-code-lab-course');
  await course.locator('summary').filter({hasText:'募集中'}).click();
  await course.getByRole('button',{name:'参加',exact:true}).click();
  await course.getByRole('button',{name:'全員で開始',exact:true}).click();
  await course.locator('summary').filter({hasText:'結果'}).waitFor();
  await course.locator('ol').getByText(/★ 1/).waitFor();
  const courseBox=await course.boundingBox();
  const transportBox=await page.locator('.rpg-transport-dock').boundingBox();
  if(transportBox)assert(courseBox.x+courseBox.width<=transportBox.x,'course controls stay clear of the transport button');
  await page.screenshot({path:join(output,'code-lab-room-course.png')});
  await course.getByRole('button',{name:'公開を終了',exact:true}).click();
  await page.getByRole('button',{name:'Code Lab',exact:true}).click();
  await button('授業設定').click();
  await lab.getByText('命令・素材・班の作業区画',{exact:true}).click();
  await lab.getByText('班の参加者',{exact:true}).click();
  await lab.locator('.code-lab-class-policy details').filter({hasText:'班の参加者'}).getByRole('checkbox').first().check();
  await button('選んだ班に割り当て').click();
  await lab.getByText(/X 24–32 · Z 24–32/).waitFor();
  await button('授業の制限を適用').click();
  await lab.getByText('命令・素材・班の作業区画',{exact:true}).click();
  await lab.getByLabel('課題名',{exact:true}).fill('放課後の灯り');
  await lab.getByLabel('初期配置と達成条件を作る',{exact:true}).check();
  const practice=lab.locator('.code-lab-practice');
  await practice.getByLabel('初期配置の設計図').selectOption('回路の初期配置');
  await lab.getByLabel('設計図の配置座標 X',{exact:true}).fill('31');
  await lab.getByLabel('設計図の配置座標 Y',{exact:true}).fill('-26');
  await practice.getByLabel('達成条件').selectOption('signal');
  await lab.getByLabel('目標座標 X',{exact:true}).fill('31');
  await lab.getByLabel('目標座標 Y',{exact:true}).fill('-26');
  await lab.getByLabel('達成時の信号強度',{exact:true}).fill('6');
  await page.screenshot({path:join(output,'code-lab-classroom.png')});
  await button('部屋に課題を配信').click();
  await button('閉じる').click();
  await button('教材').click();
  await button('放課後の灯り').click();
  await lab.getByText(/強度 6 の信号を送ろう/).waitFor();
  await button('JavaScript').click();
  await source.fill('lab.placeAt(lab.pos(29, 0, 28), "plank");\nlab.portOut(lab.pos(31, 0, 27), 0, 6);\nlab.wait(2);');
  await button('実行').click();
  await dismissClear();
  await lab.locator('.code-lab-lesson strong').filter({hasText:'クリア'}).waitFor();
  await button('作品').click();
  await lab.getByLabel('振り返り',{exact:true}).fill('魔晶コントローラーの出力を6にしました。');
  await button('司会に作品を提出').click();
  await lab.locator('.code-lab-assignment [role="status"]').filter({hasText:/^達成$/}).waitFor();
  await button('閉じる').click();
  await button('授業設定').click();
  await button('提出を確認').click();
  await lab.getByText('判定時の実行ステップ',{exact:true}).waitFor();
  await lab.locator('.code-lab-assignment pre').filter({hasText:/portOut/}).waitFor();
  await lab.getByText('提出した建築を表示',{exact:true}).click();
  await lab.locator('.code-lab-submission-world canvas').waitFor();
  await lab.locator('.code-lab-submission-world').scrollIntoViewIfNeeded();
  await page.screenshot({path:join(output,'code-lab-submitted-world.png')});
  const [classFile]=await Promise.all([page.waitForEvent('download'),button('授業記録を書き出す').click()]);
  const classBytes=await readFile(await classFile.path());
  assert.equal(JSON.parse(classBytes.toString()).submissions[0].artifact.blocks[0][3],'plank');
  await lab.getByText('命令・素材・班の作業区画',{exact:true}).click();
  await lab.getByText(/X 24–32 · Z 24–32/).waitFor();
  await button('みんなの実習を初期配置へ').click();
  await lab.getByText('実習を初期配置に戻しました',{exact:true}).waitFor();
  console.log('PASS owned controller, classroom authoring, work areas, submission and review, and reset');
  await button('閉じる').click();
  await button('作品').click();
  const [portfolioFile]=await Promise.all([page.waitForEvent('download'),button('全作品と達成記録を書き出す').click()]);
  const portfolioBytes=await readFile(await portfolioFile.path());
  assert(JSON.parse(portfolioBytes.toString()).passed.includes('lab-001'));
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
  let submitted, completed=false;
  await page.route('**/code-lab-qa-api/**',route=>{
    const path=new URL(route.request().url()).pathname;
    if(path.endsWith('/assignments'))return route.fulfill({json:{assignments:[completed?{...task,status:'completed',correctCount:1}:task]}});
    if(path.endsWith('/relationships'))return route.fulfill({json:{relationships:[]}});
    if(path.endsWith('/progress/batch')){
      submitted=route.request().postDataJSON();
      return route.fulfill({json:{accepted:1,duplicates:0}});
    }
    if(path.endsWith(`/assignments/${task.id}/complete`)){
      assert.equal(submitted?.events[0]?.unitId,task.unitId,'finish comes after activity is accepted');
      completed=true;
      return route.fulfill({json:{completed:true}});
    }
    if(path.endsWith('/rewards/pending'))return route.fulfill({json:{rewards:[]}});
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
    page.waitForResponse(response=>response.url().endsWith(`/assignments/${task.id}/complete`)&&response.ok()),
    button('課題の達成を提出').click(),
  ]);
  assert.equal(completed,true);
  assert.equal(submitted.events[0].assignmentId,task.id);
  assert.equal(submitted.events[0].unitId,task.unitId);
  assert.equal('program' in submitted.events[0],false);
  await button('ゲームへ').click();
  await page.getByRole('button',{name:'詳細',exact:true}).click();
  await page.getByRole('button',{name:'学習ローグへ',exact:true}).filter({visible:true}).first().click();
  assert.deepEqual(await creativeSave(),earlier,'the classroom did not overwrite the creative workshop');
  assert.deepEqual(errors,[]);
  assert(!outside.some(url=>/blockly|unpkg|jsdelivr/i.test(url)));
  console.log('PASS local assets, coursework inbox, isolated simulation, and progress submission to the test API');

  for(const locale of [
    {mode:'ENGLISH',workshop:'Create Mode',run:'Run',library:'Block library',search:'Find a block',policy:'Class settings',groups:'Blocks, materials, and group areas'},
    {mode:'HIRAGANA',workshop:'クリエイトモード',run:'うごかす',library:'ブロック おきば',search:'ブロックを さがす',policy:'じゅぎょうの せってい',groups:'めいれい・そざい・はんの ばしょ'},
  ]){
    await page.close();
    page=await browser.newPage({viewport:{width:1280,height:800}});
    page.setDefaultTimeout(40_000);
    page.on('pageerror',error=>errors.push(error.message));
    await page.addInitScript(mode=>{
      localStorage.setItem('pixel_spire_language_mode_v1',mode);
      localStorage.setItem('pixel_spire_student_profile_v1',JSON.stringify({grade:'小学1年',schoolYear:'2026',dailyAssignmentLanguageMode:mode}));
      localStorage.setItem('learning_rogue_online_ranking_initial_prompt_declined_v1','1');
      localStorage.setItem('rpg-preferences-v1',JSON.stringify({mapView:'2D',mapQuality:'low'}));
    },locale.mode);
    await page.goto(target,{waitUntil:'domcontentloaded',timeout:120_000});
    await page.getByRole('button',{name:'RPG',exact:true}).click();
    const creative=page.getByRole('button',{name:locale.workshop,exact:true});
    const skip=page.getByRole('button',{name:/^(Later|あとで)$/});
    await creative.or(skip).first().waitFor();
    if(await skip.isVisible())await skip.click();
    await creative.click();
    await page.getByRole('button',{name:locale.mode==='ENGLISH'?'Start new':'はじめから',exact:true}).click();
    await chooseRpgLearning(page);
    await page.locator('.rpg-hero-content .character-selection-card[role="button"]').first().press('Enter');
    await page.getByRole('button',{name:'Code Lab',exact:true}).click();
    const editor=page.getByRole('dialog',{name:'Code Lab'});
    await editor.getByRole('button',{name:locale.run,exact:true}).waitFor();
    await editor.getByRole('complementary',{name:locale.library}).getByPlaceholder(locale.search).waitFor();
    await editor.getByRole('button',{name:locale.policy,exact:true}).click();
    await editor.getByText(locale.groups,{exact:true}).waitFor();
    if(locale.mode==='ENGLISH'){
      await editor.getByTestId('code-lab-class-archive-file').setInputFiles({name:'class.json',mimeType:'application/json',buffer:classBytes});
      await editor.getByRole('heading',{name:'放課後の灯り',exact:true}).waitFor();
      await editor.getByText('View submitted construction',{exact:true}).click();
      await editor.locator('.code-lab-submission-world canvas').waitFor();
      await editor.getByRole('button',{name:'Close',exact:true}).click();
      await editor.getByRole('button',{name:'Projects',exact:true}).click();
      await editor.getByTestId('code-lab-portfolio-file').setInputFiles({name:'portfolio.json',mimeType:'application/json',buffer:portfolioBytes});
      await editor.getByRole('button',{name:'放課後コース',exact:true}).waitFor();
      assert(await page.evaluate(()=>JSON.parse(localStorage.getItem('learning-rogue-code-lab-lessons-v1')).includes('lab-001')));
    }
  }
  assert.deepEqual(errors,[]);
  console.log('PASS English and hiragana editor and classroom labels');
} catch (error) {
  if(page){
    await page.screenshot({path:join(output,'last-browser-state.png')}).catch(()=>{});
    console.error(await page.locator('body').innerText({timeout:1000}).then(text=>text.slice(0,1200)).catch(()=>''),errors);
  }
  throw error;
} finally {
  await browser?.close();
}
