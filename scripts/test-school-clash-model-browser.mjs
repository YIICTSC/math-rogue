import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdir} from 'node:fs/promises';
const base=process.env.CLASH_QA_BASE||'http://127.0.0.1:5189/';
const proof=process.env.CLASH_QA_PROOF||'/tmp/clash-proof';
await mkdir(proof,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
try{
 const seen=new Set();
 for(const [name,width,height,arena,team] of [['desktop',1200,720,0,[0,1,2,3]],['portrait',390,844,1,[1,2,4,5]],['landscape',844,390,0,[3,4,5,0]]]){
  const page=await browser.newPage({viewport:{width,height},locale:'ja-JP',hasTouch:name!=='desktop',isMobile:name!=='desktop'}),errors=[];
  page.on('pageerror',e=>errors.push(String(e)));
  await page.goto(base+'?adminDebug=1&gamepadTestScreen=MINI_GAME_SELECT',{waitUntil:'domcontentloaded',timeout:180000});
  const entry=page.locator('[data-mini-game-id="SCHOOL_CLASH"]'),setup=page.locator('[data-school-clash="setup"]');
  // A cold Vite dependency optimization may reload the dev page once as
  // RoomEnvironment is first discovered. Re-enter through the actual chooser
  // only if it genuinely reappears; never bypass the app or pass without setup.
  for(let attempt=0;attempt<3;attempt++){
   if(await setup.isVisible())break;
   await entry.waitFor({timeout:150000});await entry.click();
   try{await setup.waitFor({timeout:20000});break;}catch(err){if(attempt===2||!await entry.isVisible())throw err;}
  }
  await setup.waitFor({timeout:90000});
  for(let i=0;i<team.length;i++){await setup.locator('[data-team-slot="'+i+'"]').click();await setup.locator('[data-roster="'+team[i]+'"]').click();}
  await setup.locator('select').first().selectOption(String(arena));await setup.getByRole('button',{name:/^(練習|Training)$/}).click();
  const match=page.locator('[data-school-clash="match"]');await match.waitFor();
  const canvas=match.locator('canvas[data-model-revision="clash-anime-photo-v4"]');await canvas.waitFor({timeout:90000});
  await page.waitForFunction(()=>document.querySelector('[data-school-clash="match"]')?.getAttribute('data-model-ready')==='true');
  await page.waitForFunction(()=>document.querySelector('[data-match-phase]')?.getAttribute('data-match-phase')==='fight');
  assert.equal(await canvas.getAttribute('data-fighter-roster'),team[0]+':'+team[1]+','+team[2]+':'+team[3]);
  const info=await canvas.evaluate(c=>({w:c.width,h:c.height,ctx:!!c.getContext('webgl2')||!!c.getContext('webgl')}));
  assert.ok(info.w>100&&info.h>100&&info.ctx,JSON.stringify(info));
  seen.add(team[0]);seen.add(team[2]);await page.screenshot({path:proof+'/models-'+name+'-idle.png'});
  // Both rendering iteration and game logic must advance while the new meshes are active.
  const before=+(await match.getAttribute('data-ticks'));const px=+(await match.getAttribute('data-player-x'));
  await page.keyboard.down('KeyD');await page.waitForFunction(x=>+document.querySelector('[data-player-x]').getAttribute('data-player-x')>x+.3,px,{timeout:20000});await page.keyboard.up('KeyD');
  assert.ok(+(await match.getAttribute('data-ticks'))>before);
  for(let i=0;i<8&&+(await match.getAttribute('data-cpu-hp'))===100;i++){
   await page.keyboard.down('KeyD');await page.waitForTimeout(500);await page.keyboard.up('KeyD');await page.keyboard.press('KeyJ');await page.waitForTimeout(650);
  }
  assert.ok(+(await match.getAttribute('data-cpu-hp'))<100,'actual light hit');
  await page.keyboard.press('KeyK');await page.waitForTimeout(240);await page.screenshot({path:proof+'/models-'+name+'-attack.png'});
  await page.getByRole('button',{name:/^(一時停止|Pause)$/}).click();await page.getByRole('button',{name:/^(キャラ選択へ|Character select)$/}).click();await setup.waitFor({timeout:90000});
  assert.deepEqual(errors,[]);await page.close();console.log(name, 'actual 3D revision '+team.join('/')+' combat and control PASS');
 }
 assert.deepEqual([...seen].sort(),[0,1,2,3,4,5]);
 console.log('All six sculpted fighter models rendered in actual matches: PASS');
}finally{await browser.close();}
