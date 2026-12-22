import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdir} from 'node:fs/promises';
import {join} from 'node:path';
import {build} from 'esbuild';
import {chromium,webkit} from 'playwright';
import {EXPECTED_RUSH_COUNT,EXPECTED_RUSH_SHELVES} from './fixtures/pocket-native-expectations.mjs';
import {junctionDriver,trialMoves,junctionId} from './fixtures/constellation-junction-rush-driver.mjs';
import {chooseRushProblems,openRushLauncher,startRushMix} from './fixtures/rush-title-navigation.mjs';

const out=process.env.QA_OUTPUT;
const wave='learning-rogue:licensed-pocket-wave:v1';
const historical={
 'learning-rogue:after-school-rush:best:v1':'321',
 'learning-rogue:after-school-rush:story:v1':'[10,20,30]',
 'learning-rogue-mini-rush-story-encounters-v1':'["gym/retired-fixture"]',
 'learning-rogue:constellation-junction:v1':'{"open":2,"records":[4,0,0,0,0,0,0,0]}',
};
const configs=[
 [1280,800,false,{top:0,right:0,bottom:0,left:0}],
 [390,844,true,{top:44,right:0,bottom:24,left:0}],
 [320,568,true,{top:0,right:0,bottom:0,left:0}],
 [844,390,true,{top:0,right:0,bottom:18,left:47}],
 [568,320,true,{top:0,right:24,bottom:0,left:24}],
];
const archiveSelector='.asr-pocket-shelf';
const saveName='learning-rogue:constellation-junction:v1';
const gap=ms=>new Promise(r=>setTimeout(r,ms));
const hostPort=4525,app='http://127.0.0.1:'+hostPort+'/';
const dealer=await build({stdin:{contents:"export {pocketRound} from './src/mini-games/after-school-rush/pocket/genreCatalog';",resolveDir:process.cwd()},write:false,bundle:true,platform:'node',format:'esm'});
const {pocketRound}=await import('data:text/javascript;base64,'+Buffer.from(dealer.outputFiles[0].text).toString('base64'));
let seed=-1;
for(let n=0;n<262_144;n++)if(pocketRound(n,1).key===junctionId){seed=n;break;}
assert(seed>=0,'the existing licensed game is a genuine first Mix draw');

const server=spawn(process.execPath,['./node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port',String(hostPort),'--strictPort'],{stdio:['ignore','inherit','inherit']});
const active=[];
try{
 if(out)await mkdir(out,{recursive:true});
 for(let i=0;i<180;i++){if((await fetch(app).catch(()=>null))?.ok)break;assert.equal(server.exitCode,null);if(i===179)throw Error('Production preview did not start');await gap(250);}
 for(const [engine,launch] of [['chromium',()=>chromium.launch({args:['--no-sandbox','--mute-audio']})],['webkit',()=>webkit.launch()]]){
  const browser=await launch();active.push(browser);
  for(const [width,height,touch,safe] of configs){
   const caseId=[engine,width,height].join('-'),cx=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch,locale:'ja-JP',reducedMotion:'reduce',serviceWorkers:'block'});
   try{
    await cx.route(/^https?:\/\//,r=>new URL(r.request().url()).origin===new URL(app).origin?r.continue():r.abort());
    await cx.addInitScript(({historical,safe,wave})=>{
     localStorage.setItem('pixel_spire_first_adventure_started_v1','true');
     localStorage.setItem('pixel_spire_student_profile_v1',JSON.stringify({grade:'小学5年生',name:'',schoolYear:2026}));
     localStorage.setItem('learning_rogue_online_ranking_initial_prompt_declined_v1','1');
     localStorage.setItem('pixel_spire_language_mode_v1','JAPANESE');
     if(!sessionStorage.getItem('archive-proof-primed')){
      localStorage.removeItem(wave);
      for(const [key,value] of Object.entries(historical))localStorage.setItem(key,value);
      sessionStorage.setItem('archive-proof-primed','1');
     }
     const setInsets=()=>{for(const [edge,value] of Object.entries(safe))document.documentElement.style.setProperty('--asr-safe-'+edge,value+'px');};
     if(document.documentElement)setInsets();else document.addEventListener('DOMContentLoaded',setInsets,{once:true});
    },{historical,safe,wave});
    const p=await cx.newPage();p.setDefaultTimeout(30_000);const errors=[];p.on('pageerror',e=>errors.push(e.message));
    const act=l=>touch?l.tap():l.click();
    const shot=async name=>{if(out)await p.screenshot({path:join(out,caseId+'-'+name+'.png'),animations:'disabled'});};
    const old=()=>p.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)])),Object.keys(historical));
    const current=()=>p.evaluate(k=>JSON.parse(localStorage.getItem(k)||'{"entries":{}}').entries,wave);
    const title=p.locator('.asr-rush-home');
    const reach=async(fn,desc,max=260)=>{for(let i=0;i<max;i++){if(await fn())return;await p.clock.runFor(33);if(i%20===19)await gap(12);}throw Error(caseId+' never reached '+desc);};
    const enter=async()=>{
     await p.goto(app,{waitUntil:'domcontentloaded'});
     await openRushLauncher(p,act);
     await act(p.locator('button[data-mini-game-id=AFTER_SCHOOL_RUSH]'));
     await chooseRushProblems(p,act);
     await title.waitFor();
    };
    const archive=p.locator(archiveSelector),rows=archive.locator('[data-asr-library-entry]'),unknown=archive.locator('[data-asr-library-entry=""][data-asr-locked="true"]');
    const library=async()=>{await act(title.getByRole('button',{name:'図鑑',exact:true}));await archive.waitFor();};
    const toTitle=async()=>{await act(p.getByRole('button',{name:/タイトルへ/}).first());await title.waitFor();};
    const disguised=async count=>{
     assert.equal(await unknown.count(),count);
     const summary=await unknown.evaluateAll(cards=>cards.map(e=>({
      outer:e.outerHTML,name:e.querySelector('b')?.textContent?.trim(),thumb:e.querySelector('.asr-locked-thumb')?.textContent?.trim(),hint:e.querySelector('[data-pocket-status]')?.textContent?.trim(),
      leaked:!!e.querySelector('img,picture,svg,video,canvas,[data-rush-media],[aria-label],[title],[style],a,.asr-pocket-byline'),disabled:e.disabled})));
     assert.equal(new Set(summary.map(s=>s.outer)).size,count?1:0,'even the DOM of each unknown card is identical, with no game-specific key or asset');
     assert(summary.every(s=>s.name==='未発見のゲーム'&&s.thumb==='?'&&s.hint==='ラッシュで出会うか、じっくりでクリアして解放'&&!s.leaked&&s.disabled));
    };

    await enter();
    const reel=title.locator('[data-rush-title-shot]');
    assert.equal(await reel.count(),32,'random title screenshots are not redacted');
    assert.equal(new Set(await reel.evaluateAll(es=>es.map(e=>e.getAttribute('data-rush-title-shot')))).size,32);
    assert.deepEqual(await current(),{});
    await library();assert.equal(await rows.count(),EXPECTED_RUSH_COUNT);
    await disguised(EXPECTED_RUSH_COUNT);
    await act(archive.locator('[data-pocket-genre=puzzle]'));
    assert.equal(await rows.count(),EXPECTED_RUSH_SHELVES.puzzle.length);
    await disguised(EXPECTED_RUSH_SHELVES.puzzle.length);
    await act(archive.getByRole('button',{name:'すべて',exact:true}));
    assert.equal(await rows.count(),EXPECTED_RUSH_COUNT);
    const unknownLCD=unknown.first().locator('.asr-locked-thumb'),bounds=await unknownLCD.boundingBox();
    assert(bounds&&bounds.x>=safe.left-1&&bounds.x+bounds.width<=width-safe.right+1&&bounds.width>=58&&Math.abs(bounds.width-bounds.height*2)<1.5,'placeholder keeps the same safe 2:1 handheld frame');
    const lockedFirst=unknown.first();assert(await lockedFirst.isDisabled());
    assert.equal(await archive.locator('img,[data-rush-media],a').count(),0,'cold library mounts no game art or links');
    await shot('locked');
    assert.deepEqual(await current(),{});
    assert.deepEqual(await old(),historical,'browsing cannot change previous progress');

    await toTitle();
    const t=new Date('2026-12-02T00:00:00Z');
    await p.clock.install({time:t});await p.clock.pauseAt(new Date(t.getTime()+2000));
    const advance=ms=>p.clock.runFor(ms);
    await p.evaluate(n=>{window.__savedRushRandom=Math.random;Math.random=()=>n/2**32;},seed);
    await startRushMix(p,act);
    await p.evaluate(()=>{Math.random=window.__savedRushRandom;delete window.__savedRushRandom;});
    const native=p.locator('.asr-native-cabinet');
    assert.equal(await native.getAttribute('data-asr-entry'),junctionId,'ordinary Rush retains the actual first draw');
    const intro=native.locator('.asr-round-showcase [data-rush-media="'+junctionId+'"] img');
    assert.equal(await intro.count(),1,'Ready itself still shows its own genuine image');
    assert.match(await intro.getAttribute('src'),/lab--pocket-constellation-junction\.webp$/);
    await reach(()=>native.getAttribute('data-asr-phase').then(s=>s==='play'),'real round play');
    const g=junctionDriver(p,{advance});
    await g.reach(f=>f.scene==='field'&&f.phase===0);
    await g.shell.focus();
    if(!touch){
     const win=await g.solve();assert.equal(win.lights,3);
    }else{
     const press=async key=>{await g.shell.locator('[data-junction-control="'+key+'"]').tap();await advance(117);};
     for(const [x,y,dir,slot,flipped=0] of trialMoves){
      const before=await g.attrs();
      let aligned=false;
      for(let i=0;i<36;i++){
       const f=await g.attrs(),port=f.ports[f.port];
       if((port&8192)&&(port&15)===x&&((port>>4)&15)===y&&((port>>8)&3)===dir){aligned=true;break;}
       await press(2);
      }
      assert(aligned,'real touch reaches the intended open star port');
      for(let i=0;i<12&&await g.n('selected')!==slot;i++)await press(8);
      assert.equal(await g.n('selected'),slot);
      if(await g.n('flipped')!==flipped)await press(32);
      await press(16);
      assert.equal(await g.n('placed'),before.placed+1);
     }
     const win=await g.reach(f=>f.phase===1);assert.equal(win.lights,3);
    }
    await reach(async()=>!!(await current())[junctionId],'genuine successful short round persists discovery');
    assert.deepEqual(await current(),{[junctionId]:{best:0}});
    assert.deepEqual(await old(),historical,'real short-game discovery does not replace historical saves');

    // Reopen through the public launcher (not an injected archive view); mixed shelf
    // must now contain exactly the real cabinet and all untouched secret cards.
    await p.clock.resume();
    await enter();await library();await disguised(EXPECTED_RUSH_COUNT-1);
    assert.equal(await rows.count(),EXPECTED_RUSH_COUNT);
    const known=archive.locator('[data-asr-library-entry="'+junctionId+'"][data-asr-locked="false"]');
    assert.equal(await known.count(),1);assert(await known.isEnabled());
    assert.match(await known.innerText(),/Dominoes/);
    assert.match(await known.innerText(),/星座の分岐工房/);
    assert.match(await known.locator('.asr-pocket-byline').innerText(),/Press Play On Tape/);
    assert.match(await known.locator('[data-pocket-status]').innerText(),/全編を遊ぶ/);
    assert.equal(await rows.locator('img.asr-game-thumb').count(),1);
    const media=known.locator('img.asr-game-thumb'),file='lab--pocket-constellation-junction.webp';
    const packaged=await p.request.get(new URL('sprites/after-school-rush/gameplay-thumbs/'+file,app).href);
    assert(packaged.ok()&&(packaged.headers()['content-type']||'').startsWith('image/webp'),
      'production preview must actually deliver the approved WebP: '+packaged.status()+' '+packaged.headers()['content-type']);
    assert.equal(await media.getAttribute('loading'),'lazy');
    await media.scrollIntoViewIfNeeded();
    await media.evaluate(async(img)=>{
     if(!img.complete||img.naturalWidth===0)await new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(Error('revealed WebP never loaded: '+img.src)),6000);
      const done=(err)=>{clearTimeout(timer);err?reject(err):resolve();};
      img.addEventListener('load',()=>done(),{once:true});
      img.addEventListener('error',()=>done(Error('revealed WebP error: '+img.src)),{once:true});
      // Confirm the exact lazy accessibility contract separately; eagerly ask the
      // browser to finish decoding the now-visible evidence frame on the locked fixture clock.
      img.loading='eager';
      if(img.complete&&img.naturalWidth>0)done();
     });
    });
    const [imageWidth,imageHeight,imageFile]=await media.evaluate(img=>[img.naturalWidth,img.naturalHeight,img.currentSrc.split('/').at(-1)]);
    assert([224,256].includes(imageWidth)&&imageWidth===imageHeight*2);
    assert.equal(imageFile,'lab--pocket-constellation-junction.webp');
    await shot('revealed');
    if(out&&engine==='webkit'&&width===390){
     const {default:sharp}=await import('sharp');
     const tiles=await Promise.all(['locked','revealed'].map(name=>sharp(join(out,caseId+'-'+name+'.png')).resize(228,494).toBuffer()));
     const preview=await sharp({create:{width:456,height:494,channels:3,background:'#171523'}})
      .composite(tiles.map((input,i)=>({input,left:228*i,top:0}))).webp({quality:82}).toBuffer();
     console.log('RUSH_ARCHIVE_PROOF_WEBP='+preview.toString('base64'));
    }
    await act(known);
    const frame=p.locator('[data-asr-full-player]'),back=frame.locator('[data-asr-library-back]');
    await frame.waitFor();await frame.locator('.constellation-junction[data-junction-scene="title"]').waitFor();
    assert.equal(await frame.locator('[data-junction-scene="title"]').getAttribute('data-junction-open'),'2','full cabinet reads the unchanged existing course save');
    assert.equal(await p.evaluate(k=>localStorage.getItem(k),saveName),historical[saveName]);
    await act(back);await known.waitFor();
    await p.waitForFunction(id=>document.activeElement?.getAttribute('data-asr-library-entry')===id,junctionId);
    await disguised(EXPECTED_RUSH_COUNT-1);
    assert.deepEqual(errors,[]);
    console.log('PASS '+caseId+' anonymous '+EXPECTED_RUSH_COUNT+'-slot library, authentic Ready image, real ordinary win, reveal, restored course and Back focus');
   }finally{await cx.close();}
  }
 }
}finally{for(const b of active)await b.close();server.kill();}
