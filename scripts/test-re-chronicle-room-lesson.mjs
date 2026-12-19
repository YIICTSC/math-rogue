import assert from 'node:assert/strict';
import {createChronicle,completeChronicleRoomLesson,interactionAt,maxChronicleHealth,neutralInput,stepChronicle} from '../src/mini-games/re-chronicle/simulation.ts';
import {CHRONICLE_SAVE_KEY,newChronicleProgress,readChronicleSave,writeChronicleSave} from '../src/mini-games/re-chronicle/save.ts';
import {newRoomLesson,perfectRoomLesson,restoreRoomLesson,roomLessonAfterMove,roomLessonDamage} from '../src/mini-games/re-chronicle/chronicleRoomLesson.ts';
import {travelMirror} from '../src/mini-games/re-chronicle/chronicleWaystations.ts';
import {BINDING_ACTIONS,defaultInputProfile,restoreInputProfile,resolveChronicleKey} from '../src/mini-games/re-chronicle/chronicleInputs.ts';

const step=(g,input={})=>stepChronicle(g,{...neutralInput,...input});
function walk(g,x) {
 for(let i=0;i<440&&Math.abs(g.player.x-x)>4;i++)step(g,{direction:Math.sign(x-g.player.x)});
 assert(Math.abs(g.player.x-x)<8,'walk '+x+' got '+g.player.x);
}
function enter(g,x,to) {
 walk(g,x);assert.equal(interactionAt(g),'passage');step(g,{interact:true});
 assert.equal(g.progress.room,to);
}
const hp0=newChronicleProgress();
const hall=createChronicle(hp0);
assert.deepEqual(hall.progress.roomLesson,newRoomLesson());
hall.player.hearts=1;hall.combat.mp=0;step(hall,{interact:true});
assert.equal(hall.player.hearts,maxChronicleHealth(hall.progress));
assert.equal(hall.combat.mp,hall.combat.maxMp);
assert(!hall.progress.studied);
assert.deepEqual(hall.progress.roomLesson,newRoomLesson(),'rest does not count as movement');
enter(hall,1168,'court');assert.deepEqual(hall.progress.roomLesson,{moves:1,pending:false,shield:false});
enter(hall,68,'hall');assert.deepEqual(hall.progress.roomLesson,{moves:0,pending:true,shield:false});
assert(!perfectRoomLesson({total:0,wrong:0},1),'debug skip does not count as a real correct answer');
assert(!perfectRoomLesson({total:1,wrong:1},1));
assert(!perfectRoomLesson({total:2,wrong:0},1),'duplicate answered feedback cannot earn a reward');
assert(!perfectRoomLesson({total:1,wrong:0},2));
assert(perfectRoomLesson({total:1,wrong:0},1));
assert(perfectRoomLesson({total:3,wrong:0},3,3));
assert(!perfectRoomLesson({total:2,wrong:0},2,3));
assert.deepEqual(roomLessonAfterMove(newRoomLesson(),'hall','hall',true),newRoomLesson());

let slot;
globalThis.localStorage={setItem:(key,value)=>{if(key===CHRONICLE_SAVE_KEY)slot=value;},getItem:key=>key===CHRONICLE_SAVE_KEY?slot:null};
assert(writeChronicleSave(hall.progress));
const resumed=createChronicle(readChronicleSave());
assert(resumed.progress.roomLesson.pending,'reload preserves the pending event, not another move');
assert(completeChronicleRoomLesson(resumed,false),'Back, a wrong answer, or a skip closes without reward');
assert(!resumed.progress.roomLesson.pending&&!resumed.progress.roomLesson.shield);
assert(!completeChronicleRoomLesson(resumed,true),'late callbacks cannot reward a finished round');
enter(resumed,1168,'court');assert.equal(resumed.progress.roomLesson.moves,1);
enter(resumed,68,'hall');assert(resumed.progress.roomLesson.pending);
resumed.player.hearts=2;
assert(completeChronicleRoomLesson(resumed,true));
assert.equal(resumed.player.hearts,2,'the perfect reward is not the retired full-heal');
assert(resumed.progress.roomLesson.shield);
assert(writeChronicleSave(resumed.progress));
const armed=createChronicle(readChronicleSave());
assert(armed.progress.roomLesson.shield);
enter(armed,1168,'court');assert.equal(armed.progress.roomLesson.moves,1);
enter(armed,68,'hall');assert(completeChronicleRoomLesson(armed,true));
assert.deepEqual(armed.progress.roomLesson,{moves:0,pending:false,shield:true});

const byMirror=createChronicle({...hp0,cleared:true,archiveMemory:true,visited:['hall','library'],mirrorPosts:['school','archive']});
byMirror.player.x=205;byMirror.player.y=300;
assert(!travelMirror(byMirror,'school'),'staying at this mirror is not a move');
assert(travelMirror(byMirror,'archive'));assert.deepEqual(byMirror.progress.roomLesson,{moves:1,pending:false,shield:false});
assert(travelMirror(byMirror,'school'));assert(byMirror.progress.roomLesson.pending,'a real registered mirror route counts as one move each way');

function guardianHit(g) {
 const p=g.player, e=g.guardian;
 e.phase='lunge';e.timer=9;e.face=-1;p.x=e.x-14;p.y=e.y;p.grounded=true;p.hurt=0;p.vx=0;p.vy=0;
 step(g);
}
const hits=createChronicle({...hp0,room:'court',roomLesson:{moves:1,pending:false,shield:true}});
hits.player.invulnerable=100;guardianHit(hits);
const hp=hits.player.hearts;
assert(hits.progress.roomLesson.shield,'an invulnerable hit does not spend the reward');
hits.player.invulnerable=0;guardianHit(hits);
assert.equal(hits.player.hearts,hp,'a real one-damage hit after defense can be completely absorbed');
assert.equal(hits.notice,'lessonShieldUsed');
assert.deepEqual(hits.progress.roomLesson,{moves:1,pending:false,shield:false});
assert(hits.saveNeeded,'spending a charge queues persistence immediately');
hits.hitStop=0;hits.player.invulnerable=0;guardianHit(hits);
assert.equal(hits.player.hearts,hp-1,'the second hit lands normally; the reward cannot stack');
const unhit={moves:0,pending:false,shield:true};
assert(!roomLessonDamage(unhit,0).used);
assert.equal(roomLessonDamage(unhit,3).damage,2);

const checkpoint=createChronicle({...hp0,room:'court',roomLesson:{moves:1,pending:false,shield:false}});
checkpoint.player.hearts=0;step(checkpoint);
assert.equal(checkpoint.notice,'defeat');
assert.deepEqual(checkpoint.progress.roomLesson,{moves:1,pending:false,shield:false},'death and same checkpoint respawn do not count');
const practice=createChronicle({...hp0,roomLesson:{moves:1,pending:true,shield:true}},824,false);
enter(practice,1168,'court');enter(practice,68,'hall');
assert.deepEqual(practice.progress.roomLesson,newRoomLesson());
assert(!completeChronicleRoomLesson(practice,true));
assert(!practice.lessonsEnabled);

assert(writeChronicleSave(hp0));const v24=JSON.parse(slot);
delete v24.roomLesson;v24.studied=true;slot=JSON.stringify(v24);
const prior=readChronicleSave();assert(prior.studied);assert.deepEqual(prior.roomLesson,newRoomLesson());
slot=JSON.stringify({version:1,room:'hall',cleared:false,leap:false,recovered:false,studied:true,roomLesson:{moves:1,pending:true,shield:true}});
assert(readChronicleSave()?.studied);
assert.deepEqual(readChronicleSave()?.roomLesson,newRoomLesson(),'legacy study progress never grants a charge');
assert.deepEqual(restoreRoomLesson({moves:88,pending:false,shield:true}),newRoomLesson());
assert(!BINDING_ACTIONS.includes('study'));
assert.equal(resolveChronicleKey(defaultInputProfile(),'KeyF'),undefined);
assert.equal(resolveChronicleKey(restoreInputProfile({version:1,keys:{study:'KeyR'}}),'KeyR'),undefined);
console.log('PASS room-based lessons: physical and mirror travel, quiet checkpoint resume, rest retained, cancel/wrong/skip/duplicate, no stacking, one hit blocked and the next lands, training/death and v1/v24 compatibility.');

