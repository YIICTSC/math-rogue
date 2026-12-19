import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdir} from 'node:fs/promises';
await mkdir('/tmp/pocket-kana-live-confirmed',{recursive:true});
const url='https://yiictsc.github.io/math-rogue/';
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await browser.newPage({viewport:{width:1100,height:790},locale:'ja-JP'});
const network=new Map();p.on('response',r=>{if(/\.wasm|\/arcade\//.test(r.url())){console.log('ASSET',r.status(),r.url());network.set(r.url(),r.status());}});
const groups=[
['arcade/hopper-pilot/core.wasm',['arcade/hopper-pilot/COPYING.txt','arcade/hopper-pilot/SOURCE.txt','arcade/hopper-pilot/BUILD.txt']],
['arcade/breakout-v/core.wasm',['licenses/boochow-breakout-v-MIT.txt','arcade/breakout-v/BUILD.txt']],
['arcade/hollow-pilot/core.wasm',['arcade/hollow-pilot/COPYING.txt','arcade/hollow-pilot/SOURCE.txt','arcade/hollow-pilot/BUILD.txt']],
];
await Promise.all(groups.map(async([kernel,files])=>{
 const response=await fetch(url+kernel);const bytes=new Uint8Array(await response.arrayBuffer());
 assert(response.status===200 && response.headers.get('content-type')?.includes('application/wasm') && bytes[0]===0 && bytes[1]===97&& bytes[2]===115&&bytes[3]===109,'invalid WASM '+kernel);
 console.log('LIVE WASM',response.status,kernel,bytes.length);
 await Promise.all(files.map(async(file)=>{
   const result=await fetch(url+file);const content=await result.text();
   assert(result.status===200 && result.headers.get('content-type')?.includes('text/plain') && content.length>=100 && !/^\s*<(?:html|!doctype)/i.test(content) && /OBONO|Hopper|Hollow|Breakout|boochow|WebAssembly/i.test(content),'invalid notice '+file);
   console.log('LIVE NOTICE',result.status,file,content.length,JSON.stringify(content.slice(0,105)));
 }));
}));

p.on('requestfailed',r=>{if(/\.wasm|\/arcade\//.test(r.url()))console.log('ASSET FAIL',r.failure()?.errorText,r.url());});
p.on('pageerror',e=>console.log('PAGE ERROR',e.message));
await p.addInitScript(()=>{
 if(window!==window.top)return;
 localStorage.setItem('pixel_spire_language_mode_v1','HIRAGANA');
 localStorage.setItem('pixel_spire_first_adventure_started_v1','true');
 // Isolated QA profile only: seed previously discovered rounds to check their public replay UI.
 localStorage.setItem('learning-rogue:hopper-spire:v1',JSON.stringify({v:1,encountered:true,best:0}));
 localStorage.setItem('learning-rogue:licensed-pocket-wave:v1',JSON.stringify({v:1,entries:{'gym/pocket-breakout-v':{best:0},'lab/pocket-hollow-seeker':{best:0}}}));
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
 for(const [i,index,key] of [[0,8,'roof/hopper-spire-pilot'],[2,5,'lab/pocket-hollow-seeker'],[1,6,'gym/pocket-breakout-v']]){
  await p.locator('.asr-chapter-tabs button').nth(index).click();
  const entry=p.locator('[data-asr-library-entry="'+key+'"]');
  await entry.click();
  const lcd=p.locator('[data-pocket-native] .arduboy-display');
  await lcd.waitFor();
  try{await p.locator('[data-spire-ready=true],[data-hollow-ready=true],[data-bv-phase=ready],[data-bv-phase=active]').first().waitFor({timeout:15000});}catch(e){console.log('VISIBLE BOARD STATE',key,JSON.stringify((await p.locator('body').innerText()).slice(-5000)));throw e;}
  const labels=await lcd.locator('[aria-label]').evaluateAll(els=>els.map(e=>e.getAttribute('aria-label')));
  const exactKana=['しゅじんこうと、おくから ちかづく ふみいた','スタート','のびちぢみする どうくつと せいぶつぶの せんぱい'];
  const a=labels.find(x=>x===exactKana[i]);
  console.log('LCD',key,JSON.stringify(a));
  assert(a&&/[ぁ-ゖァ-ヺ]/u.test(a),'localized LCD text/label expected: '+JSON.stringify(labels));
  if(i!==1){await p.waitForFunction(()=>{const c=document.querySelector('[data-pocket-native] .arduboy-display canvas');if(!c)return false;const data=c.getContext('2d').getImageData(0,0,c.width,c.height).data;const palette=new Set();for(let k=0;k<data.length;k+=4)palette.add([data[k],data[k+1],data[k+2],data[k+3]].join(','));return palette.size>=2;},{},{timeout:6000});}
  if(i!==1){const y=i===0?2:1, tone=i===0?204:199;const pixels=await lcd.locator('canvas').evaluate((c)=>Array.from(c.getContext('2d').getImageData(0,0,c.width,c.height).data));const rows=[['0111110','0000010','0000100','0001000','0010100','0100010','1000001'],['0111110','0000010','0000010','0000010','0000010','0000010','0111110'],['1111110','0000010','0010100','0011000','0010000','0100000','1000000']];let matches=0,total=0;for(const [a,p] of rows.entries())for(const [yy,r] of p.entries())for(const [xx,b] of [...r].entries()){if(b!=='1')continue;total++;const off=((y+yy)*128+2+a*8+xx)*4;if(pixels[off]===tone&&pixels[off+1]===tone&&pixels[off+2]===tone)matches++;}console.log('LCD SCORE KANA PIXELS',key,matches,total);assert.equal(matches,total,'actual rasterized スコア glyphs');}
  await lcd.screenshot({path:'/tmp/pocket-kana-live-confirmed/'+key.split('/')[1]+'.png'});
  const docs=await p.locator('.arduboy-device a').evaluateAll(links=>links.map(l=>l.href));
  console.log('Visible source/credits links',key,JSON.stringify(docs));
  assert(network.get(url+groups[i][0])===200,'browser must fetch exact co-located kernel: '+groups[i][0]);
  for(const link of groups[i][1].filter(f=>!f.endsWith('/BUILD.txt'))) assert(docs.includes(url+link),'expected actual UI link '+link);
  if(i===1){await p.locator('[data-bv-button=b]').click();await p.locator('[data-bv-phase=active]').waitFor({timeout:5000});console.log('BREAKOUT active after real B input');continue;}
  const back=p.locator('[data-pocket-native] .arduboy-case-reset').first();
  await back.click();
  if(!await p.locator('.asr-chapter-tabs').isVisible())await p.getByRole('button',{name:'おだいずかん',exact:true}).click();
 }
 console.log('PASS normal live entrance and three previously-discovered kana replay launches (isolated seeded QA profile; not a genuine new discovery)');
}finally{await browser.close();}
