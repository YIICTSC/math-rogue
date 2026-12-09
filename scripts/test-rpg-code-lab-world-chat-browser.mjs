import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {chooseRpgLearning} from './fixtures/rpg-learning-selection.mjs';

const target=process.env.LEARNING_ROGUE_URL??'http://127.0.0.1:5173/';
const output=process.env.RPG_CODE_LAB_QA??'tmp/code-lab-world-chat';
await mkdir(output,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.RPG_QA_BROWSER,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
  const page=await browser.newPage({viewport:{width:1200,height:780},locale:'ja-JP'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>new URL(route.request().url()).origin===new URL(target).origin?route.continue():route.abort());
  await page.addInitScript(()=>{
    localStorage.setItem('pixel_spire_language_mode_v1','JAPANESE');
    localStorage.setItem('pixel_spire_student_profile_v1',JSON.stringify({grade:'小学1年',schoolYear:'2026',dailyAssignmentLanguageMode:'JAPANESE'}));
    localStorage.setItem('learning_rogue_online_ranking_initial_prompt_declined_v1','1');
    localStorage.setItem('rpg-preferences-v1',JSON.stringify({mapView:'2D',mapQuality:'low'}));
  });
  page.setDefaultTimeout(35_000);
  await page.goto(target,{waitUntil:'domcontentloaded',timeout:120_000});
  const testFlight=process.env.RPG_CODE_LAB_FLIGHT==='1';
  const verifyBgm=process.env.RPG_CODE_LAB_BGM==='1';
  const bgm=async(type)=>page.waitForFunction(async type=>{
    const {audioService}=await import('/src/services/audioService.ts');
    return audioService.getCurrentBgmType()===type&&
      (type!=='math'||audioService.getCurrentBgmPlayback()?.options===undefined);
  },type);

  await page.getByRole('button',{name:'RPG',exact:true}).waitFor();
  if(testFlight){
    // Use production save/resume, with the existing flat lesson terrain to make
    // this test independent of random spawn sites, trees and protected buildings.
    await page.evaluate(async()=>{
      const {createLabLessonWorld}=await import('/src/rpg/codeLab/simulation.ts');
      const {writeWorldSave}=await import('/src/rpg/worldSave.ts');
      const now=Date.now(), selfId='flight-qa';
      const world=createLabLessonWorld(selfId,'俯瞰テスト', 'flat',now);
      await writeWorldSave({version:1,savedAt:now,selfId,world,
        player:{id:'WARRIOR',currentHp:80,maxHp:80,currentEnergy:3,maxEnergy:3,block:0,strength:0,gold:0,
          deck:[],hand:[],discardPile:[],drawPile:[],relics:[],potions:[],powers:{},echoes:0,
          cardsPlayedThisTurn:0,cardsPlayedThisBattle:0,attacksPlayedThisTurn:0,typesPlayedThisTurn:[],
          relicCounters:{},turnFlags:{},imageData:'',floatingText:null,nextTurnEnergy:0,nextTurnDraw:0,codexBuffer:[]}});
    });
  }
  await page.getByRole('button',{name:'RPG',exact:true}).click();
  const title=page.locator('[data-game-title="rpg"]'),later=page.getByRole('button',{name:'あとで',exact:true});
  await title.or(later).first().waitFor();
  if(await later.isVisible())await later.click();
  const chat=page.getByRole('dialog',{name:'Code Lab チャット'});
  await page.evaluate(()=>document.activeElement?.blur());
  await page.keyboard.press('Enter');
  assert.equal(await chat.count(),0,'Enter does not open chat from the title screen');
  await page.getByRole('button',{name:'クリエイトモード',exact:true}).click();
  if(testFlight)await page.getByRole('button',{name:'再開',exact:true}).click();
  else {
    await page.getByRole('button',{name:'はじめから',exact:true}).click();
    await chooseRpgLearning(page);
    await page.locator('.rpg-hero-content .character-selection-card[role=button]').first().press('Enter');
  }
  const entry=page.getByRole('button',{name:'Code Lab',exact:true}),lab=page.getByRole('dialog',{name:'Code Lab',exact:true});
  if(testFlight){
    const course=page.getByRole('button',{name:'計算',exact:true}).first();
    await course.or(entry).first().waitFor({timeout:15000}).catch(async error=>{console.error(errors,(await page.locator('body').innerText()).slice(-2200));throw error;});
    if(await course.isVisible()){
      await chooseRpgLearning(page);
      const hero=page.locator('.rpg-hero-content .character-selection-card[role=button]').first();
      if(await hero.isVisible())await hero.press('Enter');
    }
  }
  await entry.waitFor();
  if(verifyBgm){
    await bgm('map');
    await page.evaluate(async()=>{
      const {audioService}=await import('/src/services/audioService.ts');
      await audioService.setBgmMode('NEW');
    });
  }
  await page.keyboard.press('c');
  assert.equal(await entry.getAttribute('aria-keyshortcuts'),'C');
  await lab.getByTestId('code-lab-workspace').locator('svg.blocklySvg').waitFor();
  if(verifyBgm){
    await bgm('math');
    await page.waitForFunction(async()=>{
      const {audioService}=await import('/src/services/audioService.ts');
      return audioService.getBgmMode()==='NEW'&&audioService.currentHtmlAudio?.src.includes('/bgm-new/math.')&&audioService.currentHtmlAudio.currentTime>0;
    });
  }
  const button=name=>lab.getByRole('button',{name,exact:true});
  const exitHelp=page.getByRole('dialog',{name:'ワールドでチャットコマンドを使う',exact:true});
  const leaveWithoutRun=async()=>{
    await button('ゲームへ').click();
    if(await exitHelp.isVisible())await exitHelp.getByRole('button',{name:'準備せずゲームへ',exact:true}).click();
  };
  await button('JavaScript').click();
  const source=lab.getByLabel('JavaScript',{exact:true});
  const program=`lab.on("chat", "build", (v_event_args, v_event_position) => {
  lab.message(lab.item(v_event_args, 0));
});
lab.on("chat", "1", (v_event_args, v_event_position) => {
  lab.summon();
  lab.message("Numeric command dispatched");
});
lab.on("chat", "watch", (v_event_args, v_event_position) => {
  lab.summon();
  lab.placeAt(lab.relative(-1, 0, -4), "yellowwool");
  lab.placeAt(lab.relative(0, 0, -4), "redwool");
  lab.placeAt(lab.relative(1, 0, -4), "bluewool");
  lab.message("Airborne work complete");
});`;
  await source.fill(program);
  await source.press('c');
  assert.equal(await chat.count(),0,'typing C in the editor is not intercepted');
  // Restore the edited example after typing the avoidance probe.
  await source.fill(program);
  assert.equal(await button('試運転').getAttribute('aria-pressed'),'true');
  await button('実行').click();
  await lab.locator('.code-lab-runtime-state').filter({hasText:/イベント待ち/}).waitFor();
  await button('ゲームへ').click();
  await exitHelp.waitFor();
  await exitHelp.getByText('1',{exact:true}).waitFor();
  await exitHelp.getByRole('button',{name:'編集に戻る',exact:true}).click();
  await exitHelp.waitFor({state:'detached'});
  assert.equal(await button('試運転').getAttribute('aria-pressed'),'true','cancel does not start live program');
  await button('ゲームへ').click();
  await exitHelp.waitFor();
  await page.screenshot({path:join(output,'code-lab-chat-ready-guide.png')});
  await exitHelp.getByRole('button',{name:'イベント待ちにしてゲームへ',exact:true}).click();
  await lab.waitFor({state:'detached'});
  if(verifyBgm){await bgm('map');console.log('PASS real Code Lab switches from map to main-game problem music and restores the map');}

  await entry.evaluate(el=>el.blur());
  await page.keyboard.press('Enter');
  await chat.waitFor();
  const command=chat.getByRole('textbox',{name:'チャットコマンド'});
  assert.equal(await command.inputValue(),'','the opener is not included in the command');
  assert(await command.evaluate(el=>document.activeElement===el),'the command field takes focus');
  await command.fill('/invalid');
  await command.press('Enter');
  await chat.getByRole('alert').waitFor();
  await command.fill('build "Cancelled"');
  await command.press('Escape');
  await chat.waitFor({state:'detached'});

  await entry.evaluate(el=>el.blur());
  await page.keyboard.press('NumpadEnter');
  await command.fill('/lab build "Received from Enter"');
  await page.screenshot({path:join(output,'code-lab-world-chat.png')});
  await command.press('Enter');
  await chat.waitFor({state:'detached'});
  await entry.click();
  await button('ワールド').click();
  await lab.getByText('Received from Enter',{exact:true}).waitFor();
  assert.equal(await lab.getByText('Received from Enter',{exact:true}).count(),1,'exactly one handler dispatch');
  assert.equal(await lab.getByText('Cancelled',{exact:true}).count(),0,'Escape never submits the draft');
  await leaveWithoutRun();
  await lab.waitFor({state:'detached'});
  await entry.evaluate(el=>el.blur());
  await page.keyboard.press('Enter');
  await command.fill('1');
  await page.screenshot({path:join(output,'code-lab-numeric-chat.png')});
  await command.press('Enter');
  await chat.waitFor({state:'detached'});
  await entry.click();await button('ワールド').click();
  await lab.getByText('Numeric command dispatched',{exact:true}).waitFor();
  assert.equal(await lab.getByText('Numeric command dispatched',{exact:true}).count(),1);
  await page.screenshot({path:join(output,'code-lab-world-chat-result.png')});
  await leaveWithoutRun();
  await page.keyboard.press('Shift+c');
  assert.equal(await chat.count(),0,'Shift+C remains reserved for descending');
  if(testFlight){
    await page.getByRole('button',{name:'2D / 3D',exact:true}).click();
    const canvas=page.getByTestId('rpg-world-3d'), flight=page.locator('.rpg-creative-controls');
    await canvas.waitFor();
    const flightButton=name=>flight.getByRole('button',{name,exact:true});
    const altitude=async()=>Number((await flight.locator('span').innerText()).split(' ').at(-1));
    const heightAtLeast=lower=>page.waitForFunction(min=>Number(document.querySelector('.rpg-creative-controls span')?.textContent?.split(' ').at(-1))>=min,lower);
    await flightButton('飛行').click();
    await flightButton('着地').waitFor();
    await flightButton('着地').evaluate(el=>el.blur());
    const startY=await altitude();
    await page.keyboard.down('Space');
    await heightAtLeast(startY+5);
    await page.keyboard.up('Space');
    await page.waitForTimeout(300);
    const hover=await altitude();
    const rect=await canvas.boundingBox();
    assert(rect);
    const x=rect.x+rect.width*.60,y=rect.y+rect.height*.25;
    await page.mouse.move(x,y);
    await page.mouse.down();
    await page.mouse.move(x,y+Math.min(158,rect.height*.43),{steps:6});
    await page.mouse.up();
    await page.waitForTimeout(500); // Wait for the final drag event and a settled WebGL frame.
    // Keep the chase-camera attitude intact while the input layer opens and closes.
    const pitch=Number(await canvas.getAttribute('data-pitch'));
    const cameraY=Number(await canvas.getAttribute('data-camera-y'));
    assert(Number.isFinite(pitch)&&Math.abs(pitch)>.14);
    assert.equal(await canvas.getAttribute('data-lab-work-material'),'');
    await page.keyboard.press('Enter');
    await chat.waitFor();
    assert.equal(await chat.getAttribute('data-lab-airborne'),'true');
    assert.equal(await altitude(),hover);
    assert(await chat.getByRole('button',{name:'送信'}).isDisabled(),'blank command does not submit');
    await command.fill('/lab watch');
    assert(await chat.getByRole('button',{name:'送信'}).isEnabled(),'an airborne command can be sent');
    await page.screenshot({path:join(output,'code-lab-flight-chat.png')});
    await command.press('Enter');
    await chat.waitFor({state:'detached'});
    await page.locator('[data-lab-work=build][data-lab-work-material=yellowwool]').waitFor();
    await page.screenshot({path:join(output,'code-lab-flight-working.png')});
    assert.equal(await altitude(),hover,'chat did not move or land the player');
    assert.equal(Number(await canvas.getAttribute('data-pitch')),pitch);
    assert(Math.abs(Number(await canvas.getAttribute('data-camera-y'))-cameraY)<1.5);
    await page.locator('[data-lab-work-material=bluewool]').waitFor();
    await page.screenshot({path:join(output,'code-lab-flight-result.png')});
    await entry.click();
    await button('ワールド').click();
    await lab.getByText('Airborne work complete',{exact:true}).waitFor();
    assert.equal(await lab.getByText('Airborne work complete',{exact:true}).count(),1);
    for(const material of ['yellowwool','redwool','bluewool'])await lab.getByText(material+' × 1',{exact:true}).waitFor();
    await leaveWithoutRun();
    await page.keyboard.down('Shift');await page.keyboard.down('c');
    await page.waitForFunction(max=>Number(document.querySelector('.rpg-creative-controls span')?.textContent?.split(' ').at(-1))<=max,hover-1);
    await page.keyboard.up('c');await page.keyboard.up('Shift');
    assert.equal(await chat.count(),0);
    await flightButton('着地').click();await flightButton('飛行').waitFor();
    console.log('PASS flight chat: three placed blocks, one real handler, stable height and pitch, Shift+C descent, landing');
  }
  assert.deepEqual(errors,[]);
  console.log('PASS C opens the editor; Enter opens chat; invalid/cancel, /lab arguments, and numeric 1 summon exactly once');
}finally{await browser.close();}
