import assert from 'node:assert/strict';
// Explicit expected actions, independent of the program under review.
// S: stun every enemy, d/e: 2/1 damage to all, n: 2 to opposing unit,
// b/x: all supports -1/first support -2, Q: all allied shields, h: heal self,
// m: mark, p: gain SP, r: extra draw.
const checks={
 ENEMY_031:['Sd','-','S','-','Sd','-','Sd','-'],
 ENEMY_041:['eb','b','eb','b','b','b','b','b'],
 ENEMY_043:['Qx','Q','Qx','Q','Qx','Q','Qx','Qx'],
 ENEMY_051:['mn','-','-','m','-','-','-','m'],
 ENEMY_053:['bh','-','bh','-','-','bh','b','h'],
 ENEMY_061:['eh','h','h','-','eh','-','eh','-'],
 ENEMY_063:['md','-','-','m','-','-','-','m'],
 HERO_SHIZUKU_VACATION:['mS','-','mS','-','mS','-','mS','m'],
 HERO_SERA_VACATION:['mp','mp','mp','-','mp','-','mp','-'],
 HERO_SOMA_VACATION:['mb','-','-','mb','-','-','-','mb'],
 HERO_RIKU_VACATION:['mr','-','-','mr','mr','-','mr','-'],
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
const legacy=['CENTER_POWER','CENTER_POWER','SUPPORT_BOND','CENTER_POWER','SUPPORT_BOND','CENTER_POWER','SUPPORT_BOND','RUSH','DIRECT_HEAL','DEPLOY_DAMAGE','REGEN'];
const every=new Set(['ENEMY_051','ENEMY_063','HERO_SERA_VACATION','HERO_RIKU_VACATION']);
const marks=new Set([...every,'HERO_SHIZUKU_VACATION','HERO_SOMA_VACATION']);
export function verifyReviewWave25(engine,cards,starters,rules){
 const result=new Map(),observations=[];
 for(const [index,[short,expects]] of Object.entries(checks).entries()){
  const cardId='MTCG_MAGIC_'+short,card=cards.get(cardId),seed=57001+index,testId='WAVE25_MAGIC_START_'+short;
  assert.equal(card.edition,'MAGIC');assert.equal(card.effectProgram.trigger,'TURN_START');
  assert.equal(card.effectProgram.resetRule,every.has(short)?'EVERY_TRIGGER':'ONCE_PER_TURN');
  assert.equal(card.effect,legacy[index]);assert.equal(card.amount,short==='HERO_SHIZUKU_VACATION'?2:1,cardId+" amount");assert.deepEqual(card.rulesText,rules[cardId]);
  const mk=(o=setups[0])=>{
   const x=engine.createPlacementBattle(starters.MAGIC,0,seed);
   for(const side of [x.player,x.cpu])Object.assign(side,{lanes:Array.from({length:3},()=>({unit:null,support:null})),hand:[],deck:[],discard:[],sp:0,maxSp:5,life:20});
   x.turn='PLAYER';x.turnNumber=o.t;x.player.sp=o.rivalSp;x.player.life=19;x.cpu.life=o.life;x.cpu.deck=[filler,second];x.cpu.lanes[o.lane].unit=unit('actor',cardId);
   for(const l of o.allies)x.cpu.lanes[l].unit=unit('ally-'+l);
   for(const l of o.foes)x.player.lanes[l].unit=unit('foe-'+l);
   for(const [l,d] of o.supports.entries())if(d)x.player.lanes[l].support={uid:'support-'+l,cardId:support,durability:d};
   return x;
  };
  const run=x=>{const before=structuredClone(x),y=engine.endPlayerTurn(x);assert.deepEqual(x,before);return y;};
  const logs=x=>x.log.filter(l=>l===card.name+'：固有効果').length;
  const mark=(uid='actor')=>card.effectProgram.memoryKey+':cpu:'+uid+':mark';
  const snap=x=>({sp:[x.cpu.sp,x.player.sp],life:[x.cpu.life,x.player.life],own:x.cpu.lanes.map(l=>l.unit&&{hp:l.unit.health,shield:l.unit.shield}),foes:x.player.lanes.map(l=>l.unit&&{hp:l.unit.health,stun:l.unit.stunned,ready:l.unit.ready,shield:l.unit.shield}),supports:x.player.lanes.map(l=>l.support?.durability??null),discard:x.player.discard,hand:x.cpu.hand,memory:Object.fromEntries(Object.entries(x.effectMemory).filter(([key])=>key.startsWith(card.effectProgram.memoryKey+':'))),logs:logs(x)});
  const cases=[];
  const check=(original,o,flags,prior=0)=>{
   const x=run(original),a=snap(x),has=c=>flags.includes(c);
   assert.equal(x.cpu.maxSp,Math.min(8,original.cpu.maxSp+1));
   assert.deepEqual(a.sp,[Math.min(8,x.cpu.maxSp+(has('p')?1:0)),o.rivalSp],cardId+' SP');
   assert.deepEqual(a.hand,has('r')?[filler,second]:[filler],cardId+' draw');
   assert.deepEqual(a.life,[o.life,19],cardId+' life');
   assert.deepEqual(a.foes,original.player.lanes.map((l,j)=>l.unit?{hp:12-(has('d')||has('n')&&j===o.lane?2:has('e')?1:0),shield:0,stun:has('S'),ready:!has('S')}:null),cardId+' enemy '+o.name);
   const first=original.player.lanes.findIndex(l=>l.support);
   const expected=original.player.lanes.map((l,j)=>{if(!l.support)return null;const hp=l.support.durability-(has('b')?1:has('x')&&j===first?2:0);return hp>0?hp:null;});
   assert.deepEqual(a.supports,expected,cardId+' support '+o.name);assert.deepEqual(a.discard,original.player.lanes.flatMap((l,j)=>l.support&&expected[j]===null?[support]:[]));
   assert.deepEqual(a.own,original.cpu.lanes.map((l,j)=>l.unit?{hp:j===o.lane&&has('h')?Math.min(l.unit.health+1,engine.getUnitMaxHealth(l,j)):l.unit.health,shield:has('Q')?1:0}:null),cardId+' own '+o.name);
   assert.equal(a.memory[mark(original.cpu.lanes[o.lane].unit.uid)]??0,prior+(has('m')?1:0),cardId+' mark');
   assert.equal(a.logs,flags==='-'?0:1,cardId+' log '+o.name);cases.push({case:o.name,...a});return x;
  };
  for(const [i,o] of setups.entries())check(mk(o),o,expects[i]);
  const initial=run(mk()),memory=structuredClone(initial.effectMemory);
  const same=mk();same.effectMemory={...memory};check(same,{...setups[0],name:'same stamp'},every.has(short)?expects[0]:'-',marks.has(short)?1:0);
  const other=mk();other.effectMemory={...memory};other.cpu.lanes[1].unit.uid='other';
  check(other,{...setups[0],name:'different UID same stamp'},expects[0]);
  const laterO={...setups[0],t:3,name:'later owner turn'},later=mk(laterO);later.effectMemory={...memory};check(later,laterO,expects[0],marks.has(short)?1:0);
  if(marks.has(short)){
   // Change lane, turn parity, SP comparison, and presence of enemy units
   // according to the specific card's marking predicate. Still same UID.
   const [o,follow]=short==='ENEMY_051'?[{...setups[1],t:4},'n']:short==='ENEMY_063'?[{...setups[1],t:4},'d']:short==='HERO_SHIZUKU_VACATION'?[{...setups[1],t:4},'S']:short==='HERO_SERA_VACATION'?[{...setups[5],t:4},'p']:short==='HERO_SOMA_VACATION'?[{...setups[1],t:4},'b']:[{...setups[1],t:4},'r'];
   const marked=mk(o);marked.effectMemory={...memory};check(marked,{...o,name:'same UID previous mark survives false predicate'},follow,1);
   const fresh=mk(o);fresh.effectMemory={...memory};fresh.cpu.lanes[o.lane].unit.uid='new';check(fresh,{...o,name:'different UID cannot inherit mark'},'-');
  }
  if(initial.player.lanes.some(l=>l.unit?.stunned)){
   initial.cpu.hand=[];initial.cpu.deck=[];initial.cpu.lanes.forEach(l=>{if(l.unit)l.unit.ready=false;});
   const after=engine.runCpuTurn(initial);
   for(const [i,l] of initial.player.lanes.entries())if(l.unit?.stunned){assert.equal(after.player.lanes[i].unit.ready,false);assert.equal(after.player.lanes[i].unit.stunned,false);}
   cases.push({case:'stun consumes next owner ready window',...snap(after)});
  }
  if(short==='ENEMY_061'){
   const depleted=mk({...setups[0],foes:[2]});depleted.player.lanes[2].unit.health=1;
   const after=run(depleted);assert.equal(after.player.lanes[2].unit,null);assert.equal(after.cpu.lanes[1].unit.health,12);cases.push({case:'last enemy defeated before heal condition',...snap(after)});
  }
  if(short==='HERO_SERA_VACATION'){
   const capped=mk({...setups[5],t:4});capped.cpu.maxSp=8;capped.effectMemory={...memory};
   const after=run(capped);assert.equal(after.cpu.sp,8);assert.equal(logs(after),0);assert.equal(after.effectMemory[mark()],1);cases.push({case:'marked SP gain respects cap8',...snap(after)});
  }
  const base=mk(setups[0]);base.player.lanes=Array.from({length:3},()=>({unit:null,support:null}));base.cpu.lanes=Array.from({length:3},()=>({unit:null,support:null}));base.player.sp=8;base.player.maxSp=8;base.player.hand=[cardId];base.player.life=10;
  if(card.effect==='RUSH'||card.effect==='DEPLOY_DAMAGE'){
   base.cpu.lanes[1].unit=unit('defender');const placed=engine.playPlacementCard(base,'player',0,1);assert.equal(placed.ok,true);
   assert.equal(placed.battle.player.lanes[1].unit.ready,card.effect==='RUSH');assert.equal(placed.battle.cpu.lanes[1].unit.health,card.effect==='DEPLOY_DAMAGE'?11:12);
  }else if(card.effect==='DIRECT_HEAL'){
   base.player.lanes[1].unit=unit('direct',cardId);const attack=engine.attackPlacementLane(base,'player',1);assert.equal(attack.ok,true);assert.equal(attack.battle.player.life,11);
  }else if(card.effect==='REGEN'){
   base.player.lanes[1].unit=unit('regen',cardId);assert.equal(run(base).player.lanes[1].unit.health,13);
  }else if(card.effect==='CENTER_POWER'){
   const lane={unit:unit('center',cardId),support:null};assert.equal(engine.getUnitAttack(lane,1)-engine.getUnitAttack(lane,0),1);assert.equal(engine.getUnitMaxHealth(lane,1)-engine.getUnitMaxHealth(lane,0),1);
  }else{
   const lane={unit:unit('bond',cardId),support:null};const neutral=Array.from(cards.values()).find(c=>c.kind==='SUPPORT'&&c.effect!=='ATTACK_AURA'&&c.effect!=='HEALTH_AURA');
   assert.equal(engine.getUnitAttack({...lane,support:{uid:'s',cardId:neutral.id,durability:3}},0)-engine.getUnitAttack(lane,0),1);
  }
  result.set(testId,cardId);observations.push({cardId,seed,testId,cases});
 }
 return {result,observations};
}
