import assert from 'node:assert/strict';
import {statSync} from 'node:fs';
import {join} from 'node:path';
import {ROOM_IDS,ALL_ROOM_IDS} from '../src/mini-games/re-chronicle/save.ts';
import {PIXEL_RPG_MUSIC} from '../src/mini-games/pixel-rpg/music.ts';
import {createChronicleMusicSession,engagedChronicleGuardian,roomMusic,sceneMusic} from '../src/mini-games/re-chronicle/chronicleMusic.ts';

assert.equal(ROOM_IDS.length,100);
assert.equal(ALL_ROOM_IDS.length,103);
assert.deepEqual(Object.keys(roomMusic).sort(),[...ALL_ROOM_IDS].sort());
const cues=new Set(Object.values(roomMusic));
for(const room of ALL_ROOM_IDS){
  assert.equal(sceneMusic(room),roomMusic[room]);
  for(const phase of ['dormant','cleared'])assert.equal(sceneMusic(room,'lastBell',phase),roomMusic[room]);
}
const sample=[
 ['hall',undefined,undefined,{},'school_psyche'],
 ['thawMarket',undefined,undefined,{},'pixel-rpg-city'],
 ['teaLanternCourt',undefined,undefined,{},'pixel-rpg-village'],
 ['chartCabin',undefined,undefined,{},'dungeon_library'],
 ['halyardSpire',undefined,undefined,{},'pixel-rpg-airship'],
 ['lampwaterChannel',undefined,undefined,{},'pixel-rpg-underwater'],
 ['cavern','prism','active',{},'dungeon_boss'],
 ['echoBelfry','cantor','dormant',{},'dungeon_music'],
 ['echoBelfry','cantor','signal',{},'pixel-rpg-boss'],
 ['rememberedClassroom','lastBell','active',{},'pixel-rpg-final'],
 ['court',undefined,undefined,{guardian:'academy'},'pixel-rpg-strong'],
 ['temple',undefined,undefined,{guardian:'reef'},'dungeon_boss'],
 ['basement',undefined,undefined,{scene:'recruitment'},'pixel-rpg-reunion'],
 ['resonanceWalk',undefined,undefined,{scene:'reunion'},'pixel-rpg-reunion'],
 ['rememberedClassroom',undefined,undefined,{scene:'notebook'},'pixel-rpg-sorrow'],
 ['hall',undefined,undefined,{scene:'lesson'},'pixel-rpg-job'],
 ['bellHomeLanding',undefined,undefined,{scene:'echoRescue'},'pixel-rpg-opening'],
 ['bellHomeLanding',undefined,undefined,{scene:'echoQuiet'},'pixel-rpg-sorrow'],
 ['bellHomeLanding',undefined,undefined,{scene:'echoLetter'},'pixel-rpg-ending'],
 [undefined,undefined,undefined,{scene:'credits'},'pixel-rpg-ending'],
 [undefined,undefined,undefined,{},'pixel-rpg-title'],
];
for(const [room,boss,mode,detail,want] of sample){
 assert.equal(sceneMusic(room,boss,mode,detail),want);
 cues.add(want);
}

const guardian={kind:'academy',x:760,y:300,phase:'watch'};
assert.equal(engagedChronicleGuardian(guardian,{x:280,y:300}),undefined);
assert.equal(engagedChronicleGuardian(guardian,{x:743,y:114}),undefined);
assert.equal(engagedChronicleGuardian(guardian,{x:700,y:300}),'academy');
assert.equal(engagedChronicleGuardian(guardian,{x:600,y:300}),undefined);
assert.equal(engagedChronicleGuardian(guardian,{x:600,y:300},'academy'),'academy');
assert.equal(engagedChronicleGuardian(guardian,{x:530,y:300},'academy'),undefined);
assert.equal(engagedChronicleGuardian(guardian,{x:610,y:300},'root'),undefined);
assert.equal(engagedChronicleGuardian({...guardian,phase:'lunge'},{x:510,y:300}),'academy');
assert.equal(engagedChronicleGuardian(null,{x:760,y:300}),undefined);

const calls=[];
const session=createChronicleMusicSession((cue,options,priority)=>{
 calls.push(['acquire',cue,options,priority]);
 return Object.assign(()=>calls.push(['release']),{update:(cue,options)=>calls.push(['update',cue,options])});
});
const stock={mode:'NEW',theme:'elementary'};
session.set(sceneMusic());session.set(sceneMusic('tideMarkFlume'));
session.set(sceneMusic('rainGaugeDock')); // Same cue: keep the native playhead.
session.set(sceneMusic('rainGaugeDock',undefined,undefined,{scene:'credits'}));
session.dispose();session.dispose();  // Exit while credits are open, no stale map lease.
assert.deepEqual(calls,[['acquire','pixel-rpg-title',stock,25],['update','pixel-rpg-sea',stock],
 ['update','pixel-rpg-ending',stock],['release']]);
session.set(sceneMusic('echoBelfry'));
assert.deepEqual(calls[4],['acquire','dungeon_music',stock,25]);
session.dispose();

if(process.env.RC_MUSIC_ASSET_ROOT){
 for(const cue of cues){
  const file=PIXEL_RPG_MUSIC[cue]??`bgm-new/${cue}.mp3`;
  assert(statSync(join(process.env.RC_MUSIC_ASSET_ROOT,file)).size>4096,cue+' stock file');
 }
}
console.log(ROOM_IDS.length,'main rooms +',ALL_ROOM_IDS.length-ROOM_IDS.length,'optional rooms,',new Set(Object.values(roomMusic)).size,'map cues,',cues.size,'map/story/combat cues; encounter transitions and single-lease cleanup PASS.');
