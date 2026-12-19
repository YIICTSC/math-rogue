import {chromium} from 'playwright';
import {mkdir} from 'node:fs/promises';
const out='/tmp/pocket-study';
await mkdir(out,{recursive:true});
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const launched=[];
try{
for(const spec of [
 {name:'Toyokumono',key:'ArrowRight',alias:'Toyokumono',start:[]},
]){
 const page=await browser.newPage({viewport:{width:1000,height:740},locale:'en-US'});
 page.on('pageerror',e=>console.log('PAGE ERROR',e.message));
 page.on('requestfailed',r=>{if(/Ardens|cart/.test(r.url()))console.log('NETWORK',r.url(),r.failure());});
 await page.addInitScript(()=>{if(window===window.top)localStorage.setItem('pixel_spire_language_mode_v1','ENGLISH');});
 for(const origin of ['https://yiictsc.github.io/math-rogue/']){
  try{
   await page.goto(origin+'?play=arduboy',{waitUntil:'domcontentloaded',timeout:30000});
   await page.locator('[data-arduboy-simulator]').waitFor({timeout:20000});break;
  }catch(e){console.log('ENTRY',origin,e.message);}
 }
 const search=page.locator('#arduboy-catalog input[type=search]').first();
 if(!await search.isVisible())await page.getByRole('button',{name:/^(Games|ゲーム一覧)$/}).click();
 await search.fill(spec.name);
 await page.locator('[data-arduboy-game]').filter({hasText:spec.name}).first().click();
 await page.getByRole('button',{name:/▶ *(Play|遊ぶ)/}).click();
 await page.locator('[data-arduboy-state=playing]').waitFor({timeout:35000});
 const frame=page.locator('.arduboy-display iframe');
 const stamp=Date.now();let shots=0;
 const capture=async label=>{const at=Date.now()-stamp;await frame.screenshot({path:out+'/'+spec.alias+'-'+String(++shots).padStart(2,'0')+'-'+label+'.png',timeout:10000});console.log(spec.alias,label,at,Date.now()-stamp);};
 const tap=async(code,ms)=>{await page.keyboard.down(code==='KeyZ'?'z':code);await page.waitForTimeout(ms);await page.keyboard.up(code==='KeyZ'?'z':code);};
 // Device buttons via trusted Playwright CSS/keyboard, no ROM access or instrumentation.
 await capture('boot');await page.waitForTimeout(6500);await capture('title-confirm');
 await page.locator('[data-arduboy-key=ArrowDown]').click({delay:140});await capture('game-selected');
 await page.locator('[data-arduboy-key=KeyA]').click({delay:140});await capture('game-start');
 await page.waitForTimeout(1600);await capture('idle');
 await tap('ArrowRight',120);await capture('short-right');
 await page.waitForTimeout(400);await capture('after-short-release');
 await tap('ArrowRight',720);await capture('long-right-release');
 await page.locator('[data-arduboy-key=KeyB]').click({delay:135});await capture('B-summon');
 await page.waitForTimeout(1800);await capture('rain-growth');
 await page.waitForTimeout(5500);await capture('idle-8');
 launched.push(spec.name);await page.close();
}
}finally{console.log('LAUNCHED',launched);await browser.close();}
