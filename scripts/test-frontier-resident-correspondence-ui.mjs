import assert from 'node:assert/strict';
import {mkdir,readFile} from 'node:fs/promises';
import {existsSync,createReadStream,statSync} from 'node:fs';
import {createServer} from 'node:http';
import {build} from 'esbuild';
import postcss from 'postcss';
import tailwindcss from 'tailwindcss';
import {chromium} from 'playwright';
const KEY='learning_rogue_school_trpg_adventure_v1';
const {outputFiles}=await build({resolveExtensions:['.ts','.tsx','.js','.jsx','.json'],stdin:{resolveDir:process.cwd(),loader:'tsx',contents:`
import React from 'react';
import {createRoot} from 'react-dom/client';
import SchoolTrpgEntry from './src/mini-games/school-trpg/SchoolTrpgEntry';
import {GameMode} from './src/types';
import {loadAdventures} from './src/mini-games/school-trpg/adventure/save';
import {adventureTransition as play} from './src/mini-games/school-trpg/adventure/engine';
import {startAdventure,defaultCharacter} from './src/mini-games/school-trpg/adventure/state';
import {saveAdventure} from './src/mini-games/school-trpg/adventure/save';
import {correspondenceDestinations,correspondenceGood} from './src/mini-games/school-trpg/adventure/residentCorrespondence';
import {addressKey,atOffset,residentsAt,dayAt} from './src/mini-games/school-trpg/adventure/world';
import {audioService} from './src/services/audioService';
window.seed=()=>{
 let s=startAdventure({...defaultCharacter(),name:'Courier',calling:'envoy',deathRule:'return-town'},'letter-ui-test',false);
 s.frontier.rules.weather=false;s.gold=100;const from=s.location,source=residentsAt(from).find(r=>r.role==='host');
 for(const direction of [1,0,2,3]){
  const target=atOffset(from,direction);
  if(correspondenceGood(target)===correspondenceGood(from))continue;
  s=play(s,{type:'travel',direction});s=play(s,{type:'travel',direction:(direction+2)%4});
  if(s.location.x!==from.x||s.location.y!==from.y)throw Error('fixture road failed');
  const r=correspondenceDestinations(s,source).find(q=>addressKey(q.target)===addressKey(target));if(!r)continue;
  s=play(s,{type:'social',verb:'talk',id:source.id});s=play(s,{type:'social',verb:'gift',id:source.id});
  if(s.friends[source.id]?.trust<3)throw Error('fixture trust failed '+JSON.stringify(s.friends[source.id]));
  if(saveAdventure(s,null)!=='saved')throw Error('fixture save failed');
  return {direction,from,target,source:source.id,recipient:r.recipient.id,cost:r.cost,reward:r.reward};
 }
 throw Error('fixture has no known neighboring town');
};
window.mount=()=>{audioService.setVoiceVolume(0);createRoot(document.querySelector('main')).render(<SchoolTrpgEntry languageMode={new URLSearchParams(location.search).get("lang")||"ENGLISH"} onBack={()=>{}} problemMode={GameMode.ADDITION}/>);};
`},bundle:true,write:false,loader:{'.css':'css','.svg':'dataurl','.png':'dataurl','.webp':'dataurl','.ogg':'dataurl','.mp3':'dataurl','.woff':'dataurl','.woff2':'dataurl','.ttf':'dataurl'},outfile:'out.js',define:{'import.meta.env':'{"BASE_URL":"/","MODE":"test","DEV":false,"PROD":true}',global:'globalThis'}});
const js=outputFiles.find(x=>x.path.endsWith('.js')).text,css=outputFiles.find(x=>x.path.endsWith('.css'))?.text??'';
const globalCSS=(await postcss([tailwindcss]).process(await readFile('src/styles.css','utf8'),{from:'src/styles.css'})).css;
// Serve the full real entry bundle without repeatedly transferring the large JS
// source as a Playwright protocol payload. Each browser context has independent
// localStorage; only static project assets and the two compiled files are served.
const origin='http://127.0.0.1';
const server=createServer((req,res)=>{
 const path=new URL(req.url,origin).pathname;
 const send=(type,body)=>{res.writeHead(200,{'Content-Type':type});res.end(body);};
 if(path==='/')return send('text/html; charset=utf-8','<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/test-journey.css"><main style="height:100dvh;position:relative;overflow:hidden"></main><script src="/test-journey.js"></script><script>window.mount()</script>');
 if(path==='/test-journey.js')return send('application/javascript; charset=utf-8',js);
 if(path==='/test-journey.css')return send('text/css; charset=utf-8',globalCSS+css);
 const types={webp:'image/webp',png:'image/png',jpg:'image/jpeg',ogg:'audio/ogg'};
 const type=types[path.split('.').at(-1)],file='public'+path;
 if(type&&existsSync(file)&&statSync(file).isFile()){
  res.writeHead(200,{'Content-Type':type,'Content-Length':statSync(file).size});
  createReadStream(file).pipe(res);return;
 }
 res.writeHead(404);res.end();
});
await new Promise((resolve,reject)=>server.once('error',reject).listen(0,'127.0.0.1',resolve));
const url=origin+':'+server.address().port+'/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage','--mute-audio']});
const shots=process.env.SHOTS;if(shots)await mkdir(shots,{recursive:true});

try {
 for(const [width,height] of process.env.SIZES==='desktop'?[[1200,850]]:process.env.SIZES==='mobile'?[[390,844],[844,390],[568,320]]:[[1200,850],[390,844],[844,390],[568,320]]){
 const page=await browser.newPage({viewport:{width,height},hasTouch:width<1200,isMobile:width<1200});
 page.setDefaultTimeout(20000);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
 const mount=async(lang='ENGLISH')=>page.goto(url+'?lang='+lang,{waitUntil:'domcontentloaded'});
 const saved=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key))?.slots[0],KEY);
 const btn=name=>page.getByRole('button',{name,exact:typeof name==='string'});
 const click=async name=>btn(name).click();
 const day=s=>Math.floor(s.time/24)+1;
 const people=async()=>{await click('People');await click('Residents');};
 const pick=async id=>{const selector=page.locator('.sa-resident-picker select');await selector.waitFor();await selector.selectOption(id);};
 const panel=page.locator('[data-resident-correspondence]');
 const shot=async name=>{await panel.scrollIntoViewIfNeeded();const visible=await panel.evaluate(n=>{const main=n.closest('.sa-main');return n.getBoundingClientRect().width<=innerWidth+1&&(!main||main.scrollWidth<=main.clientWidth+1)});assert(visible,'panel overflow');if(shots)await page.screenshot({path:shots+'/'+name+'-'+width+'x'+height+'.jpg',type:'jpeg',quality:82});};
 const travel=async direction=>{await click('Map');if(await page.locator('[data-leave-trail]').isVisible())await page.locator('[data-leave-trail]').click();await click('Roads and notes');await click(new RegExp('^'+['North','East','South','West'][direction]+' · '));if(await page.locator('[data-leave-trail]').isVisible())await page.locator('[data-leave-trail]').click();};
 const wait=async goal=>{let i=0;while((await saved()).time<goal){assert(i++<30);const s=await saved();await click('Town life');if(s.time-s.lastMealAt>=14){await click('Meals');const meal=btn(/^Get a hot meal at the inn/);if(await meal.isEnabled()){await meal.click();continue;}}await click('Home');if(goal-s.time>=8)await click('Wait eight hours');else if(goal-s.time>=2)await click(/^Rest on a bench/);else await click('Wait one hour (no recovery)');}};
 await mount();await btn('New character').waitFor();
 const plan=await page.evaluate(()=>window.seed());const legacy=await saved();assert.equal(legacy.residentCorrespondence,undefined);
 await mount();await click(/^Continue/);assert.deepEqual(await saved(),legacy);
 await people();await pick(plan.source);await panel.waitFor();
 const accept=panel.locator('[data-letter-accept]');await panel.locator('[data-letter-target]').selectOption(JSON.stringify([plan.target.world,plan.target.x,plan.target.y]));
 assert(await accept.isEnabled());await shot('letter-accept');
 // Run a real cancellation on a separate saved scenario, then restart from
 // the untouched legacy fixture to check the completed exchange independently.
 const snapshot=await page.evaluate(()=>Object.entries(localStorage));
 await accept.click();const booked=await saved();const cancel=panel.locator('[data-letter-cancel]');assert(await cancel.isEnabled());await cancel.click();const refund=await saved();
 assert.equal(refund.goods[plan.cost],legacy.goods[plan.cost]);assert.equal(refund.gold,legacy.gold);assert.equal(refund.time,booked.time+1);assert.equal(refund.residentCorrespondence.last.outcome,'cancelled');assert.equal(refund.residentCorrespondence.completed,0);assert(await accept.isDisabled());await shot('letter-cancel');
 await page.evaluate(items=>{localStorage.clear();for(const [k,v] of items)localStorage.setItem(k,v)},snapshot);
 await mount();await click(/^Continue/);assert.deepEqual(await saved(),legacy);await people();await pick(plan.source);await panel.locator('[data-letter-target]').selectOption(JSON.stringify([plan.target.world,plan.target.x,plan.target.y]));
 let before=await saved();await accept.click();let after=await saved();assert.equal(after.time,before.time+1);assert.equal(after.gold,before.gold);assert.equal(after.goods[plan.cost],before.goods[plan.cost]-1);assert.deepEqual(after.residentCorrespondence.active.target,plan.target);
 await shot('letter-outbound');await travel(plan.direction);
 assert.deepEqual((await saved()).location,plan.target);await people();await pick(plan.recipient);
 let hand=panel.locator('[data-letter-hand=letter]');assert(await hand.isDisabled());await shot('letter-before-day');
 await wait(day(after)*24+8);await people();await pick(plan.recipient);assert(await hand.isEnabled());await shot('letter-deliver');
 before=await saved();await hand.click();after=await saved();assert.equal(after.time,before.time+1);assert.equal(after.gold,before.gold);assert.deepEqual(after.goods,before.goods);assert.equal(after.friends[plan.recipient].trust,(before.friends[plan.recipient]?.trust??0)+1);assert.equal(after.residentCorrespondence.active.deliveredAt,before.time);
 await shot('letter-reply');await click('Title');await mount();await click(/^Continue/);assert.deepEqual(await saved(),after);
 await travel((plan.direction+2)%4);await people();await pick(plan.source);
 hand=panel.locator('[data-letter-hand=reply]');assert(await hand.isDisabled());await wait(day(after)*24+8);await people();await pick(plan.source);assert(await hand.isEnabled());await shot('letter-return');
 before=await saved();await hand.click();after=await saved();assert.equal(after.time,before.time+1);assert.equal(after.gold,before.gold);assert.equal(after.goods[plan.reward],before.goods[plan.reward]+1);assert.equal(after.friends[plan.source].trust,Math.min(8,before.friends[plan.source].trust+1));assert.equal(after.residentCorrespondence.completed,1);assert.equal(after.residentCorrespondence.active,null);assert(await accept.isDisabled());await shot('letter-done');
 const language=width===390?'JAPANESE':width===844?'HIRAGANA':'ENGLISH';await click('Title');await mount(language);await click(language==='JAPANESE'?/^続きから/:language==='HIRAGANA'?/^つづきから/:/^Continue/);assert.deepEqual(await saved(),after);
 await click(language==='JAPANESE'?'交流':language==='HIRAGANA'?'こうりゅう':'People');await click(language==='JAPANESE'?'住民':language==='HIRAGANA'?'じゅうみん':'Residents');await pick(plan.source);assert.match(await panel.innerText(),language==='JAPANESE'?/街を結ぶ往復書簡/:language==='HIRAGANA'?/まちを むすぶ おうふく しょかん/:/Letters between towns/);await shot('letter-localized');
 assert.deepEqual(errors,[]);
 console.log('PASS UI correspondence',width,height,language,'local goods/time/trust, direct travel, 2 day gates, saved reply, completed reward, cooldown, legacy');
 await page.close();
 }
}finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
