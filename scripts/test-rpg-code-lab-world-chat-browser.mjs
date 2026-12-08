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
  await page.getByRole('button',{name:'RPG',exact:true}).click();
  const title=page.locator('[data-game-title="rpg"]'),later=page.getByRole('button',{name:'あとで',exact:true});
  await title.or(later).first().waitFor();
  if(await later.isVisible())await later.click();
  const chat=page.getByRole('dialog',{name:'Code Lab チャット'});
  await page.keyboard.press('c');
  assert.equal(await chat.count(),0,'C does not open chat from the title screen');
  await page.getByRole('button',{name:'創造工房',exact:true}).click();
  await chooseRpgLearning(page);
  await page.locator('.rpg-hero-content .character-selection-card[role=button]').first().press('Enter');
  const entry=page.getByRole('button',{name:'Code Lab',exact:true}),lab=page.getByRole('dialog',{name:'Code Lab',exact:true});
  await entry.click();
  await lab.getByTestId('code-lab-workspace').locator('svg.blocklySvg').waitFor();
  const button=name=>lab.getByRole('button',{name,exact:true});
  await button('ワールド').click();
  await button('JavaScript').click();
  const source=lab.getByLabel('JavaScript',{exact:true});
  await source.fill('lab.on("chat", "build", (v_event_args, v_event_position) => {\n  lab.message(lab.item(v_event_args, 0));\n});');
  await source.press('c');
  assert.equal(await chat.count(),0,'typing C in the editor is not intercepted');
  // Restore the edited example after typing the avoidance probe.
  await source.fill('lab.on("chat", "build", (v_event_args, v_event_position) => {\n  lab.message(lab.item(v_event_args, 0));\n});');
  await button('実行').click();
  await lab.locator('.code-lab-runtime-state').filter({hasText:/イベント待ち/}).waitFor();
  await button('ゲームへ').click();
  await lab.waitFor({state:'detached'});

  await page.keyboard.press('c');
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

  await page.keyboard.press('c');
  await command.fill('/lab build "Received from C"');
  await page.screenshot({path:join(output,'code-lab-world-chat.png')});
  await command.press('Enter');
  await chat.waitFor({state:'detached'});
  await entry.click();
  await button('ワールド').click();
  await lab.getByText('Received from C',{exact:true}).waitFor();
  assert.equal(await lab.getByText('Received from C',{exact:true}).count(),1,'exactly one handler dispatch');
  assert.equal(await lab.getByText('Cancelled',{exact:true}).count(),0,'Escape never submits the draft');
  await page.screenshot({path:join(output,'code-lab-world-chat-result.png')});
  await button('ゲームへ').click();
  await page.keyboard.press('Shift+c');
  assert.equal(await chat.count(),0,'Shift+C remains reserved for descending');
  assert.deepEqual(errors,[]);
  console.log('PASS C from the live world, input focus, invalid/cancel, /lab command argument and actual event handler once');
}finally{await browser.close();}
