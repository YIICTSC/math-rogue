import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {root as approvedRoot,label as siteLabel,receipt as manifest,approvedSite,collect,confirmSeen,thumbnail} from './rush121-live-shared.mjs';
import {setTimeout as sleep} from 'node:timers/promises';
import {chromium} from 'playwright';
import {build} from 'esbuild';
import {openRushLauncher,chooseRushProblems,startRushMix} from './fixtures/rush-title-navigation.mjs';
import {enterBatch89Full} from './fixtures/rush-89-batch.mjs';
import {batch121Modes,playBatch121Short,assertBatch121Verdict} from './fixtures/rush-121-batch.mjs';

const expectedGoals={compassturn:'方位を合わせ、観測点を2つ記録しよう。',starlanternescort:'仲間を2人ともマットへ案内しよう。',thermaltrail:'熱の数を合わせ、標本灯を2つつなごう。',paperwing:'V字の編隊で撮影アーチを2つくぐろう。'};
const lowerGuide={compassturn:'十字で一歩。回転床で向きが変わる。石でA、Bで新しい上下左右を確認。',starlanternescort:'触れて仲間に。Aで早足、Bを押して待つ。みんなでマットへ',thermaltrail:'A：調査　B：目印。数字と周囲の印が合ったマスでAを押し、連携調査を一度成功させよう。',paperwing:'十字で飛行。Aで左の鳥、Bで右の鳥を呼ぶ。2羽がそろったら、矢印の向きにゲートをくぐる'};
const rawMode=batch121Modes.find(row=>row.id.endsWith('/pocket-'+process.env.QA_MODE));
const mode=rawMode&&{...rawMode,path:process.env.QA_MODE};
assert(mode,'require one of the four actual released title IDs');
const newTitles={"compass-turn-observatory":"方位のねじれ観測所","star-lantern-escort":"星あかりの引率ノート","thermal-specimen-trail":"湯けむりの標本道","paperwing-formation":"紙羽の編隊ひろば"};
const ownWinPitches={compassturn:[348,428,492,573,614,788,526,659,784,1014],starlanternescort:[443,598,383,571,744,569,698,494,625,831,990],thermaltrail:[485,654,729,493,658,830,773,985,522,784,1047],paperwing:[413,577,355,646,477,637,849,525,956,748,581,848,966,1292]};
const oldKeys=[
 "gym/pocket-breakout-v",
 "lab/pocket-hollow-seeker",
 "roof/pocket-flappy-ball",
 "lab/pocket-waterline",
 "yard/pocket-pawn-path",
 "yard/pocket-cloudgarden",
 "roof/pocket-rooftop-rescue",
 "yard/pocket-maze-rider",
 "lab/pocket-joinery",
 "lab/pocket-light-greenhouse",
 "roof/pocket-starcross",
 "yard/pocket-research-rally",
 "lab/pocket-montana",
 "yard/pocket-pocketchi",
 "gym/pocket-ardu-skiing",
 "lab/pocket-logix",
 "lab/pocket-knight-move",
 "gym/pocket-reverse-mermaid-hockey",
 "lab/pocket-ring-puzzle",
 "lab/pocket-santa-packer",
 "lab/pocket-floor-fall",
 "roof/pocket-stellar-impact",
 "yard/pocket-incher",
 "lab/pocket-go-home-specimen-lab",
 "lab/pocket-tiles-mosaic",
 "lab/pocket-star-peg-solitaire",
 "yard/pocket-dazzle-glasswind",
 "roof/pocket-jump-boy-2",
 "yard/pocket-tackle-box",
 "lab/pocket-undertow-beacon",
 "yard/pocket-lagunita-lakeshore",
 "yard/pocket-octet-night",
 "lab/pocket-ardudemon-starvault",
 "yard/pocket-jelliboi-lantern-tide",
 "yard/pocket-buck-clockwork",
 "lab/pocket-pixelportal-tidal-arches",
 "yard/pocket-downdraft-shaft",
 "yard/pocket-trolly-fish-lantern-current",
 "lab/pocket-banana-rocker",
 "yard/pocket-ardubuggy-lunar-relay",
 "lab/pocket-microtd-garden-lab",
 "lab/pocket-fantasy-rampage",
 "lab/pocket-escaper-droid-mirror-archive",
 "yard/pocket-fast-aurora-circuit",
 "yard/pocket-sirene-tide-lantern",
 "lab/pocket-german-whist-lantern-library",
 "lab/pocket-mystic-balloon-canopy-lab",
 "lab/pocket-rift-glowlane",
 "yard/pocket-poop-panic-puddle-park",
 "lab/pocket-farkle-classroom-dice",
 "lab/pocket-catacomb-archive",
 "lab/pocket-hashi-star-waterway",
 "lab/pocket-starlamp-beat-lab",
 "yard/pocket-shadow-breeze-mail",
 "lab/pocket-spark-chime-school",
 "lab/pocket-bangi-star-seeds",
 "lab/pocket-satellite-relay",
 "yard/pocket-rain-garden-relay",
 "lab/pocket-little-rook-studio",
 "yard/pocket-letterpress-paths",
 "yard/pocket-clockwork-arc-lab",
 "lab/pocket-klondike-workshop",
 "yard/pocket-snowline-repair-cart",
 "lab/pocket-library-book-relay",
 "gym/pocket-moonlight-mini-putt",
 "yard/pocket-windward-ring-flight",
 "lab/pocket-sunbeam-sums",
 "yard/pocket-phase-rail-workshop",
 "lab/pocket-starlight-memory-post",
 "yard/pocket-dawn-gear-courier",
 "lab/pocket-prism-seal-bench",
 "yard/pocket-lantern-circuit-courier",
 "lab/pocket-canal-colorworks",
 "roof/pocket-observatory-lens-match",
 "lab/pocket-tailwind-handoff-lab",
 "lab/pocket-frostglass-twin-dock",
 "lab/pocket-orbit-ledger",
 "yard/pocket-acorn-loop-catcher",
 "gym/pocket-ribbon-duet",
 "lab/pocket-komorebi-shadow-press",
 "yard/pocket-cloud-notebook",
 "lab/pocket-word-window-archive",
 "lab/pocket-lantern-bracket-lab",
 "yard/pocket-starlit-parcel-deck",
 "roof/hopper-spire-pilot",
 "yard/pocket-quiet-moon-landing",
 "gym/pocket-kitten-balloon-relay",
 "lab/pocket-star-number-grid",
 "yard/pocket-forkline-rally",
 "yard/pocket-prism-imprint-hall",
 "yard/pocket-dusk-aviary-guide",
 "lab/pocket-sunset-tesserae-box",
 "yard/pocket-livewire-lantern",
 "yard/pocket-ebbtide-lock-survey",
 "gym/pocket-split-footwork",
 "lab/pocket-automaton-postcard-slide",
 "yard/pocket-mist-canopy-lab",
 "yard/pocket-fold-atlas-circuit",
 "yard/pocket-sunpatch-nap-nook",
 "lab/pocket-market-trio-conveyor",
 "yard/pocket-warp-shuttle-sprint",
 "yard/pocket-mosslight-breath-survey",
 "yard/pocket-sunbeam-crossing-guide",
 "lab/pocket-kana-trail-tickets",
 "yard/pocket-windowlight-photo-run",
 "yard/pocket-ridge-rope-partners",
 "gym/pocket-arcane-panel-bowl",
 "lab/pocket-arrow-lift-courier",
 "yard/pocket-polaris-coil-ferry",
 "yard/pocket-moonshade-clearance-hall",
 "yard/pocket-starhouse-lift-keeper",
 "lab/pocket-glaze-stamp-guild",
 "yard/pocket-echo-dial-receiver",
 "yard/pocket-saltwind-barter-ports",
 "yard/pocket-specimen-scale-bench",
 "lab/pocket-sunbeam-marble-works",
 "yard/pocket-chalk-drift-relay"
];
assert.equal(oldKeys.length,117);

const output=process.env.QA_OUTPUT??'tmp/rush121-live';
await mkdir(output,{recursive:true});
const official=await approvedSite();
const storage='learning-rogue:licensed-pocket-wave:v1',id=mode.id,prior='gym/pocket-breakout-v';
const compiled=await build({stdin:{contents:"export { pocketRound,pocketList } from './src/mini-games/after-school-rush/pocket/genreCatalog';",resolveDir:process.cwd()},write:false,bundle:true,platform:'node',format:'esm'});
const {pocketRound,pocketList}=await import('data:text/javascript;base64,'+Buffer.from(compiled.outputFiles[0].text).toString('base64'));
const expectedKeys=[...oldKeys,...batch121Modes.map(m=>m.id)].sort();
assert.equal(expectedKeys.length,121);
assert.deepEqual(pocketList().map(x=>x.key).sort(),expectedKeys,'exact source roster contains four additions, no replacements');
let seed;
for(let n=0;n<180000;n++)if(pocketRound(n,1).key===id){seed=n;break;}
assert(Number.isInteger(seed),'require genuine first mix rotation for '+mode.titleDisplay);
const assertions=[];
const browser=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 {
  const root=approvedRoot.href,label=siteLabel,touch=label==='branded';
  const context=await browser.newContext({viewport:touch?{width:844,height:390}:{width:1280,height:800},locale:'ja-JP',hasTouch:touch,isMobile:touch,serviceWorkers:'block'});
  try{
   await context.route(/^https?:\/\//,route=>new URL(route.request().url()).origin===new URL(root).origin?route.continue():route.abort());
   await context.addInitScript(({storage,prior})=>{
    localStorage.setItem('pixel_spire_first_adventure_started_v1','true');
    localStorage.setItem('pixel_spire_student_profile_v1',JSON.stringify({grade:'小学5年生',name:'',schoolYear:2026}));
    localStorage.setItem('learning_rogue_online_ranking_initial_prompt_declined_v1','1');
    localStorage.setItem('pixel_spire_language_mode_v1','JAPANESE');
    if(!localStorage.getItem(storage))localStorage.setItem(storage,JSON.stringify({v:1,entries:{[prior]:{best:7}}}));
    const live=new Set(),tracks=new Set(),edges=new WeakMap(),ctx=new WeakMap(),starts=[];
    let k=0;
    const id=c=>{if(!ctx.has(c))ctx.set(c,++k);return ctx.get(c);};
    const realConnect=AudioNode.prototype.connect;
    AudioNode.prototype.connect=function(to,...rest){
     if(to instanceof AudioNode){const from=edges.get(this)??new Set();from.add(to);edges.set(this,from);}
     return realConnect.apply(this,[to,...rest]);
    };
    const realDisconnect=AudioNode.prototype.disconnect;
    AudioNode.prototype.disconnect=function(to,...rest){
     const targets=edges.get(this);
     if(to instanceof AudioNode)targets?.delete(to);
     else if(to===undefined)targets?.clear();
     return realDisconnect.apply(this,to===undefined?[]:[to,...rest]);
    };
    function paths(node,visited=new Set(),gains=[]){
     if(visited.has(node))return [];
     const seen=new Set(visited).add(node);
     const levels=node instanceof GainNode?[...gains,node.gain.value]:gains;
     if(node instanceof AudioDestinationNode)return [levels];
     return [...(edges.get(node)??[])].flatMap(x=>paths(x,seen,levels));
    }
    const isSilentPrime=source=>{
     const buffer=source instanceof AudioBufferSourceNode?source.buffer:null;
     return !source.loop&&buffer?.numberOfChannels===1&&buffer.length===1&&buffer.getChannelData(0)[0]===0;
    };
    for(const [ctor,kind] of [[OscillatorNode,'osc'],[AudioBufferSourceNode,'buffer']]){
     const origin=ctor.prototype.start;
     ctor.prototype.start=function(...args){
      const result=origin.apply(this,args),source=this;
      const row={id:id(source.context),kind,loop:!!source.loop,silentPrime:isSilentPrime(source),frequency:planned.get(source.frequency)??source.frequency?.value??null,paths:paths(source),state:source.context.state};
      starts.push(row);
      live.add(source);source.addEventListener('ended',()=>live.delete(source),{once:true});
      return result;
     };
    }
    const planned=new WeakMap(),set=AudioParam.prototype.setValueAtTime;
    AudioParam.prototype.setValueAtTime=function(value,time){if(!planned.has(this))planned.set(this,value);return set.apply(this,arguments);};
    const realPlay=HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play=function(...args){tracks.add(this);return realPlay.apply(this,args);};
    window.__rush121Audio=()=>({starts:[...starts],live:[...live].filter(x=>x.context.state==='running').map(x=>({id:id(x.context),kind:x instanceof AudioBufferSourceNode?'buffer':'osc',loop:!!x.loop,silentPrime:isSilentPrime(x),frequency:x.frequency?.value??null,paths:paths(x)})),
    audibleMedia:[...tracks].filter(x=>!x.paused&&!x.muted&&x.volume>0.01).map(x=>x.currentSrc||x.src)});
   },{storage,prior});
   const page=await context.newPage(),errors=[],loaded=collect(page,official);
   const cdp=touch?await context.newCDPSession(page):null;
   const activate=locator=>touch?locator.tap():locator.click();
   page.setDefaultTimeout(22000);
   page.on('pageerror',error=>errors.push(error.message));
   const target=new URL(root);
   const launcher=async()=>{
    await page.goto(target.href,{waitUntil:'domcontentloaded',timeout:90000});
    await page.locator('#startup-status').waitFor({state:'hidden',timeout:90000});
    await openRushLauncher(page,activate);
    const tile=page.locator('button[data-mini-game-id=AFTER_SCHOOL_RUSH]');assert.equal(await tile.count(),1);
    await activate(tile);await chooseRushProblems(page,activate);
    await page.getByRole('heading',{name:'ミニゲームラッシュ',exact:true}).waitFor({timeout:30000});
   };
   const proof=name=>page.screenshot({path:join(output,label+'-'+name+'.png'),timeout:10000});
   const library=()=>activate(page.getByRole('button',{name:'図鑑',exact:true}));
   const card=page.locator('[data-asr-library-entry="'+id+'"]');
   const read=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)||'null'),storage);
   const fullRecord=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)||'null'),mode.save);
   const host=page.locator(mode.shell);
   const frame=page.locator('.asr-native-cabinet');
   const audio=()=>page.evaluate(()=>window.__rush121Audio());
   const freeze=async()=>{const now=await page.evaluate(()=>Date.now());await page.clock.pauseAt(new Date(now+300));};
   const enableClock=async()=>{
    await page.clock.install({time:new Date('2026-12-01T00:00:00Z')});
    await page.clock.pauseAt(new Date('2026-12-01T00:00:02Z'));
   };
   const reach=async(fn,label,limit=240)=>{
    for(let j=0;j<limit;j++){if(await fn())return;await page.clock.runFor(25);if(j%8===0)await sleep(18);}
    throw Error('Did not reach '+label);
   };
   const hold=async mask=>{
    const bits=Object.keys(mode.keys).map(Number).filter(n=>mask&n);
    if(cdp){
     const points=[];
     for(const n of bits){
      const el=host.locator('['+mode.control+'="'+n+'"]'),b=await el.boundingBox();
      assert(b&&b.width>=44&&b.height>=44,'actual target geometry '+n+' '+JSON.stringify(b));
      assert(await el.evaluate(button=>{const r=button.getBoundingClientRect();return button.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}));
      points.push({x:b.x+b.width/2,y:b.y+b.height/2,id:n});
     }
     await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points});
     return ()=>cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    }
    for(const n of bits)await page.keyboard.down(mode.keys[n]);
    return async()=>{for(const n of bits.toReversed())await page.keyboard.up(mode.keys[n]);};
   };
   const live=mode.driver({host,hold,reach,advance:ms=>page.clock.runFor(ms),page,touch});
   const saved=async()=>(await read()).entries[id]??null;
   const frameState=async()=>frame.evaluate(el=>({tag:el.dataset.asrPhase,number:Number(el.dataset.asrRound),entry:el.dataset.asrEntry,outcome:el.dataset.asrOutcome}));
   await launcher();await library();
   const archiveKeys=await page.locator('[data-asr-library-entry]').evaluateAll(n=>n.map(el=>el.getAttribute('data-asr-library-entry')).sort());
   assert.deepEqual(archiveKeys,expectedKeys,'live normal roster contains exactly the previous 117 and these 4');
   assert.equal(await page.locator('[data-asr-library-entry="yard/pocket-dusk-span-relay"]').count(),0);
   assert(archiveKeys.every(k=>!/hd[-_]?2d/i.test(k)),'no separate HD2D project entered this release');
   assert(await card.isDisabled());
   await card.scrollIntoViewIfNeeded();
   const cardStill=await thumbnail(card.locator('img.asr-game-thumb'),id);
   await proof('official-gallery-still');
   const note=await card.innerText();
   assert(note.includes(newTitles[mode.path])&&note.includes(mode.titleName)&&note.includes(mode.author),'live archive provenance '+note);
   assert.equal(await fullRecord(),null);
   assert.deepEqual((await read()).entries,{[prior]:{best:7}});
   await activate(page.getByRole('button',{name:/タイトルへ/}));
   await page.evaluate(seed=>{window.__restoreRNG=Math.random;Math.random=()=>seed/2**32;},seed);
   await enableClock();await startRushMix(page,activate);
   await page.evaluate(()=>{Math.random=window.__restoreRNG;delete window.__restoreRNG;});
   await reach(async()=>await frame.getAttribute('data-asr-phase')==='ready','actual first native ready');
   const goal=page.locator('[data-asr-objective="'+id+'"]');
   assert.equal(await goal.innerText(),expectedGoals[mode.type]);
   const readyStill=await thumbnail(frame.locator('.asr-round-showcase img.asr-game-thumb'),id);
   assert.equal(readyStill.sha256,cardStill.sha256);
   await proof('official-ready-still');
   await reach(async()=>await frame.getAttribute('data-asr-phase')==='play','actual first native short');
   const frameAt=await frameState();
   assert.equal(frameAt.entry,id);assert.equal(frameAt.number,1);
   const playAt=await page.evaluate(()=>performance.now()), beforeShort=(await audio()).starts.length;
   await live.want('scene','field');await mode.ready(live);
   assert.equal(await goal.innerText(),expectedGoals[mode.type]);
   const guide=host.locator('figcaption');assert.equal((await guide.innerText()).replace(/\s+/g,' '),lowerGuide[mode.type].replace(/\s+/g,' '));
   const goBox=await goal.boundingBox(),guideBox=await guide.boundingBox(),lcd=await host.locator('canvas').boundingBox();
   assert(goBox&&guideBox&&lcd&&Math.abs(lcd.width/lcd.height-2)<.04&&goBox.y+goBox.height<=lcd.y&&guideBox.y>=lcd.y+lcd.height-1);
   const clock=page.locator('[data-asr-clock]');
   assert.equal(await clock.count(),1);
   assert(Number(await clock.locator('meter').getAttribute('value'))>0);
   await proof('normal-timed-short-playing');
   const args={mode,test:'solve',driver:live,advance:ms=>page.clock.runFor(ms),hold,host,page,state:frameState,playAt,wins:true,saved,record:fullRecord,reach,proof};
   await playBatch121Short(args);
   const result=page.locator('.asr-verdict[data-outcome="clear"]');
   await reach(()=>result.isVisible(),'current Rush actual clear overlay');
   await assertBatch121Verdict({...args,verdict:result});
   const shortStarts=(await audio()).starts.slice(beforeShort);
   const winPitches=ownWinPitches[mode.type];
   // Short effects are intentionally per-title; no blanket all-trials-silent assertion.
   const shortOwnSfx=shortStarts.some(r=>r.kind==='osc'&&winPitches.includes(r.frequency));
   console.log('Actual short mode cleared',label,mode.type,JSON.stringify({shortOwnSfx,goal:await goal.innerText()}));
   await proof('earned-archive');
   await page.clock.resume();await launcher();await library();assert(!(await card.isDisabled()));
   await activate(card);await freeze();
   const screen=await host.locator('canvas').boundingBox();
   assert(screen&&Math.abs(screen.width/screen.height-2)<.04);
   if(touch)assert(Math.abs(screen.x+screen.width/2-844/2)<1.5);
   for(const n of ['SOURCE.txt','COPYING.txt','BUILD.txt']){
    const href=await host.locator('a[href$="'+n+'"]').getAttribute('href');
    const url=new URL(href,root);assert(official.has(url.href),'correct same-origin license notice: '+url.href);
   }
   await enterBatch89Full(mode,live,host,0);await sleep(720);
   const before=(await audio()).starts.length;
   await mode.play(live,0);await live.want('phase',1);
   const isOwnTone=row=>row.kind==='osc'&&winPitches.includes(row.frequency)&&row.state==='running'&&row.paths.some(p=>p.at(-1)>0.01);
   await reach(async()=>(await audio()).starts.slice(before).some(isOwnTone),'real effect from the correct native cabinet during the completed run');
   const sound=await audio(),fresh=sound.starts.slice(before);
   const owned=new Set(fresh.filter(isOwnTone).map(row=>row.id));
   assert.equal(owned.size,1,'one native cabinet audio context');
   const mixed=[...sound.live.filter(row=>!owned.has(row.id)),...fresh.filter(row=>!owned.has(row.id))];
   const audibleUnrelated=mixed.filter(row=>!row.silentPrime&&row.paths.some(p=>p.reduce((a,b)=>a*b,1)>.009));
   const silentPrimes=mixed.filter(row=>row.silentPrime).length;
   assert.deepEqual(audibleUnrelated,[],'unrelated WebAudio remains muted during full game');
   assert.deepEqual(sound.audibleMedia,[],'no external HTML media behind cabinet');
   const points=await live.n(mode.points??'score'),recordBefore=await fullRecord();
   assert(points>0);assert.equal(recordBefore?.open,2);
   if(mode.saveFormat==='records')assert(recordBefore.records[0]>0);
   else assert.equal(recordBefore.best,points);
   await reach(async()=>(await saved())?.best===points,'actual full score records on library card');
   await proof('full-clear');
   await activate(page.locator('[data-asr-library-back]'));
   await reach(()=>card.evaluate(node=>document.activeElement===node),'common archive Back restores focus',120);
   await page.clock.resume();
   await launcher();await library();
   assert.deepEqual(await fullRecord(),recordBefore,'persisted exact record is visible immediately after real navigation, before reopening cabinet');
   await card.scrollIntoViewIfNeeded();
   await activate(card);
   try{
    // Cold navigation and lazy native re-mount finish on the real browser clock.
    // Start playing the persisted stage only after its real title is mounted and ready.
    await host.waitFor({state:'visible',timeout:45000});
    await page.locator(mode.title).waitFor({state:'visible',timeout:45000});
    await page.waitForFunction(({shell,k})=>document.querySelector(shell)?.getAttribute(k)==='2',{shell:mode.shell,k:mode.attr+'open'},{timeout:16000});
    await proof('actual-saved-title-after-reload');
   }catch(error){
    await proof('reload-state-after-native-wait');
    console.log('Thermal public reopen native state', label, await page.evaluate(sel=>{const e=document.querySelector(sel);return {host:e?Object.fromEntries(Object.entries(e.dataset)):null,full:!!document.querySelector('[data-asr-full-player]'),text:e?.innerText?.slice(0,800)};},mode.shell));
    throw error;
   }
   await freeze();
   await live.want('scene','title');await live.want('open',2);await enterBatch89Full(mode,live,host,1);
   assert.deepEqual(await fullRecord(),recordBefore);
   assert.deepEqual((await read()).entries[prior],{best:7},'prior save preserved');
   await proof('actual-saved-full-stage-two');
   await cdp?.detach();
   const nativePath='/arcade/'+mode.path+'/core.wasm';
   assert([...official.keys()].some(url=>url.endsWith(nativePath)));
   const seen=await confirmSeen(loaded,official,{test:url=>/\/assets\/.*\.(js|css)$/.test(url)||url.endsWith(nativePath)});
   assert.deepEqual(errors,[]);
   const report={label,root,seed,roster:121,title:mode.titleDisplay,earned:true,route2:true,touch,points,audio:'own only',shortOwnSfx,silentPrimes,seen};
   assertions.push(report);
   console.log('PASS #121 public',JSON.stringify(report));
  }finally{await context.close();}
 }
}finally{
 await browser.close();
 await writeFile(join(output,'public-'+mode.path+'-report.json'),JSON.stringify(assertions,null,2)+'\n');
}
assert.equal(assertions.length,1);
