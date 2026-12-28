import assert from 'node:assert/strict';
// Literal expected outcomes, not interpreted from the DSL.
// m mark; a attack buff; H health buff; q self shield; j first allied shield; Q all allied shield;
// b same-lane support damage; n same-lane enemy damage; d all enemy damage; f first enemy damage;
// h self heal; k first allied heal; r draw; l enemy Life damage; x Life drain; p SP gain; s first enemy stunned.
// L: heal all allied units by one, S: stun all enemies.
// B first enemy support -1; P SP+2; A all allies attack+2; a all allies attack+1;
// H first ally health+1; g enemy life-2; z drain2; c discard last hand.
// M: move one adjacent lane; X: first support -2; b: all supports -1.
const checks={
 ENEMY_027:['MX','-','MX','-','X','M','X','MX'],
 ENEMY_046:['BM','B','BM','-','B','M','B','M'],
 ENEMY_078:['kQ','-','k','Q','k','-','k','kQ'],
 ENEMY_081:['Sr','r','r','-','r','-','r','-'],
 ENEMY_089:['rQ','Q','Q','rQ','Q','Q','Q','rQ'],
 ENEMY_095:['pb','-','b','p','b','-','b','pb'],
 ENEMY_101:['rp','-','p','r','rp','-','rp','p'],
 HERO_CARETAKER_VACATION:['Lr','r','Lr','r','r','Lr','Lr','r'],
 HERO_LIBRARIAN_VACATION:['rH','-','H','r','rH','-','rH','H'],
 HERO_GARDENER_VACATION:['ka','k','k','ka','ka','k','ka','k'],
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
const baseEffects=['PIERCE','SUPPORT_BOND','DIRECT_HEAL','RUSH','DEPLOY_HEAL','KILL_DRAW','RUSH','REGEN','SUPPORT_BOND','DIRECT_HEAL'];
const amounts=[2,1,1,2,2,2,2,1,1,1];const marks=new Set();const every=new Set(['HERO_GARDENER_VACATION']);
export function verifyReviewWave29(engine,cards,starters,rules){
 const result=new Map(),observations=[];
 for(const [index,[short,expects]] of Object.entries(checks).entries()){
  const id='MTCG_HIGH_SCHOOL_'+short,card=cards.get(id),seed=61001+index,testId='WAVE29_HIGH_SCHOOL_END_'+short,marked=marks.has(short);
  assert.equal(card.edition,'HIGH_SCHOOL');assert.equal(card.effectProgram.trigger,'TURN_END');assert.equal(card.effectProgram.resetRule,every.has(short)?'EVERY_TRIGGER':'ONCE_PER_TURN');assert.equal(card.effect,baseEffects[index]);assert.equal(card.amount,amounts[index],id+' base amount');assert.deepEqual(card.rulesText,rules[id]);
  const regen=card.effect==='REGEN'?1:0;
  const mk=(o=setups[0])=>{
   const x=engine.createPlacementBattle(starters.HIGH_SCHOOL,0,seed);
   for(const side of [x.player,x.cpu])Object.assign(side,{lanes:Array.from({length:3},()=>({unit:null,support:null})),hand:[],deck:[],discard:[],sp:0,maxSp:5,life:20});
   x.turn='PLAYER';x.turnNumber=o.t;x.player.sp=6;x.player.maxSp=6;x.cpu.sp=o.rivalSp;x.player.life=o.life;x.cpu.life=19;x.player.hand=[second];x.player.deck=[filler,second];x.cpu.deck=[second];x.player.lanes[o.lane].unit=unit('actor',id);
   for(const l of o.allies)x.player.lanes[l].unit=unit('ally-'+l);
   for(const l of o.foes)x.cpu.lanes[l].unit=unit('foe-'+l);
   for(const [l,d] of o.supports.entries())if(d)x.cpu.lanes[l].support={uid:'support-'+l,cardId:support,durability:d};
   return x;
  };
  const mark=(uid='actor')=>card.effectProgram.memoryKey+':player:'+uid+':mark';
  const run=x=>{const before=structuredClone(x),y=engine.endPlayerTurn(x);assert.deepEqual(x,before);return y;};
  const logs=x=>x.log.filter(l=>l===card.name+'：固有効果').length;
  const snap=x=>({sp:[x.player.sp,x.cpu.sp],life:[x.player.life,x.cpu.life],own:x.player.lanes.map(l=>l.unit&&{hp:l.unit.health,shield:l.unit.shield,a:l.unit.timedAttackBonuses??[],H:l.unit.timedHealthBonuses??[]}),foes:x.cpu.lanes.map(l=>l.unit&&{hp:l.unit.health,stun:l.unit.stunned,ready:l.unit.ready,shield:l.unit.shield}),supports:x.cpu.lanes.map(l=>l.support?.durability??null),discard:x.cpu.discard,hand:x.player.hand,memory:Object.fromEntries(Object.entries(x.effectMemory).filter(([key])=>key.startsWith(card.effectProgram.memoryKey+':'))),logs:logs(x)});
  const cases=[];
  const check=(original,o,flags,prior=0)=>{
   const x=run(original),a=snap(x),has=c=>flags.includes(c),first=original.cpu.lanes.findIndex(l=>l.unit),ownFirst=original.player.lanes.findIndex(l=>l.unit);
   assert.equal(x.player.maxSp,6);assert.equal(x.cpu.maxSp,6);
   assert.deepEqual(a.sp,[Math.min(8,original.player.sp+(has('p')?1:0)),6],id+' SP '+o.name);
   assert.deepEqual(a.hand,has('r')?[...original.player.hand,filler]:has('c')?original.player.hand.slice(0,-1):original.player.hand,id+' draw');
   assert.deepEqual(x.cpu.hand,[second],id+' opponent normal draw');assert.deepEqual(x.player.discard,has('c')?[original.player.hand.at(-1)]:[],id+' discard last hand');
   assert.deepEqual(a.life,[Math.min(20,o.life+(has('z')?2:0)),19-(has('z')||has('g')?2:has('l')?1:0)],id+' life');
   assert.deepEqual(a.foes,original.cpu.lanes.map((l,j)=>l.unit?{hp:12-(has('d')||has('n')&&j===o.lane||has('f')&&j===first?1:0),stun:false,ready:!(has('S')||has('s')&&j===first),shield:0}:null),id+' enemy '+o.name);
   const firstSupport=original.cpu.lanes.findIndex(l=>l.support);const expected=original.cpu.lanes.map((l,j)=>{if(!l.support)return null;const hp=l.support.durability-(has('b')?1:has('B')&&j===firstSupport?1:has('X')&&j===firstSupport?2:0);return hp>0?hp:null;});
   assert.deepEqual(a.supports,expected,id+' support');assert.deepEqual(a.discard,original.cpu.lanes.flatMap((l,j)=>l.support&&expected[j]===null?[support]:[]));
   const ownExpect=original.player.lanes.map((l,j)=>l.unit?{hp:l.unit.health+(j===o.lane?regen:0)+(has('L')||((has('H')||has('k'))&&j===ownFirst)?1:0),shield:has('Q')||has('q')&&j===o.lane||has('j')&&j===ownFirst?1:0,a:has('a')&&j===o.lane?[{amount:1,expiresAtTurn:o.t+2}]:[],H:has('H')&&j===ownFirst?[{amount:1,expiresAtTurn:o.t+2}]:[]}:null);if(has('M')){const dst=[o.lane-1,o.lane+1].find(i=>i>=0&&i<3&&!original.player.lanes[i].unit);assert.notEqual(dst,undefined);ownExpect[dst]=ownExpect[o.lane];ownExpect[o.lane]=null;assert.equal(x.player.lanes[dst].unit.uid,original.player.lanes[o.lane].unit.uid);assert.equal(x.player.lanes[dst].unit.ready,true);}assert.deepEqual(a.own,ownExpect,id+' own '+o.name);
   assert.equal(a.memory[mark(original.player.lanes[o.lane].unit.uid)]??0,prior+(has('m')?1:0),id+' mark');
   assert.equal(a.logs,flags==='-'?0:1,id+' log '+o.name);cases.push({case:o.name,...a});return x;
  };
  for(const [i,o] of setups.entries())check(mk(o),o,expects[i]);
  const initial=run(mk()),memory=structuredClone(initial.effectMemory);
  const same=mk();same.effectMemory={...memory};check(same,{...setups[0],name:'same stamp same UID'},every.has(short)?expects[0]:'-',marked?1:0);
  const distinct=mk();distinct.effectMemory={...memory};distinct.player.lanes[1].unit.uid='new';
  check(distinct,{...setups[0],name:'same stamp separate UID'},expects[0]);
  const laterO={...setups[0],t:3,name:'later owner turn'},later=mk(laterO);later.effectMemory={...memory};check(later,laterO,expects[0],marked?1:0);
  if(marked){
   const o={...setups[1],t:4,name:'same marked UID even outside lane'},same=mk(o);same.effectMemory={...memory};const follow='z';check(same,o,follow,1);
   const fresh=mk(o);fresh.effectMemory={...memory};fresh.player.lanes[o.lane].unit.uid='fresh';check(fresh,{...o,name:'new UID cannot inherit mark'},'-');
  }
  if(short==='ENEMY_027'||short==='ENEMY_046'){
   const blocked={...setups[5],lane:0,allies:[1],name:'empty distant lane is not adjacent'};
   check(mk(blocked),blocked,'-');
   const two={...setups[2],name:'left priority with two empty adjacent lanes'};
   check(mk(two),two,short==='ENEMY_027'?'MX':'BM');
   // Moving into center from the edge must not retroactively satisfy the original-lane predicate.
   const edge={...setups[5],lane:0,allies:[2],name:'edge moves into center without retroactive break'};
   check(mk(edge),edge,'M');
   const disabled=mk(setups[0]);disabled.player.lanes[1].unit.ready=false;
   const after=check(disabled,{...setups[0],name:'movement restores ready'},expects[0]);assert.equal(after.player.lanes[2].unit.ready,true);
  }
  if(short==='ENEMY_081'){
   for(const i of [0,1,2])assert.equal(engine.attackPlacementLane(initial,'cpu',i).ok,false);
  }
  if(short==='HERO_LIBRARIAN_VACATION'||short==='HERO_GARDENER_VACATION'){
   const safe=structuredClone(initial);safe.cpu.lanes=Array.from({length:3},()=>({unit:null,support:null}));safe.cpu.hand=[];safe.cpu.deck=[];
   const next=engine.runCpuTurn(safe),field=short==='HERO_LIBRARIAN_VACATION'?'timedHealthBonuses':'timedAttackBonuses',lane=short==='HERO_LIBRARIAN_VACATION'?0:1;
   assert.deepEqual(next.player.lanes[lane].unit[field],[{amount:1,expiresAtTurn:3}]);
   const expiry=structuredClone(next);expiry.turn='CPU';expiry.turnNumber=2;assert.deepEqual(engine.runCpuTurn(expiry).player.lanes[lane].unit[field],[]);
  }
  const base=mk();base.player.lanes=Array.from({length:3},()=>({unit:null,support:null}));base.cpu.lanes=Array.from({length:3},()=>({unit:null,support:null}));base.player.sp=8;base.player.hand=[id];base.player.life=10;
  if(card.effect==='RUSH'){const a=engine.playPlacementCard(base,'player',0,1);assert(a.ok);assert.equal(a.battle.player.lanes[1].unit.ready,true);assert(engine.attackPlacementLane(a.battle,'player',1).ok);
  }else if(card.effect==='DIRECT_HEAL'){
   base.player.lanes[1].unit=unit('base',id);const a=engine.attackPlacementLane(base,'player',1);assert(a.ok);assert.equal(a.battle.player.life,11);
  }else if(card.effect==='KILL_DRAW'||card.effect==='PIERCE'){
   base.player.lanes[1].unit=unit('base',id);const victim=unit('weak');victim.health=1;base.cpu.lanes[1].unit=victim;
   if(card.effect==='PIERCE')base.player.lanes[1].unit.attackBonus=4;
   const a=engine.attackPlacementLane(base,'player',1);assert(a.ok);assert.equal(a.battle.cpu.lanes[1].unit,null);
   if(card.effect==='KILL_DRAW')assert.deepEqual(a.battle.player.hand,[id,filler]);
   else assert.equal(a.battle.cpu.life,17);
  }else if(card.effect==='THORNS'){
   base.player.lanes[1].unit=unit('thorn',id);base.cpu.lanes[1].unit=unit('fighter');base.turn='CPU';
   const attacker=base.cpu.lanes[1].unit;const attack=engine.getUnitAttack(base.player.lanes[1],1);
   const a=engine.attackPlacementLane(base,'cpu',1);assert(a.ok);assert.equal(a.battle.cpu.lanes[1].unit.health,attacker.health-card.amount-attack);
   const shielded=structuredClone(base);shielded.player.lanes[1].unit.shield=99;
   const b=engine.attackPlacementLane(shielded,'cpu',1);assert(b.ok);assert.equal(b.battle.cpu.lanes[1].unit.health,attacker.health-attack);
  }else if(card.effect==='CENTER_POWER'){
   const lane={unit:unit('center',id),support:null};assert.equal(engine.getUnitAttack(lane,1)-engine.getUnitAttack(lane,0),1);assert.equal(engine.getUnitMaxHealth(lane,1)-engine.getUnitMaxHealth(lane,0),1);
  }else if(card.effect==='SUPPORT_BOND'){
   const lane={unit:unit('bond',id),support:null};assert.equal(engine.getUnitAttack({...lane,support:{uid:'s',cardId:support,durability:3}},0)-engine.getUnitAttack(lane,0),1);
  }else if(card.effect==='DEPLOY_DAMAGE'||card.effect==='DEPLOY_HEAL'){
   base.cpu.lanes[1].unit=unit('foe');base.player.lanes[0].unit=unit('friend');const a=engine.playPlacementCard(base,'player',0,1);assert(a.ok);
   if(card.effect==='DEPLOY_DAMAGE')assert.equal(a.battle.cpu.lanes[1].unit.health,11);
   else assert.equal(a.battle.player.lanes[0].unit.health,14);
  }
  result.set(testId,id);observations.push({cardId:id,seed,testId,cases});
 }
 return {result,observations};
}
