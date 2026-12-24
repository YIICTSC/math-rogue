import assert from 'node:assert/strict';
import {statSync} from 'node:fs';
import {join} from 'node:path';
import {ROOM_IDS,ALL_ROOM_IDS} from '../src/mini-games/re-chronicle/save.ts';
import {PIXEL_RPG_MUSIC} from '../src/mini-games/pixel-rpg/music.ts';
import {createChronicleMusicSession,engagedChronicleGuardian,roomMusic,sceneMusic,sceneAceMusic} from '../src/mini-games/re-chronicle/chronicleMusic.ts';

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

const ace=(name)=>'bgm-new/re-chronicle/ace/'+name+'.mp3';
const seenAce=new Set(),byRoom={};
for(const room of ALL_ROOM_IDS){
 const cue=sceneAceMusic(room);if(cue)seenAce.add(cue);byRoom[room]=cue??null;
 assert.equal(sceneAceMusic(room,'lastBell','dormant'),cue);
 assert.equal(sceneAceMusic(room,'lastBell','cleared'),cue);
}
for(const [room,boss,mode,detail,theme] of [
 [undefined,undefined,undefined,{},'01-title'],
 ['hall',undefined,undefined,{},'02-explore'],
 ['court',undefined,undefined,{},'02-explore'],
 ['elcion',undefined,undefined,{},'02-explore'],
 ['court',undefined,undefined,{guardian:'academy'},'03-guardian'],
 ['cavern','prism','active',{},'03-guardian'],
 ['echoBelfry','cantor','signal',{},'03-guardian'],
 ['rememberedClassroom','lastBell','active',{},'04-final-boss'],
 ['rememberedClassroom',undefined,undefined,{},'05-ending'],
 ['bellHomeLanding',undefined,undefined,{},'05-ending'],
 ['basement',undefined,undefined,{scene:'recruitment'},'05-ending'],
 ['resonanceWalk',undefined,undefined,{scene:'reunion'},'05-ending'],
 ['bellHomeLanding',undefined,undefined,{scene:'echoLetter'},'05-ending'],
 [undefined,undefined,undefined,{scene:'credits'},'05-ending'],
 ['clocktower',undefined,undefined,{},'06-bell-tower'],
 ['echoBelfry',undefined,undefined,{},'06-bell-tower'],
 ['resonanceWalk',undefined,undefined,{},'06-bell-tower'],
 ['resonanceGallery',undefined,undefined,{},'06-bell-tower'],
 ['library',undefined,undefined,{},'07-library'],
 ['marbledStacks',undefined,undefined,{},'07-library'],
 ['echoGaugeWell',undefined,undefined,{},'07-library'],
 ['cavern',undefined,undefined,{},undefined],
 ['tree',undefined,undefined,{},undefined],
 ['temple',undefined,undefined,{},undefined],
 ['furnace',undefined,undefined,{},undefined],
 ['mirrorFoyer',undefined,undefined,{},undefined],
 ['thawMarket',undefined,undefined,{},undefined],
 ['rememberedClassroom','lastBell','active',{scene:'notebook'},undefined],
 ['hall',undefined,undefined,{scene:'lesson'},undefined],
 ['bellHomeLanding',undefined,undefined,{scene:'echoQuiet'},undefined],
 ['bellHomeLanding',undefined,undefined,{scene:'echoRescue'},undefined],
]){
 const got=sceneAceMusic(room,boss,mode,detail);assert.equal(got,theme?ace(theme):undefined);
 if(got)seenAce.add(got);
}
assert.deepEqual([...seenAce].sort(),['01-title','02-explore','03-guardian','04-final-boss','05-ending','06-bell-tower','07-library'].map(ace));
assert.equal(sceneMusic('clocktower'),sceneMusic('furnace')); // Same old track, different NEW score.
let currentMode='NEW';const applied=[];
const scoped=createChronicleMusicSession((cue,options,priority)=>{
 applied.push(['acquire',cue,options,priority]);
 return Object.assign(()=>applied.push(['release']),{update:(cue,options)=>applied.push(['update',cue,options])});
},()=>currentMode);
const bell={...stock,newModeAsset:ace('06-bell-tower')},library={...stock,newModeAsset:ace('07-library')};
scoped.set(sceneMusic('clocktower'),sceneAceMusic('clocktower'));
scoped.refresh();assert.equal(applied.length,1,'volume and mute settings do not restart the lease');
currentMode='OLD';scoped.refresh();scoped.set(sceneMusic('furnace'),sceneAceMusic('furnace'));
assert.equal(applied.length,1,'same legacy cue under OLD keeps its existing playhead');
currentMode='OSCILLATOR';scoped.refresh();assert.equal(applied.length,1);
currentMode='STUDY';scoped.refresh();assert.equal(applied.length,1);
currentMode='NEW';scoped.refresh();assert.deepEqual(applied[1],['update','dungeon_science',stock],'switching NEW refreshes distinct score selection');
scoped.set(sceneMusic('clocktower'),sceneAceMusic('clocktower'));
assert.deepEqual(applied[2],['update','dungeon_science',bell]);
scoped.set(sceneMusic('library'),sceneAceMusic('library'));
scoped.set(sceneMusic('echoGaugeWell'),sceneAceMusic('echoGaugeWell'));
assert.deepEqual(applied[3],['update','dungeon_library',library]);
assert.equal(applied.length,4,'same legacy and new library cue does not restart');
scoped.dispose();scoped.refresh();assert.deepEqual(applied[4],['release']);assert.equal(applied.length,5);
console.log('PASS seven distinct ACE cues, 103-room legacy map retained, title/story/boss priority, no restart for same library, legacy continuity across NEW metadata-only room transitions, one-release restoration.');
