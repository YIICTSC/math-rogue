import assert from 'node:assert/strict';

// Observations are explicit per card and per independent fixture, not interpreted from the DSL.
const checks={
 ENEMY_002:['1 s','-','- s','-','- s'],
 ENEMY_018:['012 A','-','2','- A','012'],
 ENEMY_043:['012 p','-','-','- p','012 p'],
 ENEMY_049:['0 d','0','2','- d','0'],
 ENEMY_056:['0 x','-','- x','-','-'],
 ENEMY_074:['0 d','-','2','- d','0'],
 ENEMY_076:['1 a','- a','- a','- a','1 a'],
 ENEMY_080:['1 u','2','-','- u','1'],
 ENEMY_086:['0 f','-','- f','-','- f'],
 ENEMY_094:['0 d','- d','- d','-','- d'],
 HERO_BARD_VACATION:['012 d','-','2','- d','012'],
};
const setups=[
 {name:'center-odd-sp-lead',lane:1,t:1,playerSp:4,foes:[0,1,2],allies:[0],supports:[1,3,2]},
 {name:'edge-even-sp-tie',lane:2,t:2,playerSp:6,foes:[0,1,2],allies:[0,1]},
 {name:'center-even-sp-tie-only-right-foe-own-actor-alone',lane:1,t:2,playerSp:6,foes:[2],allies:[],supports:[0,0,3]},
 {name:'edge-odd-sp-lead-no-foes-own-actor-alone',lane:0,t:1,playerSp:4,foes:[],allies:[],supports:[2,2,2]},
 {name:'center-odd-sp-refill-ties-before-unique',lane:1,t:1,playerSp:6,foes:[0,1,2],allies:[0,2]},
];
const filler='MTCG_ELEMENTARY_ENEMY_010', second='MTCG_ELEMENTARY_HERO_WARRIOR', support='MTCG_SUPPORT_MELOS_TRUST';
const unit=(uid,cardId=filler)=>({uid,cardId,health:12,healthBonus:20,attackBonus:0,shield:0,ready:true,stunned:false});

export function verifyReviewWave23(engine,cards,starters,rules){
 const result=new Map(),observations=[];
 for(const [index,[short,expects]] of Object.entries(checks).entries()){
  const cardId='MTCG_HIGH_SCHOOL_'+short,card=cards.get(cardId),seed=55001+index,testId='WAVE23_HIGH_SCHOOL_START_'+short;
  assert.equal(card.edition,'HIGH_SCHOOL');
  assert.equal(card.effectProgram.trigger,'TURN_START');assert.equal(card.effectProgram.resetRule,'ONCE_PER_TURN');
  assert.deepEqual(card.rulesText,rules[cardId]);
  const mk=(o=setups[0])=>{
    const x=engine.createPlacementBattle(starters.HIGH_SCHOOL,0,seed);
    for(const side of [x.player,x.cpu])Object.assign(side,{lanes:Array.from({length:3},()=>({unit:null,support:null})),hand:[],deck:[],discard:[],sp:0,maxSp:5,life:20});
    x.turn='PLAYER';x.turnNumber=o.t;x.player.sp=o.playerSp;x.cpu.deck=[filler,second];x.cpu.lanes[o.lane].unit=unit('actor',cardId);
    for(const l of o.allies)x.cpu.lanes[l].unit=unit('ally-'+l);
    for(const l of o.foes)x.player.lanes[l].unit=unit('foe-'+l);
    for(const [l,d] of (o.supports??[]).entries())if(d)x.player.lanes[l].support={uid:'support-'+l,cardId:support,durability:d};
    return x;
  };
  const snap=x=>({turn:x.turn,turnNumber:x.turnNumber,sp:[x.cpu.sp,x.player.sp],life:[x.cpu.life,x.player.life],
    enemies:x.player.lanes.map(l=>l.unit&&{stun:l.unit.stunned,ready:l.unit.ready,hp:l.unit.health}),
    supports:x.player.lanes.map(l=>l.support?.durability??null),discard:x.player.discard,
    shields:x.cpu.lanes.map(l=>l.unit?.shield??null),buffs:x.cpu.lanes.map(l=>l.unit?.timedAttackBonuses??null),
    hand:x.cpu.hand,log:x.log.slice(0,7),
    ownMemory:Object.fromEntries(Object.entries(x.effectMemory).filter(([key])=>key.startsWith(card.effectProgram.memoryKey+':')))});
  const run=x=>{const before=structuredClone(x),y=engine.endPlayerTurn(x);assert.deepEqual(x,before);return y;};
  const activeLogs=x=>x.log.filter(line=>line===card.name+'：固有効果').length;
  const cases=[];
  for(const [i,o] of setups.entries()){
   const original=mk(o),x=run(original),a=snap(x),[stun,...flags]=expects[i].split(' '),has=f=>flags.includes(f);
   assert.equal(x.cpu.maxSp,6,cardId+' / '+o.name);
   assert.deepEqual(a.sp,[has('p')?7:6,o.playerSp],cardId+' SP order');
   assert.deepEqual(a.hand,has('d')?[filler,second]:[filler],cardId+' unique plus normal draw');
   assert.deepEqual(a.enemies,original.player.lanes.map((lane,j)=>lane.unit?{stun:stun.includes(String(j)),ready:!stun.includes(String(j)),hp:12}:null),cardId+' / '+o.name);
   let damage=false;const expectedSupports=original.player.lanes.map(l=>{
    if(!l.support)return null;if(!has('x')||damage)return l.support.durability;
    damage=true;return l.support.durability-1||null;
   });
   assert.deepEqual(a.supports,expectedSupports,cardId+' supports are not units');
   assert.deepEqual(a.discard,has('x')&&i===0?[support]:[]);
   const leftmost=original.cpu.lanes.findIndex(l=>l.unit);
   assert.deepEqual(a.shields,original.cpu.lanes.map((l,j)=>!l.unit?null:has('A')?2:has('a')||has('f')&&j===leftmost||has('s')&&j===o.lane?1:0),cardId+' shield targets');
   assert.deepEqual(a.buffs,original.cpu.lanes.map(l=>l.unit?(has('u')?[{amount:1,expiresAtTurn:o.t+1}]:[]):null),cardId+' attack bonus');
   assert.equal(activeLogs(x),expects[i]==='-'?0:1,cardId+' unique log');
   cases.push({case:o.name,...a});
  }
  const initial=run(mk()),memory=structuredClone(initial.effectMemory);
  const same=mk();same.effectMemory={...memory};assert.equal(activeLogs(run(same)),0,cardId+' same instance and turn');
  const other=mk();other.effectMemory={...memory};other.cpu.lanes[1].unit.uid='another-instance';
  assert.equal(activeLogs(run(other)),1,cardId+' separate instance');
  const later=mk({...setups[0],t:3});later.effectMemory={...memory};assert.equal(activeLogs(run(later)),1,cardId+' later owner boundary');
  const victim=initial.player.lanes.findIndex(l=>l.unit?.stunned);
  assert(victim>=0);initial.cpu.hand=[];initial.cpu.deck=[];for(const l of initial.cpu.lanes)if(l.unit)l.unit.ready=false;
  const after=engine.runCpuTurn(initial),unitAfter=after.player.lanes[victim].unit;
  assert.equal(unitAfter.stunned,false);assert.equal(unitAfter.ready,false);
  assert.equal(engine.attackPlacementLane(after,'player',victim).ok,false);
  const safe=structuredClone(after);safe.cpu.lanes.forEach(l=>{l.unit=null;});safe.cpu.hand=[];safe.cpu.deck=[];
  const restored=engine.runCpuTurn(engine.endPlayerTurn(safe));
  assert.equal(restored.player.lanes[victim].unit.ready,true);
  cases.push({case:'opponent-next-start-consumes-stun-without-readying',victim,after:snap(after),restored:snap(restored)});
  if(short==='ENEMY_043'){
   const capped=mk({...setups[0],playerSp:8});capped.cpu.maxSp=8;
   const x=run(capped);
   assert.equal(x.cpu.sp,8);assert(x.player.lanes.every(l=>!l.unit.stunned),'Capped gain leaves a tie');
   cases.push({case:'sp-cap-does-not-break-tie',...snap(x)});
  }
  if(short==='ENEMY_080'){
   assert(after.cpu.lanes[1].unit.timedAttackBonuses.length);
   const tie=structuredClone(after);tie.player.sp=7;
   const next=run(tie);
   assert.deepEqual(next.cpu.lanes[1].unit.timedAttackBonuses,[]);
   assert.deepEqual(next.cpu.lanes[0].unit.timedAttackBonuses,[]);
   cases.push({case:'following-owner-start-removes-buff-without-reapplying-at-equal-sp',...snap(next)});
  }
  result.set(testId,cardId);observations.push({cardId,seed,testId,cases});
 }
 return {result,observations};
}
