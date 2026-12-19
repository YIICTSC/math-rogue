import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {chromium} from 'playwright';
const url='https://yiictsc.github.io/math-rogue/';
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
await mkdir('/tmp/pocket-kana-live-confirmed',{recursive:true});
const game='[data-mini-game-id="AFTER_SCHOOL_RUSH"]';
const lobby=p=>p.getByRole('button',{name:/ミックスラッシュ|みっくすらっしゅ|Mix Rush/});
const saved={
 'learning-rogue:after-school-rush:best:v1':'1350',
 'learning-rogue:after-school-rush:story:v1':'[1,2,3,0,0,0,0,0,0]',
 'learning-rogue:hopper-spire:v1':'{"v":1,"encountered":true,"best":4}',
 'learning-rogue:licensed-pocket-wave:v1':'{"v":1,"entries":{"lab/pocket-joinery":{"best":11},"yard/pocket-maze-rider":{"best":4},"lab/pocket-light-greenhouse":{"best":5},"roof/pocket-starcross":{"best":6},"yard/pocket-research-rally":{"best":7}}}'
};
async function newQa(){
 const p=await browser.newPage({viewport:{width:1100,height:790},locale:'ja-JP',serviceWorkers:'block'});
 await p.addInitScript(data=>{
 if(window!==top||sessionStorage.getItem('dot-rush-fixture'))return;
 sessionStorage.setItem('dot-rush-fixture','1');
 for(const [k,v] of Object.entries(data))localStorage.setItem(k,v);
 localStorage.setItem('learning_rogue_recent_mini_game_v1','AFTER_SCHOOL_RUSH');
 localStorage.setItem('pixel_spire_language_mode_v1','HIRAGANA');
 localStorage.setItem('pixel_spire_first_adventure_started_v1','true');
},saved);
 return p;
}
const seen=p=>p.evaluate(data=>Object.fromEntries(Object.keys(data).map(k=>[k,localStorage.getItem(k)])),saved);
const enterList=async(p,q)=>{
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
const wantedNotices={"arcade/hopper-pilot/COPYING.txt":"3657729a686db9f9184055fb51b78417672e3849","arcade/hopper-pilot/SOURCE.txt":"58ebbd0d797ac21b4653298ee869fe6571110e37","arcade/hopper-pilot/BUILD.txt":"4df48b3a5c443e85d8781c7eb5f08dda24fca0d2","arcade/hollow-pilot/COPYING.txt":"3657729a686db9f9184055fb51b78417672e3849","arcade/hollow-pilot/SOURCE.txt":"568e349b68242de7dd17d2831024f9a8dd80742c","arcade/hollow-pilot/BUILD.txt":"df18e62db9deef1a678f856baf53e7f043965b84","licenses/boochow-breakout-v-MIT.txt":"9ee3f675b13b913182c06459134b605d9d81bee2","arcade/breakout-v/BUILD.txt":"fe6857eb1adb9bc3fe71927bfa886ed6dc54f9f0","licenses/martinez-allen-flappy-ball-BSD-3-Clause.txt":"be1670d311cd7a1811c4c41a9e8998d928879690","arcade/flappy-ball/BUILD.txt":"f2b4dbe2380f36358442996327c12b2a8e806004","licenses/fran-alvarez-pawn-path-BSD-3-Clause.txt":"6a38b50ab4552acb5aaefeec9680edf63d074652","arcade/pawn-path/BUILD.txt":"eb5f8516b0ad9fd638ac24fb6f8d529813111611","arcade/waterline-pilot/COPYING.txt":"da8ede189b5fe253e55a6262f8fc9ec92b611172","arcade/waterline-pilot/SOURCE.txt":"b4e9ea81e429e33a113981f2e2d566cdf15f3d3b","arcade/waterline-pilot/BUILD.txt":"eb71e8738f0dee4fbd89e9df2250c135c7ec68ff","arcade/cloudgarden-pilot/COPYING.txt":"3657729a686db9f9184055fb51b78417672e3849","arcade/cloudgarden-pilot/SOURCE.txt":"a9b115014b133af51682ea6671d3042b06c61a01","arcade/cloudgarden-pilot/BUILD.txt":"d7abeeed6bd82602a1d7800264d8cb9da3f90d30","licenses/bert-veer-rooftop-rescue-MIT.txt":"132a19e04fe8a96798aa9c06ea520f633be7d072","arcade/rooftop-rescue/SOURCE.txt":"19ed67eb3df6932f3ff7baf16803d12c491dab14","licenses/freezingsnail-maze-rider-MIT.txt":"7af9c95f2fcaec9a5470bf01774a29c5736dae66","arcade/maze-rider/BUILD.txt":"ecf2f8ef88a31d05c1444b90ab5cf4c1f118031d","arcade/maze-rider/SOURCE.txt":"9c33d32c86d11ff3bff09721997048f375996867","arcade/joinery-pilot/COPYING.txt":"3657729a686db9f9184055fb51b78417672e3849","arcade/joinery-pilot/SOURCE.txt":"b340e2ae620ea416340db34f00fdfccbaca90f5d","arcade/joinery-pilot/BUILD.txt":"56ee480d74c94c013abd9c60fa5ddb0e8b6b29fe","licenses/frank-van-de-ven-laser-maze-MIT.txt":"9887401fa858ccb8e9ca484ad8e4f27b79cba514","arcade/laser-maze/SOURCE.txt":"58be6a00d67c1c7174fa919a1f7ca95faefa6767","arcade/laser-maze/BUILD.txt":"34fc9ca7e7f6e71ff34de2f69894c357edde1a51","arcade/starcross-pilot/COPYING.txt":"71571dcf6371c49b06accff8f5e30c90a2d8c2c4","arcade/starcross-pilot/SOURCE.txt":"4ae0633a72ec89937b50cb61e6ac4b9d105bedb6","arcade/starcross-pilot/BUILD.txt":"b35d55f5eb72283873f4c47c9a6e360b71076362","licenses/tony-mamacos-ardu-racer-MIT.txt":"1c18c132ce693514a17f3231e6c341beb52cee55","arcade/ardu-racer/SOURCE.txt":"940f6639114edc01f8e1728709c8f366c43f0ec3","arcade/ardu-racer/BUILD.txt":"15cef926ba74fbbfe62cdf3a7371e06d455df09e"};
const groups=[["arcade/hopper-pilot/core.wasm",["arcade/hopper-pilot/COPYING.txt","arcade/hopper-pilot/SOURCE.txt","arcade/hopper-pilot/BUILD.txt"]],["arcade/hollow-pilot/core.wasm",["arcade/hollow-pilot/COPYING.txt","arcade/hollow-pilot/SOURCE.txt","arcade/hollow-pilot/BUILD.txt"]],["arcade/breakout-v/core.wasm",["licenses/boochow-breakout-v-MIT.txt","arcade/breakout-v/BUILD.txt"]],["arcade/flappy-ball/core.wasm",["licenses/martinez-allen-flappy-ball-BSD-3-Clause.txt","arcade/flappy-ball/BUILD.txt"]],["arcade/pawn-path/core.wasm",["licenses/fran-alvarez-pawn-path-BSD-3-Clause.txt","arcade/pawn-path/BUILD.txt"]],["arcade/waterline-pilot/core.wasm",["arcade/waterline-pilot/COPYING.txt","arcade/waterline-pilot/SOURCE.txt","arcade/waterline-pilot/BUILD.txt"]],["arcade/cloudgarden-pilot/core.wasm",["arcade/cloudgarden-pilot/COPYING.txt","arcade/cloudgarden-pilot/SOURCE.txt","arcade/cloudgarden-pilot/BUILD.txt"]],["arcade/rooftop-rescue/core.wasm",["licenses/bert-veer-rooftop-rescue-MIT.txt","arcade/rooftop-rescue/SOURCE.txt"]],["arcade/maze-rider/core.wasm",["licenses/freezingsnail-maze-rider-MIT.txt","arcade/maze-rider/BUILD.txt","arcade/maze-rider/SOURCE.txt"]],["arcade/joinery-pilot/core.wasm",["arcade/joinery-pilot/COPYING.txt","arcade/joinery-pilot/SOURCE.txt","arcade/joinery-pilot/BUILD.txt"]],["arcade/laser-maze/core.wasm",["licenses/frank-van-de-ven-laser-maze-MIT.txt","arcade/laser-maze/SOURCE.txt","arcade/laser-maze/BUILD.txt"]],["arcade/starcross-pilot/core.wasm",["arcade/starcross-pilot/COPYING.txt","arcade/starcross-pilot/SOURCE.txt","arcade/starcross-pilot/BUILD.txt"]],["arcade/ardu-racer/core.wasm",["licenses/tony-mamacos-ardu-racer-MIT.txt","arcade/ardu-racer/SOURCE.txt","arcade/ardu-racer/BUILD.txt"]]];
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
const rows=[["roof/hopper-spire-pilot","action","Hopper","OBONO"],["gym/pocket-breakout-v","action","Breakout-V","boochow"],["lab/pocket-hollow-seeker","explore","Hollow Seeker","OBONO"],["roof/pocket-flappy-ball","action","Flappy Ball","Chris Martinez / Scott Allen"],["lab/pocket-waterline","puzzle","Waternet","Willems Davy"],["yard/pocket-pawn-path","puzzle","Pawn Path","Fran J. Alvarez"],["yard/pocket-cloudgarden","care","Toyokumono","OBONO"],["roof/pocket-rooftop-rescue","action","Rooftop Rescue","Bert van’t Veer"],["yard/pocket-maze-rider","explore","Maze Rider","FreezingSnail"],["lab/pocket-joinery","puzzle","Chie Magari Ita","OBONO"],["lab/pocket-light-greenhouse","puzzle","Laser Maze","Frank van de Ven"],["roof/pocket-starcross","puzzle","PiCross","Press Play On Tape"],["yard/pocket-research-rally","race","ArduRacer","Tony Mamacos"]];
async function openDebug(p){
 await enterList(p,'?adminDebug=1');
 const card=p.locator(game);await card.click({timeout:12000});
 const picker=p.locator('[data-gamepad-initial-scope^=mode-selection-]').first();await picker.waitFor({timeout:15000});
 const math=picker.getByRole('button',{name:/^(計算|けいさん)$/}).first();
 if(await math.isVisible())await math.click();
 await picker.getByRole('button',{name:/1(?:けた|ケタ).*(?:たしざん|たし算)/}).first().click({timeout:12000});
 await picker.getByRole('button',{name:/この(?:条件|じょうけん)で\s*(?:開始|かいし|はじめる)/}).first().click({timeout:12000});
 await lobby(p).waitFor({timeout:12000});

}

const variants=[
 {id:'lab/pocket-light-greenhouse',group:10,host:'.lg-pilot',title:'Laser Maze',author:'Frank van de Ven',ready:'[data-lg-phase=ready]',paths:'[data-lg-lcd-ja]',actions:[['[data-lg-button="16"]','[data-lg-phase=active]']]},
 {id:'roof/pocket-starcross',group:11,host:'.starcross-pilot',title:'PiCross',author:'Press Play On Tape',ready:'[data-starcross-phase="0"]',paths:null,actions:[['[data-starcross-button="16"]','[data-starcross-phase="1"]'],['[data-starcross-button="16"]','[data-starcross-phase="2"]']]},
 {id:'yard/pocket-research-rally',group:12,host:'.ar-pilot',title:'ArduRacer',author:'Tony Mamacos',ready:'[data-ar-mode=intro]',paths:'[data-ar-ja]',actions:[['[data-ar-button="4"]','[data-ar-mode=select]'],['[data-ar-button="4"]','[data-ar-mode=drive]']]},
];
const openShelf=async p=>{await p.getByRole('button',{name:'おだいずかん',exact:true}).click();await p.locator('[data-asr-library-entry]').first().waitFor();};
const results=await Promise.allSettled([
 (async()=>{
  const p=await newQa();try{
  await enterList(p,'');assert.equal(await p.locator(game).count(),0);assert.deepEqual(await seen(p),saved);console.log('LIVE NORMAL HIDDEN');
  await openDebug(p);await openShelf(p);
  const shelf=p.locator('[data-asr-library-entry]');const all=()=>shelf.evaluateAll(els=>els.map(e=>e.getAttribute('data-asr-library-entry')).sort());
  assert.deepEqual(await all(),rows.map(([key])=>key).sort());assert.equal(await p.locator('.asr-chapter-tabs').count(),0);
  for(const genre of ['action','puzzle','explore','care','race']){
   await p.locator('[data-pocket-genre="'+genre+'"]').click();
   assert.deepEqual(await all(),rows.filter(([,g])=>g===genre).map(([k])=>k).sort());
   console.log('LIVE SHELF',genre,JSON.stringify(await all()));
  }
  assert.deepEqual(await all(),['yard/pocket-research-rally']);
  }finally{await p.close();}
 })(),
 ...variants.map(async t=>{
   const p=await newQa();try{
   const assets=new Set();p.on('response',r=>{if(r.status()===200 && r.url()===url+groups[t.group][0])assets.add(r.url());});
   await openDebug(p);await openShelf(p);
   const card=p.locator('[data-asr-library-entry="'+t.id+'"]');await card.waitFor();
   const info=await card.innerText(); assert(info.includes(t.title)&&info.includes(t.author),'original title and credited author');
   await card.click({timeout:12000});
   const host=p.locator(t.host), lcd=host.locator('.arduboy-display');
   await p.locator(t.ready).waitFor({timeout:14000});
   if(t.paths){const marker=lcd.locator(t.paths).first();await marker.waitFor();assert((await marker.getAttribute('d')).length>25,'real LCD glyph path');
     console.log('LIVE KANA GLYPH',t.id,await marker.getAttribute(t.group===10?'data-lg-lcd-ja':'data-ar-ja'));}
   else {const pc=await lcd.locator('canvas').evaluate(c=>[...new Set(c.getContext('2d').getImageData(0,0,c.width,c.height).data)].length);assert(pc>=3,'painted LCD');}
   await lcd.screenshot({path:'/tmp/pocket-kana-live-confirmed/'+t.id.split('/')[1]+'-title.png'});
   for(const [control,phase] of t.actions){
     await host.locator(control).click({timeout:6500,delay:120});await p.locator(phase).waitFor({timeout:14000});
   }
   if(t.group===10){
     await host.locator('[data-lg-button="32"]').click({delay:120});
     await p.locator('[data-lg-lamp="on"]').waitFor({timeout:6500});
     await lcd.locator('[data-lg-ray=solid]').waitFor({timeout:6500});
     console.log('LIVE BEAM DRAWN');
   }else if(t.group===11){
     const edits=await host.getAttribute('data-starcross-moves');
     await host.locator('[data-starcross-button="16"]').click({delay:120});
     await p.waitForFunction(previous=>Number(document.querySelector('[data-starcross-moves]')?.getAttribute('data-starcross-moves'))>Number(previous),edits,{timeout:6500});
     console.log('LIVE CROSS FILLED');
   }else{
     const button=host.locator('[data-ar-button="4"]');await button.hover();await p.mouse.down();
     const moved=await p.waitForFunction(()=>Number(document.querySelector('[data-ar-speed]')?.getAttribute('data-ar-speed'))>0,{},{timeout:5500}).then(()=>true,()=>false);
     await p.mouse.up();assert(moved,'actual acceleration');console.log('LIVE RALLY ACCELERATED');
   }
   await lcd.screenshot({path:'/tmp/pocket-kana-live-confirmed/'+t.id.split('/')[1]+'-playing.png'});
   assert.equal(assets.size,1,'exact game WASM must be actually loaded from release');
   const credits=await host.locator('a').evaluateAll(a=>a.map(x=>x.href));for(const link of groups[t.group][1].filter(n=>!n.endsWith('/BUILD.txt')))assert(credits.includes(url+link),'actual notice link '+link);
   await host.getByRole('button',{name:/^(戻る|もどる)$/}).click({timeout:7500});
   await card.waitFor({timeout:10000});assert.deepEqual(await seen(p),saved);
   console.log('LIVE ACTUAL ACTIVE AND RETURN',t.id,t.title,t.author,JSON.stringify(credits));
   }finally{await p.close();}
 }),
]);try{
 let fails=0;for(let i=0;i<results.length;i++){const r=results[i];console.log('LIVE CASE',i===0?'normal-and-shelves':variants[i-1].id,r.status,r.reason?.message??'');if(r.status==='rejected')fails++;}
 assert.equal(fails,0,'production checks');
}finally{await browser.close();}
