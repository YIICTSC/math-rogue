import assert from 'node:assert/strict';
// Literal expected outcomes, not interpreted from the DSL.
// m mark; a attack buff; H health buff; q self shield; j first allied shield; Q all allied shield;
// b same-lane support damage; n same-lane enemy damage; d all enemy damage; f first enemy damage;
// h self heal; k first allied heal; r draw; l enemy Life damage; x Life drain; p SP gain; s first enemy stunned.
const checks={
 HERO_MAGE:['ma','-','-','ma','ma','-','ma','-'],
 ENEMY_004:['bn','bn','-','b','bn','-','bn','-'],
 ENEMY_011:['Hq','-','q','H','H','q','H','q'],
 ENEMY_013:['mh','-','mh','-','mh','-','mh','mh'],
 ENEMY_028:['rl','r','r','l','rl','-','rl','-'],
 ENEMY_031:['al','-','al','-','-','al','l','a'],
 ENEMY_036:['md','-','-','m','md','-','md','-'],
 ENEMY_041:['hj','j','hj','j','j','hj','hj','j'],
 ENEMY_044:['fx','-','x','-','f','x','fx','-'],
 ENEMY_046:['sp','s','sp','-','s','p','sp','-'],
 ENEMY_049:['kp','p','kp','-','p','k','kp','-'],
 ENEMY_055:['rQ','r','rQ','-','rQ','-','rQ','Q'],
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
const baseEffects=['DIRECT_HEAL','KILL_DRAW','REGEN','CENTER_POWER','DEPLOY_HEAL','REGEN','PIERCE','REGEN','KILL_DRAW','PIERCE','DEPLOY_DAMAGE','SUPPORT_BOND'];
const amounts=[1,2,1,1,2,1,2,1,2,2,1,1];
const marks=new Set(['HERO_MAGE','ENEMY_013','ENEMY_036']);
export function verifyReviewWave26(engine,cards,starters,rules){
 const result=new Map(),observations=[];
 for(const [index,[short,expects]] of Object.entries(checks).entries()){
  const id='MTCG_ELEMENTARY_'+short,card=cards.get(id),seed=58001+index,testId='WAVE26_ELEMENTARY_END_'+short,marked=marks.has(short);
  assert.equal(card.edition,'ELEMENTARY');assert.equal(card.effectProgram.trigger,'TURN_END');assert.equal(card.effectProgram.resetRule,marked?'EVERY_TRIGGER':'ONCE_PER_TURN');assert.equal(card.effect,baseEffects[index]);assert.equal(card.amount,amounts[index],id+' base amount');assert.deepEqual(card.rulesText,rules[id]);
  const regen=card.effect==='REGEN'?1:0;
  const mk=(o=setups[0])=>{
   const x=engine.createPlacementBattle(starters.ELEMENTARY,0,seed);
   for(const side of [x.player,x.cpu])Object.assign(side,{lanes:Array.from({length:3},()=>({unit:null,support:null})),hand:[],deck:[],discard:[],sp:0,maxSp:5,life:20});
   x.turn='PLAYER';x.turnNumber=o.t;x.player.sp=3;x.cpu.sp=o.rivalSp;x.player.life=o.life;x.cpu.life=19;x.player.deck=[filler,second];x.cpu.deck=[second];x.player.lanes[o.lane].unit=unit('actor',id);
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
   assert.equal(x.player.maxSp,5);assert.equal(x.cpu.maxSp,6);
   assert.deepEqual(a.sp,[Math.min(8,original.player.sp+(has('p')?1:0)),6],id+' SP '+o.name);
   assert.deepEqual(a.hand,has('r')?[filler]:[],id+' draw');
   assert.deepEqual(x.cpu.hand,[second],id+' opponent normal draw');
   assert.deepEqual(a.life,[Math.min(20,o.life+(has('x')?1:0)),19-(has('x')||has('l')?1:0)],id+' life');
   assert.deepEqual(a.foes,original.cpu.lanes.map((l,j)=>l.unit?{hp:12-(has('d')||has('n')&&j===o.lane||has('f')&&j===first?1:0),stun:false,ready:!(has('s')&&j===first),shield:0}:null),id+' enemy '+o.name);
   const expected=original.cpu.lanes.map((l,j)=>{if(!l.support)return null;const hp=l.support.durability-(has('b')&&j===o.lane?1:0);return hp>0?hp:null;});
   assert.deepEqual(a.supports,expected,id+' support');assert.deepEqual(a.discard,original.cpu.lanes.flatMap((l,j)=>l.support&&expected[j]===null?[support]:[]));
   assert.deepEqual(a.own,original.player.lanes.map((l,j)=>l.unit?{hp:l.unit.health+(j===o.lane?regen+Number(has('h'))+Number(has('H')):0)+(has('k')&&j===ownFirst?1:0),shield:has('Q')||has('q')&&j===o.lane||has('j')&&j===ownFirst?1:0,a:has('a')&&j===o.lane?[{amount:1,expiresAtTurn:o.t+2}]:[],H:has('H')&&j===o.lane?[{amount:1,expiresAtTurn:o.t+2}]:[]}:null),id+' own '+o.name);
   assert.equal(a.memory[mark(original.player.lanes[o.lane].unit.uid)]??0,prior+(has('m')?1:0),id+' mark');
   assert.equal(a.logs,flags==='-'?0:1,id+' log '+o.name);cases.push({case:o.name,...a});return x;
  };
  for(const [i,o] of setups.entries())check(mk(o),o,expects[i]);
  const initial=run(mk()),memory=structuredClone(initial.effectMemory);
  const same=mk();same.effectMemory={...memory};check(same,{...setups[0],name:'same stamp same UID'},marked?expects[0]:'-',marked?1:0);
  const distinct=mk();distinct.effectMemory={...memory};distinct.player.lanes[1].unit.uid='new';
  check(distinct,{...setups[0],name:'same stamp separate UID'},expects[0]);
  const laterO={...setups[0],t:3,name:'later owner turn'},later=mk(laterO);later.effectMemory={...memory};check(later,laterO,expects[0],marked?1:0);
  if(marked){
   const o={...setups[1],t:4,name:'same marked UID even outside lane'},same=mk(o);same.effectMemory={...memory};const follow=short==='HERO_MAGE'?'a':short==='ENEMY_013'?'h':'d';check(same,o,follow,1);
   const fresh=mk(o);fresh.effectMemory={...memory};fresh.player.lanes[o.lane].unit.uid='fresh';check(fresh,{...o,name:'new UID cannot inherit mark'},'-');
  }
  if(short==='ENEMY_046'){
   assert.equal(initial.cpu.lanes[0].unit.ready,false);assert.equal(engine.attackPlacementLane(initial,'cpu',0).ok,false);
   const capped=mk({...setups[5],name:'SP cap with no enemy'});capped.player.sp=8;const after=run(capped);assert.equal(after.player.sp,8);assert.equal(logs(after),0);cases.push({case:'SP cap',...snap(after)});
  }
  if(short==='HERO_MAGE'||short==='ENEMY_011'||short==='ENEMY_031'){
   // Clear opposing action sources; the actual next owner turn retains this buff.
   const safe=structuredClone(initial);safe.cpu.lanes=Array.from({length:3},()=>({unit:null,support:null}));safe.cpu.hand=[];safe.cpu.deck=[];
   const next=engine.runCpuTurn(safe),field=short==='ENEMY_011'?'timedHealthBonuses':'timedAttackBonuses';
   const buff=next.player.lanes[1].unit[field];assert.deepEqual(buff,[{amount:1,expiresAtTurn:3}]);
   // Isolate expiry on the following owner start without re-triggering the card.
   const expiry=structuredClone(next);expiry.turn='CPU';expiry.turnNumber=2;
   const expired=engine.runCpuTurn(expiry);assert.deepEqual(expired.player.lanes[1].unit[field],[]);
   cases.push({case:'one next owner action window then expiry',next:snap(next),expired:snap(expired)});
  }
  if(short==='ENEMY_004'||short==='ENEMY_044'){
   const weak=mk();const victim=short==='ENEMY_004'?1:0;weak.cpu.lanes[victim].unit.health=1;
   const dead=run(weak);assert.equal(dead.cpu.lanes[victim].unit,null);assert.deepEqual(dead.player.hand,[filler]);cases.push({case:'end effect defeats unit and independent legacy kill draw resolves',...snap(dead)});
  }
  if(short==='ENEMY_036'){
   const guarded=mk();guarded.cpu.lanes[0].unit.shield=1;guarded.cpu.lanes[1].unit.shield=2;
   const after=run(guarded);assert.deepEqual(after.cpu.lanes.map(l=>[l.unit.health,l.unit.shield]),[[12,0],[12,1],[11,0]]);cases.push({case:'shield absorbs ordinary damage',...snap(after)});
  }
  if(short==='ENEMY_041'){
   const full=mk();const actor=full.player.lanes[1];actor.unit.health=engine.getUnitMaxHealth(actor,1);
   const after=run(full);assert.equal(after.player.lanes[1].unit.health,actor.unit.health);assert.equal(after.player.lanes[0].unit.shield,1);cases.push({case:'both regen and unique heal stop at maximum',...snap(after)});
  }
  const base=mk();base.player.lanes=Array.from({length:3},()=>({unit:null,support:null}));base.cpu.lanes=Array.from({length:3},()=>({unit:null,support:null}));base.player.sp=8;base.player.hand=[id];base.player.life=10;
  if(card.effect==='DIRECT_HEAL'){
   base.player.lanes[1].unit=unit('base',id);const a=engine.attackPlacementLane(base,'player',1);assert(a.ok);assert.equal(a.battle.player.life,11);
  }else if(card.effect==='KILL_DRAW'||card.effect==='PIERCE'){
   base.player.lanes[1].unit=unit('base',id);const victim=unit('weak');victim.health=1;base.cpu.lanes[1].unit=victim;
   if(card.effect==='PIERCE')base.player.lanes[1].unit.attackBonus=4;
   const a=engine.attackPlacementLane(base,'player',1);assert(a.ok);assert.equal(a.battle.cpu.lanes[1].unit,null);
   if(card.effect==='KILL_DRAW')assert.deepEqual(a.battle.player.hand,[id,filler]);
   else assert.equal(a.battle.cpu.life,17);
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
