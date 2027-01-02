import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
const base=process.env.CLASH_QA_BASE||'http://127.0.0.1:5189/',proof=process.env.CLASH_QA_PROOF||'/tmp/clash-duo-proof';await mkdir(proof,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disk-cache-size=10485760','--media-cache-size=10485760']});
async function open(width,height,lang='JAPANESE'){
 const opened=Date.now(),page=await browser.newPage({viewport:{width,height},locale:'ja-JP',hasTouch:width<1000,isMobile:width<1000,serviceWorkers:'block',...(process.env.CLASH_DUO_VIDEO?{recordVideo:{dir:proof+'/video',size:{width,height}}}:{})}),errors=[];page.on('pageerror',e=>errors.push(String(e)));
 await page.addInitScript(({lang})=>{
  localStorage.setItem('pixel_spire_language_mode_v1',lang);localStorage.setItem('pixel_spire_clear_count_v1','6');localStorage.setItem('pixel_spire_app_settings_v1',JSON.stringify({bgmMode:'NEW',bgmVolume:0,seVolume:0,voiceVolume:.8}));
 },{lang});
 await page.goto(base+'?adminDebug=1',{waitUntil:'domcontentloaded',timeout:180000});await page.locator('#startup-status').waitFor({state:'hidden',timeout:150000});
 const notice=page.locator('[aria-labelledby="web-play-limit-title"]');await notice.waitFor({timeout:7000}).catch(()=>{});if(await notice.isVisible())await notice.getByRole('button',{name:/わかった！|Got it!|わかった/}).click();
 const grade=page.locator('[data-gamepad-initial-scope=student-grade]');await grade.waitFor({timeout:7000}).catch(()=>{});if(await grade.isVisible())await grade.locator('[data-gamepad-zone=student-grade-options]').first().click();
 for(let k=0;k<3;k++){const modal=page.locator('.app-modal-overlay').first();if(!await modal.isVisible())break;const b=modal.getByRole('button',{name:/わかった！|Got it!|OK|閉じる|とじる/}).first();if(!await b.count())break;await b.click();}
 const entry=page.locator('[data-mini-game-id=SCHOOL_CLASH]');if(!await entry.isVisible())await page.getByRole('button',{name:/^(?:ミニゲーム|みにげーむ|Mini[ -]?Games?)$/i}).click();await entry.waitFor({timeout:120000});await entry.click();
 return{page,errors,setup:page.locator('[data-school-clash=setup]'),touch:width<1000,opened};
}

try{
 for(const [width,height] of [[1200,720],[390,844],[844,390]]){
  const c=await open(width,height),{page,setup,errors}=c;await setup.waitFor({timeout:120000});
  const roster=setup.locator('.clash-roster');assert.equal(await roster.locator('button').count(),12);
  const header=setup.locator('header'),footer=setup.locator('footer');
  const bounds=async()=>await setup.evaluate(el=>{const r=el.getBoundingClientRect(),within=(e)=>{const b=e.getBoundingClientRect();return b.width>0&&b.height>0&&b.x>=-1&&b.y>=-1&&b.right<=r.right+1&&b.bottom<=r.bottom+1;};const team=el.querySelector('.clash-teams'),footer=el.querySelector('footer'),roster=el.querySelector('.clash-roster');return {team:[...team.querySelectorAll('button')].every(within),footer:[...footer.querySelectorAll('button')].every(within),scroll:roster.scrollHeight-roster.clientHeight,h:roster.clientHeight,width:roster.clientWidth,bodyWidth:document.documentElement.scrollWidth};});
  const initial=await bounds();assert.ok(initial.team&&initial.footer,JSON.stringify(initial));
  const names=[];for(let i=0;i<12;i++){await setup.locator('[data-team-slot="0"]').click();const card=roster.locator('[data-roster="'+i+'"]');await card.scrollIntoViewIfNeeded();names.push(await card.locator('b').innerText());await card.click();const b=await bounds();assert.ok(b.team&&b.footer,JSON.stringify(b));}
  assert.equal(new Set(names).size,12);assert.equal(initial.bodyWidth,width);
  await setup.locator('[data-team-slot="1"]').click();await roster.locator('[data-roster="6"]').click();assert.equal(await setup.locator('[data-selected-pair]').getAttribute('data-selected-pair'),'akari-aurene');
  if(process.env.CLASH_PICKER_SCREEN==='1'){await roster.evaluate(e=>e.scrollTop=0);const loaded=await roster.evaluate(async e=>Promise.all([...e.querySelectorAll('.clash-portrait')].map(async n=>{const u=getComputedStyle(n).backgroundImage.match(/^url\("?(.*?)"?\)$/)?.[1];if(!u)throw Error('Missing portrait URL');const i=new Image();i.src=u;await i.decode();return {src:u,width:i.naturalWidth,height:i.naturalHeight};})));assert.equal(loaded.length,12);assert.ok(loaded.every(i=>i.width>=100&&i.height>=100));await writeFile(proof+'/expanded-picker-'+width+'.json',JSON.stringify({initial,names,loaded},null,2));await page.screenshot({path:proof+'/expanded-picker-'+width+'.png'});}
  assert.deepEqual(errors,[]);console.log(JSON.stringify({width,height,initial,names,selected:'akari-aurene'}));await page.close();
 }
}finally{await browser.close();}
