import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {setTimeout as sleep} from 'node:timers/promises';
import {chromium} from 'playwright';
import {build} from 'esbuild';
import {openRushLauncher,chooseRushProblems,startRushMix} from './fixtures/rush-title-navigation.mjs';
import {wordDriver,wordSave,wordKeys} from './fixtures/word-window-archive-rush-driver.mjs';
import {wordRiddles} from './fixtures/word-window-riddles.mjs';

const manifest=JSON.parse(await readFile(process.env.QA_OFFICIAL_MANIFEST,'utf8'));
assert.equal(manifest.release,'3f36c54c3cc2865897a5f9e3b76954db492b6f11');
assert.equal(manifest.release,process.env.QA_PUBLIC_PRODUCT_SHA);
const output=process.env.QA_OUTPUT??'tmp/rush83-live';
await mkdir(output,{recursive:true});
const urls=(process.env.QA_PUBLIC_URLS??'').split(',');
assert.deepEqual(urls,['https://yiictsc.github.io/math-rogue/','https://learning-rogue.yishigeict.chatgpt.site/']);
const storage='learning-rogue:licensed-pocket-wave:v1',id='lab/pocket-word-window-archive',prior='gym/pocket-breakout-v';
const compiled=await build({stdin:{contents:"export { pocketRound,pocketList } from './src/mini-games/after-school-rush/pocket/genreCatalog';",resolveDir:process.cwd()},write:false,bundle:true,platform:'node',format:'esm'});
const {pocketRound,pocketList}=await import('data:text/javascript;base64,'+Buffer.from(compiled.outputFiles[0].text).toString('base64'));
assert.equal(pocketList().length,83,'source pinned to deployed 83-game roster');
let seed;
for(let n=0;n<180000;n++)if(pocketRound(n,1).key===id){seed=n;break;}
assert(Number.isInteger(seed),'require genuine first mix rotation for Word Window');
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
  const label=i===0?'github-pages':'branded';
  const context=await browser.newContext({viewport:i===0?{width:1280,height:800}:{width:844,height:390},locale:'ja-JP',serviceWorkers:'block'});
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
    window.__rush83Audio=()=>({starts:[...starts],live:[...live].filter(x=>x.context.state==='running').map(x=>({id:id(x.context),kind:x instanceof AudioBufferSourceNode?'buffer':'osc',loop:!!x.loop,silentPrime:isSilentPrime(x),frequency:x.frequency?.value??null,paths:paths(x)})),
    audibleMedia:[...tracks].filter(x=>!x.paused&&!x.muted&&x.volume>0.01).map(x=>x.currentSrc||x.src)});
   },{storage,prior});
   const page=await context.newPage(),errors=[],loaded=new Map(),official=assets[i];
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
    await openRushLauncher(page);
    const tile=page.locator('button[data-mini-game-id=AFTER_SCHOOL_RUSH]');assert.equal(await tile.count(),1);
    await tile.click();await chooseRushProblems(page);
    await page.getByRole('heading',{name:'ミニゲームラッシュ',exact:true}).waitFor({timeout:30000});
   };
   const proof=name=>page.screenshot({path:join(output,label+'-'+name+'.png'),timeout:10000});
   const library=()=>page.getByRole('button',{name:'図鑑',exact:true}).click();
   const card=page.locator('[data-asr-library-entry="'+id+'"]');
   const read=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)||'null'),storage);
   const fullRecord=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)||'null'),wordSave);
   const host=page.locator('.word-window-archive');
   const frame=page.locator('.asr-native-cabinet');
   const audio=()=>page.evaluate(()=>window.__rush83Audio());
   const freeze=async()=>{const now=await page.evaluate(()=>Date.now());await page.clock.pauseAt(new Date(now+300));};
   const enableClock=async()=>{
    await page.clock.install({time:new Date('2026-12-01T00:00:00Z')});
    await page.clock.pauseAt(new Date('2026-12-01T00:00:02Z'));
   };
   const reach=async(fn,label,limit=240)=>{
    for(let j=0;j<limit;j++){if(await fn())return;await page.clock.runFor(25);if(j%8===0)await sleep(18);}
    throw Error('Did not reach '+label);
   };
   const hold=async bit=>{const key=wordKeys[bit];await page.keyboard.down(key);return ()=>page.keyboard.up(key);};
   const word=wordDriver({host,hold,reach,advance:ms=>page.clock.runFor(ms)});
   await launcher();await library();
   assert.equal(await page.locator('[data-asr-library-entry]').count(),83);
   assert.equal(await page.locator('[data-asr-library-entry="yard/pocket-dusk-span-relay"]').count(),0,'held candidate excluded');
   assert(await card.isDisabled());assert.match(await card.innerText(),/Hangman/);assert.equal(await fullRecord(),null);
   assert.deepEqual((await read()).entries,{[prior]:{best:7}});
   await page.getByRole('button',{name:/タイトルへ/}).click();
   await page.evaluate(seed=>{window.__restoreRNG=Math.random;Math.random=()=>seed/2**32;},seed);
   await enableClock();await startRushMix(page);
   await page.evaluate(()=>{Math.random=window.__restoreRNG;delete window.__restoreRNG;});
   await reach(async()=>await frame.getAttribute('data-asr-phase')==='play','natural Word Window short');
   assert.equal(await frame.getAttribute('data-asr-entry'),id,'actual seeded launch reaches the real short game');
   await word.want('scene','field');await word.want('phase',0);await host.focus();
   const [a,b,c]=wordRiddles[8].answer;
   await word.guess(a);await word.want('revealed',9);await word.guess(b);await word.want('revealed',11);
   assert.equal((await read()).entries[id],undefined,'incomplete word stays locked');
   await word.guess(c);await word.want('phase',1);await word.want('revealed',15);
   await reach(async()=>!!(await read()).entries[id],'real completed word earns archive');
   assert.equal(await fullRecord(),null,'short does not overwrite full-game save');
   await proof('earned-archive');
   await page.clock.resume();await launcher();await library();assert(!(await card.isDisabled()));
   await card.click();await freeze();await word.want('scene','title');await host.focus();
   await word.press(16);await word.want('scene','select');await word.press(16);await word.want('scene','field');
   let before=0;
   const [aa,bb,cc]=wordRiddles[0].answer;
   // The actual answer, not menu navigation or its sound, defines the measured cabinet window.
   await word.guess(bb,async()=>{await sleep(720);before=(await audio()).starts.length;});await word.want('revealed',10);
   await reach(async()=>(await audio()).starts.slice(before).some(row=>row.kind==='osc'&&[311,466,523].includes(row.frequency)&&row.state==='running'&&row.paths.some(p=>p.at(-1)>0.01)),'real Word Window own sound');
   const sound=await audio(),fresh=sound.starts.slice(before);
   const owned=new Set(fresh.filter(row=>row.kind==='osc'&&[311,466,523].includes(row.frequency)&&row.paths.some(p=>p.at(-1)>0.01)).map(row=>row.id));
   assert.equal(owned.size,1,'one native cabinet audio context');
   const mixed=[...sound.live.filter(row=>!owned.has(row.id)),...fresh.filter(row=>!owned.has(row.id))];
   const audibleUnrelated=mixed.filter(row=>!row.silentPrime&&row.paths.some(p=>p.reduce((a,b)=>a*b,1)>.009));
   const silentPrimes=mixed.filter(row=>row.silentPrime).length;
   console.log('Audio measured',label,JSON.stringify({native:[...owned],silentPrimes,mixed,html:sound.audibleMedia}));
   assert.deepEqual(audibleUnrelated,[], 'unrelated WebAudio remains muted during the actual answer');
   assert.deepEqual(sound.audibleMedia,[],'no other HTML media behind cabinet');
   await word.guess(aa);await word.want('revealed',11);
   await word.guess(cc);await word.want('phase',1);await word.want('revealed',15);
   const points=await word.n('score');assert(points>300);
   assert.deepEqual(await fullRecord(),{unlocked:2,best:points});await proof('full-clear');
   await page.getByRole('button',{name:'図鑑にもどる',exact:true}).click();
   await reach(()=>card.evaluate(node=>document.activeElement===node),'common archive Back restores focus',120);
   await page.clock.resume();await launcher();await library();await card.click();await freeze();await word.want('scene','title');await word.want('unlocked',2);
   await host.focus();
   await word.press(16);await word.want('scene','select');await word.press(2);await word.want('selection',1);
   await word.press(16);await word.want('scene','field');await word.want('stage',1);await word.want('revealed',0);
   assert.deepEqual(await fullRecord(),{unlocked:2,best:points});
   assert.deepEqual((await read()).entries[prior],{best:7},'prior save preserved');
   await proof('saved-page-two');
   const seen={};
   for(const [url,shaExpected] of official){
    if(url.endsWith('COPYING.txt')||url.endsWith('SOURCE.txt')||url.endsWith('BUILD.txt'))continue;
    assert(loaded.has(url),'actual Chrome loaded approved asset '+url);
    const body=await loaded.get(url);assert.equal(body,shaExpected,'actual Chrome response bytes '+url);seen[url]=body;
   }
   assert.deepEqual(errors,[]);
   const report={label,root,seed,roster:83,earned:true,page2:true,points,audio:'own only',silentPrimes,seen};
   assertions.push(report);
   console.log('PASS #83 public',JSON.stringify(report));
  }finally{await context.close();}
 }
}finally{
 await browser.close();
 await writeFile(join(output,'word-window-public-report.json'),JSON.stringify(assertions,null,2)+'\n');
}
assert.equal(assertions.length,2);
