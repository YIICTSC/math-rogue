import {chromium} from 'playwright';
import {mkdir} from 'node:fs/promises';
const out='/tmp/pocket-study';
await mkdir(out,{recursive:true});
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const launched=[];
try{
const cases=[{query:'Picross',re:/pi\s*cross/i,alias:'PiCross'}];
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
 await capture('boot');await page.waitForTimeout(5200);await capture('title');
 await press('KeyA');await page.waitForTimeout(500);await capture('A-1');
 await press('KeyA');await page.waitForTimeout(500);await capture('A-2');
 await press('KeyA');await page.waitForTimeout(500);await capture('A-3');
 await press('KeyB');await capture('mark-X');
 await tap('ArrowRight',105);await capture('right');
 await press('KeyA');await capture('mark-fill');
 await page.keyboard.down('z');await page.keyboard.down('ArrowRight');await page.waitForTimeout(760);await page.keyboard.up('ArrowRight');await page.keyboard.up('z');await capture('hold-A-right');
 await page.keyboard.down('x');await page.keyboard.down('ArrowDown');await page.waitForTimeout(760);await page.keyboard.up('ArrowDown');await page.keyboard.up('x');await capture('hold-B-down');
 await tap('ArrowLeft',110);await capture('left');
 await tap('ArrowLeft',850);await capture('left-hold');
 await page.keyboard.down('z');await page.keyboard.down('x');await page.waitForTimeout(280);await page.keyboard.up('x');await page.keyboard.up('z');await capture('both');
 launched.push(spec.alias);
 }finally{await page.close();}
}));
for(let i=0;i<results.length;i++){const r=results[i];console.log('RESULT',cases[i].alias,r.status,r.reason?.message??'');}
if(results.every(r=>r.status==='rejected'))process.exitCode=1;
}finally{console.log('LAUNCHED',launched);await browser.close();}
