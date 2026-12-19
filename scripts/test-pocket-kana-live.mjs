import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const url='https://yiictsc.github.io/math-rogue/';
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await browser.newPage({viewport:{width:1100,height:790},locale:'ja-JP',serviceWorkers:'block'});
const game='[data-mini-game-id="AFTER_SCHOOL_RUSH"]';
const lobby=p.getByRole('button',{name:/ミックスラッシュ|みっくすらっしゅ|Mix Rush/});
const saved={
 'learning-rogue:after-school-rush:best:v1':'1350',
 'learning-rogue:after-school-rush:story:v1':'[1,2,3,0,0,0,0,0,0]',
 'learning-rogue:hopper-spire:v1':'{"v":1,"encountered":true,"best":4}',
 'learning-rogue:licensed-pocket-wave:v1':'{"v":1,"entries":{"lab/pocket-joinery":{"best":11},"yard/pocket-maze-rider":{"best":4}}}'
};
await p.addInitScript(data=>{
 if(window!==top||sessionStorage.getItem('dot-rush-fixture'))return;
 sessionStorage.setItem('dot-rush-fixture','1');
 for(const [k,v] of Object.entries(data))localStorage.setItem(k,v);
 localStorage.setItem('learning_rogue_recent_mini_game_v1','AFTER_SCHOOL_RUSH');
 localStorage.setItem('pixel_spire_language_mode_v1','HIRAGANA');
 localStorage.setItem('pixel_spire_first_adventure_started_v1','true');
},saved);
const seen=()=>p.evaluate(data=>Object.fromEntries(Object.keys(data).map(k=>[k,localStorage.getItem(k)])),saved);
const enterList=async(q)=>{
 await p.goto(url+q,{waitUntil:'domcontentloaded',timeout:95000});
  let entered=false;
 for(let i=0;i<65;i++){
  const notice=p.locator('[role=dialog][aria-labelledby=web-play-limit-title]');
  if(await notice.isVisible()){await notice.getByRole('button').click();continue;}
  const grade=p.locator('[data-gamepad-initial-scope="student-grade"] [data-gamepad-zone="student-grade-options"][data-gamepad-order="0"]').first();
  if(await grade.isVisible()&&await grade.click({timeout:1300}).then(()=>true,()=>false))continue;
  const next=p.getByRole('button',{name:/^(あとで|後で|あとで決める|あとで きめる|ランキングに参加しない|ランキングに さんかしない)$/}).first();
  if(await next.isVisible()&&await next.click({timeout:1200}).then(()=>true,()=>false))continue;
  const mini=p.getByRole('button',{name:/^(ミニゲーム|みにげーむ)$/}).first();
  if(await mini.isVisible()){
   if(!q.includes('adminDebug')){assert.equal(await p.locator('[data-recent-mini-game-id=AFTER_SCHOOL_RUSH]').count(),0);assert.equal(await p.locator('.asr-root').count(),0);}
   if(!q.includes('adminDebug')) assert.equal(await p.getByRole('button',{name:/ミニゲームラッシュ|みにげーむらっしゅ|After School Rush|Mix Rush/}).count(),0,'old Rush recent shortcut must stay off on title');
   if(await mini.click({timeout:1500}).then(()=>true,()=>false)){entered=true;break;}
  }
  await p.waitForTimeout(400);
 }
 assert(entered,'ordinary game title did not show mini-game entrance');

};
try{
 await enterList('');
 assert.equal(await p.locator(game).count(),0,'not even a locked ordinary card should appear');
 assert.equal(await lobby.count(),0,'no normal lobby');
 assert.deepEqual(await seen(),saved);
 console.log('NORMAL CARD HIDES with seeded former recent/progress');
 for(const q of ['?play=after-school-rush','?play=mix-rush','?play=AFTER_SCHOOL_RUSH','?screen=MINI_GAME_AFTER_SCHOOL_RUSH','?play=after-school-rush&miniGame=AFTER_SCHOOL_RUSH&debug=1']){
  await enterList(q);
  assert.equal(await p.locator(game).count(),0);
  assert.equal(await lobby.count(),0);
  assert.deepEqual(await seen(),saved);
  console.log('NORMAL URL DENIED',q);
 }
 await enterList('?adminDebug=1');
 const card=p.locator(game);await card.click({timeout:12000});
 const picker=p.locator('[data-gamepad-initial-scope^=mode-selection-]').first();await picker.waitFor({timeout:15000});
 const math=picker.getByRole('button',{name:/^(計算|けいさん)$/}).first();
 if(await math.isVisible())await math.click();
 await picker.getByRole('button',{name:/1(?:けた|ケタ).*(?:たしざん|たし算)/}).first().click({timeout:12000});
 await picker.getByRole('button',{name:/この(?:条件|じょうけん)で\s*(?:開始|かいし|はじめる)/}).first().click({timeout:12000});
 await lobby.waitFor({timeout:12000});
 await p.getByRole('button',{name:'おだいずかん',exact:true}).click();
 await p.locator('.asr-chapter-tabs button').nth(5).click();
 const entry=p.locator('[data-asr-library-entry="lab/pocket-joinery"]');
 await entry.click({timeout:8000});
 await p.locator('[data-joinery-phase="0"]').waitFor({timeout:12000});
 await p.locator('.joinery-pilot').getByRole('button',{name:/^(戻る|もどる)$/}).click({timeout:8000});
 await entry.waitFor({timeout:8000});
 assert.deepEqual(await seen(),saved);
 console.log('OFFICIAL DEBUG minigame to real subject picker, Mix Rush, discovered library title/return; 4 fixture progress records byte-identical');
 await p.getByRole('button',{name:/タイトルへ/}).click();
 await lobby.click();await p.locator('.asr-action-stage').waitFor({timeout:10000});
 console.log('OFFICIAL DEBUG Mix Rush actually starts');
 await enterList('');
 assert.equal(await p.locator(game).count(),0,'debug query must not leak after returning to normal');
 assert.deepEqual(await seen(),saved);
 console.log('NORMAL AFTER DEBUG STILL HIDDEN');
}finally{await browser.close();}
