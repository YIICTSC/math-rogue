import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {chromium,webkit,devices} from 'playwright';
const origin='http://127.0.0.1:4197/';
const debug=new URL(origin);debug.searchParams.set('adminDebug','1');
const output='/tmp/arduboy-ios-catalog-qa';
await mkdir(output,{recursive:true});
const menu=page=>page.getByRole('button',{name:/^(ミニゲーム|Mini-games)$/}).first();
async function showMenu(page,url){
 await page.goto(url,{waitUntil:'domcontentloaded',timeout:100000});
 const startup=page.locator('#startup-status');
 const student=page.locator('[data-gamepad-initial-scope="student-grade"]');
 const deadline=Date.now()+85000;
 while(Date.now()<deadline){
  if(await startup.isVisible()){await startup.waitFor({state:'hidden',timeout:1800}).catch(()=>{});continue;}
  // The web-limit notice sits above the grade picker on fresh profiles.
  const notice=page.locator('[role="dialog"][aria-labelledby="web-play-limit-title"]');
  if(await notice.isVisible()){
   await notice.getByRole('button').click({timeout:6000});
   continue;
  }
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

for(const [key,engine] of [['webkit',webkit],['chromium',chromium]]){
 const browser=await engine.launch();
 try {
 const context=await browser.newContext({...devices['iPhone 13'], viewport:{width:390,height:844},deviceScaleFactor:1,locale:'en-US'});
 await context.addInitScript(()=>{
  if(window!==window.top)return;
  localStorage.setItem('pixel_spire_language_mode_v1','ENGLISH');
  localStorage.setItem('pixel_spire_first_adventure_started_v1','true');
 });
 await context.route('**/*',route=>{
   const u=new URL(route.request().url());
   if(u.origin==='https://www.bloggingadeadhorse.com'&&u.pathname.startsWith('/cart/')&&u.pathname.endsWith('.png'))return route.continue();
   if(u.origin===new URL(origin).origin||['blob:','data:'].includes(u.protocol))return route.continue();
   return route.abort();
 });
 const page=await context.newPage();
 await showMenu(page,debug.href);
 await page.locator('[data-mini-game-id=ARDUBOY]').tap();
 for(const [width,height] of [[390,844],[320,568],[568,320]]){
 const label=key+'-'+width+'x'+height;
 await page.setViewportSize({width,height});
 await page.locator('.arduboy-catalog-toggle').tap();
 await page.getByRole('searchbox').clear();
 await page.locator('[data-arduboy-category-select]').selectOption('1');
 const games=page.locator('[data-arduboy-game]');
 assert.equal(await games.count(),87);
 const panel=page.locator('#arduboy-catalog');
 const geometry=await panel.evaluate(el=>{
  const region=el.querySelector('.arduboy-catalog-scroll'), footer=el.querySelector('.arduboy-catalog-nav'),g=region.getBoundingClientRect(),f=footer.getBoundingClientRect(), sections=[...el.querySelectorAll('.arduboy-catalog-thumb')];
  const dimensions=sections.map(e=>{const r=e.getBoundingClientRect();return [r.width,r.height]});
  return {region:g.height, blank:f.top-g.bottom, max:getComputedStyle(region).maxHeight, frames:dimensions, fits:region.scrollHeight>region.clientHeight,
   visible:sections.filter(e=>e.getBoundingClientRect().bottom<=g.bottom&&e.getBoundingClientRect().top>=g.top).length};
 });
 console.log(label,JSON.stringify({...geometry,frames:geometry.frames.slice(0,4)}));
 if(width===390){
  const loaded=await page.waitForFunction(()=>[...document.querySelectorAll('.arduboy-catalog-thumb img')].slice(0,6).filter(x=>x.complete&&x.naturalWidth>0).length>=2,undefined,{timeout:9000}).then(()=>true,()=>false);
  console.log(label+' public title images ready',loaded);
 }
 await page.screenshot({path:output+'/'+label+'-top.png'});
 assert.equal(geometry.max,'none');
 assert(geometry.region>=height*(width>=380&&width<height?.64:width<height?.55:.35) && geometry.blank<10 && geometry.fits,label+' uses the available scroll row');
 assert(geometry.visible>=(width>=380&&width<height?7:width<height?5:1),label+' fits the expected complete thumbnail frames at top');
 const [w,h]=geometry.frames[0];
 assert(w>40&&h>20&&Math.abs(w-2*h)<4);
 assert(geometry.frames.every(([cw,ch])=>Math.abs(w-cw)<=1 && Math.abs(h-ch)<=1),label+' uses consistent frame sizes throughout 87 cards');
 await page.getByRole('button',{name:'Last games',exact:true}).tap();
 const tail=games.last();
 const details=await tail.evaluate(el=>{
  const r=el.getBoundingClientRect(), sc=el.closest('.arduboy-catalog-scroll'), b=sc.getBoundingClientRect();
  return {visible:r.top>=b.top-1&&r.bottom<=b.bottom+1,hit:document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('button')===el,left:sc.scrollHeight-sc.clientHeight-sc.scrollTop};
 });
 console.log(label+' final',details);
 assert(details.visible && details.hit && details.left<2);
 await page.screenshot({path:output+'/'+label+'-tail.png'});
 await tail.tap();
 await panel.waitFor({state:'hidden'});
 await page.locator('.arduboy-catalog-toggle').tap();
 assert.equal(await tail.getAttribute('aria-pressed'),'true');
 await page.getByRole('button',{name:'First games',exact:true}).tap();
 await page.getByRole('searchbox').fill('Hopper');
 assert(await games.count()>0&&await games.count()<87);
 await games.first().tap();
 await panel.waitFor({state:'hidden'});
 }
 await context.close();
 }finally{await browser.close();}
}
