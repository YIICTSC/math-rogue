import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium,webkit} from 'playwright';
import {chooseRushProblems} from './fixtures/rush-title-navigation.mjs';
import {EXPECTED_RUSH_COUNT} from './fixtures/pocket-native-expectations.mjs';

const base='http://127.0.0.1:4524/', kind=process.env.QA_ENGINE??'chromium', output=process.env.QA_OUTPUT;
const server=spawn(process.execPath,['./node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4524','--strictPort'],{stdio:['ignore','inherit','inherit']});
const short=(e)=>e instanceof Error ? e.message : String(e);
const dimensions=[
 [320,568,'JAPANESE',46,24],[355,768,'JAPANESE',44,25],[375,667,'HIRAGANA',32,20],
 [390,844,'ENGLISH',47,30],[430,932,'JAPANESE',53,31],[844,390,'JAPANESE',0,18],[1280,800,'JAPANESE',0,0],
];
const load=ms=>new Promise(r=>setTimeout(r,ms));
const selectionKeys=['left','right'];
const sel={root:'.asr-root[data-asr-menu=home]',title:'.asr-rush-home',art:'.asr-rush-illustration',
 strips:'.asr-title-strip', caption:'.asr-rush-credit', menu:'.asr-rush-menu', top:'.asr-lobby > .asr-top'};
let browser;
const layoutFailures=[];

async function arrange(p,act,language){
 const en=language==='ENGLISH';
 const title=p.getByRole('button',{name:/^(?:ミニゲーム|みにげーむ|ミニげーむ|Mini.games)$/i});
 const announcement=p.locator('[role=dialog][aria-labelledby=web-play-limit-title]');
 await title.waitFor({timeout:90000});let worked=false;
 for(let j=0;j<12;j++){
  if(await announcement.isVisible()){
   const acknowledge=announcement.getByRole('button',{name:/わかった|Got it|OK|Close/i}).first();
   if(await acknowledge.isVisible())await act(acknowledge);
   else await act(announcement.getByRole('button').last());
   await announcement.waitFor({state:'hidden'});
  }
  try{await act(title,{timeout:1600});worked=true;break;}
  catch(e){if(e?.name!=='TimeoutError'||j===11)throw e;}
 }
 assert(worked,'real app menu clicked');
 const card=p.locator('.mini-launch-grid [data-mini-game-id=AFTER_SCHOOL_RUSH]');
 await card.waitFor();await act(card);
 if(en){
  const picker=p.locator('[data-gamepad-initial-scope^=mode-selection-]').first();await picker.waitFor();
  const math=picker.getByRole('button',{name:'Math',exact:true});if(await math.isVisible())await act(math);
  await act(picker.getByRole('button',{name:/Addition and Subtraction within 20/}).first());
  await act(picker.getByRole('button',{name:'Start with These Settings',exact:true}));
 }else await chooseRushProblems(p,act);
 await p.locator(sel.title).waitFor();
 await p.locator(sel.art+' img').evaluate(img=>img.decode());
 await p.evaluate(()=>document.fonts.ready.then(()=>true));
}
async function report(p){
 return p.evaluate(s=>{
  const box=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height,top:r.top,left:r.left,right:r.right,bottom:r.bottom};};
  const expr=(e)=>{const outer=e.getBoundingClientRect(),rects=[];
   const w=document.createTreeWalker(e,NodeFilter.SHOW_TEXT);
   for(let t=w.nextNode();t;t=w.nextNode()){
    if(!t.textContent?.trim())continue;
    const range=document.createRange();range.selectNodeContents(t);
    for(const r of range.getClientRects())if(r.width>0)rects.push({top:r.top,left:r.left,right:r.right,bottom:r.bottom});
   }
   return rects.length>0 && rects.every(r=>r.left>=outer.left-1&&r.right<=outer.right+1&&r.top>=outer.top-1&&r.bottom<=outer.bottom+1) &&
    e.scrollWidth<=e.clientWidth+1&&e.scrollHeight<=e.clientHeight+1;
  };
  const $=x=>document.querySelector(x);
  const root=$(s.root), wrappers=Array.from(document.querySelectorAll(s.strips)),art=$(s.art),score=$('.asr-best'),copy=$(s.caption);
  const menu=$(s.menu), buttons=Array.from(menu.querySelectorAll('button'));
  const copyBoxes=[copy,...buttons].map(e=>[e.textContent,expr(e)]);
  const g=getComputedStyle(root), tail=$('.asr-rush-scroll-end');
  const textBoxes=Array.from(art.querySelectorAll('h1 span')).map(e=>box(e));
  return {root:box(root),top:box($(s.top)),score:box(score),art:box(art),image:box(art.querySelector('img')),
   title:box($(s.title)),upper:box(wrappers[0]),lower:box(wrappers[1]),menu:box(menu),credit:box(copy),
   titleScroll:$(s.title).scrollHeight, titleClient:$(s.title).clientHeight,rootScroll:root.scrollHeight,rootClient:root.clientHeight,
   rootScrollWidth:root.scrollWidth, rootClientWidth:root.clientWidth, parentScroll:document.scrollingElement.scrollHeight,
   pads:[parseFloat(g.paddingTop),parseFloat(g.paddingRight),parseFloat(g.paddingBottom),parseFloat(g.paddingLeft)],
   endBox:box(tail),scrollPadding:parseFloat(g.scrollPaddingBottom)||0,
   buttons:buttons.map(e=>[e.textContent,box(e)]),copyBoxes,textBoxes,
   layout:getComputedStyle($(s.title)).display,
   scroller:getComputedStyle($(s.title)).overflowY,
   page:getComputedStyle(wrappers[0].querySelector('.asr-title-strip-page')).display,
   captionStyle:getComputedStyle(wrappers[0].querySelector('figcaption')).position,
   artSrc:art.querySelector('img').currentSrc, images:wrappers.map(w=>[...w.querySelectorAll('figure')].map(f=>f.dataset.rushTitleShot)),
  };
 },sel);
}
async function snapshots(p,read){
 return p.locator(sel.strips).evaluateAll(rows=>rows.map(row=>{
  const bounds=row.getBoundingClientRect(),frame=[];
  for(const f of row.querySelectorAll('figure')){
   const r=f.getBoundingClientRect(),i=f.querySelector('img'),ic=i.getBoundingClientRect(),c=f.querySelector('figcaption'),cr=c.getBoundingClientRect();
   const vw=Math.min(r.right,bounds.right)-Math.max(r.left,bounds.left);
   if(vw<=1)continue;
   const inside=r.left>=bounds.left-.8&&r.right<=bounds.right+.8;
   frame.push({id:f.dataset.rushTitleShot,name:c.textContent,inside,
    image:[ic.width,ic.height],caption:[cr.width,cr.height],below:cr.top>=ic.bottom-.8,
    labelContained:cr.left>=r.left-.8&&cr.right<=r.right+.8&&cr.bottom<=r.bottom+.8&&cr.top>=r.top-.8,
    captionStyle:[getComputedStyle(c).textOverflow,getComputedStyle(c).whiteSpace,getComputedStyle(c).webkitLineClamp],
    partial:c.scrollHeight>c.clientHeight+1,clip:[c.clientHeight,c.scrollHeight],line:parseFloat(getComputedStyle(c).lineHeight)});
  }
  return {direction:row.dataset.scrollDirection,frames:frame};
 }),read);
}
function pair(a,b,what){assert(a.bottom<=b.top+1,what+' overlap '+JSON.stringify([a,b]));}
function allEight(images){
 for(const {frames} of images){
  assert.equal(frames.length,4,'four whole cabinet tiles are displayed');
  for(const f of frames){
   assert(f.inside&&f.below&&f.labelContained&&f.caption[1]>10,label(f));
   assert(Math.abs(f.image[0]-2*f.image[1])<=2.1,'2:1 image aperture '+label(f));
   assert.deepEqual(f.captionStyle,['ellipsis','normal','2']);
   assert(f.caption[1]>=f.line*2+2 && f.caption[1]<=f.line*2+5,'whole two lines have room, with explicit line clamp for longer names '+label(f));
   if(f.partial)assert(f.clip[1]>=f.clip[0]+f.line-1,'only a full additional line can be ellipsized');
  }
 }
}
const label=f=>JSON.stringify(f);
async function deckMotion(p){
 const seen=[new Set(),new Set()];let condensed=0;
 for(const ms of [650,5300,9750,14800]){
  await p.locator('.asr-title-strip-track').evaluateAll((tracks,t)=>{
   for(const node of tracks){
    const [a]=node.getAnimations();
    if(!a)throw Error('missing normal-motion carousel animation');
    a.pause();a.currentTime=t;
   }
  },ms);
  const frames=(await snapshots(p,true));assert.deepEqual(frames.map(s=>s.direction),selectionKeys);allEight(frames);
  frames.forEach((entry,index)=>entry.frames.forEach(f=>{seen[index].add(f.id);condensed+=+f.partial;}));
 }
 assert.deepEqual(seen.map(s=>s.size),[16,16],'full-card paging retains all 32 unique random titles');
 // Full-page visibility and the two-line CSS clamp are checked independently;
 // the sampled random licensed names need not include one long enough to truncate.
 console.log('Portrait captions requiring a two-line ellipsis in this draw:',condensed);
 await p.emulateMedia({reducedMotion:'reduce'});
 const reduced=await p.locator('.asr-title-strip-track').evaluateAll(nodes=>nodes.map(n=>getComputedStyle(n).animationName));
 assert.deepEqual(reduced,['none','none'],'static portrait respects reduced motion');
 allEight(await snapshots(p));
}
async function okButton(p,loc){
 await loc.scrollIntoViewIfNeeded();
 const x=await loc.evaluate(e=>{const r=e.getBoundingClientRect(),a=getComputedStyle(document.querySelector('.asr-root'));
  const inside=e.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
  const bottom=Math.max(parseFloat(a.paddingBottom)||0,parseFloat(a.scrollPaddingBottom)||0);
  return {w:r.width,h:r.height,top:r.y,bottom:r.bottom,inside,usableBottom:innerHeight-bottom};
 });
 assert(x.h>=44&&x.w>=44&&x.inside&&x.top>=0&&x.bottom<=x.usableBottom+1,JSON.stringify(x));
}
try{
 if(output)await mkdir(output,{recursive:true});
 for(let j=0;j<160;j++){
  if((await fetch(base).catch(()=>null))?.ok)break;
  assert.equal(server.exitCode,null);
  if(j===159)throw Error('actual production preview unavailable');await load(250);
 }
 browser=kind==='webkit'?await webkit.launch():await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage','--mute-audio']});
 for(const [w,h,language,top,bottom] of dimensions){
  const portrait=w<h,touch=w<900;
  const context=await browser.newContext({viewport:{width:w,height:h},isMobile:touch,hasTouch:touch,locale:language==='ENGLISH'?'en-US':'ja-JP',serviceWorkers:'block',reducedMotion:'no-preference'});
  try{
   await context.route(/^https?:\/\//,r=>new URL(r.request().url()).origin===new URL(base).origin?r.continue():r.abort());
   await context.addInitScript(({language,top,bottom})=>{
    localStorage.setItem('pixel_spire_first_adventure_started_v1','true');
    localStorage.setItem('pixel_spire_student_profile_v1',JSON.stringify({grade:'小学5年生',name:'',schoolYear:2026}));
    localStorage.setItem('learning_rogue_online_ranking_initial_prompt_declined_v1','1');
    localStorage.setItem('pixel_spire_language_mode_v1',language);
    localStorage.setItem('learning-rogue:pocket-rush:best:v1','1234');
    const set=()=>{document.documentElement.style.setProperty('--asr-safe-top',top+'px');document.documentElement.style.setProperty('--asr-safe-bottom',bottom+'px');};
    if(document.documentElement)set();else document.addEventListener('DOMContentLoaded',set,{once:true});
   },{language,top,bottom});
   const p=await context.newPage(),errors=[];p.setDefaultTimeout(35000);p.on('pageerror',e=>errors.push(short(e)));
   const act=(l,opts)=>touch?l.tap(opts):l.click(opts);
   const shot=async(s)=>{if(output)await p.screenshot({path:join(output,kind+'-'+w+'x'+h+'-'+s+'.png')});};
   await p.goto(base,{waitUntil:'domcontentloaded',timeout:90000});
   await p.locator('#startup-status').waitFor({state:'hidden',timeout:90000});
   await arrange(p,act,language);
   const a=await report(p);
   console.log('ACTUAL RUSH TITLE',kind,w,h,language,JSON.stringify({layout:a.layout,top:a.top,score:a.score,pads:a.pads,upper:a.upper,art:a.art,menu:a.menu,credit:a.credit,lower:a.lower,scroll:[a.rootClient,a.rootScroll,a.titleClient,a.titleScroll]}));
   assert.match(a.artSrc,/arduboy-title-(portrait|landscape)\.webp$/);
   assert.equal(a.artSrc.endsWith(portrait?'portrait.webp':'landscape.webp'),true);
   assert.equal(a.images.flat().length,32);assert.equal(new Set(a.images.flat()).size,32);
   assert(a.pads[0]>=Math.max(8,top)-1);
   assert(portrait ? a.endBox.h>=Math.max(8,bottom)-1 && a.scrollPadding>=Math.max(8,bottom)-1 : a.pads[2]>=Math.max(8,bottom)-1 && a.endBox.h===0);
   assert(a.top.top>=top-.8&&a.score.top>=top-.8&&a.score.bottom<=a.top.bottom+1);
   assert(a.buttons.length===3&&a.buttons.every(([,r])=>r.h>=44&&r.w>=44));
   assert.match(await p.locator('.asr-best').innerText(),/1234/);
   if(portrait){
    assert.equal(a.layout,'flex');assert.equal(a.scroller,'visible');assert.equal(a.page,'grid');
    assert.equal(a.captionStyle,'static');assert(a.art.w>=124&&a.art.h>=220);
    assert(a.rootScrollWidth<=a.rootClientWidth+1,'no sideways overflow');
    assert(a.titleScroll<=a.titleClient+1,'no competing internal vertical scrollbar');
    assert(a.buttons[0][1].bottom<=h-bottom+1,'primary Start is visible before scrolling on all four phone classes');
    assert(a.copyBoxes.every(([,fits])=>fits),'all menu and complete credit text fit '+JSON.stringify(a.copyBoxes));
    pair(a.top,a.upper,'score bar/upper reel');pair(a.upper,a.art,'upper reel/illustration');
    pair(a.art,a.menu,'illustration/menu');pair(a.menu,a.credit,'buttons/full credit');pair(a.credit,a.lower,'credit/lower reel');
    assert(a.image.bottom<=a.art.bottom+1&&a.textBoxes.every(r=>r.left>=a.art.left&&r.right<=a.art.right&&r.top>=a.art.top&&r.bottom<=a.art.bottom),'wordmark stays within its art cutout');
    for(const b of await p.locator(sel.menu+' button').all())await okButton(p,b);
    await deckMotion(p);
    await p.locator(sel.root).evaluate(e=>e.scrollTop=0);await shot('title-top');
    const scroll=await p.locator(sel.root).evaluate(e=>{e.scrollTop=e.scrollHeight;return [e.scrollTop,e.scrollHeight,e.clientHeight];});
    assert(Math.abs(scroll[0]-(scroll[1]-scroll[2]))<=1,'manual scrolling reaches the title end');
    const end=await report(p),bottomBox=end.lower;
    await shot('credit-reel');
    assert(bottomBox.top>=0&&bottomBox.bottom<=h-bottom+1&&end.credit.top>=0&&end.credit.bottom<=h-bottom+1,
      'manual bottom scroll shows the complete credit and reel above the home indicator '+JSON.stringify({lower:bottomBox,credit:end.credit,tail:end.endBox,scroll,expected:h-bottom}));
    if(w===320){
     const credit=p.locator(sel.caption);
     await credit.evaluate(e=>e.style.fontSize='16px');
     const big=await report(p);
     pair(big.credit,big.lower,'larger credit still never overlaps next reel');assert(big.copyBoxes[0][1]);
     await credit.evaluate(e=>e.style.removeProperty('font-size'));
    }
   }else{
    assert.equal(a.layout,'grid');assert.equal(a.page,'contents');assert.equal(a.captionStyle,'absolute');
    assert.deepEqual(await p.locator('.asr-title-strip-track').evaluateAll(nodes=>nodes.map(n=>getComputedStyle(n).animationDirection)),['alternate','alternate-reverse']);
    assert(a.art.x+a.art.w<a.menu.x+1,'preserve landscape side-by-side art and menu');
    await shot('landscape');
   }
   const about=p.locator(sel.menu+' [aria-haspopup="dialog"]');await act(about);
   await p.locator('.asr-rush-about[open]').waitFor();
   await act(p.locator('.asr-rush-about form button'));
   await p.locator('.asr-rush-about[open]').waitFor({state:'hidden'});
   await p.waitForFunction(()=>document.activeElement===document.querySelector('.asr-rush-menu [aria-haspopup="dialog"]'));
   assert.deepEqual((await report(p)).images,a.images,'same random draw after dialog');
   await act(p.locator('[data-asr-open-start]'));
   for(const mode of ['rush','jikkuri'])await p.locator('[data-asr-mode-choice='+mode+']').waitFor();
   await act(p.locator('.asr-top [data-gamepad-back]'));await p.locator(sel.title).waitFor();
   await act(p.locator(sel.menu+' button').nth(1));
   await p.locator('.asr-pocket-shelf').waitFor();
   assert.equal(await p.locator('[data-asr-library-entry][data-asr-locked=true]').count(),EXPECTED_RUSH_COUNT);
   assert.equal(await p.locator('[data-asr-library-entry][data-asr-locked=true] img').count(),0);
   assert.deepEqual(errors,[],'no actual application exceptions');
   console.log('PASS',kind,w,h,language,'actual launcher, credits/reels, controls, mode setup and anonymous library');
  }catch(error){const info={kind,w,h,language,failure:short(error),stack:error?.stack};
   layoutFailures.push(info);console.error('PORTRAIT SCENARIO FAILURE',JSON.stringify(info));
  }finally{await context.close();}
 }
 assert.deepEqual(layoutFailures,[],'all actual viewport scenarios');
}finally{await browser?.close();server.kill();}
