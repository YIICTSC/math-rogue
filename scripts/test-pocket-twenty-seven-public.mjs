
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';

const pages='https://yiictsc.github.io/math-rogue/';
const alias='https://learning-rogue.yishigeict.chatgpt.site/';
const output='/tmp/pocket-twenty-seven-live';
const game='[data-mini-game-id="AFTER_SCHOOL_RUSH"]';
const saved='learning-rogue:licensed-pocket-wave:v1';
const recent='learning_rogue_recent_mini_game_v1';
const rows=[["roof/hopper-spire-pilot","action","Hopper","OBONO"],["gym/pocket-breakout-v","action","Breakout-V","boochow"],["lab/pocket-hollow-seeker","explore","Hollow Seeker","OBONO"],["roof/pocket-flappy-ball","action","Flappy Ball","Chris Martinez / Scott Allen"],["lab/pocket-waterline","puzzle","Waternet","Willems Davy"],["yard/pocket-pawn-path","puzzle","Pawn Path","Fran J. Alvarez"],["yard/pocket-cloudgarden","care","Toyokumono","OBONO"],["roof/pocket-rooftop-rescue","action","Rooftop Rescue","Bert van’t Veer"],["yard/pocket-maze-rider","explore","Maze Rider","FreezingSnail"],["lab/pocket-joinery","puzzle","Chie Magari Ita","OBONO"],["lab/pocket-light-greenhouse","puzzle","Laser Maze","Frank van de Ven"],["roof/pocket-starcross","puzzle","PiCross","Press Play On Tape"],["yard/pocket-research-rally","race","ArduRacer","Tony Mamacos"],["lab/pocket-montana","puzzle","Montana","Frank van de Ven"],["yard/pocket-pocketchi","care","Pocketchi","Fran J. Alvarez"],["gym/pocket-ardu-skiing","sports","Ardu Skiing","Frank van de Ven"],["lab/pocket-logix","puzzle","Logix","Filmote"],["lab/pocket-knight-move","puzzle","Knight Move","OBONO"],["gym/pocket-reverse-mermaid-hockey","sports","Reverse Mermaid Hockey","TEAM a.r.g."],["lab/pocket-ring-puzzle","puzzle","Ring Puzzle","Skuratovich Sergey"],["lab/pocket-santa-packer","puzzle","Santa's Happy Little Packer","Erwin Ried"],["lab/pocket-floor-fall","puzzle","Floor Fall","Pharap"],["roof/pocket-stellar-impact","action","Stellar Impact","Athene Allen"],["yard/pocket-incher","explore","Incher","Dial (DLeinHellios)"],["lab/pocket-go-home-specimen-lab","puzzle","Go Home","Frank van de Ven"],["lab/pocket-tiles-mosaic","puzzle","Tiles","Frank van de Ven"],["lab/pocket-star-peg-solitaire","puzzle","Peg Solitaire","Frank van de Ven"]];
const groups=[{"core":"arcade/hopper-pilot/core.wasm","required":true,"notices":["arcade/hopper-pilot/COPYING.txt","arcade/hopper-pilot/SOURCE.txt","arcade/hopper-pilot/BUILD.txt"]},{"core":"arcade/hollow-pilot/core.wasm","required":true,"notices":["arcade/hollow-pilot/COPYING.txt","arcade/hollow-pilot/SOURCE.txt","arcade/hollow-pilot/BUILD.txt"]},{"core":"arcade/breakout-v/core.wasm","required":true,"notices":["licenses/boochow-breakout-v-MIT.txt","arcade/breakout-v/BUILD.txt"]},{"core":"arcade/flappy-ball/core.wasm","required":true,"notices":["licenses/martinez-allen-flappy-ball-BSD-3-Clause.txt","arcade/flappy-ball/BUILD.txt"]},{"core":"arcade/pawn-path/core.wasm","required":true,"notices":["licenses/fran-alvarez-pawn-path-BSD-3-Clause.txt","arcade/pawn-path/BUILD.txt"]},{"core":"arcade/waterline-pilot/core.wasm","required":true,"notices":["arcade/waterline-pilot/COPYING.txt","arcade/waterline-pilot/SOURCE.txt","arcade/waterline-pilot/BUILD.txt"]},{"core":"arcade/cloudgarden-pilot/core.wasm","required":true,"notices":["arcade/cloudgarden-pilot/COPYING.txt","arcade/cloudgarden-pilot/SOURCE.txt","arcade/cloudgarden-pilot/BUILD.txt"]},{"core":"arcade/rooftop-rescue/core.wasm","required":true,"notices":["licenses/bert-veer-rooftop-rescue-MIT.txt","arcade/rooftop-rescue/SOURCE.txt"]},{"core":"arcade/maze-rider/core.wasm","required":true,"notices":["licenses/freezingsnail-maze-rider-MIT.txt","arcade/maze-rider/BUILD.txt","arcade/maze-rider/SOURCE.txt"]},{"core":"arcade/joinery-pilot/core.wasm","required":true,"notices":["arcade/joinery-pilot/COPYING.txt","arcade/joinery-pilot/SOURCE.txt","arcade/joinery-pilot/BUILD.txt"]},{"core":"arcade/laser-maze/core.wasm","required":true,"notices":["licenses/frank-van-de-ven-laser-maze-MIT.txt","arcade/laser-maze/SOURCE.txt","arcade/laser-maze/BUILD.txt"]},{"core":"arcade/starcross-pilot/core.wasm","required":true,"notices":["arcade/starcross-pilot/COPYING.txt","arcade/starcross-pilot/SOURCE.txt","arcade/starcross-pilot/BUILD.txt"]},{"core":"arcade/ardu-racer/core.wasm","required":true,"notices":["licenses/tony-mamacos-ardu-racer-MIT.txt","arcade/ardu-racer/SOURCE.txt","arcade/ardu-racer/BUILD.txt"]},{"core":"arcade/montana/core.wasm","required":true,"notices":["licenses/frank-van-de-ven-montana-MIT.txt","arcade/montana/SOURCE.txt","arcade/montana/BUILD.txt"]},{"core":"arcade/pocketchi-pilot/core.wasm","required":true,"notices":["arcade/pocketchi-pilot/COPYING.txt","arcade/pocketchi-pilot/SOURCE.txt","arcade/pocketchi-pilot/BUILD.txt"]},{"core":"arcade/ardu-skiing/core.wasm","required":true,"notices":["licenses/frank-van-de-ven-ardu-skiing-MIT.txt","arcade/ardu-skiing/SOURCE.txt","arcade/ardu-skiing/BUILD.txt"]},{"core":"arcade/logix-pilot/core.wasm","required":true,"notices":["arcade/logix-pilot/COPYING.txt","arcade/logix-pilot/SOURCE.txt","arcade/logix-pilot/BUILD.txt"]},{"core":"arcade/knight-move-pilot/core.wasm","required":true,"notices":["arcade/knight-move-pilot/COPYING.txt","arcade/knight-move-pilot/SOURCE.txt","arcade/knight-move-pilot/BUILD.txt"]},{"core":"arcade/reverse-mermaid-hockey/core.wasm","required":true,"notices":["arcade/reverse-mermaid-hockey/COPYING.txt","arcade/reverse-mermaid-hockey/SOURCE.txt","arcade/reverse-mermaid-hockey/BUILD.txt"]},{"core":"arcade/ring-puzzle-pilot/core.wasm","required":true,"notices":["arcade/ring-puzzle-pilot/COPYING.txt","arcade/ring-puzzle-pilot/SOURCE.txt","arcade/ring-puzzle-pilot/BUILD.txt"]},{"core":"arcade/santas-happy-little-packer/core.wasm","required":true,"notices":["arcade/santas-happy-little-packer/COPYING.txt","arcade/santas-happy-little-packer/SOURCE.txt","arcade/santas-happy-little-packer/BUILD.txt"]},{"core":"arcade/floor-fall-pilot/core.wasm","required":true,"notices":["arcade/floor-fall-pilot/LICENSE.txt","arcade/floor-fall-pilot/SOURCE.txt","arcade/floor-fall-pilot/BUILD.txt"]},{"core":"arcade/incher/core.wasm","required":true,"notices":["arcade/incher/COPYING.txt","arcade/incher/SOURCE.txt","arcade/incher/BUILD.txt"]},{"core":"arcade/stellar-impact/core.wasm","required":true,"notices":["arcade/stellar-impact/COPYING.txt","arcade/stellar-impact/SOURCE.txt","arcade/stellar-impact/BUILD.txt"]},{"core":"arcade/star-peg-solitaire/core.wasm","required":true,"notices":["arcade/star-peg-solitaire/COPYING.txt","arcade/star-peg-solitaire/SOURCE.txt","arcade/star-peg-solitaire/BUILD.txt"]},{"core":"arcade/tiles-mosaic/core.wasm","required":true,"notices":["arcade/tiles-mosaic/COPYING.txt","arcade/tiles-mosaic/SOURCE.txt","arcade/tiles-mosaic/BUILD.txt"]},{"core":"arcade/go-home-specimen-lab/core.wasm","required":true,"notices":["arcade/go-home-specimen-lab/COPYING.txt","arcade/go-home-specimen-lab/SOURCE.txt","arcade/go-home-specimen-lab/BUILD.txt"]}];
const manifest={"arcade/hopper-pilot/core.wasm":"5a251e48f59e64018a3ac238acd970b6eb3c2df0","arcade/hopper-pilot/COPYING.txt":"3657729a686db9f9184055fb51b78417672e3849","arcade/hopper-pilot/SOURCE.txt":"58ebbd0d797ac21b4653298ee869fe6571110e37","arcade/hopper-pilot/BUILD.txt":"4df48b3a5c443e85d8781c7eb5f08dda24fca0d2","arcade/hollow-pilot/core.wasm":"48cfae1cbfb60401be75f333b4403dae7460fc20","arcade/hollow-pilot/COPYING.txt":"3657729a686db9f9184055fb51b78417672e3849","arcade/hollow-pilot/SOURCE.txt":"568e349b68242de7dd17d2831024f9a8dd80742c","arcade/hollow-pilot/BUILD.txt":"df18e62db9deef1a678f856baf53e7f043965b84","arcade/breakout-v/core.wasm":"452b31bf35f338796eb50be3e9bdfb8b0c1a0fd0","licenses/boochow-breakout-v-MIT.txt":"9ee3f675b13b913182c06459134b605d9d81bee2","arcade/breakout-v/BUILD.txt":"fe6857eb1adb9bc3fe71927bfa886ed6dc54f9f0","arcade/flappy-ball/core.wasm":"c210872773f9b3de0e4d2bc71d50ff83f02bd643","licenses/martinez-allen-flappy-ball-BSD-3-Clause.txt":"be1670d311cd7a1811c4c41a9e8998d928879690","arcade/flappy-ball/BUILD.txt":"f2b4dbe2380f36358442996327c12b2a8e806004","arcade/pawn-path/core.wasm":"7a3d53a69750d5b763b2faca4c67abfaf143bdb2","licenses/fran-alvarez-pawn-path-BSD-3-Clause.txt":"6a38b50ab4552acb5aaefeec9680edf63d074652","arcade/pawn-path/BUILD.txt":"eb5f8516b0ad9fd638ac24fb6f8d529813111611","arcade/waterline-pilot/core.wasm":"b02a4d19c3ac71227bd92164ee12697143476525","arcade/waterline-pilot/COPYING.txt":"da8ede189b5fe253e55a6262f8fc9ec92b611172","arcade/waterline-pilot/SOURCE.txt":"b4e9ea81e429e33a113981f2e2d566cdf15f3d3b","arcade/waterline-pilot/BUILD.txt":"eb71e8738f0dee4fbd89e9df2250c135c7ec68ff","arcade/cloudgarden-pilot/core.wasm":"b19a67254bfb0a546d7ebebaf17fd3f5fe2b8393","arcade/cloudgarden-pilot/COPYING.txt":"3657729a686db9f9184055fb51b78417672e3849","arcade/cloudgarden-pilot/SOURCE.txt":"a9b115014b133af51682ea6671d3042b06c61a01","arcade/cloudgarden-pilot/BUILD.txt":"d7abeeed6bd82602a1d7800264d8cb9da3f90d30","arcade/rooftop-rescue/core.wasm":"7165ce257089941e90b10fb110e537e6c73b45cc","licenses/bert-veer-rooftop-rescue-MIT.txt":"132a19e04fe8a96798aa9c06ea520f633be7d072","arcade/rooftop-rescue/SOURCE.txt":"19ed67eb3df6932f3ff7baf16803d12c491dab14","arcade/maze-rider/core.wasm":"8f955fc0f7a4d045551cfa5e163b2aa77c0e4c90","licenses/freezingsnail-maze-rider-MIT.txt":"7af9c95f2fcaec9a5470bf01774a29c5736dae66","arcade/maze-rider/BUILD.txt":"ecf2f8ef88a31d05c1444b90ab5cf4c1f118031d","arcade/maze-rider/SOURCE.txt":"9c33d32c86d11ff3bff09721997048f375996867","arcade/joinery-pilot/core.wasm":"29b115e506ea717f95e09bd54da8f76970abac25","arcade/joinery-pilot/COPYING.txt":"3657729a686db9f9184055fb51b78417672e3849","arcade/joinery-pilot/SOURCE.txt":"b340e2ae620ea416340db34f00fdfccbaca90f5d","arcade/joinery-pilot/BUILD.txt":"56ee480d74c94c013abd9c60fa5ddb0e8b6b29fe","arcade/laser-maze/core.wasm":"51d40033426718726e30f9febf6f6c80ce0e22ee","licenses/frank-van-de-ven-laser-maze-MIT.txt":"9887401fa858ccb8e9ca484ad8e4f27b79cba514","arcade/laser-maze/SOURCE.txt":"58be6a00d67c1c7174fa919a1f7ca95faefa6767","arcade/laser-maze/BUILD.txt":"34fc9ca7e7f6e71ff34de2f69894c357edde1a51","arcade/starcross-pilot/core.wasm":"0a1278923eeae4faa3fe3ec2b38d000365a11535","arcade/starcross-pilot/COPYING.txt":"71571dcf6371c49b06accff8f5e30c90a2d8c2c4","arcade/starcross-pilot/SOURCE.txt":"4ae0633a72ec89937b50cb61e6ac4b9d105bedb6","arcade/starcross-pilot/BUILD.txt":"b35d55f5eb72283873f4c47c9a6e360b71076362","arcade/ardu-racer/core.wasm":"c726ecce43382a9f9b379c01bb56488bdeb29f73","licenses/tony-mamacos-ardu-racer-MIT.txt":"1c18c132ce693514a17f3231e6c341beb52cee55","arcade/ardu-racer/SOURCE.txt":"940f6639114edc01f8e1728709c8f366c43f0ec3","arcade/ardu-racer/BUILD.txt":"15cef926ba74fbbfe62cdf3a7371e06d455df09e","arcade/montana/core.wasm":"d9a8d6ed9984d840f34210f4b172ef29eb9a7bae","licenses/frank-van-de-ven-montana-MIT.txt":"5fb80ca3f22bb69e8b17b06a1fd6813e170768bb","arcade/montana/SOURCE.txt":"e2527899d583a4aa94a32341edb0b8099b7bce18","arcade/montana/BUILD.txt":"1b02c2f75273b342e22be8302fd927726f547918","arcade/pocketchi-pilot/core.wasm":"9a4d9635070c01abb466abb81924c494a7ad8f2d","arcade/pocketchi-pilot/COPYING.txt":"5886fdb7d5303e18dd1da2fc6c64249dabf034b8","arcade/pocketchi-pilot/SOURCE.txt":"3233dc14999ba20831fe5a22641f892b75b1ff2c","arcade/pocketchi-pilot/BUILD.txt":"80b9da5b69dadadb5720cb719697b3e170ae31e7","arcade/ardu-skiing/core.wasm":"b5bcb9877211231742cc0c21cbafa0d674469f2b","licenses/frank-van-de-ven-ardu-skiing-MIT.txt":"5fb80ca3f22bb69e8b17b06a1fd6813e170768bb","arcade/ardu-skiing/SOURCE.txt":"94a43ea799231a96c385485272e36627523172e7","arcade/ardu-skiing/BUILD.txt":"c85387c6c54143dd359d49733dcd9851d14620f8","arcade/logix-pilot/core.wasm":"f2f8c7c6f0835b18f9d3ed77936d1d9c64c57ba7","arcade/logix-pilot/COPYING.txt":"e1977321f267b3b651e3f56a61c38ba3bb90f609","arcade/logix-pilot/SOURCE.txt":"e2101caf7234c499f3dc1f2924243855cea83715","arcade/logix-pilot/BUILD.txt":"462012b980a52952bd249778ad3be6e74639616a","arcade/knight-move-pilot/core.wasm":"52762cee90e044b45960894a584ce49d53d8727c","arcade/knight-move-pilot/COPYING.txt":"3657729a686db9f9184055fb51b78417672e3849","arcade/knight-move-pilot/SOURCE.txt":"896c6fbeb593cf01aa8212db0c23d687fd15e242","arcade/knight-move-pilot/BUILD.txt":"ec8c070cab8029a7ee91682058eb4e3622837670","arcade/reverse-mermaid-hockey/core.wasm":"6e9591218891cdf5f51c55c3f6e3389d74d6dfed","arcade/reverse-mermaid-hockey/COPYING.txt":"552626b3f708381770aa99ec85a47f118791cdbc","arcade/reverse-mermaid-hockey/SOURCE.txt":"a6b39429b436ea472da48f25b485568bba5b408c","arcade/reverse-mermaid-hockey/BUILD.txt":"2418f68419f3867dce85af9351981446dd10f34c","arcade/ring-puzzle-pilot/core.wasm":"9f9f829e0b892d95cc30e4d1a978e6a9e5ad3444","arcade/ring-puzzle-pilot/COPYING.txt":"6d7836a7bae1eb5e33311ec98cca9eceba3b3d61","arcade/ring-puzzle-pilot/SOURCE.txt":"e3808cf64fb43dadcc44dc3ab2c7889c7232c3da","arcade/ring-puzzle-pilot/BUILD.txt":"2aef7221795b0fd4b84c7c8b600639952c4ba5bb","arcade/santas-happy-little-packer/core.wasm":"a99d9b01370903e5376707a39f4cbbe17224bd69","arcade/santas-happy-little-packer/COPYING.txt":"a4948a71c62205e0c71c04df90a956c19b4cbe72","arcade/santas-happy-little-packer/SOURCE.txt":"a12593f546b50dd3adfa170e21e08ee1aea3791c","arcade/santas-happy-little-packer/BUILD.txt":"d2d32fa7b82fe46d7ba64ccd66edc54e9e6d2701","arcade/floor-fall-pilot/core.wasm":"eb0117f84158a70a18b3254d1b33de2dbfa2db34","arcade/floor-fall-pilot/LICENSE.txt":"261eeb9e9f8b2b4b0d119366dda99c6fd7d35c64","arcade/floor-fall-pilot/SOURCE.txt":"1cb3b0ee6cd728936733a087cc3bb222eb70f077","arcade/floor-fall-pilot/BUILD.txt":"d10c302f6f0f4b9a2b1b774570e87df1eda29a35","arcade/incher/core.wasm":"cc12babfc7f406f8ddd38d2ae789dbc23e38e555","arcade/incher/COPYING.txt":"a99d5828623483af71291f8169c71b3e5f4f0ec5","arcade/incher/SOURCE.txt":"f0e6bb7867cb37aabe6c7f97d6f5ab0bd8612a0b","arcade/incher/BUILD.txt":"81465a53c5fc91ac8c6bf32d7c87bbd446ec28a6","arcade/stellar-impact/core.wasm":"85c17d4d27f8d68c9bb8dea9c261f89f1ca6bbca","arcade/stellar-impact/COPYING.txt":"cd5d45d14572a6d97ff74b580384ddb860a91f2b","arcade/stellar-impact/SOURCE.txt":"2682b58fe099c2115948f06d3bf55e04992f21bf","arcade/stellar-impact/BUILD.txt":"7dd79a2dcfad9585c37e6641db82456cbc3a2dc9","arcade/go-home-specimen-lab/core.wasm":"29da63952e741b896c10ca90f6b60a799e0713f7","arcade/go-home-specimen-lab/COPYING.txt":"5fb80ca3f22bb69e8b17b06a1fd6813e170768bb","arcade/go-home-specimen-lab/SOURCE.txt":"2dea4b1d3708b050206257027a1c89edcc9c52e3","arcade/go-home-specimen-lab/BUILD.txt":"c9e9d60f89af9b9be012f313f3e180a5c44f62dd","arcade/star-peg-solitaire/COPYING.txt":"d411c1e28af4f33193a82d4ae3a325a55540c405","arcade/star-peg-solitaire/core.wasm":"5fd49fd553b1f3086743bc3f58f4f02e739d4b2d","arcade/tiles-mosaic/core.wasm":"7ffab7013bb015b5c26f2d7a84f17627f015f564","arcade/tiles-mosaic/SOURCE.txt":"021432d9e44de3681d98abdd36d8b223720b37d5","arcade/tiles-mosaic/BUILD.txt":"216b845f9d7241bed8af493529f69caf283eabd9","arcade/star-peg-solitaire/BUILD.txt":"ed80dc07423d983412d585d43973b54cd1d816ca","arcade/tiles-mosaic/COPYING.txt":"5fb80ca3f22bb69e8b17b06a1fd6813e170768bb","arcade/star-peg-solitaire/SOURCE.txt":"4b6d4ea129e15b629167861a2c3a8682a3a0734b"};
const modes=[
 {id:rows[25][0],kind:'tiles-mosaic',shell:'.tiles-mosaic-pilot',attr:'data-mosaic-',control:'data-mosaic-button',core:'arcade/tiles-mosaic/core.wasm',upstream:'https://github.com/FrankVanDeVen/Tiles/blob/7dfa3c47285159f1010542da45de5fa33306d525/Tiles.ino',
   keys:{1:'ArrowLeft',2:'ArrowRight',3:'ArrowUp',4:'ArrowDown',5:'z',6:'x'}},
 {id:rows[26][0],kind:'star-peg-solitaire',shell:'.star-peg-solitaire',attr:'data-peg-',control:'data-peg-control',core:'arcade/star-peg-solitaire/core.wasm',upstream:'https://github.com/FrankVanDeVen/PegSolitaire/blob/ad2b2578a11bb7dccf21a2dd35109625fcc3fb6f/PegSolitaire.ino',
   keys:{1:'ArrowLeft',2:'ArrowRight',4:'ArrowUp',8:'ArrowDown',16:'z',32:'x'}},
];
const R=2,D=4,A=5;
const design=[[[0,3,3]],[[0,4,2]],[[1,4,4]],[[2,1,4]],[[1,2,2]],[[0,2,2]],[[0,1,6],[1,6,6]],[[0,1,4],[1,3,3]]];
function tileRoute(c,room=0,trial=false){
 const tape=[];
 c.ti_begin(room,trial?1:0,trial?28:41+room*17);
 const input=m=>{tape.push(m);return c.ti_input(m);};
 for(const [selected,x,y] of trial?[[1,2,2]]:design[room]){
  for(let i=0;i<3&&c.ti_get(3)!==selected;i++)input(R);
  assert.equal(c.ti_get(3),selected);
  input(A);for(let i=0;i<x;i++)input(R);for(let j=0;j<y;j++)input(D);input(A);
 }
 assert.equal(c.ti_get(0),2,r(room,trial));
 return {tape,score:c.ti_get(7),lines:c.ti_get(8),mask:c.ti_get(14)};
}
function r(room,trial){return trial?'trial cross':'course '+(room+1);}
const mosaicSnapshots=c=>[...Array.from({length:22},(_,i)=>c.ti_get(i)),...Array.from({length:64},(_,i)=>c.ti_cell(i%8,Math.floor(i/8)))];

const fixture=JSON.stringify({v:1,entries:Object.fromEntries(modes.map((a,i)=>[a.id,{best:i+1}]))});
const normalPath='?play=after-school-rush&miniGame=AFTER_SCHOOL_RUSH&debug=1';
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const start=Date.now();
const headers={'cache-control':'no-cache'};
const shaBlob=b=>createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
async function fetchPath(base,path){
 const u=new URL(path,base);
 for(let attempt=0;attempt<4;attempt++){
  try{
   const r=await fetch(u,{headers,signal:AbortSignal.timeout(25000)});
   if((r.status<500&&r.status!==429)||attempt===3){
    const bytes=Buffer.from(await r.arrayBuffer());
    return {path,url:r.url,status:r.status,type:r.headers.get('content-type')||'',sha:shaBlob(bytes),length:bytes.length};
   }
   await r.body?.cancel();
   console.log('LIVE ASSET EDGE RETRY',r.status,path,attempt);
  }catch(error){if(attempt===3)throw error;}
  await delay(650*(attempt+1));
 }
}
async function assetGate(base,tag){
 // Allow the public cache to catch up independent of the deployment status.
 let ready=false;
 for(let i=0;i<14;i++){
  const q=await fetchPath(base,modes[0].core).catch(e=>({problem:e.message}));
  if(q.status===200&&q.sha===manifest[modes[0].core]){ready=true;break;}
  console.log('LIVE AWAIT EDGE',i,JSON.stringify(q));
  await delay(12000);
 }
 assert(ready,'new exact WASM did not reach the public Pages edge');
 let size=0;
 const items=Object.keys(manifest);
 for(let i=0;i<items.length;i+=8){
  await Promise.all(items.slice(i,i+8).map(async path=>{
   const info=await fetchPath(base,path);
   assert.equal(info.status,200,path+' HTTP');
   assert.equal(info.sha,manifest[path],path+' bytes must equal exact committed Git blob');
   assert(info.type.includes(path.endsWith('.wasm')?'application/wasm':'text/plain'),path+' MIME '+info.type);
   size+=info.length;
  }));
 }
 console.log('LIVE EXACT',tag,items.filter(x=>x.endsWith('.wasm')).length,'WASM',items.filter(x=>x.endsWith('.txt')).length,'notices',size,'bytes');
}
async function newPage(browser,size={width:1152,height:800},touch=false){
 const ctx=await browser.newContext({viewport:size,locale:'ja-JP',hasTouch:touch,isMobile:touch,serviceWorkers:'block'});
 await ctx.route(/^https?:\/\//,route=>{
  const dest=new URL(route.request().url());
  return [new URL(pages).origin,new URL(alias).origin].includes(dest.origin)?route.continue():route.abort();
 });
 await ctx.addInitScript(({fixture,saved,recent})=>{
  if(window!==top||sessionStorage.getItem('pocket-release-qa'))return;
  sessionStorage.setItem('pocket-release-qa','1');
  localStorage.setItem(saved,fixture);
  localStorage.setItem(recent,'AFTER_SCHOOL_RUSH');
  localStorage.setItem('pixel_spire_language_mode_v1','HIRAGANA');
  localStorage.setItem('pixel_spire_first_adventure_started_v1','true');
 },{fixture,saved,recent});
 const p=await ctx.newPage();
 p.setDefaultTimeout(28000);
 return {p,ctx,touch,interact:(button,hold=0)=>touch?button.tap():button.click({delay:hold})};
}
function target(base,key){const u=new URL(base);if(key)u.search=key;u.searchParams.set('releaseQa',String(start));return u.href;}
async function enterList(qa,base,query){
 const {p,interact}=qa;
 const response=await p.goto(target(base,query),{waitUntil:'domcontentloaded',timeout:95000});
 assert(response?.ok(),p.url()+' returned '+response?.status());
 const isDebug=query.includes('adminDebug');
 const possible=['あとで','後で','あとで決める','あとで きめる','ランキングに参加しない','ランキングに さんかしない'];
 for(let i=0;i<85;i++){
  const notice=p.locator('[role=dialog][aria-labelledby=web-play-limit-title]');
  if(await notice.isVisible()){await interact(notice.getByRole('button').first()).catch(()=>{});continue;}
  const grade=p.locator('[data-gamepad-initial-scope="student-grade"] [data-gamepad-zone="student-grade-options"][data-gamepad-order="0"]').first();
  if(await grade.isVisible()){await interact(grade).catch(()=>{});continue;}
  const later=p.getByRole('button',{name:new RegExp('^(?:'+possible.join('|')+')$')}).first();
  if(await later.isVisible()){await interact(later).catch(()=>{});continue;}
  const mini=p.getByRole('button',{name:/^(ミニゲーム|みにげーむ)$/}).first();
  if(await mini.isVisible()){
   if(!isDebug){assert.equal(await p.locator('[data-recent-mini-game-id=AFTER_SCHOOL_RUSH]').count(),0);assert.equal(await p.locator('.asr-root').count(),0);}
   const success=await (qa.touch?mini.tap({timeout:1500}):mini.click({timeout:1500})).then(()=>true,()=>false);
   if(success){await p.locator('.mini-launch-grid').waitFor();return;}
  }
  await delay(350);
 }
 throw Error('Could not open titles: '+(await p.locator('body').innerText()).slice(0,1400));
}
const library=p=>p.getByRole('button',{name:/^(お題図鑑|おだいずかん)$/});
async function openShelf(qa,base){
 const {p,interact}=qa;
 await enterList(qa,base,'adminDebug=1');
 assert.equal(await p.locator(game).count(),1);
 await interact(p.locator(game));
 const picker=p.locator('[data-gamepad-initial-scope^=mode-selection-]').first();await picker.waitFor();
 const math=picker.getByRole('button',{name:/^(計算|けいさん)$/}).first();
 if(await math.isVisible())await interact(math);
 await interact(picker.getByRole('button',{name:/1(?:けた|ケタ).*(?:たしざん|たし算)/}).first());
 await interact(picker.getByRole('button',{name:/この(?:条件|じょうけん)で\s*(?:開始|かいし|はじめる)/}).first());
 await interact(library(p));
 await p.locator('[data-asr-library-entry]').first().waitFor();
}
async function checkPublic(browser,base,tag){
 const q=await newPage(browser);
 const {p,ctx}=q;
 try{
  await enterList(q,base,normalPath);
  assert.equal(await p.locator(game).count(),0);
  assert.equal(await p.evaluate(k=>localStorage.getItem(k),saved),fixture);
  console.log('LIVE NONDEBUG HIDDEN',p.url());
  await openShelf(q,base);
  const all=p.locator('[data-asr-library-entry]');
  const keys=()=>all.evaluateAll(els=>els.map(e=>e.getAttribute('data-asr-library-entry')).sort());
  assert.deepEqual(await keys(),rows.map(([id])=>id).sort());
  assert.equal(await p.locator('.asr-chapter-tabs,.asr-action-stage,.asr-original,.asr-chapter-menu').count(),0);
  for(const genre of ['action','puzzle','explore','care','race','sports']){
   await p.locator('[data-pocket-genre="'+genre+'"]').click();
   const listed=await keys();assert.deepEqual(listed,rows.filter(row=>row[1]===genre).map(row=>row[0]).sort());
   console.log('LIVE GENRE',tag,genre,listed.length);
  }
  await p.screenshot({path:output+'/'+tag+'-six-shelves.png'});
  const assets=await p.evaluate(()=>Array.from(document.querySelectorAll('script[type=module][src]'),x=>x.src));
  console.log('LIVE MAIN MODULE',tag,JSON.stringify(assets));
 }finally{await ctx.close();}
}
async function playGame(browser,base,tag,g,i){
 const touch=tag==='alias'?i===0:i===1;
 const qa=await newPage(browser,touch?{width:568,height:320}:{width:1152,height:800},touch);
 const {p,ctx,interact}=qa;
 try{
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await openShelf(qa,base);
  const card=p.locator('[data-asr-library-entry="'+g.id+'"]');
  const row=rows.find(r=>r[0]===g.id);
  const label=await card.innerText();assert(label.includes(row[2])&&label.includes(row[3]),'title/author: '+label);
  const response=p.waitForResponse(r=>new URL(r.url()).pathname===new URL(g.core,base).pathname&&r.status()===200);
  await interact(card);

  const wasm=await response,bytes=await wasm.body();assert.equal(shaBlob(bytes),manifest[g.core]);
  const host=p.locator(g.shell),lcd=host.locator('.arduboy-display');
  const attr=k=>host.getAttribute(g.attr+k);
  const state=(key,value)=>p.locator(g.shell+'['+g.attr+key+'="'+value+'"]');
  const wait=async(k,v)=>{
   try{await state(k,v).waitFor();}
   catch(error){throw Error(g.kind+' expected '+k+'='+v+' got '+await attr(k)+' '+JSON.stringify(await host.evaluate(el=>Object.fromEntries(Array.from(el.attributes).filter(a=>a.name.startsWith('data-')).map(a=>[a.name,a.value])))),{cause:error});}
  };
  const control=n=>host.locator('['+g.control+'="'+n+'"]');
  const shot=name=>lcd.screenshot({path:output+'/'+tag+'-'+g.kind+'-'+name+'.png'});
  const go=async n=>{
   if(touch){
    const b=await control(n).boundingBox();
    assert(b&&b.width>=44&&b.height>=44&&b.x>=0&&b.y>=0&&b.x+b.width<=568&&b.y+b.height<=320,'visible touch button '+n);
    assert(await control(n).evaluate(el=>{const z=el.getBoundingClientRect();return el.contains(document.elementFromPoint(z.x+z.width/2,z.y+z.height/2));}));
    await control(n).tap();
   }else{
    await host.focus();
    await p.keyboard.press(g.keys[n],{delay:78});
   }
   await delay(70);
  };

  const expected=JSON.parse(fixture);
  if(g.kind==='tiles-mosaic'){
   // Plan against an independent copy of the shipped WASM. Public UI state is
   // reached only through cabinet inputs, including the first two full courses.
   const {instance:{exports:oracle}}=await WebAssembly.instantiate(bytes);
   await wait('scene','cover');await shot('title');
   await go(5);await wait('scene','select');await shot('full-course-menu');
   await go(5);await wait('scene','board');await wait('stage',0);
   const originalCells=await attr('cells'),originalTray=await attr('tray');
   await go(5);await wait('phase',1);await go(5);await wait('invalid',1);
   assert.equal(await attr('cells'),originalCells,'rejected overlap did not alter the actual board');
   assert.equal(await attr('tray'),originalTray,'rejected overlap did not consume the piece');
   await shot('overlap-rejected');
   let best=expected.entries[g.id].best;
   for(let room=0;room<3;room++){
    if(room>0){await go(5);await wait('stage',room);await wait('phase',0);}
    const route=tileRoute(oracle,room,false);
    for(const m of route.tape)await go(m);
    await wait('phase',2);await wait('score',route.score);await wait('lines',route.lines);
    await wait('mask',route.mask);
    best=Math.max(best,route.score);
   }
   const mask=Number(await attr('mask'));
   assert((mask&255)!==0&&(mask&0xff00)!==0,'full third course clears both a row and a column in one placement');
   await wait('lines',2);await shot('full-cross-clear');
   expected.entries[g.id].best=best;
   console.log('LIVE TILES OVERLAP REJECTED; FULL COURSE CLEARED ROW AND COLUMN TOGETHER',tag,JSON.stringify({mask,best,stage:2}));
  }else{
   await wait('phase',0);await shot('full-title');
   await go(16);await wait('phase',1);await shot('rules-screen');
   await go(32);await wait('phase',2);await wait('stage',0);await wait('cursor',24);
   const start=await attr('board'),pegCount=Number(await attr('pegs'));
   await go(2);await wait('cursor',25);await go(2);await wait('cursor',26);
   await go(16);await wait('selected',26);
   await go(1);await wait('cursor',25);await go(1);await wait('cursor',24);
   await go(16);await wait('moves',1);await wait('pegs',pegCount-1);
   const after=await attr('board');assert.notEqual(after,start,'legal full-board jump altered peg positions');
   const cells=after.split(',').map(Number);
   assert.deepEqual([cells[24],cells[25],cells[26]],[1,0,0],'landing gained a peg; jumped and source holes are empty');
   await shot('actual-jump');
   await go(32);await wait('moves',0);await wait('pegs',pegCount);await wait('cursor',26);
   assert.equal(await attr('board'),start,'one genuine undo restored all prior cells');
   await shot('undo-restored-board');
   console.log('LIVE PEG SOLITAIRE JUMP REDUCED PEGS; UNDO RESTORED BOARD AND CURSOR',tag,JSON.stringify({before:pegCount,after:pegCount-1}));
  }
  assert.equal(await p.locator('[data-licensed-embedded],[data-peg-embedded],[data-mosaic-trial]').count(),0,'full edition only');
  assert(await lcd.locator('canvas').evaluate(c=>c.width===128&&c.height===64));
  const title=await host.getAttribute('aria-label');
  const hrefs=await host.locator('footer a[href]').evaluateAll(els=>els.map(a=>a.href));
  for(const path of groups.find(m=>m.core===g.core).notices){
   assert([new URL(path,base).href,new URL(path,pages).href].some(x=>hrefs.includes(x)),'credits '+path);
  }
  assert(hrefs.includes(g.upstream),'exact pinned credit link');
  await interact(host.getByRole('button',{name:/^(戻る|もどる)$/}));
  await card.waitFor();
  assert.deepEqual(await p.evaluate(k=>JSON.parse(localStorage.getItem(k)||'{}'),saved),expected,'discoveries preserved and only genuine full clear score changed');
  assert.deepEqual(errors,[]);
  console.log('LIVE FULL GAME OPEN, INPUT, NOTICE, RETURN',tag,g.kind,JSON.stringify({title,touch}));
 }finally{await ctx.close();}
}

await mkdir(output,{recursive:true});
const browser=await chromium.launch();
try{
 const failures=[];
 for(const [base,tag] of [[pages,'pages'],[alias,'alias']]){
  try{await assetGate(base,tag);}
  catch(error){failures.push(tag+'/assets: '+error);console.log('LIVE HOST ASSET FAILURE',tag,String(error));}
  try{await checkPublic(browser,base,tag);}
  catch(error){failures.push(tag+'/entrance: '+error);console.log('LIVE HOST UI FAILURE',tag,String(error));continue;}
  for(let i=0;i<modes.length;i++){
   try{await playGame(browser,base,tag,modes[i],i);}
   catch(error){failures.push(tag+'/'+modes[i].kind+': '+error);console.log('LIVE GAME FAILURE',tag,modes[i].kind,String(error));}
  }
 }
 assert.deepEqual(failures,[],'both actual hosts and both new full editions');
}finally{await browser.close();}
