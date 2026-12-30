import assert from 'node:assert/strict';
import {build} from 'esbuild';
const dir=process.cwd()+'/src/mini-games/school-trpg/adventure';
const contents=`export * from './battleHeroVoicePlan';export * from './battleHeroVoiceSchedule';export {trimFrontierBattleVoice} from './battleHeroVoicePcm';export {BATTLE_ART,battleTiming} from './battleFeedback';export {defaultFrontierHeroVoice} from './heroVoiceSettings';`;
const r=await build({stdin:{resolveDir:dir,contents,loader:'ts'},bundle:true,platform:'node',format:'esm',write:false});
const {battleHeroVoiceCandidate,battleHeroShout,battleVoiceSession,startBattleHeroCue,FRONTIER_BATTLE_SHOUTS,HERO_BATTLE_VOICE_COOLDOWN_MS,HERO_BATTLE_VOICE_MAX_PLAY_MS,BATTLE_VOICE_CONTEXT,trimFrontierBattleVoice,BATTLE_ART,battleTiming,defaultFrontierHeroVoice}=await import('data:text/javascript;base64,'+Buffer.from(r.outputFiles[0].text).toString('base64'));
const points={hero:{side:'hero'},party:{side:'party',id:'ally'},foe:{side:'foe',index:0}};
const event=(art,from,to,outcome,hp,extra={})=>({art,from:points[from],to:points[to],outcome,hp,...extra});
const cue=(revision,events,extra={})=>({revision,events,...battleTiming(events),...extra});
let combinations=0;
for(const art of BATTLE_ART)for(const from of Object.keys(points))for(const to of Object.keys(points))for(const outcome of ['hit','miss','block','power','push','move']){
 const e=event(art,from,to,outcome,outcome==='hit'||outcome==='block'?-3:undefined);
 const c=battleHeroVoiceCandidate(cue(combinations,[e]));
 const expected=outcome!=='push'&&outcome!=='move'&&(from==='hero'||from==='foe'&&to==='hero'&&['hit','miss'].includes(outcome));
 assert.equal(Boolean(c),expected,JSON.stringify(e));if(c)assert(c.delay>=0&&c.index===0);
 combinations++;
}
const own=event('slash','hero','foe','hit',-3),magic=event('arcane','hero','foe','hit',-3),strong=event('prismBolt','hero','foe','hit',-5),guard=event('guard','hero','hero','power'),hurt=event('crush','foe','hero','hit',-5),ally=event('slash','party','foe','hit',-8),enemy=event('slash','foe','party','hit',-5);
assert.equal(battleHeroVoiceCandidate(cue(1,[hurt,own,own,ally])).index,1,'own action wins over hurt and AOE duplicates');
assert.equal(battleHeroVoiceCandidate(cue(1,[enemy,ally,hurt])).delay,battleTiming([enemy,ally,hurt]).delays[2]+110);
assert.equal(battleHeroVoiceCandidate(cue(1,[event('slash','foe','hero','hit',-5,{escort:true})])),undefined,'intercept does not impersonate hero');
assert.equal(battleHeroVoiceCandidate(cue(1,[event('guard','foe','hero','block',-1)])),undefined,'incoming block is not a hero guard action');
assert.equal(battleHeroVoiceCandidate(cue(1,[magic])).kind,'cast');assert.equal(battleHeroVoiceCandidate(cue(1,[guard])).kind,'guard');
for(const kind of ['strike','cast','guard','hurt','evade'])for(let i=0;i<30;i++){
 const line=battleHeroShout({kind,index:0,delay:0,special:false},i);assert.equal(Boolean(line),i%3===0);if(line)assert(FRONTIER_BATTLE_SHOUTS.includes(line));
}
assert.equal(battleHeroShout({kind:'strike',index:0,delay:0,special:false},0),'はっ！');assert.equal(battleHeroShout({kind:'strike',index:0,delay:0,special:false},3),'せいっ！');
let time=0,serial=0,allowed=true,calls=[],tasks=new Map();
const scheduler={set:(f,ms)=>{const id=++serial; tasks.set(id,{f,at:time+ms});return id},clear:id=>tasks.delete(id)};
const advance=ms=>{const end=time+ms;while(true){const next=[...tasks].filter(([,t])=>t.at<=end).sort((a,b)=>a[1].at-b[1].at||a[0]-b[0])[0];if(!next)break;const [id,t]=next;tasks.delete(id);time=t.at;t.f()}time=end;};
const output={prepare:async()=>true,dispose:()=>{},speak:(voice,line,signal,context)=>{
 const call={line,at:time,voice,context,cancelled:false};calls.push(call);
 return new Promise(resolve=>signal.addEventListener('abort',()=>{call.cancelled=true;resolve('cancelled')},{once:true}));
}};
const voice={...defaultFrontierHeroVoice('m1'),pitch:1.17,tempo:.92,tone:-.4,volume:.63};
const session=battleVoiceSession(output);for(const p of FRONTIER_BATTLE_SHOUTS)session.ready.add(p);let parents=[];
const launch=(c,config=voice)=>{const control=new AbortController();parents.push(control);startBattleHeroCue(session,config,c,control.signal,()=>allowed,()=>time,scheduler);return control};
launch(cue(1,[own,own,enemy]));advance(0);assert.equal(calls.length,1);assert.equal(calls[0].line,'はっ！');assert.deepEqual(calls[0].voice,voice);assert.equal(calls[0].context,BATTLE_VOICE_CONTEXT);
launch(cue(1,[own]));advance(0);assert.equal(calls.length,1,'same revision never repeats');
launch(cue(2,[strong]));advance(0);assert.equal(calls.length,1,'special during cooldown never overlaps');
advance(640);assert(!calls[0].cancelled,'ongoing battle allows last syllable');advance(HERO_BATTLE_VOICE_MAX_PLAY_MS-640);assert(calls[0].cancelled,'strict short tail maximum');
advance(HERO_BATTLE_VOICE_COOLDOWN_MS);launch(cue(3,[strong]));advance(0);assert.equal(calls.length,2);assert(FRONTIER_BATTLE_SHOUTS.includes(calls[1].line));parents.at(-1).abort();assert(calls[1].cancelled,'leaving cancels current voice');
advance(2000);const old=calls.length;const late=cue(4,[strong],{delays:[500],duration:640});launch(late);advance(1000);assert.equal(calls.length,old,'late action window never queues a stale cry');
advance(2000);allowed=false;launch(cue(5,[strong]));advance(0);assert.equal(calls.length,old,'global mute no output');allowed=true;
const abortBefore=launch(cue(6,[strong],{delays:[125],duration:640}));abortBefore.abort();advance(200);assert.equal(calls.length,old,'never start after cue replaced or exit');
launch(cue(7,[strong]),{...voice,enabled:false});advance(0);assert.equal(calls.length,old,'custom voice off');
launch(cue(8,[ally,enemy]));advance(0);assert.equal(calls.length,old,'foes and companions silent');
const cold=battleVoiceSession(output);startBattleHeroCue(cold,voice,cue(9,[own]),new AbortController().signal,()=>true,()=>time,scheduler);advance(1000);assert.equal(calls.length,old,'cold synthesis is never started on a cue');
const result=launch(cue(10,[strong],{ending:{}}));advance(0);assert.equal(calls.length,old+1);advance(640);assert(calls.at(-1).cancelled,'results have no tail grace');result.abort();
const pcm=new Float32Array(24000);for(let i=6000;i<18000;i++)pcm[i]=i%2?.3:-.3;
const trimmed=trimFrontierBattleVoice(pcm,24000);assert(trimmed.length<pcm.length&&trimmed.length>12000);assert.equal(trimmed.length,13920);assert(Math.abs(trimmed[960]+.3)<1e-6);assert.equal(trimmed[trimmed.length-1],0);assert.equal(pcm[5999],0);const silence=new Float32Array(100);assert.equal(trimFrontierBattleVoice(silence,24000),silence);
console.log('PASS',combinations,'event side/art/outcome cases; six authored cries, AOE/revision dedupe; cooldown; voice setting/mute; warm-only start, bounded natural tail, result/exit cancellation; actor isolation; battle-only PCM trim');
