import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdir} from 'node:fs/promises';
const base=process.env.CLASH_QA_BASE||'http://127.0.0.1:5189/';
const proof=process.env.CLASH_QA_PROOF||'/tmp/clash-proof';
await mkdir(proof,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage']});
try{
 for(const [name,width,height] of [['desktop',1200,720],['portrait',390,844],['landscape',844,390]]){
 const page=await browser.newPage({viewport:{width,height},locale:'ja-JP',hasTouch:name!=='desktop',isMobile:name!=='desktop'});
 const errors=[];page.on('pageerror',e=>{errors.push(String(e));console.log('PAGE ERROR',String(e))});page.on('console',m=>{if(m.type()==='error'&&m.text().includes('WebGL'))console.log(m.text())});
 await page.goto(base+'?adminDebug=1&gamepadTestScreen=MINI_GAME_SELECT',{waitUntil:'domcontentloaded',timeout:180000});
 const entry=page.locator('[data-mini-game-id="SCHOOL_CLASH"]');
 try{await entry.waitFor({timeout:120000});}catch(error){console.log('ENTRY MISSING',await page.locator('body').innerText().catch(()=>''));await page.screenshot({path:proof+'/'+name+'-entry-failed.png'});throw error;}await entry.click();
 const setup=page.locator('[data-school-clash="setup"]');await setup.waitFor({timeout:60000});
 await page.locator('[data-roster="0"]').click();await page.locator('[data-roster="1"]').click();
 await page.screenshot({path:proof+'/'+name+'-select.png',animations:'disabled'});
 await setup.getByRole('button',{name:/^(練習|Training)$/}).click();
 const match=page.locator('[data-school-clash="match"]');
 await match.waitFor();await page.waitForFunction(()=>document.querySelector('[data-school-clash="match"]')?.getAttribute('data-model-ready')==='true',null,{timeout:90000});
 await page.waitForFunction(()=>document.querySelector('[data-match-phase]')?.getAttribute('data-match-phase')==='fight');
 const get=(key)=>match.getAttribute('data-'+key);
 await page.screenshot({path:proof+'/'+name+'-arena.png'});console.log('ready-state',name,await get('player-x'),await get('cpu-x'),await get('ticks'));const starting=+(await get('player-x'));await page.keyboard.down('KeyD');for(let j=0;j<20&&+(await get('player-x'))<.5;j++){await page.waitForTimeout(750);console.log('move-state',name,await get('player-x'),await get('cpu-x'),await get('ticks'),await get('player-pose'));}await page.keyboard.up('KeyD');await page.screenshot({path:proof+'/'+name+'-moved.png'});assert.ok(+(await get('player-x'))>starting);
 for(let i=0;i<7&&+(await get('cpu-hp'))===100;i++){await page.keyboard.press('KeyJ');await page.waitForTimeout(900);}
 await page.screenshot({path:proof+'/'+name+'-first-hit.png'});console.log('hit-state',name,await get('cpu-hp'),await get('player-x'),await get('cpu-x'),await get('player-pose'),await get('ticks'));assert.ok(+(await get('cpu-hp'))<100);
 await page.screenshot({path:proof+'/'+name+'-match.png',animations:'disabled'});
 const bounds=await page.locator('.clash-key').evaluateAll(ns=>ns.map(n=>{const r=n.getBoundingClientRect();return [r.x,r.y,r.right,r.bottom]}));assert.equal(bounds.length,10);assert.ok(bounds.every(([x,y,r,b])=>x>=0&&y>=0&&r<=width+1&&b<=height+1),JSON.stringify(bounds));
 await page.locator('[data-input="assist"]').click();await page.waitForTimeout(500);await page.screenshot({path:proof+'/'+name+'-assist.png'});
 await page.getByRole('button',{name:/^(一時停止|Pause)$/}).click();await page.getByRole('button',{name:/^(再開|Resume)$/}).click();
 await page.keyboard.press('Escape');await page.getByRole('button',{name:/^(ミニゲームへ戻る|Back to mini-games)$/}).click();await entry.waitFor({timeout:30000});assert.deepEqual(errors,[]);
 console.log(name,'authored 3D rigs, movement, hits, controls, pause, return PASS');
 await page.close();
 }
}finally{await browser.close();}
