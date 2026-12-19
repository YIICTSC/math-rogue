import {chromium} from 'playwright';
import {mkdir} from 'node:fs/promises';
const out='/tmp/pocket-study';
await mkdir(out,{recursive:true});
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const launched=[];
try{
const cases=[
 {query:'maze',re:/maze\s*(?:runner|rider)/i,alias:'MazeRider'},
 {query:'magari',re:/chie.*magari/i,alias:'ChieMagariIta'},
];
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
 await capture('boot');await page.waitForTimeout(5500);await capture('title');
 if(spec.alias==='MazeRider'){
  await press('KeyA');await page.waitForTimeout(750);await capture('level-select-1');
  await press('KeyA');await page.waitForTimeout(800);await capture('level-one-started');
  for(const [key,ms,name] of [['ArrowRight',100,'right1'],['ArrowDown',110,'down1'],['ArrowLeft',110,'left1'],['ArrowUp',110,'up1'],['ArrowRight',640,'right-hold'],['ArrowDown',640,'down-hold'],['ArrowLeft',640,'left-hold'],['ArrowUp',640,'up-hold']]){
   await tap(key,ms);await capture(name);
  }
  await page.waitForTimeout(500);await capture('last-release');
 }else{
  await press('KeyB');await page.waitForTimeout(400);await capture('board-open');
  await tap('ArrowRight',100);await capture('cursor-right');
  await tap('ArrowDown',100);await capture('cursor-down');
  await press('KeyB');await capture('pick-at-cursor');
  await tap('ArrowRight',130);await capture('carry');
  await page.keyboard.down('z');await tap('ArrowRight',100);await page.keyboard.up('z');await capture('rotate');
  await press('KeyB');await capture('place');
 }
 launched.push(spec.alias);
 }finally{await page.close();}
}));
for(let i=0;i<results.length;i++){const r=results[i];console.log('RESULT',cases[i].alias,r.status,r.reason?.message??'');}
if(results.every(r=>r.status==='rejected'))process.exitCode=1;
}finally{console.log('LAUNCHED',launched);await browser.close();}
