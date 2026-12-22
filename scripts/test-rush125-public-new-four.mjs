import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {root as approvedRoot,label as siteLabel,receipt as manifest,approvedSite,collect,confirmSeen,thumbnail} from './rush125-live-shared.mjs';
import {setTimeout as sleep} from 'node:timers/promises';
import {chromium} from 'playwright';
import {build} from 'esbuild';
import {openRushLauncher,chooseRushProblems,startRushMix} from './fixtures/rush-title-navigation.mjs';
import {enterBatch89Full} from './fixtures/rush-89-batch.mjs';
import {batch125Modes,playBatch125Short,assertBatch125Verdict} from './fixtures/rush-125-batch.mjs';

const expectedGoals={icicletray:'受け皿でつららを3つ受けよう。',campuscart:'カートと徒歩で調べ、車庫へ戻ろう。',constellation:'印を合わせて、星を2つ灯そう。',pulserail:'光をためて、観測ゲートを2つ通ろう。'};
const lowerGuide={icicletray:'十字で棚、Aで外す。Bを押しながら左右で受け皿を移動',campuscart:'十字で移動。Aで乗り降り、Bで順番に記録。最後はカートで車庫へ。',constellation:'左右で継ぎ口、上下で札を選ぶ。Aでつなぐ、Bで反転。同じ印の両端は枝を作る。',pulserail:'Aで反転、Bで線路切替。充電台を通って光をため、順番に観測ゲートを通過。光っている間は監視機が逃げる。'};
const rawMode=batch125Modes.find(row=>row.id.endsWith('/pocket-'+process.env.QA_MODE));
const mode=rawMode&&{...rawMode,path:process.env.QA_MODE};
assert(mode,'require one of the four actual released title IDs');
const newTitles={"icicle-tray-keeper":"つらら棚の受け皿係","campus-cart-survey":"校庭カートの観測路","constellation-junction":"星座の分岐工房","pulse-rail-observatory":"光のレール観測所"};
const ownWinPitches={icicletray:[344,431,168,256,570,782,314,195,478,357,530,665,893,218,204,139],campuscart:[176,296,443,470,587,740,880,311,197,184,153,225,124,494,622,831,988],constellation:[205,165,166,302,198,348,427,566,713,573,764,955,478,635,798,956,420,293,219,308,231,161,368,552],pulserail:[334,405,440,587,880,188,113,760,503,240,195,147,554,660,264,312]};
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
 "yard/pocket-chalk-drift-relay",
 "yard/pocket-compass-turn-observatory","yard/pocket-star-lantern-escort","lab/pocket-thermal-specimen-trail","yard/pocket-paperwing-formation"
];
assert.equal(oldKeys.length,121);

const output=process.env.QA_OUTPUT??'tmp/rush125-live';
await mkdir(output,{recursive:true});
const official=await approvedSite();
const storage='learning-rogue:licensed-pocket-wave:v1',id=mode.id;
const spi='learning-rogue:hopper-spire:v1';
const preserved=Object.fromEntries(oldKeys.filter(k=>k!=='roof/hopper-spire-pilot').map((k,n)=>[k,{best:7+n}]));
const savedSpire={v:1,encountered:true,best:19};
const legacyLocal={'learning-rogue:compass-turn-observatory:v1':{open:2,best:345},'learning-rogue:thermal-specimen-trail:v1':{open:2,best:215}};
assert.equal(Object.keys(preserved).length,120);
const compiled=await build({stdin:{contents:"export { pocketRound,pocketList } from './src/mini-games/after-school-rush/pocket/genreCatalog';",resolveDir:process.cwd()},write:false,bundle:true,platform:'node',format:'esm'});
const {pocketRound,pocketList}=await import('data:text/javascript;base64,'+Buffer.from(compiled.outputFiles[0].text).toString('base64'));
const expectedKeys=[...oldKeys,...batch125Modes.map(m=>m.id)].sort();
assert.equal(expectedKeys.length,125);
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
   await context.addInitScript(({storage,preserved,spi,savedSpire,legacyLocal})=>{
    localStorage.setItem('pixel_spire_first_adventure_started_v1','true');
    localStorage.setItem('pixel_spire_student_profile_v1',JSON.stringify({grade:'小学5年生',name:'',schoolYear:2026}));
    localStorage.setItem('learning_rogue_online_ranking_initial_prompt_declined_v1','1');
    localStorage.setItem('pixel_spire_language_mode_v1','JAPANESE');
    if(!localStorage.getItem(storage)){
      localStorage.setItem(storage,JSON.stringify({v:1,entries:preserved}));
      localStorage.setItem(spi,JSON.stringify(savedSpire));
      for(const [k,v] of Object.entries(legacyLocal))localStorage.setItem(k,JSON.stringify(v));
    }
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
    window.__rush125Audio=()=>({starts:[...starts],live:[...live].filter(x=>x.context.state==='running').map(x=>({id:id(x.context),kind:x instanceof AudioBufferSourceNode?'buffer':'osc',loop:!!x.loop,silentPrime:isSilentPrime(x),frequency:x.frequency?.value??null,paths:paths(x)})),
    audibleMedia:[...tracks].filter(x=>!x.paused&&!x.muted&&x.volume>0.01).map(x=>x.currentSrc||x.src)});
   },{storage,preserved,spi,savedSpire,legacyLocal});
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
   const audio=()=>page.evaluate(()=>window.__rush125Audio());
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
   assert.deepEqual(archiveKeys,expectedKeys,'live normal roster contains exactly the previous 121 and these 4');
   assert.equal(await page.locator('[data-asr-library-entry="yard/pocket-dusk-span-relay"]').count(),0);
   assert(archiveKeys.every(k=>!/hd[-_]?2d/i.test(k)),'no separate HD2D project entered this release');
   assert(await card.isDisabled());
   await card.scrollIntoViewIfNeeded();
   const cardStill=await thumbnail(card.locator('img.asr-game-thumb'),id);
   await proof('official-gallery-still');
   const note=await card.innerText();
   assert(note.includes(newTitles[mode.path])&&note.includes(mode.titleName)&&note.includes(mode.author),'live archive provenance '+note);
   assert.equal(await fullRecord(),null);
   assert.deepEqual((await read()).entries,preserved);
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
   await playBatch125Short(args);
   const result=page.locator('.asr-verdict[data-outcome="clear"]');
   await reach(()=>result.isVisible(),'current Rush actual clear overlay');
   await assertBatch125Verdict({...args,verdict:result});
   const shortStarts=(await audio()).starts.slice(beforeShort);
   const winPitches=ownWinPitches[mode.type];
   const ownShort=shortStarts.filter(r=>r.kind==='osc'&&winPitches.includes(r.frequency)&&r.paths.some(p=>p.at(-1)>0.01));
   if(mode.type==='icicletray'){
    assert(ownShort.some(r=>[530,665,893].includes(r.frequency)),'genuine short Icicle clear owns its audible clear chord');
    const ids=new Set(ownShort.map(r=>r.id));assert.equal(ids.size,1);
    assert.deepEqual(shortStarts.filter(r=>!ids.has(r.id)&&!r.silentPrime&&r.paths.some(p=>p.reduce((a,b)=>a*b,1)>.009)),[],'only cabinet cues during short play');
    assert.deepEqual((await audio()).audibleMedia,[],'no legacy music behind active short Icicle');
   }else assert.equal(ownShort.length,0,'this cabinet short trial is silent by design');
   await proof('earned-archive');
   await page.clock.resume();await launcher();await library();assert(!(await card.isDisabled()));
   await activate(card);await page.locator(mode.shell+mode.title).waitFor({state:'attached',timeout:30000});await freeze();
   const screen=await host.locator('canvas').boundingBox();
   assert(screen&&Math.abs(screen.width/screen.height-2)<.04);
   if(touch)assert(Math.abs(screen.x+screen.width/2-844/2)<1.5);
   for(const n of ['SOURCE.txt','COPYING.txt','BUILD.txt',...(mode.hasNotice?['NOTICE.txt']:[])]){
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
   await page.clock.resume();await launcher();await library();await activate(card);await page.locator(mode.shell+mode.title).waitFor({state:'attached',timeout:30000});await freeze();
   await live.want('scene','title');await live.want('open',2);await enterBatch89Full(mode,live,host,1);
   assert.deepEqual(await fullRecord(),recordBefore);
   const after=(await read()).entries;delete after[id];assert.deepEqual(after,preserved,'all prior 120 wave records preserved, none of the other new entries unlocked');
   const previous=await page.evaluate(keys=>Object.fromEntries(keys.map(k=>[k,JSON.parse(localStorage.getItem(k)||'null')])),[spi,...Object.keys(legacyLocal)]);
   assert.deepEqual(previous,{[spi]:savedSpire,...legacyLocal},'old Hopper record and independent archived stage records persist');
   await proof('actual-saved-full-stage-two');
   await cdp?.detach();
   const nativePath='/arcade/'+mode.path+'/core.wasm';
   assert([...official.keys()].some(url=>url.endsWith(nativePath)));
   const seen=await confirmSeen(loaded,official,{test:url=>/\/assets\/.*\.(js|css)$/.test(url)||url.endsWith(nativePath)});
   assert.deepEqual(errors,[]);
   const report={label,root,seed,roster:125,title:mode.titleDisplay,earned:true,route2:true,touch,points,audio:'own only',silentPrimes,seen};
   assertions.push(report);
   console.log('PASS #125 public',JSON.stringify(report));
  }finally{await context.close();}
 }
}finally{
 await browser.close();
 await writeFile(join(output,'public-'+mode.path+'-report.json'),JSON.stringify(assertions,null,2)+'\n');
}
assert.equal(assertions.length,1);
