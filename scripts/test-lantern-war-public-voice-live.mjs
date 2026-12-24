import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {createServer} from 'vite';
import {chromium} from 'playwright';
import {openRushLauncher,chooseRushProblems} from './fixtures/rush-title-navigation.mjs';

const base=process.env.LIVE_ORIGIN;
assert(['https://yiictsc.github.io/math-rogue/','https://learning-rogue.yishigeict.chatgpt.site/'].includes(base));
const revision='c2ad395028a4ab2a84cb81f22185da288ca0cbed';
const origin=new URL(base).origin;
const expectedManifest=await fs.readFile('public/android-asset-pack-manifest.json');
const bank=JSON.parse(await fs.readFile('src/mini-games/lantern-war/enemyGrowthVoiceBank.generated.json','utf8'));
const receipt=JSON.parse(await fs.readFile('assets/lantern-war/enemy-growth-voices/qualified-growth-receipt.json','utf8'));
assert.equal(bank.length,988);assert.equal(receipt.accepted.length,88);
const digest=b=>createHash('sha256').update(b).digest('hex');
const jsonDigest=x=>digest(JSON.stringify(x));
const gitBlob=b=>createHash('sha1').update(Buffer.from('blob '+b.length+'\0')).update(b).digest('hex');
const scoped=p=>/^sfx\/enemy-voices(?:-vacation)?\//.test(p)||p.startsWith('sfx/lantern-war/growth/');
function liveUrl(path){return new URL(path+'?voiceRelease='+revision.slice(0,12),base).href;}
async function getBytes(path){const result=await fetch(liveUrl(path),{headers:{'cache-control':'no-cache'},signal:AbortSignal.timeout(25000)});
 assert(result.ok,path+' HTTP '+result.status);return {buffer:Buffer.from(await result.arrayBuffer()),mime:result.headers.get('content-type')};}

let ready=false;
for(let n=0;n<18;n++){
 try{const x=await getBytes('android-asset-pack-manifest.json');if(x.buffer.equals(expectedManifest)){ready=true;break;}console.log('Waiting for exact c2ad manifest',digest(x.buffer));}
 catch(e){console.log('Waiting for deployed public manifest:',String(e).slice(0,200));}
 if(n<17)await new Promise(r=>setTimeout(r,30000));
}
assert(ready,base+' exact deployed manifest never became ready');
const live=JSON.parse(expectedManifest);
const files=Object.values(live.packs).flatMap(p=>p.files);
const indexed=new Map(files.map(x=>[x.path,x]));
for(const row of bank){const file=indexed.get(row.path);assert(file,row.path);assert.equal(file.sha256,row.sha256);}
assert.equal(files.filter(x=>scoped(x.path)).length,988);
assert.equal(jsonDigest(Object.fromEntries(Object.entries(live.packs).map(([id,p])=>[id,p.files.filter(f=>!scoped(f.path))]))),'52a934d26d878b5b50db859ead4e2e0ac0bc700322f6423540d3ab0e5dd75c1d');
const ace=files.filter(f=>f.path.startsWith('bgm-new/')&&f.path.includes('/ace/'));
const sfx=files.filter(f=>f.path.startsWith('sfx/gakuro-monsters/'));
assert.equal(ace.length,140);assert.equal(sfx.length,22);
assert.equal(jsonDigest(ace),'1fdf42c2f0860abc2946699426d93648ca5f76f6151a36fd4b5b608fe31ccf6d');
assert.equal(jsonDigest(sfx),'0309e0b1e7f4de8bf4c21022c3a845689031a88efa8676d516e0e624db43f5ad');
console.log('PASS exact public manifest',digest(expectedManifest),'900 approved old + 88 growth; unrelated file records unchanged; ACE 140 and academic monster SFX 22 unchanged');

const removedOnly=String(await fs.readFile('src/services/audioService.ts','utf8'))
 .replace("import {lanternWarAddedVoice} from '../mini-games/lantern-war/enemyGrowthVoices';\n",'')
 .replace('||lanternWarAddedVoice(id)||Object.values(lanternVoiceManifest','||Object.values(lanternVoiceManifest');
assert.equal(gitBlob(Buffer.from(removedOnly)),'a9e61b1ba656b58870494aeb9319114e3c705c0e');
for(const [p,sha] of Object.entries({'src/rpg/conversationSpeech.ts':'d965bfed67fa090e4da082aff4338abc2a0bd672','src/three/protagonistCatalog.ts':'e27f726b4c7957332104700ab51f5a5db9f17fc6','src/mini-games/pixel-rpg/battleVoice.ts':'29312fb3dfbef59c22433d78268c732ebb6247c6','src/mini-games/pixel-rpg/catalog.ts':'d95872984de96a795f05f4291dcd967b0273f81f'}))assert.equal(gitBlob(await fs.readFile(p)),sha,p);
console.log('PASS pinned prior elementary mute/source preserved; new deployment adds only two Lantern lookup lines to shared AudioService');

const oldPaths=['sfx/enemy-voices/high-school/hs_02/attack.ogg','sfx/enemy-voices/high-school/hs_02/defeat.ogg','sfx/enemy-voices-vacation/high-school/hs_02/skill.ogg','sfx/enemy-voices-vacation/high-school/hs_02/defeat.ogg'];
const remote=[...receipt.accepted.map(c=>c.path),...oldPaths];
let total=0;
for(let i=0;i<remote.length;i+=4){
 await Promise.all(remote.slice(i,i+4).map(async p=>{const row=indexed.get(p);const {buffer,mime}=await getBytes(p);assert.equal(buffer.subarray(0,4).toString(),'OggS',p);assert.equal(buffer.length,row.size,p);assert.equal(digest(buffer),row.sha256,p);assert(/ogg|octet-stream|audio\//i.test(mime??''),p+' mime '+mime);total+=buffer.length;}));
}
console.log('PASS live HTTPS',remote.length,'exact real OGG files',total,'bytes, 88 new and 4 representative old');
const html=(await getBytes('')).buffer;
console.log('Public document exact SHA',digest(html),'bytes',html.length);
// Production deployment may minimize attribute quoting or use an inline
// bootstrap. Verify the real loaded module in Chromium, not a regex guess.

const v=await createServer({configFile:false,logLevel:'error',optimizeDeps:{noDiscovery:true,entries:[]},server:{middlewareMode:true,watch:null,hmr:false}});
const fixtures={};
try{
 const E=await v.ssrLoadModule('/src/mini-games/lantern-war/engine.ts'),R=await v.ssrLoadModule('/src/mini-games/lantern-war/enemyRoster.ts'),I=await v.ssrLoadModule('/src/mini-games/lantern-war/endless.ts');
 assert.equal(R.CAMPAIGN_ENEMIES.length,190);assert.equal(R.VACATION_ENEMIES.length,170);assert.equal(R.ENDLESS_ENEMIES.length,360);assert(!R.ENDLESS_ENEMIES.some(e=>/enemy-high-school-special-(azuki|dodomedesu|genzo)/.test(e.id)));
 for(const mode of ['normal','vacation']){
  const vac=mode==='vacation',actors=vac?['aster','dungeons2-flora']:['aster'];
  const s=E.newCampaign('aster');s.recruited=actors;s.formations=[{slots:[...actors,...Array(6-actors.length).fill(null)]},{slots:Array(6).fill(null)},{slots:Array(6).fill(null)}];
  for(const actor of actors){s.xp[actor]=95;s.tactics[actor]=[{skill:'strike',condition:'always',target:'front'}];}
  if(vac){s.chapter=17;s.cleared=[17];assert(I.startEndless(s,1234));}
  s.phase='battle';const battle=vac?I.makeEndlessBattle(s):E.createBattle(s);s.battle=battle;
  const ally=battle.squads.find(x=>x.team==='ally'),foe=battle.squads.find(x=>x.team==='enemy'),prototype=foe.members[0];
  const actor='enemy-high-school-humanoid-2'+(vac?'-vacation':'');const e=R.warEnemy(actor);
  foe.members=[{...prototype,uid:'live-proof-enemy',hero:actor,name:e.name,weapon:e.weapon,hp:26,maxHp:26,atk:8,def:4,speed:35}];
  for(const f of ally.members)Object.assign(f,{hp:100,maxHp:100,atk:80,def:30,speed:10});
  battle.squads=[ally,foe];battle.pending=[ally.id,foe.id];battle.paused=true;s.checkpoint=null;s.studyPending=false;
  const verify=structuredClone(s);assert(E.startEncounter(verify));const events=verify.battle.encounter.events;
  const hit=events.find(x=>x.actorHero===actor&&x.damage>0);assert(hit);assert.equal(verify.battle.encounter.winner,'ally');
  const expected=[bank.find(x=>x.actor===actor&&x.action===(hit.skill?'skill':'attack')).path,bank.find(x=>x.actor===actor&&x.action==='defeat').path,...actors.map(p=>bank.find(x=>x.actor===p&&x.action==='growth-2').path)];
  assert.equal(E.encounterRewards(verify).filter(x=>x.next>x.old).length,actors.length);
  fixtures[mode]={save:JSON.stringify(s),expected};
 }
 console.log('PASS shipped roster exact, 190 campaign/170 vacation/360 total, six excluded special variants; real engine fixtures produce victory and growth');
}finally{await v.close();}

const browser=await chromium.launch({args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 for(const mode of ['normal','vacation']){
  const {save,expected}=fixtures[mode];
  const context=await browser.newContext({viewport:{width:1280,height:800},locale:'ja-JP',serviceWorkers:'block'});
  await context.route(/^https?:\/\//,route=>[origin,'https://yiictsc.github.io','https://learning-rogue.yishigeict.chatgpt.site'].includes(new URL(route.request().url()).origin)?route.continue():route.abort());
  await context.addInitScript(({save,origin})=>{
   if(location.origin!==origin)return;
   localStorage.setItem('pixel_spire_first_adventure_started_v1','true');
   localStorage.setItem('pixel_spire_student_profile_v1',JSON.stringify({grade:'小学5年生',name:'',schoolYear:2026}));
   localStorage.setItem('learning_rogue_online_ranking_initial_prompt_declined_v1','1');
   localStorage.setItem('pixel_spire_language_mode_v1','JAPANESE');
   localStorage.setItem('learning-rogue:lantern-war:v1',save);
   Math.random=()=>.99;
   const important=url=>/\/sfx\/(?:enemy-voices(?:-vacation)?\/|lantern-war\/growth\/)/.test(String(url));
   window.__warLiveProof=[];const log=(url,phase)=>{if(important(url))window.__warLiveProof.push({url:String(url),phase,t:performance.now()});};
   const RealAudio=window.Audio;
   window.Audio=function(...args){const a=new RealAudio(...args);a.addEventListener('playing',()=>log(a.currentSrc||a.src,'playing'));a.addEventListener('ended',()=>log(a.currentSrc||a.src,'ended'));return a;};window.Audio.prototype=RealAudio.prototype;
   const fetch0=window.fetch.bind(window),bytes=new WeakMap(),buffers=new WeakMap();
   window.fetch=async(...args)=>{const resp=await fetch0(...args),url=typeof args[0]==='string'?args[0]:args[0]?.url||resp.url;if(important(url)){const arrayBuffer=resp.arrayBuffer.bind(resp);resp.arrayBuffer=async()=>{const a=await arrayBuffer();bytes.set(a,url);return a;};}return resp;};
   for(const Constructor of [window.AudioContext,window.webkitAudioContext].filter(Boolean)){
    const proto=Constructor.prototype,decode=proto.decodeAudioData;
    proto.decodeAudioData=function(a,...args){const url=bytes.get(a),p=decode.call(this,a,...args);if(url&&p?.then)return p.then(b=>{buffers.set(b,url);log(url,'decoded');return b;});return p;};
   }
   const source=window.AudioBufferSourceNode?.prototype;
   if(source){const start=source.start;source.start=function(...args){const url=buffers.get(this.buffer);if(url){log(url,'playing');this.addEventListener('ended',()=>log(url,'ended'));}return start.apply(this,args);};}
  },{save,origin});
  const page=await context.newPage();page.setDefaultTimeout(90_000);const errors=[],chunks=[],voices=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(/\/LanternWar-[^/]+\.js/.test(r.url()))chunks.push([r.url(),r.status()]);if(expected.some(p=>r.url().includes(p)))voices.push([r.url(),r.status()]);});
  await page.goto(base+'?adminDebug=1',{waitUntil:'domcontentloaded'});
  console.log('Actual document scripts',JSON.stringify(await page.locator('script[src]').evaluateAll(nodes=>nodes.map(s=>s.src))));
  await openRushLauncher(page);
  await page.locator('button[data-mini-game-id=LANTERN_WAR]').click();
  await chooseRushProblems(page);
  await page.locator('.lw-title').waitFor();
  await page.getByRole('button',{name:/旅の続きを開く/}).click();
  await page.getByRole('button',{name:'戦闘開始',exact:true}).click();
  await page.locator('.lw-combat-end').waitFor({timeout:120_000});
  await page.waitForFunction(paths=>paths.every(p=>window.__warLiveProof.some(e=>e.url.includes(p)&&e.phase==='playing')&&window.__warLiveProof.some(e=>e.url.includes(p)&&e.phase==='ended')),expected,{timeout:120_000});
  const heard=await page.evaluate(()=>window.__warLiveProof);
  for(const p of expected)assert(voices.some(([url,status])=>url.includes(p)&&[200,206,304].includes(status)),p);
  assert.deepEqual(errors,[]);assert(chunks.some(([,status])=>[200,304].includes(status)),'actual production LanternWar chunk');
  console.log('PASS public',base,mode,'real launcher, problem picker, saved encounter, victory and actual completed voice',JSON.stringify({expected,voices,heard,chunks}));
  await page.getByRole('button',{name:'戦場へ戻る',exact:true}).click();
  await context.close();
 }
}finally{await browser.close();}
console.log('PASS full public voice proof',base);
