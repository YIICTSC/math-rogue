import {goMusicFixture,waitForMusicStudio,reloadMusicFixture} from './fixtures/music-creator-readiness.mjs';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {createServer} from 'vite';

const directory=process.env.MUSIC_OCTAVE_SHOTS||await mkdtemp(join(tmpdir(),'music-octave-ui-'));
await mkdir(directory,{recursive:true});
const vite=await createServer({configFile:false,appType:'custom',logLevel:'error',cacheDir:join(directory,'vite'),
 optimizeDeps:{noDiscovery:true,include:['react','react-dom','react-dom/client','react/jsx-runtime','react/jsx-dev-runtime','lucide-react']},
 server:{host:'127.0.0.1',port:0,hmr:false,watch:null},
 plugins:[{name:'music-octave-ui',configureServer(s){
  s.middlewares.use('/music-octave-test',async(_req,res)=>{
   res.setHeader('Content-Type','text/html');
   res.end(await s.transformIndexHtml('/music-octave-test','<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div><script type="module" src="/scripts/fixtures/music-creator.tsx"></script>'));
  });
 }}]});
let browser;
try{
 await vite.listen();
 browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--autoplay-policy=no-user-gesture-required','--disable-dev-shm-usage']});
 const context=await browser.newContext({viewport:{width:1200,height:820},hasTouch:true,locale:'ja-JP'});
 const page=await context.newPage(),errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 await context.addInitScript(()=>{
  window.musicFrequencies=[];window.musicAttacks=[];
  const original=AudioContext.prototype.createOscillator;
  AudioContext.prototype.createOscillator=function(){
   const osc=original.call(this),start=osc.start.bind(osc);
   osc.start=(at)=>{window.musicFrequencies.push(osc.frequency.value);window.musicAttacks.push({at,hz:osc.frequency.value});start(at);};
   return osc;
  };
 });
 const url='http://127.0.0.1:'+vite.httpServer.address().port+'/music-octave-test';
 const studio=page.locator('.music-studio'),grid=studio.locator('.ms-grid');
 const rail=studio.getByRole('slider',{name:'音階表示のオクターブ',exact:true});
 const label=p=>grid.locator('[data-note-label][data-note-pitch="'+p+'"]');
 const tab=name=>studio.locator('.ms-nav').getByRole('button',{name,exact:true});
 const button=name=>studio.getByRole('button',{name,exact:true});
 const key=(step,octave=0,bar=1)=>button('ド '+bar+':'+step+(octave?' · オクターブ '+(octave>0?'+':'')+octave:''));
 const layer=n=>page.waitForFunction(value=>document.querySelector('.ms-grid')?.getAttribute('data-editor-octave')===String(value),n);
 const at=(octave)=>studio.getByLabel('置く音の高さ',{exact:true}).selectOption(String(octave));
 const cdp=await context.newCDPSession(page);
 const screenshot=async name=>{const result=await cdp.send('Page.captureScreenshot',{format:'png',fromSurface:true});await writeFile(join(directory,name+'.png'),Buffer.from(result.data,'base64'));};
 const state=()=>page.evaluate(async()=>{const lib=await import('/src/music-creator/library.ts');return lib.loadDraft();});
 await goMusicFixture(page,url);
 await page.locator('[data-mini-game-id=MUSIC_CREATOR]').waitFor();
 await page.evaluate(async()=>{
  const {makeProject}=await import('/src/music-creator/project.ts'),lib=await import('/src/music-creator/library.ts');
  const legacy=makeProject('音階テスト','鍵盤');
  legacy.tracks[0].notes.push({step:0,pitch:0,length:1}); // pre-octave saved note
  await lib.saveDraft(legacy);
 });
 const enter=async()=>{await page.locator('[data-mini-game-id=MUSIC_CREATOR]').click();await waitForMusicStudio(page);await tab('エディター').click();};
 await enter();
 await layer(0);
 assert.equal(await key(1).getAttribute('aria-pressed'),'true');
 const pitches=await grid.locator('[data-note-label]').evaluateAll(es=>es.map(e=>+e.dataset.notePitch));
 assert.deepEqual(pitches,[7,6,12,5,11,4,10,3,2,9,1,8,0],'staff direction is highest pitch at the top');
 const move=(from,to)=>page.mouse.move(to.x,to.y,{steps:5});
 const r=await label(4).boundingBox(),point={x:r.x+r.width/2,y:r.y+r.height/2};
 await page.mouse.move(point.x,point.y);await page.mouse.down();await move(point,{x:point.x,y:point.y-83});await page.mouse.up();
 await layer(3);
 assert.equal(await key(1,3).getAttribute('aria-pressed'),'false','legacy C does not occupy the +3 octave C');
 await key(1,3).click();
 await page.waitForFunction(()=>window.musicFrequencies.some(f=>Math.abs(f-2093.004)<1));
 await rail.press('ArrowDown');await layer(2);
 await rail.press('ArrowUp');await layer(3);
 await rail.press('End');await layer(5);
 assert.equal(await button('オクターブを上げる').isEnabled(),false);
 assert.equal(await grid.locator('[data-pitch-unavailable=true]:disabled').count()>0,true,'MIDI overflow is not folded to the top note');
 await rail.press('Home');await layer(-5);
 assert.equal(await button('オクターブを下げる').isEnabled(),false);
 await button('オクターブを上げる').click();await layer(-4);
 await button('オクターブを上げる').click();await layer(-3);
 await key(1,-3).click();
 await page.waitForFunction(()=>window.musicFrequencies.some(f=>Math.abs(f-32.703)<.15));
 await at(3);await layer(3);
 const length=page.getByRole('slider',{name:'音の長さ：ド 1:1',exact:true});
 await length.press('ArrowRight');
 await page.waitForFunction(()=>document.querySelector('.ms-note-block[data-note-key="0:0:3"]')?.dataset.noteLength==='1.25');
 const scale=studio.getByRole('combobox',{name:'調・スケール',exact:true});
 await scale.selectOption('0-major');assert.equal(await grid.locator('[data-note-label]').count(),8);
 assert.equal(await key(1,3).getAttribute('aria-pressed'),'true');
 await scale.selectOption('all');
 await page.evaluate(()=>window.musicAttacks=[]);
 await button('▶ 曲を再生').click();
 await page.waitForFunction(()=>{
  const notes=[32.703,261.626,2093.004].map(hz=>window.musicAttacks.find(a=>Math.abs(a.hz-hz)<.15));
  return notes.every(Boolean)&&notes.every(a=>Math.abs(a.at-notes[0].at)<.001);
 });
 await button('■ 停止').click();
 await page.setViewportSize({width:1200,height:980});
 await screenshot('music-octave-editor');

 const clipboard=button('小節のコピー・貼り付け');
 await clipboard.click();await button('小節をコピー').click();
 await tab('トラック').click();await button('鍵盤 · 小節 2').click();
 await clipboard.click();await button('小節を貼り付け').click();
 assert.equal(await key(1,3,2).getAttribute('aria-pressed'),'true');
 await at(-3);assert.equal(await key(1,-3,2).getAttribute('aria-pressed'),'true');
 await at(0);assert.equal(await key(1,0,2).getAttribute('aria-pressed'),'true');
 await tab('トラック').click();
 const mini=async id=>studio.locator('[data-mini-note="'+id+'"]').evaluate(el=>parseFloat(el.style.bottom));
 assert(await mini('0:0:3')>await mini('0:0'));
 assert(await mini('0:0')>await mini('0:0:-3'));
 assert.equal(await mini('0:0:3'),await mini('16:0:3'),'same pitch retains the same height across bars');
 await screenshot('music-octave-track');

 await button('鍵盤 · 小節 1').click();
 await at(3);await key(1,3).click();assert.equal(await key(1,3).getAttribute('aria-pressed'),'false');
 await at(0);assert.equal(await key(1).getAttribute('aria-pressed'),'true');
 await page.waitForFunction(async()=>{
  const lib=await import('/src/music-creator/library.ts'),notes=(await lib.loadDraft())?.tracks[0].notes;
  return notes?.length===5&&notes.some(n=>n.step===16&&n.octave===3&&n.length===1.25);
 });
 let save=await state();assert.deepEqual(save.tracks[0].notes.filter(n=>n.step===0).map(n=>n.octave??0).sort((a,b)=>a-b),[-3,0]);
 const matrix=await page.evaluate(async()=>{
  const [{recordedVoice},{editorNoteMidi},{exportMidiData},{loadDraft}]=await Promise.all([
   import('/src/music-creator/recordedSamplePlayer.ts'),import('/src/music-creator/instrumentVoices.ts'),
   import('/src/music-creator/dawFiles.ts'),import('/src/music-creator/library.ts'),
  ]);
  const project=await loadDraft(),bytes=exportMidiData(project);
  const pitches=[...bytes].flatMap((b,index)=>b===144?[bytes[index+1]]:[]);
  return [Boolean(recordedVoice('acousticPiano',0,0)),Boolean(recordedVoice('acousticPiano',0,5)),editorNoteMidi('keys',7,5),pitches];
 });
 assert.equal(matrix[0],true);
 assert.equal(matrix[1],false,'extreme sample rates never load the natural recording');
 assert.equal(matrix[2],undefined);assert(matrix[3].includes(24)&&matrix[3].includes(60)&&matrix[3].includes(96));
 await reloadMusicFixture(page);await enter();
 await layer(0);
 assert.equal(await key(1).getAttribute('aria-pressed'),'true');
 await at(-3);assert.equal(await key(1,-3).getAttribute('aria-pressed'),'true');

 await page.setViewportSize({width:390,height:844});
 await rail.scrollIntoViewIfNeeded();
 const touchTarget=await label(4).boundingBox();
 assert(touchTarget.y>=0&&touchTarget.y+touchTarget.height<=844,'touch rail is on screen');
 const x=Math.round(touchTarget.x+touchTarget.width/2),y=Math.round(touchTarget.y+touchTarget.height/2);
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
 for(const dy of [20,40,60])await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-dy}]});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 await layer(-1);
 await screenshot('music-octave-touch');

 await tab('トラック').click();
 await studio.getByLabel('追加する楽器',{exact:true}).selectOption('drums');await button('＋ トラックを追加').click();
 await tab('エディター').click();
 assert.equal(await rail.count(),0);assert.equal(await grid.getAttribute('data-editor-octave'),null);
 assert.deepEqual(await grid.locator('[data-note-label]').evaluateAll(es=>es.map(e=>+e.dataset.notePitch)),[0,1,2,3]);
 await tab('トラック').click();
 await studio.getByLabel('追加する楽器',{exact:true}).selectOption('recording');await button('＋ トラックを追加').click();
 await tab('エディター').click();await studio.locator('.ms-recording').waitFor();
 assert.equal(await rail.count(),0);
 assert.deepEqual(errors,[]);
 console.log('PASS: legacy/same-step octaves, mouse & touch slide, keys & buttons, C at +3/−3 real audition, bounded extremes, scale, length, clipboard, track pitch contour, MIDI, reload and recording/drum exclusions; '+directory);
}finally{await browser?.close();await vite.close();}
