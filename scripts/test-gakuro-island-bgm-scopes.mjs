import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {build,transform} from 'esbuild';

const load=source=>import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const {outputFiles:[file]}=await build({entryPoints:['src/mini-games/gakuro-island/islandBgmScopes.ts'],bundle:true,write:false,format:'esm',platform:'node'});
const {createIslandBgmScopes,islandBgmNight}=await load(file.text);
// Exercise the unchanged production lease manager without creating audio hardware, media, or URLs.
const audioSource=await readFile('src/services/audioService.ts','utf8');
const first=audioSource.indexOf('  private bgmScenes =');
const last=audioSource.indexOf('  // --- Public API ---',first);
assert(first>=0&&last>first);
const modeStart=audioSource.indexOf('  private playbackBgmMode(');
const modeEnd=audioSource.indexOf('  public getBgmMode()',modeStart);
const guard=audioSource.indexOf("if (playbackMode === 'STUDY') return;",last);
const firstSource=audioSource.indexOf('await this.playMp3(',guard);
assert(modeStart>=0&&modeEnd>modeStart&&guard>last&&firstSource>guard);
const {code}=await transform('export class AudioService { '+audioSource.slice(first,last)+audioSource.slice(modeStart,modeEnd)+' }',{loader:'ts',format:'esm'});
const {AudioService}=await load(code);
const mock=(initial,globalMode='NEW')=>{
 const audio=new AudioService(),calls=[],sources=[];
 audio.bgmMode=globalMode;audio.bgmVolume=.61;
 let current=initial;
 audio.getCurrentBgmPlayback=()=>current?{...current}:undefined;
 audio.getCurrentBgmType=()=>current?.type;
 audio.playBGM=async(type,loop,options)=>{
  const scene=audio.currentBgmScene();
  const state={type:scene?.type??type,loop:scene?true:loop,options:scene?.options??options};
  calls.push(state.type);current=state;
  if(audio.playbackBgmMode(state.options?.mode)!=='STUDY')sources.push(state.type);
 };
 audio.stopBGM=()=>{calls.push('stopped');current=undefined;};
 audio.pauseBGM=async()=>{if(current)current.paused=true;};
 const scopes=createIslandBgmScopes(audio.acquireBgmScene.bind(audio));
 return {audio,scopes,calls,sources};
};
const menu={type:'menu',options:{theme:'high-school',mode:'OLD'},loop:false};
const {audio:legacy}=mock(menu);
const bad=[['rest',25],['dungeon_library',32],['math',40]].map(([track,priority])=>legacy.acquireBgmScene(track,{},priority));
bad.forEach(release=>release());
assert.equal(legacy.getCurrentBgmType(),'dungeon_library','regression reproduces flat unmount left by old Island wiring');

const {audio,scopes,calls,sources}=mock(menu);
scopes.update(true,'museum',true);
assert.equal(audio.getCurrentBgmType(),'math');
assert.deepEqual(calls,['rest','dungeon_library','math']);
scopes.update(true,'museum',false);
assert.equal(audio.getCurrentBgmType(),'dungeon_library');
scopes.update(true,'library',false);
assert.equal(calls.length,4,'museum, library and school share the same track without restarting');
scopes.update(true,'school',false);
assert.equal(calls.length,4);
scopes.update(true,null,false);
assert.equal(audio.getCurrentBgmType(),'rest');
for(const [panel,track] of [['sky','star_tide_sky'],['gym','dungeon_gym'],['cafe','shop'],['bakery','shop'],['lunch','shop']]){
 scopes.update(true,panel,true);
 assert.equal(audio.getCurrentBgmType(),track,'math stays exclusive to studying in the museum');
}
scopes.update(true,'museum',true);
calls.length=0;sources.length=0;
scopes.update(false,'museum',true);
assert.deepEqual(calls,['math','dungeon_library','rest'],'active study goes silent, then nested silent scopes close in order');
assert.equal(audio.getCurrentBgmPlayback().options.mode,'STUDY');
assert.deepEqual(sources,[],'neither title nor an intermediate scope can start a source while muting');
const stable=calls.length;
scopes.update(false,'sky',false);
assert.equal(calls.length,stable,'muted navigation never starts a new source');
assert.equal(audio.bgmMode,'NEW');assert.equal(audio.bgmVolume,.61);
for(const [panel,learning,track] of [[null,false,'rest'],['sky',false,'star_tide_sky'],['museum',false,'dungeon_library'],['museum',true,'math']]){
 scopes.update(false,null,false);
 scopes.update(true,panel,learning);
 assert.equal(audio.getCurrentBgmType(),track,'reenabling follows the current visible route');
 assert.equal(sources.at(-1),track);
}
scopes.update(false,'gym',false);
scopes.dispose();
assert.deepEqual(audio.getCurrentBgmPlayback(),menu,'only exit restores the pre-Island title');
const disposedCalls=calls.length;
scopes.dispose();assert.equal(calls.length,disposedCalls);

const outside=mock({...menu,paused:true});
const external=outside.audio.acquireBgmScene('map',{theme:'high-school'},12);
outside.scopes.update(true,'museum',true);
outside.scopes.update(false,'museum',true);
outside.scopes.dispose();
assert.equal(outside.audio.getCurrentBgmType(),'map');
assert(!outside.calls.includes('stopped'),'do not stop another owner’s pinned music');
external();
await Promise.resolve();
assert.deepEqual(outside.audio.getCurrentBgmPlayback(),{...menu,paused:true},'restore the caller’s own paused title and theme');

const initiallyMuted=mock({...menu,paused:true});
initiallyMuted.scopes.update(false,null,false);
assert.deepEqual(initiallyMuted.sources,[],'immediately muted entry does not start audio');
initiallyMuted.scopes.dispose();
await Promise.resolve();
assert.deepEqual(initiallyMuted.audio.getCurrentBgmPlayback(),{...menu,paused:true});

const high=mock(menu);
const externalHigh=high.audio.acquireBgmScene('boss',{theme:'magic-male'},75);
high.scopes.update(true,'museum',true);
high.scopes.update(false,'museum',true);
high.scopes.dispose();
assert.equal(high.audio.getCurrentBgmType(),'boss');
assert(high.sources.every(play=>play==='boss'));
assert(!high.calls.includes('stopped'),'Island never interrupts the higher-priority owner');
externalHigh();assert.deepEqual(high.audio.getCurrentBgmPlayback(),menu);

const globalMute=mock(menu,'STUDY');
globalMute.scopes.update(true,'museum',true);
globalMute.scopes.update(false,null,false);
globalMute.scopes.dispose();
assert.equal(globalMute.audio.bgmMode,'STUDY');
assert.deepEqual(globalMute.sources,[],'the application-level mute remains authoritative');
const absent=mock(undefined);
absent.scopes.update(true,'museum',true);
absent.scopes.dispose();
assert.equal(absent.audio.getCurrentBgmType(),undefined,'without caller audio, no Island scope leaks after exit');
assert.equal(absent.calls.at(-1),'stopped');
assert.equal(absent.calls.filter(s=>s==='stopped').length,1);
// NEW now chooses four scene-specific assets while leaving the actual old type selection intact.
const dedicated=mock(menu);
const asset=cue=>'bgm-new/island/ace/'+cue+'.mp3';
const context=(phase='field',night=false,facility=false)=>({phase,night,facility});
const currentAsset=()=>dedicated.audio.getCurrentBgmPlayback()?.options?.newModeAsset;
const update=(panel,phase,night,facility,museumStudy=false)=>dedicated.scopes.update(true,panel,museumStudy,context(phase,night,facility));
for(const [hour,night] of [[0,true],[4,true],[5,false],[12,false],[19,false],[20,true],[23,true]])assert.equal(islandBgmNight(hour),night);
update(null,'title',false,false);
assert.equal(currentAsset(),asset('01-title'));
const titleCalls=dedicated.calls.length;
update(null,'setup',true,false);
assert.equal(dedicated.calls.length,titleCalls,'setup keeps one title cue');
update(null,'field',false,false);
assert.equal(currentAsset(),asset('02-day'));
update('inventory','field',false,false);
assert.equal(currentAsset(),asset('02-day'),'outdoor notebook preserves the field');
update(null,'field',true,false);
assert.equal(currentAsset(),asset('03-night'));
update('museum','field',true,true);
assert.equal(currentAsset(),asset('04-facility'));
assert.equal(dedicated.audio.getCurrentBgmType(),'dungeon_library');
const facilityCalls=dedicated.calls.length;
update('museum','field',false,true);
assert.equal(dedicated.calls.length,facilityCalls,'clock changes under the facility never interrupt its cue');
update('museum','field',false,true,true);
assert.equal(dedicated.audio.getCurrentBgmType(),'math');
assert.equal(currentAsset(),undefined,'museum study keeps the existing problem track');
update('museum','field',false,true);
assert.equal(currentAsset(),asset('04-facility'));
update('home','field',false,true);
assert.equal(dedicated.audio.getCurrentBgmType(),'rest');
assert.equal(currentAsset(),asset('04-facility'),'generic facility has a dedicated cue with the legacy rest fallback');
dedicated.calls.length=0;dedicated.sources.length=0;
dedicated.scopes.update(false,'home',false,context('field',false,true));
assert.deepEqual(dedicated.sources,[],'local mute never starts a dedicated source from any outgoing lease');
assert.equal(currentAsset(),undefined);
update(null,'field',false,false);
assert.equal(currentAsset(),asset('02-day'));
update(null,'title',true,false);
assert.equal(currentAsset(),asset('01-title'));
dedicated.scopes.dispose();
assert.deepEqual(dedicated.audio.getCurrentBgmPlayback(),menu,'island exit restores the caller untouched');

const wiring=await readFile('src/mini-games/gakuro-island/GakuroIsland.tsx','utf8');
assert(wiring.includes('islandBgm.update(sound,panel,museumStudyMusic,{phase,night:islandNightMusic,facility:islandFacilityMusic})'));
assert(wiring.includes('useEffect(()=>()=>islandBgm.dispose(),[islandBgm])'));
assert.equal((wiring.match(/audioService\.acquireBgmScene\(/g)??[]).length,1);
console.log('PASS Island BGM: title/day/night/facility NEW cues and clock boundaries, legacy scope order, study priority, local silence, no global settings writes, preserved paused/title and higher priority owner.');

