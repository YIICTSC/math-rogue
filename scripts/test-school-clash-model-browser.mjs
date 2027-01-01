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
  // the toon model's dependencies are first discovered. Re-enter through the actual chooser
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
  const canvas=match.locator('canvas[data-model-revision="clash-original-art-toon-v5"]');await canvas.waitFor({timeout:90000});
  await page.waitForFunction(()=>document.querySelector('[data-school-clash="match"]')?.getAttribute('data-model-ready')==='true');
  await page.waitForFunction(()=>document.querySelector('[data-match-phase]')?.getAttribute('data-match-phase')==='fight');
  assert.equal(await canvas.getAttribute('data-fighter-roster'),team[0]+':'+team[1]+','+team[2]+':'+team[3]);
  const info=await canvas.evaluate(c=>({w:c.width,h:c.height,ctx:!!c.getContext('webgl2')||!!c.getContext('webgl')}));
  assert.ok(info.w>100&&info.h>100&&info.ctx,JSON.stringify(info));
  seen.add(team[0]);seen.add(team[2]);await page.screenshot({path:proof+'/models-'+name+'-idle.png'});
  // Both rendering iteration and game logic must advance while the new meshes are active.
  const snapshot=()=>match.evaluate(n=>({
    ticks:Number(n.getAttribute('data-ticks')),x:Number(n.getAttribute('data-player-x')),cpu:Number(n.getAttribute('data-cpu-x')),hp:Number(n.getAttribute('data-cpu-hp')),pose:n.getAttribute('data-player-pose')
  }));
  const before=await snapshot();
  // Wait for real distance and fixed-step progress, not elapsed wall time.
  // SwiftShader can be much slower with physical materials than a hardware
  // GPU. A timed key hold must not end before the dummy is actually in reach.
  await page.keyboard.down('KeyD');
  try{await page.waitForFunction(()=>{const n=document.querySelector('[data-school-clash="match"]');return n&&Math.abs(Number(n.getAttribute('data-player-x'))-Number(n.getAttribute('data-cpu-x')))<.88;},null,{timeout:90000});}
  finally{await page.keyboard.up('KeyD');}
  const reach=await snapshot();assert.ok(reach.ticks>before.ticks&&Math.abs(reach.x-before.x)>.3&&Math.abs(reach.cpu-reach.x)<.9,JSON.stringify({before,reach}));
  let hit=false;
  for(let attempt=0;attempt<3&&!hit;attempt++){
   const start=await snapshot();
   assert.ok(Math.abs(start.cpu-start.x)<.95,'dummy must actually be inside light range: '+JSON.stringify(start));
   await page.keyboard.press('KeyJ');
   await page.waitForFunction(t=>{const n=document.querySelector('[data-school-clash="match"]');return n&&(Number(n.getAttribute('data-cpu-hp'))<100||Number(n.getAttribute('data-ticks'))>=t+27);},start.ticks,{timeout:90000});
   const end=await snapshot();hit=end.hp<100;console.log(name,'light attempt',attempt+1,JSON.stringify({start,end}));
  }
  assert.ok(hit,'actual light hit: '+JSON.stringify(await snapshot()));
  // Use observed tick/pose state to capture an actual heavy attack, rather
  // than taking the screenshot before a slower browser consumes the input.
  const active=await snapshot();
  await page.waitForFunction(t=>Number(document.querySelector('[data-school-clash="match"]').getAttribute('data-ticks'))>=t+26,active.ticks,{timeout:90000});
  const heavy=await snapshot();await page.keyboard.press('KeyK');
  await page.waitForFunction(t=>{const n=document.querySelector('[data-school-clash="match"]');return n.getAttribute('data-player-pose')==='heavy'||Number(n.getAttribute('data-ticks'))>=t+20;},heavy.ticks,{timeout:90000});
  assert.equal((await snapshot()).pose,'heavy','actual heavy attack pose');
  await page.screenshot({path:proof+'/models-'+name+'-attack.png'});
  await page.getByRole('button',{name:/^(一時停止|Pause)$/}).click();await page.getByRole('button',{name:/^(キャラ選択へ|Character select)$/}).click();await setup.waitFor({timeout:90000});
  assert.deepEqual(errors,[]);await page.close();console.log(name, 'actual 3D revision '+team.join('/')+' combat and control PASS');
 }
 assert.deepEqual([...seen].sort(),[0,1,2,3,4,5]);
 console.log('All six sculpted fighter models rendered in actual matches: PASS');
}finally{await browser.close();}
