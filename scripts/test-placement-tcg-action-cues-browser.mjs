/** Placement event feedback regression exercised through the real App route. */
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';

const origin=process.env.APP_URL||'http://127.0.0.1:4197/';
assert(['127.0.0.1','localhost','[::1]'].includes(new URL(origin).hostname),'Use an anonymous local app, never a live service');
const out=process.env.QA_OUTPUT||'/tmp/placement-tcg-action-cues';
await mkdir(out,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:[
 '--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--disable-software-rasterizer',
 '--num-raster-threads=1','--renderer-process-limit=1','--mute-audio',
]});
const report={viewports:{},route:[],pageErrors:[]};
const b=(p,name)=>p.getByRole('button',{name,exact:true});
async function dismiss(p) {
 for (const name of ['あとで','後で','ランキングに参加しない','あとで決める']) {
  const ctl=p.getByText(name,{exact:true}).filter({visible:true}).first();
  if(await ctl.isVisible())await ctl.click({timeout:1200}).catch(()=>{});
 }
}
async function openRoute(p){
 await p.goto(origin,{waitUntil:'domcontentloaded',timeout:90_000});
 const menu=b(p,'ミニゲーム');
 await menu.waitFor({timeout:70_000});
 for(let i=0;i<6;i++){
   await dismiss(p);
   if(await menu.click({timeout:2200}).then(()=>true,()=>false))break;
 }
 await p.locator('button[data-mini-game-id=LEARNING_TCG]').click();
 const mode=b(p,'この条件で開始');
 for(let i=0;i<8;i++){await dismiss(p);if(await mode.isVisible())break;await p.waitForTimeout(160);}
 if(!await mode.isEnabled())await p.getByRole('button',{name:/1ケタのたし算/}).first().click();
 await mode.click();
 const cover=p.locator('.illustrated-mini-entry');
 await cover.waitFor();
 const start=cover.locator('button').filter({hasText:/はじめる|開始|START/i}).first();
 assert(await start.isVisible(), (await cover.innerText()).slice(0,800));
 await start.click();
 await p.locator('.placement-tcg-shell.is-start').waitFor();
 report.route.push('App → mini-game selector → problem selector → illustrated title → Tactical Classroom');
}
const choice = (p, n) => p.locator(`[data-tcg-placement-lane="${n}"]`);
const unit = p => p.locator('.placement-tcg-hand .placement-tcg-card.kind-unit:not(.is-disabled)').first();
const whichEnd = p => p.locator('[data-tcg-end-turn]:visible');
const viewGeometry = p => p.evaluate(() => {
 const rect=e=>{if(!e) return null; const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,bot:r.bottom,right:r.right};};
 const find=s=>document.querySelector(s);
 const control=Array.from(document.querySelectorAll('[data-tcg-end-turn]')).find(e=>e.getClientRects().length);
 const lanes=[...document.querySelectorAll('[data-tcg-placement-lane]')].map(rect);
 return { board:rect(find('.placement-tcg-board')), hand:rect(find('.placement-tcg-hand-zone')), footer:rect(find('[data-tcg-action-footer]')),
  control:rect(control), lanes, y:innerHeight,x:innerWidth, width:document.documentElement.scrollWidth };
});

async function openBattle(p, date = '2026-12-03T05:30:06Z') {
 await p.clock.setFixedTime(new Date(date));
 await openRoute(p);
 await p.getByRole('button',{name:/^NEW RUN/}).click();
 await p.locator('.placement-tcg-board').waitFor();
 await unit(p).waitFor();
}
const contexts=[];
try {
 for(const [w,h] of [[1280,800],[390,844],[844,390]].filter(([w])=>!process.env.QA_ONLY||Number(process.env.QA_ONLY)===w)) {
  const context=await browser.newContext({viewport:{width:w,height:h},locale:'ja-JP',hasTouch:w<961,reducedMotion:w===844?'reduce':'no-preference',serviceWorkers:'block'});
  contexts.push(context);
  await context.route(/^https?:\/\//,route=>new URL(route.request().url()).origin===new URL(origin).origin ? route.continue() : route.abort());
  await context.addInitScript(()=>{
   localStorage.setItem('pixel_spire_clear_count_v1','7');
   localStorage.setItem('pixel_spire_student_profile_v1',JSON.stringify({grade:'小学5年生',name:'',schoolYear:2026}));
   localStorage.setItem('learning_rogue_online_ranking_initial_prompt_declined_v1','1');
   localStorage.setItem('pixel_spire_language_mode_v1','JAPANESE');
   window.__testPads=[null];navigator.getGamepads=()=>window.__testPads;
  });
  const p=await context.newPage();p.setDefaultTimeout(20_000);
  p.on('pageerror',e=>report.pageErrors.push(e.message));
  await openBattle(p);
  const first=unit(p);
  const act=async locator=> w<961 ? locator.tap() : locator.click();
  const fx=p.locator('.placement-tcg-lane-fx');
  const owned=p.locator('.placement-tcg-board-half.player .placement-tcg-lane').nth(2);
  const opposed=p.locator('.placement-tcg-board-half.enemy .placement-tcg-lane').nth(2);
  await act(first);
  const geom=await viewGeometry(p);
  assert(geom.board.bot<=geom.hand.y+1,'No board/hand overlap');
  if(w<961) assert(geom.hand.bot<=geom.footer.y+1 && geom.footer.bot<=h+1,'No hand/footer overlap');
  await act(choice(p,2));
  await owned.locator('.placement-tcg-lane-fx.deploy').waitFor();
  assert.equal(await fx.count(),1);
  assert.equal(await fx.innerText(),'ユニット配置');
  if(w===390) await p.screenshot({path:join(out,'390-confirmed-deploy.png')});
  await act(whichEnd(p));
  await p.waitForFunction(()=>document.querySelector('.placement-tcg-field-status b')?.textContent==='PLAYER PHASE'&&document.querySelector('.placement-tcg-field-status span')?.textContent==='TURN 02');
  const authoritativeLog=p.locator('.placement-tcg-player-panel .placement-tcg-log p');
  assert((await authoritativeLog.allTextContents()).some(text=>text.includes('CPU：豊作の秋を使用')));
  assert.equal(await fx.count(),1,'An event only marks its acting side');
  assert.equal(await p.locator('.placement-tcg-board-half.enemy .placement-tcg-lane-fx').innerText(),'イベント使用');
  await act(owned.locator('[role="button"],button').filter({hasText:'READY'}).first());
  await opposed.locator('.placement-tcg-lane-fx.impact').waitFor();
  assert.equal(await fx.count(),2);
  const source=owned.locator('.placement-tcg-lane-fx.attack');
  const target=opposed.locator('.placement-tcg-lane-fx.impact');
  assert.match(await source.innerText(),/^⚔ 攻撃値 [0-9]+$/);
  assert.equal(await target.innerText(),'ライフへ攻撃');
  assert.equal(await p.locator('.placement-tcg-opponent-panel .placement-tcg-life b').innerText(),'18 / 20');
  const motion=await target.evaluate(el=>({animation:getComputedStyle(el).animationName,pointer:getComputedStyle(el).pointerEvents}));
  assert.deepEqual(motion,{animation:w===844?'none':'placement-tcg-lane-marker',pointer:'none'});
  report.viewports[`${w}x${h}`]={motion,attack:await target.innerText(),geometry:geom};
  await p.screenshot({path:join(out,`${w}-confirmed-attack.png`)});
  await p.waitForFunction(()=>document.querySelectorAll('.placement-tcg-lane-fx').length===0);
  assert(await whichEnd(p).isEnabled(),'Effects do not gate play');
  // Only the local clock fixes the seed. A fresh normal run then reaches the
  // shielded defender through one placement and the actual built-in CPU turn.
  await openBattle(p,'2026-12-03T05:31:10Z');
  const lane = w===390 ? 2 : 0;
  const playerLane=p.locator('.placement-tcg-board-half.player .placement-tcg-lane').nth(lane);
  const cpuLane=p.locator('.placement-tcg-board-half.enemy .placement-tcg-lane').nth(lane);
  const attacker=playerLane.locator('.placement-tcg-unit-chip');
  const defender=cpuLane.locator('.placement-tcg-unit-chip');
  await act(unit(p));
  await act(choice(p,lane));
  await act(whichEnd(p));
  await p.waitForFunction(()=>document.querySelector('.placement-tcg-field-status b')?.textContent==='PLAYER PHASE'&&document.querySelector('.placement-tcg-field-status span')?.textContent==='TURN 02');
  assert.equal(await attacker.locator('strong').innerText(),'図書委員');
  assert.equal(await defender.locator('strong').innerText(),'購買部の用心棒');
  const unitSnapshot=async()=>({
   myHp:await attacker.locator('.health').innerText(),
   cpuHp:await defender.locator('.health').innerText(),
   shield:await defender.locator('.shield').count()?await defender.locator('.shield').innerText():null,
   life:await p.locator('.placement-tcg-opponent-panel .placement-tcg-life b').innerText(),
  });
  const before=await unitSnapshot();
  assert.deepEqual(before,{myHp:'♥ 3/5',cpuHp:'♥ 4/4',shield:'◆ 1',life:'20 / 20'});
  if(w===844) await p.screenshot({path:join(out,'844-unit-before.png')});
  await act(attacker);
  const unitSrc=playerLane.locator('.placement-tcg-lane-fx.attack');
  const unitTarget=cpuLane.locator('.placement-tcg-lane-fx.impact');
  await unitTarget.waitFor();
  assert.equal(await unitSrc.innerText(),'⚔ 攻撃値 2');
  assert.equal(await unitTarget.innerText(),'ユニットへ攻撃');
  assert.equal(await fx.count(),2,'Only the attacking and defending lane are marked');
  const after=await unitSnapshot();
  assert.deepEqual(after,{myHp:'♥ 2/5',cpuHp:'♥ 3/4',shield:null,life:'20 / 20'});
  assert.equal(await unitTarget.evaluate(el=>getComputedStyle(el).animationName),motion.animation);
  await p.screenshot({path:join(out,`${w}-shielded-unit-attack.png`)});
  await p.waitForFunction(()=>document.querySelectorAll('.placement-tcg-lane-fx').length===0);
  assert.deepEqual(await unitSnapshot(),after,'Marker expiry does not change the confirmed combat result');
  assert(await whichEnd(p).isEnabled());
  report.viewports[`${w}x${h}`].shieldedUnit={lane:lane+1,before,after};
  await context.close();
 }
 assert.deepEqual(report.pageErrors,[]);
 console.log('PASS actual deploy and attack feedback', Object.keys(report.viewports));
} finally {
 await writeFile(join(out,'results.json'),JSON.stringify(report,null,2));
 await Promise.all(contexts.map(c=>c.close().catch(()=>{})));
 await browser.close();
}
