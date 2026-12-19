import {chromium} from 'playwright';
import {mkdir} from 'node:fs/promises';
const out='/tmp/pocket-study';
await mkdir(out,{recursive:true});
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const launched=[];
try{
const cases=[{query:'Knight Move',re:/knight\s*move/i,alias:'KnightMove'}, {query:'Reverse Mermaid Hockey',re:/reverse\s*mermaid\s*hockey/i,alias:'ReverseMermaidHockey'}];
const results=await Promise.allSettled(cases.map(async spec=>{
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
 await search.fill(spec.query);
 await page.waitForTimeout(250);
 const cards=page.locator('[data-arduboy-game]');
 console.log('CATALOG',spec.alias,(await cards.allTextContents()).slice(0,25));
 await cards.filter({hasText:spec.re}).first().click({timeout:12000});
 await page.getByRole('button',{name:/▶ *(Play|遊ぶ)/}).click();
 await page.locator('[data-arduboy-state=playing]').waitFor({timeout:35000});
 const frame=page.locator('.arduboy-display iframe');
 const stamp=Date.now();let shots=0;
 const capture=async label=>{const at=Date.now()-stamp;await frame.screenshot({path:out+'/'+spec.alias+'-'+String(++shots).padStart(2,'0')+'-'+label+'.png',timeout:10000});console.log(spec.alias,label,at,Date.now()-stamp);};
 const tap=async(code,ms)=>{await page.keyboard.down(code==='KeyZ'?'z':code);await page.waitForTimeout(ms);await page.keyboard.up(code==='KeyZ'?'z':code);};
 // Device buttons via trusted Playwright CSS/keyboard, no ROM access or instrumentation.
try{
 const press=async code=>{await page.locator('[data-arduboy-key='+code+']').click({delay:135,timeout:4000});};
 await capture('boot');await page.waitForTimeout(6400);await capture('title');
 await press('KeyB');await page.waitForTimeout(400);await capture('B-first');
 if(spec.alias==='KnightMove'){
   await page.waitForTimeout(2200);await capture('active');
   await tap('ArrowLeft',100);await capture('left-100');
   await tap('ArrowRight',100);await capture('right-100');
   await tap('ArrowRight',600);await capture('right-held');
   await page.keyboard.down('x');await page.waitForTimeout(700);await capture('B-accelerate');await page.keyboard.up('x');
   await press('KeyA');await page.waitForTimeout(200);await capture('A-pause');
   await press('KeyB');await page.waitForTimeout(250);await capture('B-resume');
 }else{
   await press('KeyB');await page.waitForTimeout(850);await capture('rink');
   await tap('ArrowUp',340);await capture('left-player-up');
   await tap('ArrowDown',710);await capture('left-player-down');
   await tap('ArrowRight',420);await capture('left-player-right');
   await press('KeyB');await page.waitForTimeout(500);await capture('B-serve');
   await press('KeyA');await page.waitForTimeout(280);await capture('A-after-serve');
   await page.waitForTimeout(950);await capture('after-A');
 }
 launched.push(spec.alias);
 }finally{await page.close();}
}));
for(let i=0;i<results.length;i++){const r=results[i];console.log('RESULT',cases[i].alias,r.status,r.reason?.message??'');}
if(results.every(r=>r.status==='rejected'))process.exitCode=1;
}finally{console.log('LAUNCHED',launched);await browser.close();}
