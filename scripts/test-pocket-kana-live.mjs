import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdir} from 'node:fs/promises';
await mkdir('/tmp/pocket-kana-live-confirmed',{recursive:true});
const url='https://yiictsc.github.io/math-rogue/';
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const groups=[
['arcade/hopper-pilot/core.wasm',['arcade/hopper-pilot/COPYING.txt','arcade/hopper-pilot/SOURCE.txt','arcade/hopper-pilot/BUILD.txt']],
['arcade/breakout-v/core.wasm',['licenses/boochow-breakout-v-MIT.txt','arcade/breakout-v/BUILD.txt']],
['arcade/hollow-pilot/core.wasm',['arcade/hollow-pilot/COPYING.txt','arcade/hollow-pilot/SOURCE.txt','arcade/hollow-pilot/BUILD.txt']],
['arcade/flappy-ball/core.wasm',['licenses/martinez-allen-flappy-ball-BSD-3-Clause.txt','arcade/flappy-ball/BUILD.txt']],
['arcade/pawn-path/core.wasm',['licenses/fran-alvarez-pawn-path-BSD-3-Clause.txt','arcade/pawn-path/BUILD.txt']],
['arcade/waterline-pilot/core.wasm',['arcade/waterline-pilot/COPYING.txt','arcade/waterline-pilot/SOURCE.txt','arcade/waterline-pilot/BUILD.txt']],
];
await Promise.all(groups.map(async([kernel,files])=>{
 const response=await fetch(url+kernel);const bytes=new Uint8Array(await response.arrayBuffer());
 assert(response.status===200 && response.headers.get('content-type')?.includes('application/wasm') && bytes[0]===0 && bytes[1]===97&& bytes[2]===115&&bytes[3]===109,'invalid WASM '+kernel);
 console.log('LIVE WASM',response.status,kernel,bytes.length);
 await Promise.all(files.map(async(file)=>{
   const result=await fetch(url+file);const content=await result.text();
   assert(result.status===200 && result.headers.get('content-type')?.includes('text/plain') && content.length>=100 && !/^\s*<(?:html|!doctype)/i.test(content) && /OBONO|Hopper|Hollow|Breakout|boochow|WebAssembly|Flappy|Martinez|Allen|Pawn|Alvarez|Willems|Waternet|Waterline/i.test(content),'invalid notice '+file);
   console.log('LIVE NOTICE',result.status,file,content.length,JSON.stringify(content.slice(0,105)));
 }));
}));

async function check(i,index,key,shell,ready,kana) {
 const p=await browser.newPage({viewport:{width:1100,height:790},locale:'ja-JP'});
 const network=new Map();p.on('response',r=>{if(/\.wasm|\/arcade\//.test(r.url())){console.log('ASSET',i,r.status(),r.url());network.set(r.url(),r.status());}});
 p.on('requestfailed',r=>{if(/\.wasm|\/arcade\//.test(r.url()))console.log('ASSET FAIL',r.failure()?.errorText,r.url());});
p.on('pageerror',e=>console.log('PAGE ERROR',e.message));
await p.addInitScript(()=>{
 if(window!==window.top)return;
 localStorage.setItem('pixel_spire_language_mode_v1','HIRAGANA');
 localStorage.setItem('pixel_spire_first_adventure_started_v1','true');
 // Isolated QA profile only: seed previously discovered rounds to check their public replay UI.
 localStorage.setItem('learning-rogue:hopper-spire:v1',JSON.stringify({v:1,encountered:true,best:0}));
 localStorage.setItem('learning-rogue:licensed-pocket-wave:v1',JSON.stringify({v:1,entries:{'gym/pocket-breakout-v':{best:0},'lab/pocket-hollow-seeker':{best:0},'roof/pocket-flappy-ball':{best:0},'yard/pocket-pawn-path':{best:0},'lab/pocket-waterline':{best:0}}}));
});
try{
 await p.goto(url,{waitUntil:'domcontentloaded',timeout:100000});
 let entered=false;
 for(let i=0;i<65;i++){
  const notice=p.locator('[role=dialog][aria-labelledby=web-play-limit-title]');
  if(await notice.isVisible()){await notice.getByRole('button').click();continue;}
  const grade=p.locator('[data-gamepad-initial-scope="student-grade"] [data-gamepad-zone="student-grade-options"][data-gamepad-order="0"]').first();
  if(await grade.isVisible()&&await grade.click({timeout:1300}).then(()=>true,()=>false))continue;
  const next=p.getByRole('button',{name:/^(あとで|後で|あとで決める|あとで きめる|ランキングに参加しない|ランキングに さんかしない)$/}).first();
  if(await next.isVisible()&&await next.click({timeout:1200}).then(()=>true,()=>false))continue;
  const mini=p.getByRole('button',{name:/^(ミニゲーム|みにげーむ)$/}).first();
  if(await mini.isVisible()&&await mini.click({timeout:1500}).then(()=>true,()=>false)){entered=true;break;}
  await p.waitForTimeout(400);
 }
 assert(entered,'ordinary game title did not show mini-game entrance');
 const card=p.locator('[data-mini-game-id="AFTER_SCHOOL_RUSH"]');
 console.log('Rush card before',await card.getAttribute('data-mini-game-locked'),await card.getAttribute('aria-label'));
 await card.click({timeout:22000});
 const picker=p.locator('[data-gamepad-initial-scope^=mode-selection-]').first();
 await picker.waitFor({timeout:15000});
 const math=picker.getByRole('button',{name:/^(計算|けいさん)$/}).first();
 if(await math.isVisible())await math.click();
 const unit=picker.getByRole('button',{name:/1(?:けた|ケタ).*(?:たしざん|たし算)/}).first();
 await unit.click({timeout:12000});
 await picker.getByRole('button',{name:/この(?:条件|じょうけん)で\s*(?:開始|かいし|はじめる)/}).first().click({timeout:12000});
 try{await p.getByRole('button',{name:/ミックスラッシュ|みっくらっしゅ|みっくすらっしゅ|Mix Rush/}).waitFor({timeout:12000});}catch(e){console.log('PUBLIC STATE AFTER RUSH CARD',JSON.stringify((await p.locator('body').innerText()).slice(-5000)));throw e;}
 console.log('Public normal title → Rush → ミックスラッシュ entrance');
 await p.getByRole('button',{name:'おだいずかん',exact:true}).click();

 await p.locator('.asr-chapter-tabs button').nth(index).click();
 const entry=p.locator('[data-asr-library-entry="'+key+'"]');
 await entry.click({timeout:12000});
 const host=p.locator(shell);
 const lcd=host.locator('.arduboy-display');
 await lcd.waitFor({timeout:10000});
 await p.locator(ready).waitFor({timeout:12000});
 const actual=await lcd.locator('[aria-label]').evaluateAll(els=>els.map(e=>e.getAttribute('aria-label')));
 console.log('LIVE LCD',key,JSON.stringify(actual));
 if(kana) assert(actual.includes(kana),'wrong localized LCD: '+JSON.stringify(actual));
 else assert(actual.some(x=>/[ぁ-ゖァ-ヺ]/u.test(x)),'expected live kana LCD: '+JSON.stringify(actual));
 if(i===3||i===4){
   const glyph=lcd.locator(i===3?'[data-fb-kana] path':'[data-pp-kana] path').first();assert((await glyph.getAttribute('d')).length>25,'visible glyph path');
 }
 if(i===5){const px=await lcd.locator('canvas').evaluate(c=>[...new Set(c.getContext('2d').getImageData(0,0,c.width,c.height).data)].length);assert(px>3,'painted Waterline LCD');}
 await lcd.screenshot({path:'/tmp/pocket-kana-live-confirmed/'+key.split('/')[1]+'.png'});
 const docs=await host.locator('a').evaluateAll(links=>links.map(l=>l.href));console.log('LIVE LINKS',key,JSON.stringify(docs));
 assert(network.get(url+groups[i][0])===200,'browser must fetch exact co-located kernel '+groups[i][0]);
 if(i===1){await host.locator('[data-bv-button=b]').click({timeout:5000});await host.locator('[data-bv-lives]').waitFor();await p.locator('[data-bv-phase=active]').waitFor({timeout:5000});console.log('BREAKOUT ACTIVE');}
 await host.getByRole('button',{name:/^(戻る|もどる)$/}).first().click({timeout:8000});
 await entry.waitFor({timeout:8000}); console.log('LIVE RETURN',key);
 }finally{await p.close();}
}
const cases=[
 [1,6,'gym/pocket-breakout-v','.bv-pilot','[data-bv-phase=ready]','スタート'],
 [2,5,'lab/pocket-hollow-seeker','.pocket-hollow','[data-hollow-ready=true]','のびちぢみする どうくつと せいぶつぶの せんぱい'],
 [3,8,'roof/pocket-flappy-ball','.fb-pilot','[data-fb=ready]','スタート'],
 [4,3,'yard/pocket-pawn-path','.pp-pilot','[data-pp=title]',null],
 [5,5,'lab/pocket-waterline','.waterline-pilot','[data-waterline-phase="0"]',null]
];
try {
 const results=await Promise.allSettled(cases.map(x=>check(...x)));
 let failed=0;
 for(let i=0;i<results.length;i++){const result=results[i];console.log('LIVE CASE',cases[i][2],result.status,result.reason?.message??'');if(result.status==='rejected')failed++;}
 assert.equal(failed,0,'live failed case(s)');
}finally{await browser.close();}
