import assert from 'node:assert/strict';
import {mainFlightMusic,routeFlightMusic,trainingFlightMusic,legacyFlightMusic,createFlightMusicSession} from '../src/mini-games/flight-school/musicScenes.ts';
const ace=c=>'bgm-new/flight-school/ace/'+c+'.mp3';
const check=(got,track,theme,cue)=>assert.deepEqual(got,{track,theme,asset:ace(cue)});
const seen=new Set();
for(const [stage,craft,medal,track,theme,cue] of [
 ['hangar','parachute',false,'rest','high-school','01-title'],
 ['log','plane',false,'rest','high-school','01-title'],
 ['routes','plane',false,'rest','elementary','01-title'],
 ['combat','plane',false,'rest','elementary','01-title'],
 ['quiz','plane',false,'math','high-school','02-study'],
 ['flight','parachute',false,'paper_plane_vacation','elementary','03-parachute'],
 ['flight','glider',false,'star_tide_sky','elementary','04-glider'],
 ['flight','jetpack',false,'paper_plane_battle','elementary','05-jetpack'],
 ['flight','plane',false,'map','high-school','06-airplane'],
 ['result','plane',true,'victory','elementary','07-results'],
 ['result','plane',false,'rest','elementary','07-results'],
]){
 const v=mainFlightMusic(stage,craft,medal);check(v,track,theme,cue);seen.add(v.asset);
}
for(const [stage,medal,track,theme,cue] of [
 ['planning',false,'rest','high-school','02-study'],
 ['quiz',false,'math','high-school','02-study'],
 ['loading',false,'rest','high-school','02-study'],
 ['error',false,'rest','high-school','02-study'],
 ['flight',false,'map','high-school','06-airplane'],
 ['result',true,'victory','elementary','07-results'],
 ['result',false,'rest','elementary','07-results'],
]){
 const v=routeFlightMusic(stage,medal);check(v,track,theme,cue);seen.add(v.asset);
}
for(const [stage,passed,track,cue] of [
 ['brief',false,'paper_plane_setup','02-study'],['quiz',false,'math','02-study'],
 ['loading',false,'paper_plane_setup','02-study'],['error',false,'paper_plane_setup','02-study'],
 ['play',false,'paper_plane_battle','08-training'],
 ['result',true,'victory','07-results'],['result',false,'paper_plane_setup','07-results'],
]){
 const v=trainingFlightMusic(stage,passed);check(v,track,'elementary',cue);seen.add(v.asset);
}
assert.equal(seen.size,8);
const glider=mainFlightMusic('flight','glider',false);
assert.deepEqual(legacyFlightMusic(glider,'OLD'),{track:'paper_plane_vacation',theme:'elementary'});
for(const mode of ['NEW','OSCILLATOR','STUDY'])assert.deepEqual(legacyFlightMusic(glider,mode),{track:'star_tide_sky',theme:'star-tide'});

let mode='NEW',calls=[];
const acquire=(track,options,priority)=>{
 calls.push(['acquire',track,options,priority]);
 return Object.assign(()=>calls.push(['release']),{update:(track,options)=>calls.push(['update',track,options])});
};
const session=createFlightMusicSession(acquire,()=>mode,25);
session.set(glider);
assert.deepEqual(calls,[['acquire','star_tide_sky',{theme:'star-tide',newModeAsset:ace('04-glider')},25]]);
session.refresh();assert.equal(calls.length,1);
mode='OLD';session.refresh();assert.deepEqual(calls[1],['update','paper_plane_vacation',{theme:'elementary',newModeAsset:ace('04-glider')}]);
session.set(mainFlightMusic('flight','parachute',false));assert.equal(calls.length,2,'same old vacation cue uninterrupted after switching to parachute');
mode='NEW';session.refresh();assert.deepEqual(calls[2],['update','paper_plane_vacation',{theme:'elementary',newModeAsset:ace('03-parachute')}]);
session.dispose();session.refresh();assert.deepEqual(calls.at(-1),['release']);
assert.equal(calls.filter(c=>c[0]==='release').length,1);
calls=[];mode='OLD';const child=createFlightMusicSession(acquire,()=>mode,30);
child.set(trainingFlightMusic('brief',false));
child.set(trainingFlightMusic('result',false));
assert.equal(calls.length,1,'same legacy setup cue remains uninterrupted under OLD');
mode='STUDY';child.refresh();assert.equal(calls.length,1);
mode='OSCILLATOR';child.refresh();assert.equal(calls.length,1);
mode='NEW';child.refresh();assert.deepEqual(calls[1],['update','paper_plane_setup',{theme:'elementary',newModeAsset:ace('07-results')}]);
child.dispose();assert.deepEqual(calls.at(-1),['release']);
console.log('PASS 25 real stage variants / all eight dedicated cues; every old track/theme and OLD glider fallback; priority 25/30, metadata-only continuity, mode refresh and lease cleanup.');
