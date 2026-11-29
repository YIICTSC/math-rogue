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
  assert.deepEqual(errors,[]);
  await page.setViewportSize({width:390,height:844});
  await button('ブロック一覧').click();await tray.waitFor({state:'visible'});
  await button('作品').click();await tray.waitFor({state:'hidden'});
  await button('閉じる').click();
  await page.setViewportSize({width:844,height:390});
  await button('ブロック一覧').click();await tray.waitFor({state:'visible'});
  await button('教材').click();await tray.waitFor({state:'hidden'});
  await button('閉じる').click();
  assert.deepEqual(errors,[]);
  console.log('PASS: modal layering, six-direction dropdown, JS conversion, mobile portrait and landscape.');
}finally{await browser?.close();}
