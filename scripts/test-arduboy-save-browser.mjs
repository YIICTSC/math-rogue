import assert from 'node:assert/strict';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import sharp from 'sharp';
import {chromium} from 'playwright';

const origin=process.env.APP_URL||'http://127.0.0.1:4197/';
const output=process.env.QA_OUTPUT||'/tmp/arduboy-qa';
await mkdir(output,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:[
 '--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader',
]});
const cases=[], errors=[];
const entry=page=>page.locator('button[data-mini-game-id=ARDUBOY]');
const display=page=>page.locator('.arduboy-display iframe');
const state=(page,status)=>page.locator('[data-arduboy-state="'+status+'"]');
const menu=page=>page.getByRole('button',{name:/^(ミニゲーム|Mini-games)$/}).first();
async function open(viewport,hasTouch=false){
 const context=await browser.newContext({viewport,hasTouch,locale:'en-US'});
 await context.addInitScript(()=>{
  if(window!==window.top)return;
  localStorage.setItem('pixel_spire_language_mode_v1','ENGLISH');
  localStorage.setItem('pixel_spire_first_adventure_started_v1','true');
 });
 const requests=[], failures=[];
 await context.route('**/*',r=>{
  let u;try{u=new URL(r.request().url());}catch{return r.continue();}
  if(u.origin===new URL(origin).origin||u.protocol==='blob:'||u.protocol==='data:')return r.continue();
  if(u.origin==='https://raw.githubusercontent.com'&&u.pathname.startsWith('/tiberiusbrown/Ardens/8c9613852ce503f6ddcc181a3c9f777faf275268/'))return r.continue();
  if(u.origin==='https://www.bloggingadeadhorse.com'&&u.pathname.startsWith('/cart/')&&/\.(hex|bin)$/i.test(u.pathname))return r.continue();
  if(u.origin==='https://www.bloggingadeadhorse.com'&&u.pathname.startsWith('/cart/')&&/\.png$/i.test(u.pathname)){
   if(u.pathname.endsWith('/PrinceOfArabiaFX.png'))return r.continue();
   return r.fulfill({status:404,headers:{'access-control-allow-origin':'*'}});
  }
  return r.abort();
 });
 const page=await context.newPage();
 page.setDefaultTimeout(30000);
 page.on('request',r=>requests.push(r.url()));
 page.on('requestfailed',r=>{if(/ardens|bloggingadeadhorse.*\.(hex|bin)$/i.test(r.url()))failures.push([r.url(),r.failure()?.errorText]);});
 page.on('console',m=>{if(m.type()==='error'&&/content security policy|wasm|webassembly|access-control|ardens/i.test(m.text()))errors.push(m.text());});
 page.on('pageerror',e=>errors.push(e.message));
 return {context,page,requests,failures};
}
async function showMenu(page,url){
 await page.goto(url,{waitUntil:'domcontentloaded',timeout:100000});
 const startup=page.locator('#startup-status');
 const student=page.locator('[data-gamepad-initial-scope="student-grade"]');
 const deadline=Date.now()+85000;
 while(Date.now()<deadline){
  if(await startup.isVisible()){await startup.waitFor({state:'hidden',timeout:1800}).catch(()=>{});continue;}
  if(await student.isVisible()){
   await student.locator('[data-gamepad-zone="student-grade-options"][data-gamepad-order="0"]').click({timeout:6000});
   continue;
  }
  let handled=false;
  for(const label of [/^(Do Not Join the Ranking|ランキングに参加しない)$/, /^(Decide Later|あとで決める)$/, /^(Later|あとで|後で)$/]){
   const next=page.getByText(label,{exact:true}).filter({visible:true}).first();
   if(await next.isVisible()&&await next.click({timeout:1200}).then(()=>true,()=>false)){handled=true;break;}
  }
  if(handled)continue;
  try{await menu(page).click({timeout:2200});await page.locator('.mini-game-select-grid').waitFor({timeout:45000});return;}catch{}
 }
 throw Error('mini-game menu unavailable');
}

const hex=(val)=>{
 // ATmega32u4: write byte to EEPROM address 0, then loop.
 const bytes=[0x00,0xe0,0x01,0xb9,0x02,0xb9,(val&15),0xe0|((val>>4)&15),0x00,0xb9,0xfa,0x9a,0xf9,0x9a,0xff,0xcf];
 const record=[bytes.length,0,0,0,...bytes];
 const sum=(-record.reduce((x,y)=>x+y,0))&255;
 return Buffer.from(':'+record.concat(sum).map(x=>x.toString(16).padStart(2,'0')).join('').toUpperCase()+'\n:00000001FF\n');
};
async function saves(page){return page.evaluate(async()=>{
 const db=await new Promise((res,rej)=>{
  const r=indexedDB.open('learning-rogue-pocket-v1',1);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);
 });
 try{return await new Promise((res,rej)=>{
  const r=db.transaction('saves','readonly').objectStore('saves').getAll();
  r.onsuccess=()=>res(r.result.map(x=>[x.name,x.bytes.byteLength]));r.onerror=()=>rej(r.error);
 });}finally{db.close();}
});}
async function waitSaves(page,count){
 const until=Date.now()+12000;let result=[];
 do{result=await saves(page);if(result.length===count)return result;await page.waitForTimeout(250);}while(Date.now()<until);
 assert.equal(result.length,count);
}
try{
 const {page,context}=await open({width:960,height:750});
 const url=new URL(origin);url.searchParams.set('play','arduboy');
 const consoleLines=[];page.on('console',m=>consoleLines.push(m.text()));
 const start=async()=>{
  await page.goto(url.href,{waitUntil:'domcontentloaded',timeout:100000});
  await page.locator('[data-arduboy-input]').waitFor({state:'attached',timeout:90000});
 };
 const play=async(val)=>{
  await page.locator('[data-arduboy-input]').setInputFiles({name:'same-name.hex',mimeType:'application/octet-stream',buffer:hex(val)});
  await state(page,'playing').waitFor();
 };
 await start();await play(0x42);const one=await waitSaves(page,1);
 await page.getByRole('button',{name:/Reset|リセット/i}).click();
 await play(0x43);const two=await waitSaves(page,2);
 assert(two.some(x=>x[0]===one[0][0]),'switch does not delete the first native save');
 await start();const i=consoleLines.length;await play(0x42);
 await new Promise((resolve,reject)=>{
  const deadline=Date.now()+10000;
  const timer=setInterval(()=>{if(consoleLines.slice(i).some(log=>log.includes('Loaded /offline/'+one[0][0]))){clearInterval(timer);resolve();}
  if(Date.now()>deadline){clearInterval(timer);reject(new Error('The official runtime did not report loading the persisted save'));}},200);
 });
 assert.deepEqual(await waitSaves(page,2),two);
 console.log('PASS native EEPROM write, separate ROM hash despite same filename, reset and reload restore in engine',two);
 await context.close();
}finally{await browser.close();}
