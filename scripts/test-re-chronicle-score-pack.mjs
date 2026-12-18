import assert from 'node:assert/strict';
import {ROOMS,createChronicle,interactionAt,maxChronicleHealth,neutralInput,stepChronicle} from '../src/mini-games/re-chronicle/simulation.ts';
import {CHRONICLE_SAVE_KEY,newChronicleProgress,readChronicleSave,writeChronicleSave} from '../src/mini-games/re-chronicle/save.ts';
import {scorePackOf,SCORE_TOOLS,abilityActive,previewScoreEquip,restoreScorePack} from '../src/mini-games/re-chronicle/chronicleScorePack.ts';
import {SCORE_AILMENTS} from '../src/mini-games/re-chronicle/chronicleScoreStatus.ts';
const storage=new Map();globalThis.localStorage={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)};
const state=(room,extra={})=>({...newChronicleProgress(),room,visited:[...new Set(['hall',room])],...extra});
const g=createChronicle(state('library'));
function tick(g,input={}){stepChronicle(g,{...neutralInput,...input});}
function run(g,n,input={}){for(let i=0;i<n;i++)tick(g,input);}
function put(g,x,y,face=1){Object.assign(g.player,{x,y,face,vx:0,vy:0,grounded:true});}
function walk(g,x){for(let i=0;i<900&&Math.abs(g.player.x-x)>3;i++)tick(g,{direction:Math.sign(x-g.player.x)});assert(Math.abs(g.player.x-x)<6);run(g,7);}
function action(g,score){tick(g,{score});for(let i=0;i<12&&g.score.pending;i++)tick(g);}
function putOnSupply(g,x,y){put(g,x,y);assert.equal(interactionAt(g),'scoreSupply');tick(g,{interact:true});}
assert.equal(scorePackOf(g.progress).owned.length,0,'old save never self-grants kit');
walk(g,487);assert.equal(interactionAt(g),'scoreSupply');tick(g,{interact:true});
const pack=scorePackOf(g.progress);assert.deepEqual(pack.owned,['prismQuill','reboundFan']);assert.equal(pack.items.inkCloth,2);
action(g,{kind:'equip',hand:'left',tool:'prismQuill'});action(g,{kind:'equip',hand:'right',tool:'reboundFan'});
assert.deepEqual(pack.hands,{left:'prismQuill',right:'reboundFan'});const mp=g.combat.mp;
for(let i=0;i<SCORE_TOOLS.prismQuill.capacity;i++)action(g,{kind:'fire',hand:'left',angle:-1});
assert.equal(pack.sheets.prismQuill,0);const shots=new Set(g.score.glyphs);
action(g,{kind:'fire',hand:'left',angle:0});assert(g.score.glyphs.every(s=>shots.has(s))&&g.score.notice==='empty');assert.equal(g.combat.mp,mp);
action(g,{kind:'equip',hand:'left',tool:null,replace:true});
assert.equal(pack.hands.left,null);assert.equal(pack.sheets.prismQuill,0);
action(g,{kind:'equip',hand:'left',tool:'prismQuill'});assert.equal(pack.sheets.prismQuill,0,'stowing and retrieving never refill');
tick(g,{interact:true});assert.equal(pack.sheets.prismQuill,SCORE_TOOLS.prismQuill.capacity);
tick(g,{interact:true});assert.equal(g.score.notice,'emptySupply');
action(g,{kind:'fire',hand:'left',angle:0});assert.equal(pack.sheets.prismQuill,5);
const remap=createChronicle(state('resonanceWalk',{scorePack:pack}));putOnSupply(remap,507,344);
const rp=scorePackOf(remap.progress);
const preview=previewScoreEquip(remap.progress,'right','restLyre');
assert.deepEqual(preview.next,{left:'restLyre',right:null});assert.deepEqual(preview.removed,['prismQuill','reboundFan']);
action(remap,{kind:'equip',hand:'right',tool:'restLyre'});assert.equal(rp.hands.right,'reboundFan','replacement must be confirmed');
action(remap,{kind:'equip',hand:'right',tool:'restLyre',replace:true});assert.deepEqual(rp.hands,{left:'restLyre',right:null});
action(remap,{kind:'equip',hand:'right',tool:'reboundFan',replace:true}); assert.deepEqual(rp.hands,{left:null,right:'reboundFan'});
action(remap,{kind:'equip',hand:'left',tool:'restLyre',replace:true});assert.deepEqual(rp.hands,{left:'restLyre',right:null});
const latched=createChronicle(state('mistMarketApproach',{scorePack:rp}));
const opponent=latched.field.mobs.find(x=>x.id==='pale-tag-keeper');assert(opponent);
put(latched,opponent.x-61,opponent.y);action(latched,{kind:'fire',hand:'left',angle:0});run(latched,12);
assert(opponent.scoreHold>44&&opponent.hp===2,'lyre really holds a live field mob without damage');
const hold=opponent.scoreHold;run(latched,5);action(latched,{kind:'fire',hand:'left',angle:0});run(latched,12);
assert(opponent.scoreHold<hold,'second spell did not stack or reset hold');
assert.equal(latched.combat.mp,mp);

const dose=rp;
function afflicted(room,id,x,y){
 const g=createChronicle(state(room,{scorePack:dose}));put(g,x,y);
 for(let i=0;i<260&&!g.score.ailments[id];i++)tick(g);
 assert(g.score.ailments[id],room+' live attack did not inflict '+id);return g;
}
const ink=afflicted('mistMarketApproach','ink',794,550);
ink.field.mobs=[];run(ink,17);const before=ink.player.hearts;
run(ink,81);assert(ink.player.hearts<before,'ink costs a heart over time without a second enemy hit');
let prior=scorePackOf(ink.progress).items.toneWafer;
action(ink,{kind:'item',item:'toneWafer'});assert(ink.score.ailments.ink);assert.equal(scorePackOf(ink.progress).items.toneWafer,prior);
action(ink,{kind:'item',item:'inkCloth'});assert(!ink.score.ailments.ink);
assert.equal(scorePackOf(ink.progress).items.inkCloth,dose.items.inkCloth-1);
const hp=ink.player.hearts;action(ink,{kind:'item',item:'berryTart'});assert.equal(ink.player.hearts,Math.min(hp+2,maxChronicleHealth(ink.progress)));

const bound=afflicted('rooftopMarketExchange','bind',1022,704);
bound.field.mobs=[];run(bound,26);
tick(bound,{dash:true,direction:1});assert.equal(bound.player.dash,0);
action(bound,{kind:'item',item:'unbindRibbon'});assert(!bound.score.ailments.bind);
tick(bound,{dash:true,direction:1});assert(bound.player.dash>0,'dashing returns after ribbon');
const mute=afflicted('rainCistern','hush',250,668);
mute.field.mobs=[];run(mute,26);
const mpBefore=mute.combat.mp;
tick(mute,{technique:true});assert.equal(mute.combat.mp,mpBefore);
tick(mute,{attack:true});assert(mute.player.attack>0,'hush does not disable basic strikes');
run(mute,26);
action(mute,{kind:'item',item:'toneWafer'});assert(!mute.score.ailments.hush);
tick(mute,{technique:true});assert(mute.combat.mp<mpBefore);
const expire=afflicted('mistMarketApproach','ink',794,550);
expire.field.mobs=[];run(expire,SCORE_AILMENTS.ink.duration+10);assert(!expire.score.ailments.ink);assert(expire.player.hearts>=1);

const onRail=createChronicle(state('resonanceWalk',{scorePack:pack}));
action(onRail,{kind:'equip',hand:'left',tool:'prismQuill'});
// Two positioned existing-species targets isolate the real swept test and make double-hit observable.
put(onRail,410,344);const source=onRail.field.mobs[0];
onRail.field.mobs=[{...source,id:'trajectory-first',x:469,baseX:469,y:300,baseY:300,stagger:100},
 {...source,id:'trajectory-second',x:514,baseX:514,y:267,baseY:267,stagger:100}];
action(onRail,{kind:'aim',hand:'left',angle:-1});run(onRail,30);
action(onRail,{kind:'fire',hand:'left',angle:-1});assert(onRail.score.glyphs[0].vy<0);run(onRail,30);
assert(onRail.field.mobs.every(m=>m.hp===source.hp-1),'charged diagonal pierces exactly two');
const normal=createChronicle(state('library',{scorePack:pack,archiveMemory:true}));
put(normal,704,600);for(let i=0;i<160&&!normal.field.shots.some(s=>Math.hypot(s.x-718,s.y-583)<76);i++)tick(normal);
assert(normal.field.shots.length,'actual library wisp produced a projectile');const inbound=normal.field.shots.find(s=>Math.hypot(s.x-718,s.y-583)<76);assert(inbound&&inbound.vx<0);
action(normal,{kind:'fire',hand:'right',angle:0});
assert(normal.score.glyphs.some(s=>s.vx>0)||normal.field.mobs[0].hp===1,"return shot travelled toward or struck the source");assert(!normal.field.shots.some(s=>s===inbound),'reflected projectile cannot still hit player');

function gripShot(hand,wideTarget=false){
 const scene=createChronicle(state('library',{scorePack:pack}));
 put(scene,480,600);
 action(scene,{kind:'equip',hand,tool:'prismQuill',replace:true});
 let placed;
 if(wideTarget){
  placed={...source,id:'wide-support-target',x:530,baseX:530,y:567,baseY:567,stagger:100};
  scene.field.mobs=[placed];
 }
 action(scene,{kind:'fire',hand,angle:0});
 let furthest=480;
 for(let i=0;i<45&&scene.score.glyphs.length;i++){
  for(const glyph of scene.score.glyphs)furthest=Math.max(furthest,glyph.x);
  tick(scene);
 }
 return {furthest,hp:placed?.hp};
}
assert(gripShot('right').furthest>gripShot('left').furthest+30,'main hand genuinely reaches farther');
assert.equal(gripShot('right',true).hp,source.hp,'narrow trajectory misses an edge target');
assert.equal(gripShot('left',true).hp,source.hp-1,'wide support-hand trajectory actually lands on the edge target');

const traverser=createChronicle({...newChronicleProgress(),leap:true,cleared:true,scorePack:rp});
action(traverser,{kind:'ability',ability:'leap',enable:false});assert(!abilityActive(traverser.progress,'leap'));
tick(traverser,{jump:true,heldJump:true});assert(traverser.player.vy<0,'the first jump never changes');run(traverser,8,{heldJump:true});
tick(traverser,{jump:true,heldJump:true});assert(!traverser.player.usedLeap);
action(traverser,{kind:'ability',ability:'leap',enable:true});assert(abilityActive(traverser.progress,'leap'));
tick(traverser,{jump:true,heldJump:true});assert(traverser.player.usedLeap,'midair re-enable prevents a trap');
assert(writeChronicleSave({...newChronicleProgress(),scorePack:latched.progress.scorePack}));
const resumed=readChronicleSave();assert(resumed);
assert.deepEqual(resumed.scorePack,latched.progress.scorePack);
const forged=restoreScorePack({owned:['bogus','restLyre'],hands:{right:'restLyre',left:'bogus'},sheets:{restLyre:300,reboundFan:400},items:{berryTart:90}});
assert.deepEqual(forged.hands,{left:'restLyre',right:null});assert.equal(forged.sheets.restLyre,3);assert.equal(forged.sheets.reboundFan,0);assert.equal(forged.items.berryTart,3);
let snap=JSON.parse(storage.get(CHRONICLE_SAVE_KEY));delete snap.scorePack;storage.set(CHRONICLE_SAVE_KEY,JSON.stringify(snap));
const oldSlot=readChronicleSave();assert(oldSlot);assert.equal(oldSlot.scorePack,undefined,'old v24 stays unchanged before finding supplies');assert.deepEqual(scorePackOf(oldSlot).owned,[],'an absent kit behaves as empty on first use');
console.log('PASS: C02 diagonal charge, C03 finite independent sheets and restock, C04 exclusive hands, C06 real enemy statuses/3 cures and expiry, C09 reflect/freeze/recovery, C10 toggle with safe release, stash persistence and backward compatibility.');
