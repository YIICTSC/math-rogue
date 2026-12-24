import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {createServer} from 'vite';
import {build} from 'esbuild';
const expectedGrowth=Number(process.env.LANTERN_EXPECT_GROWTH??88);
const files=JSON.parse(await readFile('src/mini-games/lantern-war/enemyGrowthVoiceBank.generated.json','utf8'));
const stages=JSON.parse(await readFile('public/android-asset-pack-manifest.json','utf8'));
const known=new Map(Object.values(stages.packs).flatMap(p=>p.files).map(f=>[f.path,f]));
const sha=b=>createHash('sha256').update(b).digest('hex');
const approved=new Map();
for(const p of ['docs/irodori-enemy-release-580.json','docs/irodori-enemy-release-320.json','docs/irodori-enemy-retakes-11-20261217.json']){
 const j=JSON.parse(await readFile(p,'utf8'));for(const c of j.accepted??j.entries)approved.set(c.path.replace(/^public\//,''),c.sha256);
}
assert.equal(files.length,900+expectedGrowth);
assert.equal(new Set(files.map(c=>c.id)).size,files.length);
assert.equal(new Set(files.map(c=>c.actor+'\n'+c.action)).size,files.length);
assert.equal(new Set(files.map(c=>c.path)).size,files.length);
const receipts=files.filter(c=>c.source==='approved-enemy');assert.equal(receipts.length,900);
const mediaHashes=new Set();
for(const c of files){
 assert.match(c.id,/^[a-f0-9]{20}$/);assert.match(c.sha256,/^[a-f0-9]{64}$/);
 assert(!c.actor.startsWith('elementary-'));assert(c.duration>.2&&c.duration<10);
 const bytes=await readFile('public/'+c.path);assert.equal(sha(bytes),c.sha256,c.path);assert.equal(bytes.subarray(0,4).toString(),'OggS');
 if(c.source==='approved-enemy')assert.equal(c.sha256,approved.get(c.path),c.path+' previous user-approved asset untouched');
 else {assert.equal(c.source,'irodori-growth');assert(c.text?.length>=3);}
 mediaHashes.add(c.sha256);
 if(process.env.LANTERN_REQUIRE_ANDROID==='1'){assert.equal(known.get(c.path)?.sha256,c.sha256,c.path+' Android SHA');assert.equal(known.get(c.path)?.size,bytes.length,c.path+' Android size');}
}
assert.equal(mediaHashes.size,files.length,'no duplicated recording bytes disguised as different voices');
if(expectedGrowth===88){
 const receipt=JSON.parse(await readFile('assets/lantern-war/enemy-growth-voices/qualified-growth-receipt.json','utf8'));
 const media=JSON.parse(await readFile('src/generated/miniGameMediaIndex.json','utf8'));
 assert.equal(receipt.model,'Aratako/Irodori-TTS-v4.1-Small');assert.equal(receipt.revision,'2b28324dc263ed5e6638b3cf3dd94c82ead07b4b');assert.equal(receipt.steps,40);
 assert.equal(receipt.accepted.length,88);assert.equal(new Set(receipt.accepted.map(c=>c.actor)).size,44);
 for(const c of receipt.accepted){const row=files.find(r=>r.actor===c.actor&&r.action===c.action);assert(row);assert.equal(c.sha256,row.sha256);assert.equal(c.path,row.path);assert.equal(c.text,row.text);assert(c.qualification.raw.passed&&c.qualification.ogg.passed&&c.qualification.register_ok);assert(c.yin.reference[1]>=4&&c.yin.voice[1]>=4);assert.match(c.referenceGitBlob,/^[0-9a-f]{40}$/);assert.equal(media.audio.filter(p=>p===c.path).length,1,c.path+' indexed exactly once');}
}
const server=await createServer({configFile:false,logLevel:'error',optimizeDeps:{noDiscovery:true,entries:[]},server:{middlewareMode:true,watch:null,hmr:false}});
const storage=new Map();globalThis.localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,String(v)),removeItem:k=>storage.delete(k)};
let clipA,clipB,clipD,realGrowth=[];
try{
 const R=await server.ssrLoadModule('/src/mini-games/lantern-war/enemyRoster.ts'),E=await server.ssrLoadModule('/src/mini-games/lantern-war/engine.ts'),I=await server.ssrLoadModule('/src/mini-games/lantern-war/endless.ts'),B=await server.ssrLoadModule('/src/mini-games/lantern-war/enemyGrowthVoices.ts'),C=await server.ssrLoadModule('/src/mini-games/lantern-war/combatVoicePlan.ts'),L=await server.ssrLoadModule('/src/mini-games/lantern-war/battleVoiceClips.ts'),H=await server.ssrLoadModule('/src/mini-games/lantern-war/roster.ts');
 const forbidden=/enemy-high-school-special-(?:azuki|dodomedesu|genzo)/;
 assert.equal(R.CAMPAIGN_ENEMIES.length,190);assert.equal(R.VACATION_ENEMIES.length,170);assert.equal(R.ENDLESS_ENEMIES.length,360);
 assert.equal(new Set(R.ENDLESS_ENEMIES.map(e=>e.id)).size,360);assert(!R.ENDLESS_ENEMIES.some(e=>forbidden.test(e.id)));
 let humanoids=0,routed=0;
 for(const e of R.ENDLESS_ENEMIES){
  if(e.kind==='humanoid')humanoids++;
  for(const action of ['spawn','attack','defense','skill','damage','defeat']){
   const c=B.lanternWarEnemyVoice(e.id,action);
   if(e.kind!=='humanoid'){assert.equal(c,undefined,e.id+' no human speech');continue;}
   assert(c,e.id+' '+action);const profile=(e.theme==='high-school'?'hs':'mg')+'_'+String(e.index).padStart(2,'0');
   assert.equal(c.path,'sfx/enemy-voices'+(e.vacation?'-vacation':'')+'/'+e.theme+'/'+profile+'/'+action+'.ogg');
   assert.equal(c.actor,e.id);assert.equal(B.lanternWarAddedVoice(c.id).path,c.path);assert(c.text);
   routed++;
  }
 }
 assert.equal(humanoids,150);assert.equal(routed,900);
 const id='enemy-high-school-humanoid-2',vac=id+'-vacation';
 clipA=B.lanternWarEnemyVoice(id,'attack');clipB=B.lanternWarEnemyVoice(vac,'skill');clipD=B.lanternWarEnemyVoice(vac,'defeat');
 assert.notEqual(clipA.id,B.lanternWarEnemyVoice(vac,'attack').id);
 assert.equal(B.lanternWarEnemyVoice('enemy-0','attack').path,'sfx/enemy-voices/magic/mg_00/attack.ogg');
 assert.equal(B.lanternWarEnemyVoice('enemy-unknown','attack'),undefined);
 assert.equal(L.battleVoiceClip(vac,'technique',undefined,'unknown').path,clipB.path);
 assert.equal(L.battleVoiceClip('enemy-unknown','ultimate'),undefined);
 const mk=(actor,target,mods={})=>({actor:actor+'-uid',target:target+'-uid',actorHero:actor,targetHero:target,damage:10,crit:false,skill:false,heal:false,passive:false,name:'攻撃',hp:20,...mods});
 assert.equal(C.selectCombatVoiceCues(mk(id,'aster'),1,[])[0].id,clipA.id);
 assert.equal(C.selectCombatVoiceCues(mk(vac,'aster',{skill:true,name:'裂界の奥義'}),1,[])[0].id,clipB.id);
 assert.equal(C.selectCombatVoiceCues(mk(vac,vac,{damage:0,name:'庇う・前衛の誓い'}),1,[])[0].action,'defense');
 assert(C.selectCombatVoiceCues(mk('aster',vac,{hp:0}),1,[]).some(c=>c.id===clipD.id));
 assert.equal(C.selectCombatVoiceCues(mk(vac,vac,{passive:true,name:'熾火の継続ダメージ'}),1,[])[0].action,'damage');
 assert.equal(C.selectCombatVoiceCues(mk(vac,vac,{passive:true,name:'熾火の継続ダメージ',hp:0}),1,[])[0].action,'defeat');
 assert.deepEqual(C.selectCombatVoiceCues(mk(vac,'aster',{passive:true,name:'波及する光'}),1,[]),[]);
 assert(!C.selectCombatVoiceCues(mk('enemy-magic-milestone-5','aster'),1,[]).some(c=>c.path.startsWith('sfx/enemy-voices')));
 assert.equal(H.HEROES.length,44);
 for(const h of H.HEROES){
   const a=B.lanternWarGrowthVoice(h.id,()=>0),b=B.lanternWarGrowthVoice(h.id,()=>.9999);
   if(expectedGrowth===88){assert(a&&b,h.id);assert.notEqual(a.id,b.id,h.id+' both variants');assert.equal(a.actor,h.id);assert.equal(b.actor,h.id);assert.equal(a.action,'growth-1');assert.equal(b.action,'growth-2');assert.notEqual(a.text,b.text);realGrowth.push(a);}
   else assert(!a&&!b,h.id+' no unqualified placeholder');
 }
 assert.equal(B.lanternWarGrowthVoice('elementary-warrior'),undefined);
 if(expectedGrowth===88){const result=C.selectResultVoiceCues('aster','ally',[{hero:'aster',old:1,next:2},{hero:'lyra',old:2,next:3},{hero:'lyra',old:2,next:3},{hero:'mio',old:3,next:3}],()=>.999);
 assert.equal(result.length,3);assert.equal(result[1].id,B.lanternWarGrowthVoice('aster',()=>.999).id);assert.equal(result[2].id,B.lanternWarGrowthVoice('lyra',()=>.999).id);assert.equal(C.selectResultVoiceCues('aster','enemy',[{hero:'aster',old:1,next:2}],()=>0).length,1);}
 const actualSeen=new Set();
 for(let chapter=0;chapter<18;chapter++){const s=E.newCampaign('aster');s.chapter=chapter;const b=E.createBattle(s);for(const q of b.squads.filter(q=>q.team==='enemy'))for(const fighter of q.members){assert(!forbidden.test(fighter.hero));actualSeen.add(fighter.hero);}}
 assert.equal(actualSeen.size,190);
 const voyage=E.newCampaign('aster');voyage.chapter=17;voyage.cleared=[17];I.startEndless(voyage,1234);const seaSeen=new Set();
 for(let depth=1;depth<=500;depth++){voyage.endless.depth=depth;const b=I.makeEndlessBattle(voyage);for(const q of b.squads.filter(q=>q.team==='enemy'))for(const fighter of q.members){assert(!forbidden.test(fighter.hero));seaSeen.add(fighter.hero);}}
 assert.equal(seaSeen.size,360);
 // Saved combat and checkpoint migration. UID bindings must stay unchanged
 // so the precomputed final HP and finished-encounter award remain valid.
 const oldIds=['azuki','dodomedesu','genzo'].flatMap((name,i)=>[false,true].map(vacation=>({id:'enemy-high-school-special-'+name+(vacation?'-vacation':''),name:['あずき','ドドメデス','ゲンゾー'][i],weapon:['sword','lance','axe'][i]})));
 const s=E.newCampaign('aster');s.phase='battle';s.battle=E.createBattle(s);const ally=s.battle.squads.find(q=>q.team==='ally'),enemy=s.battle.squads.find(q=>q.team==='enemy'),seed=enemy.members[0];
 enemy.members=oldIds.map((r,i)=>({...seed,uid:'legacy-'+i,hero:r.id,name:r.name,weapon:r.weapon,slot:i,hp:10+i,maxHp:20+i,ap:i%3,pp:1,atk:13+i,def:5+i,speed:9+i}));
 const snapshot=structuredClone(enemy.members);s.battle.log.push(...oldIds.map(r=>r.name+' の交戦'));s.battle.pending=[ally.id,enemy.id];assert(E.startEncounter(s));
 // Every retired actor/target is represented in a historical event fixture.
 s.battle.encounter.events=oldIds.map((r,i)=>({...mk(r.id,r.id,{name:'援護・'+r.name}),actor:'legacy-'+i,target:'legacy-'+i}));
 s.checkpoint=structuredClone(s.battle);assert(E.saveCampaign(s));
 const resumed=E.loadCampaign();assert(resumed&&resumed.battle&&resumed.checkpoint);
 for(const b of [resumed.battle,resumed.checkpoint]){
   const q=b.squads.find(q=>q.id===enemy.id);assert.deepEqual(q.members.map(x=>x.uid),snapshot.map(x=>x.uid));
   for(const [i,x] of q.members.entries()){
    const original=snapshot[i],d=R.replacementForRetiredWarEnemy(original.hero);
    assert(d);assert.equal(x.hero,d.id);assert.equal(x.name,d.name);assert.equal(x.weapon,original.weapon);
    for(const key of ['hp','maxHp','atk','def','speed','slot','ap','pp'])assert.equal(x[key],original[key],key);
   }
   assert(b.encounter.final.every(x=>!forbidden.test(x.hero)));
   for(const v of b.encounter.events){assert(!forbidden.test(v.actorHero));assert(!forbidden.test(v.targetHero));assert(!/あずき|ドドメデス|ゲンゾー/.test(v.name));}
   assert(!b.log.some(l=>/あずき|ドドメデス|ゲンゾー/.test(l)));
 }
 const finished=structuredClone(resumed);assert(E.finishEncounter(finished));assert.equal(finished.battle.encounter,null);
 console.log('PASS 190 campaign/170 vacation/360 actual reachable, six retired IDs migrated in battle/checkpoint/final/event/UID/stat/save and finish; 150 exact humanoid voices / 900 previous approved SHA; '+expectedGrowth+' new growth lines; actual indexed standard/vacation identity and old aliases.');
}finally{await server.close();}
// Independently prove the real queue/router functions with an async fake
// transport. This validates completion ordering, not actual audio playback.
const calls=[],pending=[];let enabled=true,stops=0;
globalThis.__voiceTransport={canPlayConversationVoice:()=>enabled,stopLanternWarVoices:()=>{stops++;for(const done of pending.splice(0))done(true);},playLanternWarVoiceFile:(id,overlap)=>{calls.push({id,overlap});return new Promise(done=>pending.push(done));}};
globalThis.window=new EventTarget();globalThis.document=new EventTarget();
const out=await build({entryPoints:['src/mini-games/lantern-war/voices.ts'],bundle:true,platform:'node',format:'esm',write:false,define:{'import.meta.env':JSON.stringify({BASE_URL:'/',VITE_APP_PLATFORM:''})},plugins:[{name:'voice-transport-fixture',setup(b){b.onResolve({filter:/services\/audioService$/},()=>({path:'voice-transport',namespace:'test'}));b.onLoad({filter:/.*/,namespace:'test'},()=>({contents:'export const audioService=globalThis.__voiceTransport;'}));}}]});
const V=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString('base64'));
const settle=()=>new Promise(r=>setImmediate(r));
V.beginLanternBattleVoice();
const run=V.playLanternBattleCues([clipA,clipB],'hit');assert.equal(calls.length,1);assert.deepEqual(calls[0],{id:clipA.id,overlap:false});
assert.equal(await V.playLanternBattleCues([clipD],'fast-next'),false);assert.equal(calls.length,1);
pending.shift()(true);await settle();assert.equal(calls.length,2);assert.deepEqual(calls[1],{id:clipB.id,overlap:false});pending.shift()(true);assert.equal(await run,true);
assert.equal(await V.playLanternBattleCues([clipD],'hit'),false);assert.equal(calls.length,2);
const resultCues=expectedGrowth===88?[clipA,...realGrowth.slice(0,3)]:[clipA,clipB,clipD];
const result=V.playLanternResultCues(resultCues,'result');for(let i=0;i<resultCues.length;i++){await settle();assert.equal(calls.at(-1).id,resultCues[i].id);assert.equal(pending.length,1);pending.shift()(true);}assert.equal(await result,true);
const before=calls.length;assert.equal(await V.playLanternResultCues(resultCues,'result'),false);assert.equal(calls.length,before);
const interrupted=V.playLanternResultCues(resultCues,'next-result');assert.equal(pending.length,1);enabled=false;window.dispatchEvent(new Event('learning-rogue:sports-voice-muted'));globalThis.__voiceTransport.stopLanternWarVoices();enabled=true;assert.equal(await interrupted,false);assert.equal(calls.length,before+1,'muted queue does not resume after unmute');
const closing=V.playLanternResultCues(resultCues,'close-result');V.stopLanternVoice();assert.equal(await closing,false);assert.equal(calls.length,before+2,'leaving screen cancels later growth');
const skipped=V.playLanternBattleCues([clipA,clipB],'skipped-event');assert.equal(pending.length,1);
const skipResult=V.playLanternResultCues([clipD],'skip-result');assert.equal(pending.length,0,'old transport stopped before result');
assert.equal(await skipped,false);await settle();assert.equal(pending.length,1);assert.equal(calls.at(-1).id,clipD.id);pending.shift()(true);assert.equal(await skipResult,true);
assert(calls.every(c=>c.overlap===false));assert(stops>2);
console.log('PASS ordered real-completion queue, multiple distinct growths, result dedupe, speed contention, mute then unmute, exit cancellation; no overlap.');

if(process.env.LANTERN_REQUIRE_ANDROID==='1'){
 const out=await build({entryPoints:['src/utils/assetPaths.ts'],bundle:true,platform:'node',format:'esm',write:false,define:{'import.meta.env':JSON.stringify({BASE_URL:'/',VITE_APP_PLATFORM:'android',VITE_ANDROID_BUNDLED_ASSETS:'false'})}});
 const A=await import('data:text/javascript;base64,'+Buffer.from(out.outputFiles[0].text).toString('base64'));
 const installed={rootUrl:'http://127.0.0.1/proof-installed',installedVersions:Object.fromEntries(Object.entries(stages.packs).map(([id,p])=>[id,p.version]))};
 window.localStorage={getItem:k=>k===A.ANDROID_ASSET_PACK_STATE_KEY?JSON.stringify(installed):null};
 const routes=new Set();
 for(const c of files){
  const id=A.getAndroidAssetPackId(c.path),route=A.resolveDownloadedAndroidAssetUrl(c.path);
  assert(stages.packs[id].files.some(v=>v.path===c.path));assert.equal(route,installed.rootUrl+'/'+id+'/'+A.getAndroidAssetLocalFileName(c.path));
  assert(A.assetUrl(c.path).startsWith(route));assert(!routes.has(route),'unique installed asset URL');routes.add(route);
 }
 const sample=files.at(-1),sampleId=A.getAndroidAssetPackId(sample.path);installed.installedVersions[sampleId]='stale-proof-version';
 assert.equal(A.resolveDownloadedAndroidAssetUrl(sample.path),null);assert(A.assetUrl(sample.path).includes(sample.path),'out-of-date pack falls back to canonical hosted voice');
 console.log('PASS '+routes.size+' verified Android installed-pack voice URLs and stale-pack canonical fallback (physical device not claimed).');
}
