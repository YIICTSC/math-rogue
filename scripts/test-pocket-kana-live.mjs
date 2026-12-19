import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {chromium} from 'playwright';
import {mkdir} from 'node:fs/promises';
await mkdir('/tmp/pocket-kana-live-confirmed',{recursive:true});
const url='https://yiictsc.github.io/math-rogue/';
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const wantedNotices={"arcade/hopper-pilot/COPYING.txt":"3657729a686db9f9184055fb51b78417672e3849","arcade/hopper-pilot/SOURCE.txt":"58ebbd0d797ac21b4653298ee869fe6571110e37","arcade/hopper-pilot/BUILD.txt":"4df48b3a5c443e85d8781c7eb5f08dda24fca0d2","arcade/hollow-pilot/COPYING.txt":"3657729a686db9f9184055fb51b78417672e3849","arcade/hollow-pilot/SOURCE.txt":"568e349b68242de7dd17d2831024f9a8dd80742c","arcade/hollow-pilot/BUILD.txt":"df18e62db9deef1a678f856baf53e7f043965b84","licenses/boochow-breakout-v-MIT.txt":"9ee3f675b13b913182c06459134b605d9d81bee2","arcade/breakout-v/BUILD.txt":"fe6857eb1adb9bc3fe71927bfa886ed6dc54f9f0","licenses/martinez-allen-flappy-ball-BSD-3-Clause.txt":"be1670d311cd7a1811c4c41a9e8998d928879690","arcade/flappy-ball/BUILD.txt":"f2b4dbe2380f36358442996327c12b2a8e806004","licenses/fran-alvarez-pawn-path-BSD-3-Clause.txt":"6a38b50ab4552acb5aaefeec9680edf63d074652","arcade/pawn-path/BUILD.txt":"eb5f8516b0ad9fd638ac24fb6f8d529813111611","arcade/waterline-pilot/COPYING.txt":"da8ede189b5fe253e55a6262f8fc9ec92b611172","arcade/waterline-pilot/SOURCE.txt":"b4e9ea81e429e33a113981f2e2d566cdf15f3d3b","arcade/waterline-pilot/BUILD.txt":"eb71e8738f0dee4fbd89e9df2250c135c7ec68ff","arcade/cloudgarden-pilot/COPYING.txt":"3657729a686db9f9184055fb51b78417672e3849","arcade/cloudgarden-pilot/SOURCE.txt":"a9b115014b133af51682ea6671d3042b06c61a01","arcade/cloudgarden-pilot/BUILD.txt":"d7abeeed6bd82602a1d7800264d8cb9da3f90d30","licenses/bert-veer-rooftop-rescue-MIT.txt":"132a19e04fe8a96798aa9c06ea520f633be7d072","arcade/rooftop-rescue/SOURCE.txt":"19ed67eb3df6932f3ff7baf16803d12c491dab14","licenses/freezingsnail-maze-rider-MIT.txt":"7af9c95f2fcaec9a5470bf01774a29c5736dae66","arcade/maze-rider/BUILD.txt":"ecf2f8ef88a31d05c1444b90ab5cf4c1f118031d","arcade/maze-rider/SOURCE.txt":"9c33d32c86d11ff3bff09721997048f375996867","arcade/joinery-pilot/COPYING.txt":"3657729a686db9f9184055fb51b78417672e3849","arcade/joinery-pilot/SOURCE.txt":"b340e2ae620ea416340db34f00fdfccbaca90f5d","arcade/joinery-pilot/BUILD.txt":"56ee480d74c94c013abd9c60fa5ddb0e8b6b29fe"};
const groups=[
['arcade/hopper-pilot/core.wasm',['arcade/hopper-pilot/COPYING.txt','arcade/hopper-pilot/SOURCE.txt','arcade/hopper-pilot/BUILD.txt']],
['arcade/breakout-v/core.wasm',['licenses/boochow-breakout-v-MIT.txt','arcade/breakout-v/BUILD.txt']],
['arcade/hollow-pilot/core.wasm',['arcade/hollow-pilot/COPYING.txt','arcade/hollow-pilot/SOURCE.txt','arcade/hollow-pilot/BUILD.txt']],
['arcade/flappy-ball/core.wasm',['licenses/martinez-allen-flappy-ball-BSD-3-Clause.txt','arcade/flappy-ball/BUILD.txt']],
['arcade/pawn-path/core.wasm',['licenses/fran-alvarez-pawn-path-BSD-3-Clause.txt','arcade/pawn-path/BUILD.txt']],
['arcade/waterline-pilot/core.wasm',['arcade/waterline-pilot/COPYING.txt','arcade/waterline-pilot/SOURCE.txt','arcade/waterline-pilot/BUILD.txt']],
['arcade/cloudgarden-pilot/core.wasm',['arcade/cloudgarden-pilot/COPYING.txt','arcade/cloudgarden-pilot/SOURCE.txt','arcade/cloudgarden-pilot/BUILD.txt']],
['arcade/rooftop-rescue/core.wasm',['licenses/bert-veer-rooftop-rescue-MIT.txt','arcade/rooftop-rescue/SOURCE.txt']],
['arcade/maze-rider/core.wasm',['licenses/freezingsnail-maze-rider-MIT.txt','arcade/maze-rider/BUILD.txt','arcade/maze-rider/SOURCE.txt']],
['arcade/joinery-pilot/core.wasm',['arcade/joinery-pilot/COPYING.txt','arcade/joinery-pilot/SOURCE.txt','arcade/joinery-pilot/BUILD.txt']],
];
await Promise.all(groups.map(async([kernel,files])=>{
 const response=await fetch(url+kernel);const bytes=new Uint8Array(await response.arrayBuffer());
 assert(response.status===200 && response.headers.get('content-type')?.includes('application/wasm') && bytes[0]===0 && bytes[1]===97&& bytes[2]===115&&bytes[3]===109,'invalid WASM '+kernel);
 console.log('LIVE WASM',response.status,kernel,bytes.length);
 await Promise.all(files.map(async(file)=>{
   const result=await fetch(url+file);const bytes=Buffer.from(await result.arrayBuffer());const content=bytes.toString('utf8');
   const same=createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
   assert.equal(same,wantedNotices[file],'published notice must equal exact Git blob '+file);
   assert(result.status===200 && result.headers.get('content-type')?.includes('text/plain') && content.length>=100 && !/^\s*<(?:html|!doctype)/i.test(content),'invalid notice '+file);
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
 localStorage.setItem('learning-rogue:licensed-pocket-wave:v1',JSON.stringify({v:1,entries:{'gym/pocket-breakout-v':{best:0},'lab/pocket-hollow-seeker':{best:0},'roof/pocket-flappy-ball':{best:0},'yard/pocket-pawn-path':{best:0},'lab/pocket-waterline':{best:0},'yard/pocket-cloudgarden':{best:0},'roof/pocket-rooftop-rescue':{best:0},'yard/pocket-maze-rider':{best:0},'lab/pocket-joinery':{best:0}}}));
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
 if(i===7){const glyph=lcd.locator('[data-rr-kana] path').first();assert((await glyph.getAttribute('d')).length>25,'visible rooftop kana glyph path');}
 if(i===8){const glyph=lcd.locator('[data-mr-kana] path').first();assert((await glyph.getAttribute('d')).length>25,'visible maze kana glyph path');}
 if(i===9){const px=await lcd.locator('canvas').evaluate(c=>[...new Set(c.getContext('2d').getImageData(0,0,c.width,c.height).data)].length);assert(px>3,'painted Canvas LCD');}
 await lcd.screenshot({path:'/tmp/pocket-kana-live-confirmed/'+key.split('/')[1]+'.png'});
 const docs=await host.locator('a').evaluateAll(links=>links.map(l=>l.href));console.log('LIVE LINKS',key,JSON.stringify(docs));
 if(i>=6)for(const notice of groups[i][1].filter(n=>!n.endsWith('/BUILD.txt')))assert(docs.includes(url+notice),'missing actual UI notice link '+notice);
 assert(network.get(url+groups[i][0])===200,'browser must fetch exact co-located kernel '+groups[i][0]);
 if(i===8){
  const a=host.locator('[data-mr-key="16"]');await a.click({timeout:5500,delay:120});
  await p.locator('[data-mr-phase="select"]').waitFor({timeout:6500});
  await a.click({timeout:5500,delay:120});
  await p.locator('[data-mr-phase="active"]').waitFor({timeout:6500});
  console.log('LIVE INPUT ACTIVE',key,'A-title → A-stage');
 }
 if(i===9){
  let startedBy='A';
  await host.locator('[data-joinery-control="16"]').click({timeout:5500,delay:120});
  const active=p.locator('[data-joinery-phase="2"]');
  if(!await active.waitFor({timeout:3200}).then(()=>true,()=>false)){
    startedBy='B after A showed no start';
    await host.locator('[data-joinery-control="32"]').click({timeout:5500,delay:120});
    await active.waitFor({timeout:6500});
  }
  console.log('LIVE INPUT ACTIVE',key,startedBy);
 }
 if(i===1){await host.locator('[data-bv-button=b]').click({timeout:5000});await host.locator('[data-bv-lives]').waitFor();await p.locator('[data-bv-phase=active]').waitFor({timeout:5000});console.log('BREAKOUT ACTIVE');}
 await host.getByRole('button',{name:/^(戻る|もどる)$/}).first().click({timeout:8000});
 await entry.waitFor({timeout:8000}); console.log('LIVE RETURN',key);
 }finally{await p.close();}
}
const cases=[
 [8,3,'yard/pocket-maze-rider','.mr-pilot','[data-mr-phase="title"]',null],
 [9,5,'lab/pocket-joinery','.joinery-pilot','[data-joinery-phase="0"]','さゆうに いた、まんなかに くみたてる かた'],
];
try {
 const results=await Promise.allSettled(cases.map(x=>check(...x)));
 let failed=0;
 for(let i=0;i<results.length;i++){const result=results[i];console.log('LIVE CASE',cases[i][2],result.status,result.reason?.message??'');if(result.status==='rejected')failed++;}
 assert.equal(failed,0,'live failed case(s)');
}finally{await browser.close();}
