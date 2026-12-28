import assert from 'node:assert/strict';
// Independent literal fixtures: s leftmost stun, S all stun, h self heal, L all allied heal,
// k leftmost heal, m mark, D all foes -2, X leftmost support -2, b all supports -1,
// c discard last, A all allied attack +1.
const checks={
 HERO_MIRAI_BEFORE:['sh','-','h','-','-','h','h','-'],
 HERO_RIKU_BEFORE:['mD','-','-','m','-','-','-','m'],
 ENEMY_009:['mh','-','-','mh','-','-','-','mh'],
 ENEMY_019:['sX','X','X','-','sX','-','sX','-'],
 ENEMY_029:['sc','s','sc','-','sc','-','sc','c'],
 ENEMY_039:['mS','-','-','m','-','-','-','m'],
 ENEMY_049:['Lb','L','L','b','L','-','L','b'],
 ENEMY_059:['sX','-','s','X','sX','-','sX','-'],
 HERO_HIYORI_VACATION:['mL','mL','mL','mL','mL','mL','mL','mL'],
 HERO_MIRAI_VACATION:['mA','-','-','mA','-','-','-','mA'],
 HERO_MINATO_VACATION:['mk','-','mk','-','-','mk','mk','-'],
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
const baseEffects=['REGEN','REGEN','REGEN','REGEN','REGEN','REGEN','REGEN','REGEN','REGEN','PIERCE','RUSH'];
const amounts=[1,1,1,1,1,1,1,1,1,2,2];
const marks=new Set(['HERO_RIKU_BEFORE','ENEMY_009','ENEMY_039','HERO_HIYORI_VACATION','HERO_MIRAI_VACATION','HERO_MINATO_VACATION']);
const every=new Set(['HERO_RIKU_BEFORE','ENEMY_009','ENEMY_039','HERO_MIRAI_VACATION']);
const retained={HERO_RIKU_BEFORE:'D',ENEMY_009:'h',ENEMY_039:'S',HERO_HIYORI_VACATION:'mL',HERO_MIRAI_VACATION:'A',HERO_MINATO_VACATION:'k'};
export function verifyReviewWave30(engine,cards,starters,rules){
 const result=new Map(),observations=[];
 for(const [index,[short,expects]] of Object.entries(checks).entries()){
  const id='MTCG_MAGIC_'+short,card=cards.get(id),seed=62001+index,testId='WAVE30_MAGIC_END_'+short,marked=marks.has(short);
  assert.equal(card.edition,'MAGIC');assert.equal(card.effectProgram.trigger,'TURN_END');assert.equal(card.effectProgram.resetRule,every.has(short)?'EVERY_TRIGGER':'ONCE_PER_TURN');assert.equal(card.effect,baseEffects[index]);assert.equal(card.amount,amounts[index]);assert.deepEqual(card.rulesText,rules[id]);
  const regen=card.effect==='REGEN'?1:0;
  const mk=(o=setups[0])=>{
   const x=engine.createPlacementBattle(starters.MAGIC,0,seed);
   for(const side of [x.player,x.cpu])Object.assign(side,{lanes:Array.from({length:3},()=>({unit:null,support:null})),hand:[],deck:[],discard:[],sp:0,maxSp:5,life:20});
   x.turn='PLAYER';x.turnNumber=o.t;x.player.sp=6;x.player.maxSp=6;x.cpu.sp=o.rivalSp;x.player.life=o.life;x.cpu.life=19;x.player.hand=[filler,second];x.player.deck=[filler,second];x.cpu.deck=[second];x.player.lanes[o.lane].unit=unit('actor',id);
   for(const l of o.allies)x.player.lanes[l].unit=unit('ally-'+l);
   for(const l of o.foes)x.cpu.lanes[l].unit=unit('foe-'+l);
   for(const [l,d] of o.supports.entries())if(d)x.cpu.lanes[l].support={uid:'support-'+l,cardId:support,durability:d};
   return x;
  };
  const mark=(uid='actor')=>card.effectProgram.memoryKey+':player:'+uid+':mark';
  const run=x=>{const before=structuredClone(x),y=engine.endPlayerTurn(x);assert.deepEqual(x,before);return y;};
  const logs=x=>x.log.filter(l=>l===card.name+'：固有効果').length;
  const snap=x=>({sp:[x.player.sp,x.cpu.sp],life:[x.player.life,x.cpu.life],own:x.player.lanes.map(l=>l.unit&&{hp:l.unit.health,shield:l.unit.shield,a:l.unit.timedAttackBonuses??[]}),foes:x.cpu.lanes.map(l=>l.unit&&{hp:l.unit.health,stun:l.unit.stunned,ready:l.unit.ready,shield:l.unit.shield}),supports:x.cpu.lanes.map(l=>l.support?.durability??null),discard:x.cpu.discard,hand:x.player.hand,memory:Object.fromEntries(Object.entries(x.effectMemory).filter(([key])=>key.startsWith(card.effectProgram.memoryKey+':'))),logs:logs(x)});
  const cases=[];
  const check=(original,o,flags,prior=0,expectedLog=flags==='-'?0:1)=>{
   const x=run(original),a=snap(x),has=c=>flags.includes(c),first=original.cpu.lanes.findIndex(l=>l.unit),ownFirst=original.player.lanes.findIndex(l=>l.unit);
   assert.deepEqual(a.sp,[6,6],id+' SP '+o.name);assert.deepEqual(a.life,[o.life,19],id+' life unchanged');
   assert.deepEqual(a.hand,has('c')?original.player.hand.slice(0,-1):original.player.hand,id+' hand');
   assert.deepEqual(x.player.discard,has('c')?[original.player.hand.at(-1)]:[],id+' last card');
   assert.deepEqual(x.cpu.hand,[second],id+' ordinary opponent draw');
   assert.deepEqual(a.foes,original.cpu.lanes.map((l,j)=>l.unit?{hp:l.unit.health-(has('D')?Math.max(0,2-l.unit.shield):0),stun:false,ready:!(has('S')||has('s')&&j===first),shield:has('D')?Math.max(0,l.unit.shield-2):l.unit.shield}:null),id+' enemy '+o.name);
   const firstSupport=original.cpu.lanes.findIndex(l=>l.support);
   const expected=original.cpu.lanes.map((l,j)=>{if(!l.support)return null;const hp=l.support.durability-(has('b')?1:has('X')&&j===firstSupport?2:0);return hp>0?hp:null;});
   assert.deepEqual(a.supports,expected,id+' support');assert.deepEqual(a.discard,original.cpu.lanes.flatMap((l,j)=>l.support&&expected[j]===null?[support]:[]));
   assert.deepEqual(a.own,original.player.lanes.map((l,j)=>l.unit?{hp:Math.min(engine.getUnitMaxHealth(l,j),l.unit.health+(j===o.lane?regen:0)+(has('L')||has('h')&&j===o.lane||has('k')&&j===ownFirst?1:0)),shield:l.unit.shield,a:has('A')?[{amount:1,expiresAtTurn:o.t+2}]:[]}:null),id+' own '+o.name);
   assert.equal(a.memory[mark(original.player.lanes[o.lane].unit.uid)]??0,prior+(has('m')?1:0),id+' mark '+o.name);
   assert.equal(a.logs,expectedLog,id+' log '+o.name);cases.push({case:o.name,...a});return x;
  };
  for(const [i,o] of setups.entries())check(mk(o),o,expects[i]);
  const initial=run(mk()),memory=structuredClone(initial.effectMemory);
  const same=mk();same.effectMemory={...memory};check(same,{...setups[0],name:'same stamp same UID'},every.has(short)?expects[0]:'-',marked?1:0);
  const distinct=mk();distinct.effectMemory={...memory};distinct.player.lanes[1].unit.uid='new';check(distinct,{...setups[0],name:'same stamp new UID'},expects[0]);
  const laterO={...setups[0],t:3,name:'later owner turn'},later=mk(laterO);later.effectMemory={...memory};check(later,laterO,expects[0],marked?1:0);
  if(marked){
   const o={...setups[1],t:4,name:'retained mark despite different condition/lane'},old=mk(o);old.effectMemory={...memory};
   check(old,o,retained[short],1);
   const fresh=mk(o);fresh.effectMemory={...memory};fresh.player.lanes[o.lane].unit.uid='fresh';
   check(fresh,{...o,name:'fresh UID cannot inherit mark'},short==='HERO_HIYORI_VACATION'?'mL':'-');
  }
  if(short==='HERO_RIKU_BEFORE'){
   const shielded=mk();shielded.cpu.lanes[0].unit.shield=1;shielded.cpu.lanes[1].unit.shield=2;shielded.cpu.lanes[2].unit.shield=3;
   check(shielded,{...setups[0],name:'one two and three shields absorb damage'},'mD');
  }
  if(short==='HERO_MIRAI_BEFORE'||short==='ENEMY_019'||short==='ENEMY_029'||short==='ENEMY_039'||short==='ENEMY_059'){
   assert.equal(engine.attackPlacementLane(initial,'cpu',0).ok,false);
  }
  if(short==='ENEMY_029'){
   const empty=mk();empty.player.hand=[];check(empty,{...setups[0],name:'empty hand no phantom discard'},'s');
  }
  if(short==='HERO_MIRAI_VACATION'){
   const safe=structuredClone(initial);safe.cpu.lanes=Array.from({length:3},()=>({unit:null,support:null}));safe.cpu.hand=[];safe.cpu.deck=[];
   const next=engine.runCpuTurn(safe);for(const l of next.player.lanes)if(l.unit)assert.deepEqual(l.unit.timedAttackBonuses,[{amount:1,expiresAtTurn:3}]);
   const expiry=structuredClone(next);expiry.turn='CPU';expiry.turnNumber=2;for(const l of engine.runCpuTurn(expiry).player.lanes)if(l.unit)assert.deepEqual(l.unit.timedAttackBonuses,[]);
  }
  // Regeneration and unique healing cap Health, not Life; all non-heal effects remain distinct.
  if(short==='HERO_MIRAI_BEFORE'||short==='ENEMY_009'||short==='HERO_HIYORI_VACATION'||short==='HERO_MINATO_VACATION'){
   const capped=mk();for(const [j,l] of capped.player.lanes.entries())if(l.unit)l.unit.health=engine.getUnitMaxHealth(l,j);
   check(capped,{...setups[0],name:'full Health cannot over-heal'},expects[0],0,1);
  }
  const base=mk();base.player.lanes=Array.from({length:3},()=>({unit:null,support:null}));base.cpu.lanes=Array.from({length:3},()=>({unit:null,support:null}));base.player.sp=8;base.player.hand=[id];base.player.life=10;
  if(card.effect==='RUSH'){const a=engine.playPlacementCard(base,'player',0,1);assert(a.ok);assert.equal(a.battle.player.lanes[1].unit.ready,true);assert(engine.attackPlacementLane(a.battle,'player',1).ok);}
  else if(card.effect==='PIERCE'){base.player.lanes[1].unit=unit('base',id);base.player.lanes[1].unit.attackBonus=4;const victim=unit('weak');victim.health=1;base.cpu.lanes[1].unit=victim;const a=engine.attackPlacementLane(base,'player',1);assert(a.ok);assert.equal(a.battle.cpu.lanes[1].unit,null);assert.equal(a.battle.cpu.life,17);}
  else {const o={...setups[7],life:20,rivalSp:7,name:'base regeneration separate from unique'};const plain=mk(o);plain.player.lanes[o.lane].unit.health=1;const after=run(plain);assert.equal(after.player.lanes[o.lane].unit.health,short==='HERO_HIYORI_VACATION'?3:2);}
  result.set(testId,id);observations.push({cardId:id,seed,testId,cases});
 }
 return {result,observations};
}
