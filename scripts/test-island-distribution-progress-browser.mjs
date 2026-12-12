import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright';

// Full app, not component stubs. No progress, accounts, assignment, or save seeded.
const url=process.env.APP_URL||'http://127.0.0.1:4190/';
const output=process.env.QA_OUTPUT||'/tmp/gakuro-island-unit-progress';
await mkdir(output,{recursive:true});
const key='pixel_spire_mode_correct_counts_v1',mode='MATH_G1_U05';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:[
 '--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader',
 '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1',
]});
const context=await browser.newContext({viewport:{width:1280,height:800},locale:'ja-JP',serviceWorkers:'block'});
await context.addInitScript(()=>{
 if(!localStorage.getItem('pixel_spire_language_mode_v1'))localStorage.setItem('pixel_spire_language_mode_v1','JAPANESE');
});
const page=await context.newPage();page.setDefaultTimeout(24000);
const results={},errors=[];page.on('pageerror',e=>errors.push(String(e)));
const btn=(name,scope=page)=>scope.getByRole('button',{name}).first();
const later=()=>btn(/^(Decide Later|あとで決める|あとで|後で)$/);
const maybe=async(selector,wait=1600)=>selector.waitFor({timeout:wait}).then(async()=>{await selector.click();return true;},()=>false);
const counts=()=>page.evaluate(({key,mode})=>Number(JSON.parse(localStorage.getItem(key)||'{}')[mode]||0),{key,mode});
const badge=(scope=page)=>btn(/あわせていくつ[（(]たしざん[）)]/,scope);
const main=async()=>{
 await maybe(later());
 await btn(/^問題$|^Question$/).click({timeout:65000});
 await maybe(later());
 await maybe(btn(/^通常問題$|^Normal Problems$/));
 await maybe(btn(/^算数(・数学)?$|^Math$|^さんすう$/));
 await badge().waitFor();
};
const island=async()=>{
 await maybe(later());
 const open=btn(/^ミニゲーム$|^Mini-games$/);
 if(await open.isVisible())await open.click();
 if(await maybe(later())&&await open.isVisible())await open.click();
 await page.locator('button[data-mini-game-id=GAKURO_ISLAND]').click();
 const picker=page.locator('[data-island-problem-entry]');
 await picker.waitFor({timeout:50000});
 await maybe(btn(/^通常問題$|^Normal Problems$/,picker));
 await maybe(btn(/^算数(・数学)?$|^Math$|^さんすう$/,picker));
 await badge(picker).waitFor();
 return picker;
};
async function answer(scope,expected){
 const board=scope.locator('button.unit-board-close').or(btn(/^(Back to question|もんだいにもどる|板書を閉じる)$/,scope)).first();
 await maybe(board,4500);
 // Read the visible prompt, not the page body (hints and other labels can
 // contain unrelated numbers). This unit includes a concept check as well
 // as sums, and both are legitimate first questions in a fresh game.
 const prompt=scope.locator(':is(.basic-challenge-question, .general-challenge-question) h3:visible');
 const q=(await prompt.innerText()).normalize('NFKC').trim();
 const nums=q.match(/\d+/g)?.map(Number)??[];
 let n,choice;
 if(/^あわせて\s*いくつを\s*きく\s*とき[、,]\s*することは[?？]$/.test(q)){
  n='ぜんぶ かぞえる';
  choice=btn(/^ぜんぶ\s*かぞえる$/,scope);
 }else{
  assert.equal(nums.length,2,`expected 2 addends in ${q}`);
  n=nums[0]+nums[1];
  choice=btn(new RegExp('^'+n+'(?:[ぁ-んァ-ヶ一-龠]+)?$'),scope);
 }
 await maybe(board,500);
 await choice.click();
 await page.waitForFunction(({key,mode,expected})=>Number(JSON.parse(localStorage.getItem(key)||'{}')[mode]||0)===expected,{key,mode,expected});
 return {q,n,count:await counts()};
}
try{
 await page.goto(url,{waitUntil:'domcontentloaded',timeout:100000});
 // The first title deliberately hides the standalone problem and mini-game
 // buttons, even with a grade set. Start and back out of the real adventure
 // to reach the returning-player title without seeding any correct answers.
 const firstTitle=page.locator('[data-first-adventure-title="true"]');
 const adventure=firstTitle.locator('[data-first-adventure-action="true"]');
 await adventure.click({timeout:65000});
 const grade=page.locator('[data-gamepad-initial-scope="student-grade"]');
 await grade.getByRole('button',{name:'日本語',exact:true}).click();
 await grade.locator('[data-gamepad-zone="student-grade-options"][data-gamepad-order="0"]').click();
 const modePicker=page.locator('[data-gamepad-initial-scope^="mode-selection-"]');
 await modePicker.waitFor();
 assert.equal(await counts(),0,'starting the adventure does not answer the tested unit');
 await modePicker.getByRole('button',{name:'戻る',exact:true}).last().click();
 await firstTitle.waitFor({state:'detached'});
 await main();
 assert.equal(await counts(),0);
 await badge().click();
 await btn(/^チャレンジ開始[！!]?$|^Start Challenge!$/).click();
 await page.locator('.problem-challenge-active-header').waitFor();
 results.mainAnswer=await answer(page,1);console.log('Main correct:',results.mainAnswer);
 await btn(/^終了$|^End$|^Quit$/).click();
 await maybe(btn(/^戻る$|^Back$/),6000);
 const picker=await island();
 results.islandBefore=await badge(picker).innerText();
 assert.match(results.islandBefore,/1\/100/);console.log('Island reads main count:',results.islandBefore);
 await page.screenshot({path:join(output,'01-island-inherits-main.png')});
 await badge(picker).click();
 await btn(/この条件で開始|Start with|このじょうけんではじめる/i,picker).click();
 await btn(/^はじめから$|^Start a new island$/).click();
 await btn(/^島へ出発$|^Travel to the island$/).click();
 await page.locator('[data-island-phase=field]').waitFor();
 await page.locator('.island-study-start').click();
 const study=page.locator('[data-island-study]');
 await study.waitFor();
 results.islandAnswer=await answer(study,2);console.log('Island correct:',results.islandAnswer);
 await page.locator('[data-island-study][data-island-question="2"]').waitFor();
 assert.equal(await counts(),2,'exactly one increment despite rerender and next question');
 await page.screenshot({path:join(output,'02-island-answer-next.png')});
 await btn(/島へ戻る|Back to island|しまへ もどる/,study).click();
 await btn(/^島のタイトルへ$|^Island title$|しまの タイトルへ/).click();
 await btn(/^ミニゲームへ戻る$|^Back to mini-games$|ミニゲームへ もどる/).click();
 const reentry=await island();
 results.islandAfter=await badge(reentry).innerText();
 assert.match(results.islandAfter,/2\/100/);
 await page.screenshot({path:join(output,'03-island-reentry.png')});
 await btn(/^戻る$|^Back$|^もどる$/,reentry).click();
 const selector=page.locator('.mini-game-select-grid').first();
 await selector.waitFor();
 await btn(/^戻る$|^Back$|タイトルへ|Title screen|ミニゲーム選択を閉じる/).click();
 await main();
 results.mainAfter=await badge().innerText();
 assert.match(results.mainAfter,/2\/100/);
 assert.equal(await counts(),2);
 await page.screenshot({path:join(output,'04-main-shows-island-answer.png')});
 const slot=async()=>page.evaluate(()=>{
  const s=JSON.parse(localStorage.getItem('gakuro-island-save-v1')||'null')?.state;
  return s?{name:s.name,seed:s.seed,mode:s.mode,position:s.position,inventory:s.inventory}:null;
 });
 const sameSave=await slot();assert(sameSave);
 // Advance only the test browser calendar, then really reload on the same origin.
 // This does not modify the stored save or awarded progression.
 await page.clock.setFixedTime(Date.now()+26*60*60*1000);
 await page.reload({waitUntil:'domcontentloaded',timeout:100000});
 assert.equal(await firstTitle.count(),0);
 const continuation=await island();
 results.nextDayIsland=await badge(continuation).innerText();
 assert.match(results.nextDayIsland,/2\/100/);
 await badge(continuation).click();
 await btn(/この条件で開始|Start with|このじょうけんではじめる/i,continuation).click();
 await btn(/^(つづきから|Continue)/).click();
 await page.locator('[data-island-phase=field]').waitFor();
 assert.deepEqual(await slot(),sameSave);
 assert.equal(await counts(),2);
 results.nextDaySameSave=true;
 console.log('PASS fresh grade, main→Island→main progress 0→1→2, next-day same-origin reload and resume');
 assert.deepEqual(errors,[]);
 console.log(results);
}catch(e){results.error=String(e);results.screen=(await page.locator('body').innerText().catch(()=>'' )).slice(0,2800);await page.screenshot({path:join(output,'failure.png')}).catch(()=>{});throw e;}
finally{await writeFile(join(output,'results.json'),JSON.stringify({results,errors},null,2));await browser.close();}
