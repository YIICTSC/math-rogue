import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {setTimeout as sleep} from 'node:timers/promises';
import {chromium,webkit} from 'playwright';
import {build} from 'esbuild';
import {openRushLauncher,chooseRushProblems,startRushMix} from './fixtures/rush-title-navigation.mjs';

const manifest=JSON.parse(await readFile(process.env.QA_OFFICIAL_MANIFEST,'utf8'));
assert.equal(manifest.release,'95b4d08b6fcc8d9c52566a0bd22e583315b24f77');
assert.equal(manifest.release,process.env.QA_PUBLIC_PRODUCT_SHA);
const output=process.env.QA_OUTPUT??'tmp/rush-sound-live';
await mkdir(output,{recursive:true});
const urls=(process.env.QA_PUBLIC_URLS??'').split(',');
assert.deepEqual(urls,['https://yiictsc.github.io/math-rogue/','https://learning-rogue.yishigeict.chatgpt.site/']);
const engine=process.env.QA_BROWSER;
assert(['chromium','webkit'].includes(engine));
const touch=engine==='webkit', HOP='roof/hopper-spire-pilot', HOP_SAVE='learning-rogue:hopper-spire:v1';
const OFF='math-rogue-pocket-sound:'+HOP, MASTER='pixel_spire_app_settings_v1';
const compiled=await build({stdin:{contents:"export { pocketRound,pocketList } from './src/mini-games/after-school-rush/pocket/genreCatalog';",resolveDir:process.cwd()},write:false,bundle:true,platform:'node',format:'esm'});
const {pocketRound,pocketList}=await import('data:text/javascript;base64,'+Buffer.from(compiled.outputFiles[0].text).toString('base64'));
assert.equal(pocketList().length,109);
let seed;
for(let n=0;n<180000;n++)if(pocketRound(n,1).key===HOP){seed=n;break;}
assert(Number.isInteger(seed),'require genuine Hopper opening seed');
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
 return new Map(await Promise.all(manifest.requests.filter(r=>r.file.startsWith('assets/')||r.file.startsWith('arcade/hopper-pilot/')).map(fetchArtifact)));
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

const reports=[];
const browser=await (touch?webkit:chromium).launch(touch?{}:{args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 for(const [index,root] of urls.entries()){
  const label=(index===0?'pages':'branded')+'-'+engine;
  const viewport=touch?(index===0?{width:390,height:844}:{width:844,height:390}):{width:1280,height:800};
  const context=await browser.newContext({viewport,locale:'ja-JP',hasTouch:touch,isMobile:touch,serviceWorkers:'block'});
  try{
   await context.route(/^https?:\/\//,route=>new URL(route.request().url()).origin===new URL(root).origin?route.continue():route.abort());
   await context.addInitScript(()=>{
    localStorage.setItem('pixel_spire_first_adventure_started_v1','true');
    localStorage.setItem('pixel_spire_student_profile_v1',JSON.stringify({grade:'小学5年生',name:'',schoolYear:2026}));
    localStorage.setItem('learning_rogue_online_ranking_initial_prompt_declined_v1','1');
    localStorage.setItem('pixel_spire_language_mode_v1','JAPANESE');
    const live=new Set(),tracks=new Set(),edges=new WeakMap(),ctx=new WeakMap(),starts=[];
    let k=0;
    const initialValue=new WeakMap(), setAudioParam=AudioParam.prototype.setValueAtTime;
    AudioParam.prototype.setValueAtTime=function(value,at){
     if(!initialValue.has(this))initialValue.set(this,value);
     return setAudioParam.call(this,value,at);
    };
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
      const row={id:id(source.context),kind,loop:!!source.loop,silentPrime:isSilentPrime(source),frequency:source.frequency?.value??null,pitch:initialValue.get(source.frequency)??null,paths:paths(source),state:source.context.state};
      starts.push(row);
      live.add(source);source.addEventListener('ended',()=>live.delete(source),{once:true});
      return result;
     };
    }
    const realPlay=HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play=function(...args){tracks.add(this);return realPlay.apply(this,args);};
    window.__rushSoundAudio=()=>({starts:[...starts],live:[...live].filter(x=>x.context.state==='running').map(x=>({id:id(x.context),kind:x instanceof AudioBufferSourceNode?'buffer':'osc',loop:!!x.loop,silentPrime:isSilentPrime(x),frequency:x.frequency?.value??null,paths:paths(x)})),
    audibleMedia:[...tracks].filter(x=>!x.paused&&!x.muted&&x.volume>0.01).map(x=>x.currentSrc||x.src)});

   });
   const page=await context.newPage(),errors=[],loaded=new Map(),official=assets[index];
   const act=loc=>touch?loc.tap():loc.click();
   const mark=name=>page.screenshot({path:join(output,label+'-'+name+'.png'),timeout:12000});
   page.setDefaultTimeout(22000);
   page.on('pageerror',error=>errors.push(error.message));
   page.on('response',res=>{
    const q=new URL(res.url());q.search='';q.hash='';
    if(official.has(q.href)&&res.ok()&&!loaded.has(q.href))loaded.set(q.href,res.body().then(v=>sha(v),()=>null));
   });
   const target=new URL(root);target.searchParams.set('_proof',manifest.release.slice(0,12));
   async function launcher(){
    await page.goto(target.href,{waitUntil:'domcontentloaded',timeout:90000});
    await page.locator('#startup-status').waitFor({state:'hidden',timeout:90000});
    await openRushLauncher(page,act);
    const tile=page.locator('button[data-mini-game-id=AFTER_SCHOOL_RUSH]');
    assert.equal(await tile.count(),1,'real non-debug launcher retained');
    await act(tile);await chooseRushProblems(page,act);
    await page.getByRole('heading',{name:'ミニゲームラッシュ',exact:true}).waitFor({timeout:30000});
   }
   const library=()=>act(page.getByRole('button',{name:'図鑑',exact:true}));
   const card=page.locator('[data-asr-library-entry="'+HOP+'"]');
   const cabinet=page.locator('.asr-native-cabinet');
   const hopper=page.locator('.hopper-spire');
   const sound=page.getByRole('button',{name:'ゲーム音',exact:true});
   const back=page.getByRole('button',{name:'図鑑にもどる',exact:true});
   const audio=()=>page.evaluate(()=>window.__rushSoundAudio());
   const reaches=async(fn,what)=>{for(let n=0;n<135;n++){if(await fn())return;await sleep(40);}throw Error(label+' missing '+what);};
   const positive=row=>!row.silentPrime&&row.paths.some(path=>path.reduce((v,g)=>v*g,1)>.001);
   const nativeSpring=row=>row.kind==='osc'&&row.pitch===440&&row.state==='running'&&row.paths.some(p=>p.length===3&&p[0]>.001&&p.at(-1)>.01);

   async function beginSpire(embedded){
    await page.waitForFunction(embedded=>document.querySelector(embedded?'[data-spire-embedded]':'.hopper-spire')?.dataset.spireReady==='true',embedded);
    const down=hopper.locator('[data-dir="1"]');const d=await down.boundingBox();
    assert(d&&d.width>=43.95&&d.height>=43.95,'real control target ≥44px');
    const before=(await audio()).starts.length;
    if(touch)await down.tap();else{await page.keyboard.down('ArrowLeft');await sleep(35);await page.keyboard.up('ArrowLeft');}
    await page.waitForFunction(embedded=>document.querySelector(embedded?'[data-spire-embedded]':'.hopper-spire')?.dataset.spirePhase==='1',embedded);
    return before;
   }
   async function owned(before,mode){
    await reaches(async()=>(await audio()).starts.slice(before).some(nativeSpring),'audible real spring ('+mode+')');
    const heard=await audio(),fresh=heard.starts.slice(before), ids=new Set(fresh.filter(nativeSpring).map(row=>row.id));
    assert.equal(ids.size,1,'one scoped Hopper context ('+mode+')');
    assert.deepEqual([...heard.live,...fresh].filter(row=>!ids.has(row.id)&&positive(row)),[],'no unrelated audible WebAudio ('+mode+')');
    assert.deepEqual(heard.audibleMedia,[],'no HTML media competing during play ('+mode+')');
    return {mode,bus:[...ids],primes:fresh.filter(row=>row.silentPrime).length};
   }
   async function silent(before,mode){
    await sleep(260);
    const heard=await audio();
    assert.equal(heard.starts.slice(before).some(nativeSpring),false,mode+' blocks effects at the same actual spring');
    assert.deepEqual(heard.audibleMedia,[],'no HTML media competing while muted ('+mode+')');
   }

   await launcher();await library();
   assert.equal(await page.locator('[data-asr-library-entry]').count(),109);
   assert.equal(await page.locator('[data-asr-library-entry="yard/pocket-dusk-span-relay"]').count(),0);
   assert.equal(await card.isDisabled(),true,'Hopper archive starts genuinely locked');
   assert.equal(await page.evaluate(key=>localStorage.getItem(key),OFF),null,'clean default preference');
   await act(page.locator('.asr-top [data-gamepad-back]'));
   await page.evaluate(n=>{window.__restoreSoundRng=Math.random;Math.random=()=>n/2**32;},seed);
   await startRushMix(page,act);
   await page.evaluate(()=>{Math.random=window.__restoreSoundRng;delete window.__restoreSoundRng;});
   await cabinet.waitFor();assert.equal(await cabinet.getAttribute('data-asr-entry'),HOP,'real seeded run launches Hopper itself');
   let before=await beginSpire(true);
   const short=await owned(before,'short');
   assert.equal(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)||'null')?.encountered,HOP_SAVE),true,'real spring discovers the full archive');
   await mark('actual-short');

   await launcher();await library();assert(!(await card.isDisabled()));await act(card);
   before=await beginSpire(false);const full=await owned(before,'full');
   assert.equal(await sound.getAttribute('aria-pressed'),'true');await mark('actual-full');
   await act(sound);assert.equal(await sound.getAttribute('aria-pressed'),'false');
   assert.equal(await page.evaluate(key=>localStorage.getItem(key),OFF),'off');
   await act(back);await reaches(()=>card.evaluate(n=>document.activeElement===n),'Back focus');
   await launcher();await library();await act(card);before=await beginSpire(false);
   assert.equal(await sound.getAttribute('aria-pressed'),'false');await silent(before,'saved per-game mute after reload');
   await mark('preserved-local-mute');await act(sound);
   assert.equal(await sound.getAttribute('aria-pressed'),'true');

   // The application's saved global setting only; no mock audio or game state.
   await page.evaluate(key=>{const a=JSON.parse(localStorage.getItem(key)||'{}');localStorage.setItem(key,JSON.stringify({...a,seVolume:0}));},MASTER);
   await launcher();await library();await act(card);before=await beginSpire(false);
   assert.equal(await sound.getAttribute('aria-pressed'),'true');await silent(before,'global zero overrides local on');

   const seen={};
   for(const [u,expect] of official){
    if(u.endsWith('.txt'))continue;
    assert(loaded.has(u),'browser loaded official immutable asset '+u);
    assert.equal(await loaded.get(u),expect,'browser load matches official asset '+u);
    seen[u]=expect;
   }
   assert.deepEqual(errors,[]);
   reports.push({label,root,roster:109,seed,short,full,localMute:true,masterMute:true,seen});
   console.log('PASS live default sound',JSON.stringify(reports.at(-1)));
  }finally{await context.close();}
 }
}finally{
 await browser.close();
 await writeFile(join(output,'rush-sound-public-report.json'),JSON.stringify(reports,null,2)+'\n');
}
assert.equal(reports.length,2);
