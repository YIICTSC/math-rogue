import assert from 'node:assert/strict';
import { createChronicle, stepChronicle, neutralInput, interactionAt, REN_MEETING } from '../src/mini-games/re-chronicle/simulation.ts';
import { newChronicleProgress } from '../src/mini-games/re-chronicle/save.ts';
import { CHRONICLE_COMBAT_PROFILES, CHRONICLE_TECHNIQUES } from '../src/mini-games/re-chronicle/chronicleCombat.ts';

const tick=(g,input={})=>stepChronicle(g,{...neutralInput,...input});
const move=(g,command,frames=1)=>{for(let i=0;i<frames;i++)tick(g,command);};
const court=(hero='ronin',x=690)=>{const g=createChronicle({...newChronicleProgress(),room:'court',hero,techniqueJournal:{scores:[],casts:[],seals:[hero]},akariJoined:hero!=='ronin',renJoined:hero==='ren'});g.player.x=x;return g;};
const tap=(g,first,second)=>{tick(g,{commandDirection:first});tick(g);tick(g,{commandDirection:second});tick(g,{technique:true});};
const castId=(g,id)=>{assert.equal(g.combat.lastMove,id);assert.equal(g.combat.feedback,'ready');};

for(const [hero,weapon,command,id,start,target] of [
 ['ronin','katana',['down','right'],'dawnCleave',690,2],
 ['akari','staff',['down','up'],'meridianBloom',690,2],
 ['ren','lance',['left','right'],'echoLance',620,2],
]){
  const g=court(hero,start);
  assert.equal(g.combat.weapon,weapon);tap(g,...command);castId(g,id);
  assert.equal(g.combat.mp,g.combat.maxMp-CHRONICLE_TECHNIQUES[id].cost);
  move(g,{},40);
  assert.equal(g.guardian.hp,target,'an art lands once: no repeated damage');
}
const flipped=court('ren',920);flipped.player.face=-1;
tap(flipped,'right','left');castId(flipped,'echoLance');move(flipped,{},35);assert.equal(flipped.guardian.hp,2);
const spells=[['ronin','dawnSigil'],['akari','paperMoon'],['ren','hushVeil']];
for(const [hero,id] of spells){
  const g=court(hero);
  tick(g,{technique:true});castId(g,id);assert.equal(g.combat.mp,g.combat.maxMp-CHRONICLE_TECHNIQUES[id].cost);
  if(hero==='ren')assert.ok(g.player.invulnerable>0);
  move(g,{},32);
  assert.equal(g.guardian.hp,hero==='ren'?4:3);
}
const slow=court();
tick(slow,{commandDirection:'down'});move(slow,{},45);tick(slow,{commandDirection:'right',technique:true});castId(slow,'dawnSigil');
const poor=court();poor.combat.mp=2;tap(poor,'down','right');assert.equal(poor.combat.feedback,'lowMp');assert.equal(poor.combat.mp,2);
const repeat=court();tick(repeat,{technique:true});move(repeat,{},26);
const spent=repeat.combat.mp;tick(repeat,{technique:true});assert.equal(repeat.combat.feedback,'cooldown');assert.equal(repeat.combat.mp,spent);
const moveRoom=court();moveRoom.combat.mp=3;moveRoom.player.x=68;tick(moveRoom,{interact:true});assert.equal(moveRoom.progress.room,'hall');assert.equal(moveRoom.combat.mp,3);
const rest=court();rest.player.x=144;rest.combat.mp=0;tick(rest,{interact:true});assert.equal(rest.combat.mp,rest.combat.maxMp);
const recovery=court('ronin',144);recovery.combat.mp=2;move(recovery,{},72);assert.equal(recovery.combat.mp,3);

const trial=court();trial.progress.akariJoined=true;tick(trial,{swap:true});assert.equal(trial.progress.hero,'akari');
tick(trial,{swap:true});assert.equal(trial.progress.hero,'ronin','Ren is not in the party before recruitment');
const joined=createChronicle({...newChronicleProgress(),room:'resonanceWalk',hero:'akari',daybreak:true,belfryMemory:true,akariJoined:true});
Object.assign(joined.player,REN_MEETING);
assert.equal(interactionAt(joined),'recruitRen');tick(joined,{interact:true});assert.ok(joined.progress.renJoined&&joined.saveNeeded);
tick(joined,{swap:true});assert.equal(joined.progress.hero,'ren');assert.equal(joined.combat.weapon,'lance');
tick(joined,{swap:true});assert.equal(joined.progress.hero,'ronin');
assert.equal(CHRONICLE_COMBAT_PROFILES.staff.command.join('→'),'down→up');
console.log('PASS: all three spells, all three motion arts, mirrored direction, expiry, MP limits/recovery, Ren recruitment and swap.');
