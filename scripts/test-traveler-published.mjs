import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
const base=process.env.TRAVELER_PUBLIC_URL;
assert(['https://yiictsc.github.io/math-rogue/','https://learning-rogue.yishigeict.chatgpt.site/'].includes(base));
const origin=new URL(base).origin, out=process.env.PUBLIC_PROOF||'traveler-public-proof';
await mkdir(out,{recursive:true});
const browser=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage']});
const context=await browser.newContext({viewport:{width:1280,height:800},locale:'ja-JP',hasTouch:true,serviceWorkers:'block'});
// Test profile is confined to this new in-memory browser context. No real user
// information, actual saves, daily-time configuration, or external services.
await context.route(/^https?:\/\//,route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
await context.addInitScript(()=>{
 localStorage.setItem('pixel_spire_first_adventure_started_v1','true');
 localStorage.setItem('pixel_spire_math_correct_count_v1','7000');
 localStorage.setItem('pixel_spire_problem_set_view_v1','standard');
 localStorage.setItem('pixel_spire_language_mode_v1','JAPANESE');
 localStorage.setItem('pixel_spire_student_profile_v1',JSON.stringify({grade:'小学1年生',dailyAssignmentLanguageMode:'JAPANESE'}));
 localStorage.setItem('pixel_spire_bgm_mode_v1','OLD');
 // Passive source observation: never replace a recording, volume or clock.
 const bytes=new WeakMap(),sounds=new WeakMap();
 window.__travelerPublicAudio=[];
 const read=Response.prototype.arrayBuffer;
 Response.prototype.arrayBuffer=async function(...args){const data=await read.apply(this,args);bytes.set(data,this.url);return data};
 const decode=BaseAudioContext.prototype.decodeAudioData;
 BaseAudioContext.prototype.decodeAudioData=function(data,...args){const url=bytes.get(data),result=decode.call(this,data,...args);if(url&&result?.then)result.then(audio=>sounds.set(audio,url),()=>{});return result};
 const start=AudioBufferSourceNode.prototype.start;
 AudioBufferSourceNode.prototype.start=function(...args){const result=start.apply(this,args),url=sounds.get(this.buffer);if(url)window.__travelerPublicAudio.push({url,mode:'buffer',time:performance.now(),duration:this.buffer.duration,state:this.context.state});return result};
 const play=HTMLMediaElement.prototype.play;
 HTMLMediaElement.prototype.play=function(...args){const result=play.apply(this,args),el=this;result.then(()=>window.__travelerPublicAudio.push({url:el.currentSrc||el.src,mode:'html',time:performance.now(),duration:el.duration,paused:el.paused,muted:el.muted}),()=>{});return result};
});
let p;
const responses=[],errors=[],receipts={base};
try{
 p=await context.newPage();p.setDefaultTimeout(45000);
 p.on('pageerror',e=>errors.push(e.message));
 p.on('response',r=>{if(r.ok()&&/\.(?:mp3|ogg)(?:\?|$)/.test(r.url()))responses.push(r.url())});
 const btn=name=>p.getByRole('button',{name,exact:typeof name==='string'}).filter({visible:true});
 const field=p.locator('.pr-field'),map=()=>field.getAttribute('data-pr-map'),coords=()=>field.evaluate(n=>({x:Number(n.dataset.prX),y:Number(n.dataset.prY),map:n.dataset.prMap}));
 const shot=name=>p.screenshot({path:out+'/'+name+'.png'});
 const key=async(k,n=1)=>{for(let i=0;i<n;i++)await p.keyboard.press(k,{delay:8})};
 const waitMap=m=>p.waitForFunction(m=>document.querySelector('.pr-field')?.dataset.prMap===m,m);
 async function talk(){for(let i=0;i<12&&await p.locator('.pr-story:visible').count();i++)await p.locator('.pr-window .pr-sticky button:visible').click();await p.locator('.pr-story:visible').waitFor({state:'hidden'})}
 async function close(){await p.locator('.pr-journal-window [data-pr-close]').click();await p.locator('[data-pr-journal]').waitFor({state:'hidden'})}
 const journal=()=>p.locator('[data-pr-journal]'),open=async()=>{await p.locator('.pr-field-top-actions button').nth(1).click();await journal().waitFor()};
 await p.goto(base,{waitUntil:'domcontentloaded',timeout:120000});
 const menu=p.locator('.start-menu-root').getByRole('button',{name:/^(ミニゲーム|Mini.?games)$/i});
 await menu.waitFor({timeout:120000});await p.locator('#startup-status').waitFor({state:'hidden',timeout:120000});
 const notice=p.locator('#web-play-limit-title');if(await notice.isVisible()){await notice.locator('..').getByRole('button').click();await notice.waitFor({state:'hidden'})}
 const letter=p.locator('.assignment-letter-actions').getByRole('button',{name:/あとで|Later/i});
 if(await letter.isVisible())await letter.click();
 await menu.click();await p.locator('.mini-launcher').waitFor();
 const entry=p.locator('[data-mini-game-id="PIXEL_RPG"]');assert.equal(await entry.getAttribute('data-mini-game-locked'),null);await entry.click();
 const mode=p.locator('.main-mode-selection-screen');await mode.or(letter).first().waitFor();if(await letter.isVisible())await letter.click();await mode.waitFor();
 const normal=mode.getByRole('button',{name:/^(通常問題へ|Normal Problems)$/});if(await normal.isVisible())await normal.click();
 const addition=mode.getByRole('button',{name:/2.Digit Addition|[２2]ケタ.*たし/i}).first();
 if(!await addition.isVisible())await mode.locator('.mode-category-button').filter({hasText:/^(Arithmetic|計算|けいさん)$/i}).first().click();
 await addition.click();if(await mode.isVisible())await mode.getByRole('button',{name:/この条件で開始|このじょうけんで|Start with/i}).click();
 await p.locator('.pr-title h1').waitFor({timeout:90000});await btn('新しく冒険する').click();await btn('この旅人で進む').click();
 await p.locator('.pr-save-list article').first().getByRole('button').click();await talk();assert.deepEqual(await coords(),{x:17,y:21,map:'r0-s0-f0'});
 await open();const groups=journal().locator('[data-pr-journal-group]');assert.equal(await groups.count(),4);
 let pages=0;for(const g of ['adventure','companions','learning','system']){await journal().locator('[data-pr-journal-group="'+g+'"]').click();pages+=await journal().locator('[data-pr-journal-page]').count()}
 assert.equal(pages,12);
 await journal().locator('[data-pr-journal-group="system"]').click();await journal().locator('[data-pr-journal-page="settings"]').click();await p.locator('.pr-settings select').first().selectOption('symbol');await p.locator('.pr-settings select').nth(2).selectOption('normal');
 await journal().locator('.pr-journal-goal button').click();assert.equal(await journal().getAttribute('data-pr-tab'),'map');assert.equal(await p.locator('[data-pr-site-detail]').getAttribute('data-pr-site-detail'),'r0-s0-f0');
 await p.setViewportSize({width:844,height:390});const chart=journal().locator('canvas'),detail=journal().locator('.pr-journal-detail'),b=await chart.boundingBox(),d=await detail.boundingBox();assert(b.y>=d.y-1&&b.y+b.height<=d.y+d.height+1,'Published chart fits in the visible landscape detail');
 await shot('journal-landscape');await close();await p.setViewportSize({width:1280,height:800});
 await key('ArrowUp',3);await p.locator('.pr-action-main').click();await talk();assert.equal(await p.locator('.pr-field-party button').count(),3);
 await open();await journal().locator('.pr-journal-goal button').click();assert.equal(await p.locator('[data-pr-site-detail]').getAttribute('data-pr-site-detail'),'r0-s1-f0');
 await journal().locator('.pr-atlas-toggle button').first().click();await shot('world-chart');
 for(let r=0;r<7;r++){await journal().locator('.pr-atlas-toolbar select').selectOption(String(r));assert.equal(await journal().locator('[data-pr-site]').count(),5)}
 await close();await key('ArrowDown',5);await p.locator('.pr-action-main').click();await waitMap('world');await key('ArrowRight',4);await key('ArrowDown',3);
 assert.match(await p.locator('.pr-nearby').innerText(),/学びの草原/);await shot('meadow');await p.locator('.pr-action-main').click();await waitMap('r0-s1-f0');
 await key('ArrowUp',9);await key('z');await talk();assert.equal(await p.locator('.pr-field-party button').count(),4);
 await key('ArrowDown',2);await key('ArrowRight',7);await p.locator('.pr-combat').waitFor();await p.locator('.pr-encounter-intro').waitFor({state:'hidden'});await p.locator('.pr-story').waitFor();await talk();
 // Wait for actual original artwork, not the generic unknown-card fallback.
 await p.waitForFunction(()=>[...document.querySelectorAll('.pr-hand-card img')].some(i=>i.complete&&i.naturalWidth>0&&!i.currentSrc.includes('unknown-card')));
 const cards=p.locator('.pr-hand-card[aria-disabled="false"]').filter({hasText:/威力|Power/});await cards.first().waitFor();
 const before=await p.locator('.pr-unit-enemy[aria-pressed="true"]>small').textContent(),at=await p.evaluate(()=>performance.now());
 await cards.first().click();
 // Accepted gameplay command visibly locks the deck and launches battle art.
 await p.waitForFunction(t=>window.__travelerPublicAudio.some(x=>x.time>=t&&/\/sfx\/(attack-effects|status-effects)\//.test(x.url)),at,{timeout:10000});
 await p.locator('.pr-battle-deck:not([inert]),.pr-outcome').first().waitFor();
 const events=await p.evaluate(t=>window.__travelerPublicAudio.filter(x=>x.time>=t&&/\/sfx\/(attack-effects|status-effects)\//.test(x.url)),at);
 assert(events.length>0&&events[0].time-at<=1400&&events.every(e=>e.mode==='buffer'?e.state==='running':!e.paused&&!e.muted),'Actual recorded effect started during attack');
 const after=await p.locator('.pr-unit-enemy[aria-pressed="true"]>small').allTextContents();assert(!after.length||after[0]!==before);
 await p.waitForTimeout(1500);const late=await p.evaluate(t=>window.__travelerPublicAudio.filter(x=>x.time>=t&&/\/sfx\/(attack-effects|status-effects)\//.test(x.url)),at);
 assert.equal(late.length,events.length,'No looping or late replay of the original effect');
 await shot('battle');assert.deepEqual(errors,[]);
 receipts.playback=events.map(e=>({...e,elapsedMs:Math.round(e.time-at)}));receipts.originalCard=await p.locator('.pr-hand-card img').evaluateAll(xs=>xs.filter(x=>x.complete&&x.naturalWidth&&!x.currentSrc.includes('unknown-card')).map(x=>x.currentSrc));
 receipts.oldMusic=[...new Set(responses.filter(x=>/\/bgm\//.test(x)))];assert(receipts.oldMusic.some(x=>/\/bgm\/battle\.(?:mp3|ogg)/.test(x)),'Original OLD battle score still served');receipts.journalPages=pages;receipts.continents=7;receipts.sites=35;receipts.meadowEntrance=true;
 console.log('PASS published normal entry, 12 pages, landscape entire chart, 35 real site rows across seven regions, Meadow entrance, normal battle accepted original-recording synchronized HP change, no replay, real card art',JSON.stringify(receipts));
}catch(e){console.error('Visible page and errors:',errors,(await p?.locator('body').innerText().catch(()=>''))?.slice(0,2100));if(p)await p.screenshot({path:out+'/failure.png'}).catch(()=>{});throw e;}
finally{await writeFile(out+'/receipt.json',JSON.stringify(receipts,null,2));await context.close();await browser.close()}
