import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {setTimeout as sleep} from 'node:timers/promises';
import {chromium} from 'playwright';
import {build} from 'esbuild';
import {openRushLauncher,chooseRushProblems,startRushMix} from './fixtures/rush-title-navigation.mjs';
import {parcelDriver,parcelSave,parcelKeys} from './fixtures/starlit-parcel-rush-driver.mjs';
import {plan,rooms} from './fixtures/starlit-parcel-deck.mjs';

const manifest=JSON.parse(await readFile(process.env.QA_OFFICIAL_MANIFEST,'utf8'));
assert.equal(manifest.release,'c4c0b3877514f1946e87cccbc52e481e7811fff3');
assert.equal(manifest.release,process.env.QA_PUBLIC_PRODUCT_SHA);
const output=process.env.QA_OUTPUT??'tmp/rush85-live';
await mkdir(output,{recursive:true});
const urls=(process.env.QA_PUBLIC_URLS??'').split(',');
assert.deepEqual(urls,['https://yiictsc.github.io/math-rogue/','https://learning-rogue.yishigeict.chatgpt.site/']);
const storage='learning-rogue:licensed-pocket-wave:v1',id='yard/pocket-starlit-parcel-deck',prior='gym/pocket-breakout-v';
const compiled=await build({stdin:{contents:"export { pocketRound,pocketList } from './src/mini-games/after-school-rush/pocket/genreCatalog';",resolveDir:process.cwd()},write:false,bundle:true,platform:'node',format:'esm'});
const {pocketRound,pocketList}=await import('data:text/javascript;base64,'+Buffer.from(compiled.outputFiles[0].text).toString('base64'));
assert.equal(pocketList().length,85,'source pinned to deployed 85-game roster');
let seed;
for(let n=0;n<180000;n++)if(pocketRound(n,1).key===id){seed=n;break;}
assert(Number.isInteger(seed),'require genuine first mix rotation for Starlit Parcel Deck');
const sha=body=>createHash('sha256').update(body).digest('hex');
const headers={cache:'no-store',redirect:'error'};
const fingerprint=async root=>{
 const resp=await fetch(root,{...headers,signal:AbortSignal.timeout(10000)});
 assert(resp.ok,root+' landing HTTP '+resp.status);
 const html=await resp.text();
 const match=html.match(/<script\b[^>]*\bid=["']startup-config["'][^>]*>([\s\S]*?)<\/script>/i);assert(match,root+' missing startup-config');
 const cfg=JSON.parse(match[1]), entry=new URL(cfg.entry,root);
 assert.equal(entry.origin,new URL(root).origin);
 assert.equal(entry.pathname.split('/').at(-1),manifest.entry,root+' has not switched to the exact Pages artifact entry');
 const fetchArtifact=async item=>{
  const asset=item.file.startsWith('assets/')?new URL(item.file.split('/').at(-1),entry):new URL(item.file,root);
  const r=await fetch(asset,{...headers,signal:AbortSignal.timeout(10000)});
  assert(r.ok,asset+' missing');
  const bytes=Buffer.from(await r.arrayBuffer());
  assert.equal(bytes.length,item.bytes,asset+' artifact size');
  assert.equal(sha(bytes),item.sha256,asset+' artifact byte hash');
  return [asset.href,item.sha256];
 };
 return new Map(await Promise.all(manifest.requests.map(fetchArtifact)));
};
const assets=[];
for(const root of urls){
 let result,last;
 for(let tries=0;tries<12;tries++){
  try{result=await fingerprint(root);break;}
  catch(error){last=error;console.log('Bounded rollout wait',root,tries+1,error.message);if(tries<11)await sleep(6500);}
 }
 if(!result)throw last;
 assets.push(result);
}

const assertions=[];
const browser=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 for(const [i,root] of urls.entries()){
  const label=i===0?'github-pages':'branded',touch=i===1;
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
      const row={id:id(source.context),kind,loop:!!source.loop,silentPrime:isSilentPrime(source),frequency:source.frequency?.value??null,paths:paths(source),state:source.context.state};
      starts.push(row);
      live.add(source);source.addEventListener('ended',()=>live.delete(source),{once:true});
      return result;
     };
    }
    const realPlay=HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play=function(...args){tracks.add(this);return realPlay.apply(this,args);};
    window.__rush85Audio=()=>({starts:[...starts],live:[...live].filter(x=>x.context.state==='running').map(x=>({id:id(x.context),kind:x instanceof AudioBufferSourceNode?'buffer':'osc',loop:!!x.loop,silentPrime:isSilentPrime(x),frequency:x.frequency?.value??null,paths:paths(x)})),
    audibleMedia:[...tracks].filter(x=>!x.paused&&!x.muted&&x.volume>0.01).map(x=>x.currentSrc||x.src)});
   },{storage,prior});
   const page=await context.newPage(),errors=[],loaded=new Map(),official=assets[i];
   const cdp=touch?await context.newCDPSession(page):null;
   const activate=locator=>touch?locator.tap():locator.click();
   page.setDefaultTimeout(22000);
   page.on('pageerror',error=>errors.push(error.message));
   page.on('response',resp=>{
    const key=new URL(resp.url());key.search='';key.hash='';
    if(official.has(key.href)&&resp.ok()&&!loaded.has(key.href))
     loaded.set(key.href,resp.body().then(body=>sha(body),()=>null));
   });
   const target=new URL(root);target.searchParams.set('_proof',manifest.release.slice(0,12));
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
   const fullRecord=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)||'null'),parcelSave);
   const host=page.locator('.starlit-parcel-deck');
   const frame=page.locator('.asr-native-cabinet');
   const audio=()=>page.evaluate(()=>window.__rush85Audio());
   const freeze=async()=>{const now=await page.evaluate(()=>Date.now());await page.clock.pauseAt(new Date(now+300));};
   const enableClock=async()=>{
    await page.clock.install({time:new Date('2026-12-01T00:00:00Z')});
    await page.clock.pauseAt(new Date('2026-12-01T00:00:02Z'));
   };
   const reach=async(fn,label,limit=240)=>{
    for(let j=0;j<limit;j++){if(await fn())return;await page.clock.runFor(25);if(j%8===0)await sleep(18);}
    throw Error('Did not reach '+label);
   };
   const hold=async bit=>{
    if(cdp){
     const control=host.locator('[data-starlit-control="'+bit+'"]'),b=await control.boundingBox();
     assert(b&&b.width>=44&&b.height>=44,'actual target geometry '+bit+' '+JSON.stringify(b));
     assert(await control.evaluate(button=>{const r=button.getBoundingClientRect();return button.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}));
     await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2,id:bit}]});
     return ()=>cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    }
    const key=parcelKeys[bit];await page.keyboard.down(key);return ()=>page.keyboard.up(key);
   };
   const parcel=parcelDriver({host,hold,reach,advance:ms=>page.clock.runFor(ms)});
    async function steps(movement){
     for(let i=0;i<movement.length;){let j=i+1;while(j<movement.length&&movement[j]===movement[i])j++;await parcel.steps(movement[i],j-i);i=j;}
    }
   await launcher();await library();
   assert.equal(await page.locator('[data-asr-library-entry]').count(),85);
   assert.equal(await page.locator('[data-asr-library-entry="yard/pocket-dusk-span-relay"]').count(),0,'held candidate excluded');
   const previous=page.locator('[data-asr-library-entry="lab/pocket-word-window-archive"]');
   assert.equal(await previous.count(),1);assert.match(await previous.innerText(),/ことばの標本窓/);
    const previous84=page.locator('[data-asr-library-entry="lab/pocket-lantern-bracket-lab"]');
    assert.equal(await previous84.count(),1);assert.match(await previous84.innerText(),/ひかりのはさみ盤/);
   assert(await card.isDisabled());assert.match(await card.innerText(),/星便デッキ/);assert.match(await card.innerText(),/Back to the Jungle/);assert.equal(await fullRecord(),null);
   assert.deepEqual((await read()).entries,{[prior]:{best:7}});
   await activate(page.getByRole('button',{name:/タイトルへ/}));
   await page.evaluate(seed=>{window.__restoreRNG=Math.random;Math.random=()=>seed/2**32;},seed);
   await enableClock();await startRushMix(page,activate);
   await page.evaluate(()=>{Math.random=window.__restoreRNG;delete window.__restoreRNG;});
   await reach(async()=>await frame.getAttribute('data-asr-phase')==='play','natural Starlit Parcel Deck short');
   assert.equal(await frame.getAttribute('data-asr-entry'),id,'actual seeded launch reaches the real short game');
   await parcel.want('scene','field');await parcel.want('phase',0);await host.focus();
   await parcel.want('x',8);await parcel.want('cargo',0);
   const beforeShort=(await audio()).starts.length;
   const movement=plan(rooms[8],await parcel.n('ticks'));
   let x=8;const partial=movement.findIndex(key=>{if(key===2)x++;return x>=47;})+1;
   assert(partial>0&&partial<movement.length);
   await steps(movement.slice(0,partial));await parcel.want('x',47);await parcel.want('cargo',1);
   assert.equal((await read()).entries[id],undefined,'one collected parcel cannot unlock the archive');
   await proof('short-one-parcel-still-locked');
   await steps(movement.slice(partial));await parcel.want('phase',1);await parcel.want('cargo',3);
   await reach(async()=>!!(await read()).entries[id],'two actual cargo crossings earn archive');
   assert.equal(await fullRecord(),null,'short does not overwrite full-game save');
   const shortSound=(await audio()).starts.slice(beforeShort);
   assert(!shortSound.some(row=>row.kind==='osc'&&[603,822,536,705,902].includes(row.frequency)),'short cabinet does not emit parcel audio');
   await proof('earned-archive');
   await page.clock.resume();await launcher();await library();assert(!(await card.isDisabled()));
   await activate(card);await freeze();await parcel.want('scene','title');await host.focus();
   await parcel.press(16);await parcel.want('scene','routes');await parcel.press(16);
   await parcel.want('scene','field');await parcel.want('stage',0);await sleep(720);
   const before=(await audio()).starts.length;
   await parcel.drive(rooms[0]);await parcel.want('phase',1);await parcel.want('cargo',3);
   const isOwnTone=row=>row.kind==='osc'&&[536,705,902].includes(row.frequency)&&row.state==='running'&&row.paths.some(p=>p.at(-1)>0.01);
   await reach(async()=>(await audio()).starts.slice(before).some(isOwnTone),'real delivery success sound');
   const sound=await audio(),fresh=sound.starts.slice(before);
   const owned=new Set(fresh.filter(isOwnTone).map(row=>row.id));
   assert.equal(owned.size,1,'one native cabinet audio context');
   const mixed=[...sound.live.filter(row=>!owned.has(row.id)),...fresh.filter(row=>!owned.has(row.id))];
   const audibleUnrelated=mixed.filter(row=>!row.silentPrime&&row.paths.some(p=>p.reduce((a,b)=>a*b,1)>.009));
   const silentPrimes=mixed.filter(row=>row.silentPrime).length;
   console.log('Audio measured',label,JSON.stringify({native:[...owned],silentPrimes,mixed,html:sound.audibleMedia}));
   assert.deepEqual(audibleUnrelated,[], 'unrelated WebAudio remains muted during actual parcel crossing');
   assert.deepEqual(sound.audibleMedia,[],'no other HTML media behind cabinet');
   const points=await parcel.n('score');assert(points>240&&points<=420,'first route exact saved native score: '+points);
   assert.deepEqual(await fullRecord(),{open:2,best:points});
   await reach(async()=>(await read()).entries[id]?.best===points,'native score on the real archive unlock');
   await proof('full-clear');
   await activate(page.locator('[data-asr-library-back]'));
   await reach(()=>card.evaluate(node=>document.activeElement===node),'common archive Back restores focus',120);
   await page.clock.resume();await launcher();await library();await activate(card);await freeze();
   await parcel.want('scene','title');await parcel.want('open',2);await host.focus();
   await parcel.press(16);await parcel.want('scene','routes');await parcel.want('stage',1);
   await parcel.press(16);await parcel.want('scene','field');await parcel.want('stage',1);
   await parcel.want('x',8);await parcel.want('y',rooms[1].start);
   await parcel.steps(2,1);await parcel.want('x',9);
   assert.deepEqual(await fullRecord(),{open:2,best:points});
   assert.deepEqual((await read()).entries[prior],{best:7},'prior save preserved');
   await proof('saved-route-two');
   await cdp?.detach();
   const seen={};
   for(const [url,shaExpected] of official){
    if(url.endsWith('COPYING.txt')||url.endsWith('SOURCE.txt')||url.endsWith('BUILD.txt'))continue;
    assert(loaded.has(url),'actual Chrome loaded approved asset '+url);
    const body=await loaded.get(url);assert.equal(body,shaExpected,'actual Chrome response bytes '+url);seen[url]=body;
   }
   assert.deepEqual(errors,[]);
   const report={label,root,seed,roster:85,earned:true,route2:true,touch,points,audio:'own only',silentPrimes,seen};
   assertions.push(report);
   console.log('PASS #85 public',JSON.stringify(report));
  }finally{await context.close();}
 }
}finally{
 await browser.close();
 await writeFile(join(output,'starlit-parcel-public-report.json'),JSON.stringify(assertions,null,2)+'\n');
}
assert.equal(assertions.length,2);
