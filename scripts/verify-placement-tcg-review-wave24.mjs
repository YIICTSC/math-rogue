import assert from 'node:assert/strict';

// Literal independently reviewed outcomes: m mark, b all supports -1, x first support -2,
// q self Shield, Q all own Shield, d enemy units -2 health, h self heal, l life drain,
// s0/s2 first occupied enemy stunned. These are not generated from effectProgram.
const checks = {
 HERO_TSUBASA_BEFORE:['mb','-','-','mb','-','-','-','mb'],
 HERO_REI_BEFORE:['s0d','-','s2','-','s0d','-','s0d','-'],
 HERO_SERA_BEFORE:['qd','-','qd','-','-','q','q','-'],
 HERO_REN_BEFORE:['mh','-','-','mh','-','-','-','mh'],
 HERO_YAMATO_BEFORE:['s0b','s0','s2','b','s0','-','s0','b'],
 HERO_LEON_BEFORE:['qx','-','x','q','-','x','x','q'],
 ENEMY_001:['Qb','Q','Qb','Q','Qb','Q','Qb','Qb'],
 ENEMY_003:['mx','-','-','mx','-','-','-','mx'],
 ENEMY_011:['s0x','-','s2x','-','-','x','s0','x'],
 ENEMY_013:['Qh','h','Qh','h','h','Qh','h','Qh'],
 ENEMY_021:['ml','-','-','ml','-','-','-','ml'],
 ENEMY_023:['s0d','-','d','-','-','-','d','-'],
};
const setups=[
 {name:'center odd lead life10',lane:1,t:1,life:10,rivalSp:4,allies:[0],foes:[0,1,2],supports:[1,3,2]},
 {name:'edge even tie life11 full',lane:2,t:2,life:11,rivalSp:6,allies:[0,1],foes:[0,1,2],supports:[3,1,2]},
 {name:'center even tie right only',lane:1,t:2,life:10,rivalSp:6,allies:[],foes:[2],supports:[1,0,3]},
 {name:'edge odd lead full no foes',lane:0,t:1,life:11,rivalSp:4,allies:[1,2],foes:[],supports:[2,2,2]},
 {name:'center odd tie life11 full',lane:1,t:1,life:11,rivalSp:6,allies:[0,2],foes:[0,1,2],supports:[3,3,3]},
 {name:'edge even behind empty no foes',lane:2,t:2,life:10,rivalSp:7,allies:[0],foes:[],supports:[2,4,0]},
 {name:'center odd tie life10 full',lane:1,t:1,life:10,rivalSp:6,allies:[0,2],foes:[0,1,2],supports:[1,3,2]},
 {name:'center even lead life20 actor alone no foes',lane:1,t:2,life:20,rivalSp:4,allies:[],foes:[],supports:[0,0,3]},
];
const filler='MTCG_ELEMENTARY_ENEMY_010',second='MTCG_ELEMENTARY_HERO_WARRIOR',support='MTCG_SUPPORT_MELOS_TRUST';
const unit=(uid,cardId=filler)=>({uid,cardId,health:12,healthBonus:20,attackBonus:0,shield:0,ready:true,stunned:false});
const marks=new Set(['HERO_TSUBASA_BEFORE','HERO_REN_BEFORE','ENEMY_003','ENEMY_021']);
const center=new Set(['HERO_TSUBASA_BEFORE','HERO_SERA_BEFORE','HERO_YAMATO_BEFORE','ENEMY_001','ENEMY_011','ENEMY_021']);
export function verifyReviewWave24(engine,cards,starters,rules){
 const result=new Map(),observations=[];
 for(const [index,[short,expects]] of Object.entries(checks).entries()){
  const cardId='MTCG_MAGIC_'+short,card=cards.get(cardId),seed=56001+index,testId='WAVE24_MAGIC_START_'+short,marked=marks.has(short);
  assert.equal(card.edition,'MAGIC');assert.equal(card.effectProgram.trigger,'TURN_START');assert.equal(card.effectProgram.resetRule,marked?'EVERY_TRIGGER':'ONCE_PER_TURN');
  assert.equal(card.effect,center.has(short)?'CENTER_POWER':'SUPPORT_BOND');assert.equal(card.amount,1);assert.deepEqual(card.rulesText,rules[cardId]);
  const mk=(o=setups[0])=>{
   const x=engine.createPlacementBattle(starters.MAGIC,0,seed);
   for(const side of [x.player,x.cpu])Object.assign(side,{lanes:Array.from({length:3},()=>({unit:null,support:null})),hand:[],deck:[],discard:[],sp:0,maxSp:5,life:20});
   x.turn='PLAYER';x.turnNumber=o.t;x.player.sp=o.rivalSp;x.player.life=19;x.cpu.life=o.life;x.cpu.deck=[filler,second];x.cpu.lanes[o.lane].unit=unit('actor',cardId);
   for(const l of o.allies)x.cpu.lanes[l].unit=unit('ally-'+l);
   for(const l of o.foes)x.player.lanes[l].unit=unit('foe-'+l);
   for(const [l,d] of o.supports.entries())if(d)x.player.lanes[l].support={uid:'support-'+l,cardId:support,durability:d};
   return x;
  };
  const stamp=(uid='actor')=>card.effectProgram.memoryKey+':cpu:'+uid+':mark';
  const run=x=>{const before=structuredClone(x),y=engine.endPlayerTurn(x);assert.deepEqual(x,before);return y;};
  const logs=x=>x.log.filter(l=>l===card.name+'：固有効果').length;
  const snap=x=>({sp:[x.cpu.sp,x.player.sp],life:[x.cpu.life,x.player.life],own:x.cpu.lanes.map(l=>l.unit&&{hp:l.unit.health,shield:l.unit.shield,ready:l.unit.ready}),foes:x.player.lanes.map(l=>l.unit&&{hp:l.unit.health,shield:l.unit.shield,stun:l.unit.stunned,ready:l.unit.ready}),supports:x.player.lanes.map(l=>l.support?.durability??null),discard:x.player.discard,hand:x.cpu.hand,memory:Object.fromEntries(Object.entries(x.effectMemory).filter(([key])=>key.startsWith(card.effectProgram.memoryKey+':'))),logs:logs(x)});
  const cases=[];
  const check=(original,o,flags,previousMark=0)=>{
   const x=run(original),a=snap(x),has=c=>flags.includes(c);
   assert.equal(x.cpu.maxSp,Math.min(8,original.cpu.maxSp+1),cardId+' '+o.name);
   assert.deepEqual(a.sp,[x.cpu.maxSp,o.rivalSp],cardId+' SP refill');
   assert.deepEqual(a.hand,[filler],cardId+' only normal draw');
   assert.deepEqual(a.life,[Math.min(20,o.life+(has('l')?1:0)),19-(has('l')?1:0)],cardId+' life');
   assert.deepEqual(a.foes,original.player.lanes.map((l,j)=>l.unit?{hp:12-(has('d')?2:0),shield:0,stun:has('s'+j),ready:!has('s'+j)}:null),cardId+' enemy targets '+o.name);
   const first=original.player.lanes.findIndex(l=>l.support);
   const supportExpected=original.player.lanes.map((l,j)=>{if(!l.support)return null;let value=l.support.durability-(has('b')?1:has('x')&&j===first?2:0);return value>0?value:null;});
   assert.deepEqual(a.supports,supportExpected,cardId+' support targets '+o.name);
   assert.deepEqual(a.discard,original.player.lanes.flatMap((l,j)=>l.support&&supportExpected[j]===null?[support]:[]),cardId+' discard only broken supports');
   assert.deepEqual(a.own,original.cpu.lanes.map((l,j)=>l.unit?{hp:j===o.lane&&has('h')?Math.min(l.unit.health+1,engine.getUnitMaxHealth(l,j)):l.unit.health,shield:has('Q')||has('q')&&j===o.lane?1:0,ready:!l.unit.stunned}:null),cardId+' own targets '+o.name);
   assert.equal(a.memory[stamp(original.cpu.lanes[o.lane].unit.uid)]??0,previousMark+(has('m')?1:0),cardId+' mark');
   assert.equal(a.logs,flags==='-'?0:1,cardId+' unique log '+o.name);
   cases.push({case:o.name,...a});return x;
  };
  for(const [i,o] of setups.entries())check(mk(o),o,expects[i]);
  const initial=run(mk()),memory=structuredClone(initial.effectMemory);
  const same=mk();same.effectMemory={...memory};
  if(marked){
   check(same,{...setups[0],name:'same stamp and instance creates a second mark'},expects[0],1);
   const follow=short==='HERO_TSUBASA_BEFORE'?'b':short==='HERO_REN_BEFORE'?'h':short==='ENEMY_003'?'x':'l';
   for(const rivalSp of [6,7]){
    const o={...setups[2],t:3,rivalSp,name:'later mark survives '+rivalSp},later=mk(o);later.effectMemory={...memory};check(later,o,follow,1);
   }
   const o={...setups[1],name:'same card separate UID at tie'},other=mk(o);other.effectMemory={...memory};other.cpu.lanes[o.lane].unit.uid='other';check(other,o,'-');
  }else{
   check(same,{...setups[0],name:'same stamp and instance suppressed'},'-');
   const other=mk();other.effectMemory={...memory};other.cpu.lanes[1].unit.uid='other';check(other,{...setups[0],name:'same stamp different instance'},expects[0]);
   const o={...setups[0],t:3,name:'next owner turn'},later=mk(o);later.effectMemory={...memory};check(later,o,expects[0]);
  }
  const victim=initial.player.lanes.findIndex(l=>l.unit?.stunned);
  if(victim>=0){
   initial.cpu.hand=[];initial.cpu.deck=[];for(const l of initial.cpu.lanes)if(l.unit)l.unit.ready=false;
   const after=engine.runCpuTurn(initial);assert.equal(after.player.lanes[victim].unit.stunned,false);assert.equal(after.player.lanes[victim].unit.ready,false);assert.equal(engine.attackPlacementLane(after,'player',victim).ok,false);
   const safe=structuredClone(after);safe.cpu.lanes.forEach(l=>l.unit=null);safe.cpu.hand=[];safe.cpu.deck=[];
   const restored=engine.runCpuTurn(engine.endPlayerTurn(safe));assert.equal(restored.player.lanes[victim].unit.ready,true);cases.push({case:'stun skips next owner action',victim,after:snap(after),restored:snap(restored)});
  }
  const ownStunned=mk();ownStunned.cpu.lanes[1].unit.stunned=true;ownStunned.cpu.lanes[1].unit.ready=false;
  check(ownStunned,{...setups[0],name:'stunned actor still triggers unique'},expects[0]);
  if(marked){
   const o={...setups[1],t:3,name:'same marked UID moved from center to edge'},moved=mk(o);moved.effectMemory={...memory};
   const follow=short==='HERO_TSUBASA_BEFORE'?'b':short==='HERO_REN_BEFORE'?'h':short==='ENEMY_003'?'x':'l';
   check(moved,o,follow,1);
   const capped=mk({...setups[0],rivalSp:8});capped.cpu.maxSp=8;
   const cap=run(capped);assert.equal(cap.cpu.sp,8);assert.equal(cap.effectMemory[stamp()]??0,0);assert.equal(logs(cap),0);cases.push({case:'SP cap remains tied before unique',...snap(cap)});
  }
  if(short==='HERO_REN_BEFORE'||short==='ENEMY_013'){
   const full=mk({...setups[1],t:3});if(marked)full.effectMemory={...memory};
   const actor=full.cpu.lanes[2];actor.unit.health=engine.getUnitMaxHealth(actor,2);
   const healed=run(full);assert.equal(healed.cpu.lanes[2].unit.health,actor.unit.health);assert.equal(logs(healed),0);cases.push({case:'max health is not exceeded',...snap(healed)});
  }
  if(short==='HERO_REI_BEFORE'||short==='HERO_SERA_BEFORE'||short==='ENEMY_023'){
   const guarded=mk();guarded.player.lanes[0].unit.shield=1;guarded.player.lanes[1].unit.shield=3;
   const after=run(guarded);assert.deepEqual(after.player.lanes.map(l=>[l.unit.health,l.unit.shield]),[[11,0],[12,1],[10,0]]);cases.push({case:'ordinary damage consumes enemy shields',...snap(after)});
  }
  const passive={unit:unit('passive',cardId),support:null};
  assert.equal(engine.getUnitAttack(passive,1)-engine.getUnitAttack(passive,0),center.has(short)?1:0);
  assert.equal(engine.getUnitMaxHealth(passive,1)-engine.getUnitMaxHealth(passive,0),center.has(short)?1:0);
  if(!center.has(short)){
   const neutralSupport=Array.from(cards.values()).find(c=>c.kind==='SUPPORT'&&c.effect!=='ATTACK_AURA'&&c.effect!=='HEALTH_AURA');assert(neutralSupport);
   assert.equal(engine.getUnitAttack({...passive,support:{uid:'s',cardId:neutralSupport.id,durability:3}},0)-engine.getUnitAttack(passive,0),1);
  }
  result.set(testId,cardId);observations.push({cardId,seed,testId,cases});
 }
 return {result,observations};
}
