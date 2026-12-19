import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {chromium} from 'playwright';
const url='https://yiictsc.github.io/math-rogue/';
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await browser.newPage({viewport:{width:1100,height:790},locale:'ja-JP',serviceWorkers:'block'});
const game='[data-mini-game-id="AFTER_SCHOOL_RUSH"]';
const lobby=p.getByRole('button',{name:/ミックスラッシュ|みっくすらっしゅ|Mix Rush/});
const saved={
 'learning-rogue:after-school-rush:best:v1':'1350',
 'learning-rogue:after-school-rush:story:v1':'[1,2,3,0,0,0,0,0,0]',
 'learning-rogue:hopper-spire:v1':'{"v":1,"encountered":true,"best":4}',
 'learning-rogue:licensed-pocket-wave:v1':'{"v":1,"entries":{"lab/pocket-joinery":{"best":11},"yard/pocket-maze-rider":{"best":4}}}'
};
await p.addInitScript(data=>{
 if(window!==top||sessionStorage.getItem('dot-rush-fixture'))return;
 sessionStorage.setItem('dot-rush-fixture','1');
 for(const [k,v] of Object.entries(data))localStorage.setItem(k,v);
 localStorage.setItem('learning_rogue_recent_mini_game_v1','AFTER_SCHOOL_RUSH');
 localStorage.setItem('pixel_spire_language_mode_v1','HIRAGANA');
 localStorage.setItem('pixel_spire_first_adventure_started_v1','true');
},saved);
const seen=()=>p.evaluate(data=>Object.fromEntries(Object.keys(data).map(k=>[k,localStorage.getItem(k)])),saved);
const enterList=async(q)=>{
 await p.goto(url+q,{waitUntil:'domcontentloaded',timeout:95000});
  let entered=false;
 for(let i=0;i<65;i++){
  const notice=p.locator('[role=dialog][aria-labelledby=web-play-limit-title]');
  if(await notice.isVisible()){await notice.getByRole('button').click();continue;}
  const grade=p.locator('[data-gamepad-initial-scope="student-grade"] [data-gamepad-zone="student-grade-options"][data-gamepad-order="0"]').first();
  if(await grade.isVisible()&&await grade.click({timeout:1300}).then(()=>true,()=>false))continue;
  const next=p.getByRole('button',{name:/^(あとで|後で|あとで決める|あとで きめる|ランキングに参加しない|ランキングに さんかしない)$/}).first();
  if(await next.isVisible()&&await next.click({timeout:1200}).then(()=>true,()=>false))continue;
  const mini=p.getByRole('button',{name:/^(ミニゲーム|みにげーむ)$/}).first();
  if(await mini.isVisible()){
   if(!q.includes('adminDebug')){assert.equal(await p.locator('[data-recent-mini-game-id=AFTER_SCHOOL_RUSH]').count(),0);assert.equal(await p.locator('.asr-root').count(),0);}
   if(!q.includes('adminDebug')) assert.equal(await p.getByRole('button',{name:/ミニゲームラッシュ|みにげーむらっしゅ|After School Rush|Mix Rush/}).count(),0,'old Rush recent shortcut must stay off on title');
   if(await mini.click({timeout:1500}).then(()=>true,()=>false)){entered=true;break;}
  }
  await p.waitForTimeout(400);
 }
 assert(entered,'ordinary game title did not show mini-game entrance');

};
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
const rows=[["roof/hopper-spire-pilot","action","Hopper"],["gym/pocket-breakout-v","action","Breakout-V"],["lab/pocket-hollow-seeker","explore","Hollow Seeker"],["roof/pocket-flappy-ball","action","Flappy Ball"],["lab/pocket-waterline","puzzle","Waternet"],["yard/pocket-pawn-path","puzzle","Pawn Path"],["yard/pocket-cloudgarden","care","Toyokumono"],["roof/pocket-rooftop-rescue","action","Rooftop Rescue"],["yard/pocket-maze-rider","explore","Maze Rider"],["lab/pocket-joinery","puzzle","Chie Magari Ita"]];
const allowed=new Map(rows.map(([k,g,n])=>[k,{g,n}]));
async function openDebug(){
 await enterList('?adminDebug=1');
 const card=p.locator(game);await card.click({timeout:12000});
 const picker=p.locator('[data-gamepad-initial-scope^=mode-selection-]').first();await picker.waitFor({timeout:15000});
 const math=picker.getByRole('button',{name:/^(計算|けいさん)$/}).first();
 if(await math.isVisible())await math.click();
 await picker.getByRole('button',{name:/1(?:けた|ケタ).*(?:たしざん|たし算)/}).first().click({timeout:12000});
 await picker.getByRole('button',{name:/この(?:条件|じょうけん)で\s*(?:開始|かいし|はじめる)/}).first().click({timeout:12000});
 await lobby.waitFor({timeout:12000});

}
try{
 await enterList('');assert.equal(await p.locator(game).count(),0);assert.deepEqual(await seen(),saved);
 console.log('NORMAL HIDDEN');
 await openDebug();
 await p.getByRole('button',{name:'おだいずかん',exact:true}).click();
 const shelf=p.locator('[data-asr-library-entry]');await shelf.first().waitFor({timeout:9000});
 const shelfKeys=()=>shelf.evaluateAll(els=>els.map(e=>e.getAttribute('data-asr-library-entry')).sort());
 assert.deepEqual(await shelfKeys(),[...allowed.keys()].sort());
 assert.equal(await p.locator('.asr-chapter-tabs').count(),0);
 for(const genre of ['action','puzzle','explore','care']){
  await p.locator('[data-pocket-genre="'+genre+'"]').click();
  assert.deepEqual(await shelfKeys(),rows.filter(([,g])=>g===genre).map(([k])=>k).sort());
  console.log('LIVE SHELF LICENSED ONLY',genre,(await shelfKeys()).length);
 }
 await p.getByRole('button',{name:'すべて',exact:true}).click();
 const entry=p.locator('[data-asr-library-entry="lab/pocket-joinery"]');
 await entry.click();await p.locator('[data-joinery-phase="0"]').waitFor({timeout:12000});
 const credits=await p.locator('.joinery-pilot a').evaluateAll(a=>a.map(x=>x.href));
 for(const f of ['arcade/joinery-pilot/COPYING.txt','arcade/joinery-pilot/SOURCE.txt'])assert(credits.includes(url+f),'actual visible attribution link '+f);
 console.log('LIVE JOINERY CREDITS',JSON.stringify(credits));
 await p.locator('.joinery-pilot').getByRole('button',{name:/^(戻る|もどる)$/}).click();
 await entry.waitFor();assert.deepEqual(await seen(),saved);
 const trials=['mix','action','puzzle','explore','care'];
 for (let i=0;i<trials.length;i++){
  const genre=trials[i];if(i===0)await p.getByRole('button',{name:/タイトルへ/}).click();else await openDebug();
  const assets=new Set();const record=r=>{if(r.status()===200 && /\/math-rogue\/arcade\/.*\/core\.wasm/.test(r.url()))assets.add(r.url())};p.on('response',record);
  if(genre==='mix')await lobby.click();else await p.locator('[data-pocket-stage="'+genre+'"]').click();
  const cabinet=p.locator('.asr-native-cabinet[data-asr-phase=play]');
  await cabinet.waitFor({timeout:12000});
  const key=await cabinet.getAttribute('data-asr-entry');assert(allowed.has(key),'attempt is native licensed core');
  if(genre!=='mix')assert.equal(allowed.get(key).g,genre);
  const native=cabinet.locator('[data-pocket-native] .arduboy-display');
  await native.waitFor({timeout:12000});
  await p.waitForFunction(()=>performance.getEntriesByType('resource').some(e=>/\/math-rogue\/arcade\/.*\/core\.wasm/.test(e.name)),{},{timeout:10000});
  assert(assets.size>0,'fresh working public WASM response for actual offer');
  assert.equal(await p.locator('.asr-action-stage').count(),0,'retired mock stage did not mount');
  console.log('LIVE NATIVE OFFER',genre,key,[...assets]);p.off('response',record);
 }
 await enterList('');assert.equal(await p.locator(game).count(),0);
 const after=await seen();for(const [key,v] of Object.entries(saved)){
  if(!key.includes('licensed-pocket-wave')&&!key.includes('hopper-spire'))assert.equal(after[key],v);
 }
 const wave=JSON.parse(after['learning-rogue:licensed-pocket-wave:v1']);assert.equal(wave.entries['lab/pocket-joinery'].best,11);assert.equal(wave.entries['yard/pocket-maze-rider'].best,4);
 assert.equal(JSON.parse(after['learning-rogue:hopper-spire:v1']).best,4);
 console.log('PASS debug-only, native ten-entry shelves and 5 live first trials; existing records retained, genuine sampled trials may discover a new entry');
}finally{await browser.close();}
