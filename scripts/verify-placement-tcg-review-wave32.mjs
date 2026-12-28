import assert from 'node:assert/strict';
// Independent literal fixtures: B first support -1, X first support -2, b all supports -1,
// D all enemies -2, e all enemies -1, n opposing enemy -1, m mark, S stun all,
// p SP+1, r extra draw, A all allied Attack+1.
const checks={
 ENEMY_006:['Br','-','r','B','-','r','-','Br'],
 ENEMY_026:['mS','-','-','m','-','-','-','m'],
 ENEMY_034:['DX','-','D','X','D','-','D','X'],
 ENEMY_037:['ep','-','ep','-','e','p','e','p'],
 ENEMY_060:['bn','-','-','b','n','-','n','b'],
 ENEMY_064:['Ap','-','A','p','A','-','A','Ap'],
 ENEMY_082:['rp','-','r','p','r','-','r','rp'],
 ENEMY_100:['br','-','r','b','-','r','-','br'],
 HERO_MAGE_VACATION:['br','b','b','r','br','-','br','-'],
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
const legacy=['SUPPORT_BOND','SUPPORT_BOND','CENTER_POWER','PIERCE','DEPLOY_DAMAGE','CENTER_POWER','REGEN','DEPLOY_DAMAGE','DEPLOY_HEAL'];
const amounts=[1,1,1,2,1,1,1,1,2];
export function verifyReviewWave32(engine,cards,starters,rules){
 const result=new Map(),observations=[];
 for(const [index,[short,expects]] of Object.entries(checks).entries()){
  const id='MTCG_HIGH_SCHOOL_'+short,card=cards.get(id),seed=64001+index,testId='WAVE32_HIGH_SCHOOL_START_'+short,marked=short==='ENEMY_026';
  assert.equal(card.edition,'HIGH_SCHOOL');assert.equal(card.effectProgram.trigger,'TURN_START');assert.equal(card.effectProgram.resetRule,marked?'EVERY_TRIGGER':'ONCE_PER_TURN');assert.equal(card.effect,legacy[index]);assert.equal(card.amount,amounts[index]);assert.deepEqual(card.rulesText,rules[id]);
  const mk=(o=setups[0])=>{
   const x=engine.createPlacementBattle(starters.HIGH_SCHOOL,0,seed);
   for(const side of [x.player,x.cpu])Object.assign(side,{lanes:Array.from({length:3},()=>({unit:null,support:null})),hand:[],deck:[],discard:[],sp:0,maxSp:5,life:20});
   x.turn='PLAYER';x.turnNumber=o.t;x.player.sp=o.rivalSp;x.player.life=19;x.cpu.life=o.life;x.cpu.deck=[filler,second];x.cpu.lanes[o.lane].unit=unit('actor',id);
   for(const l of o.allies)x.cpu.lanes[l].unit=unit('ally-'+l);
   for(const l of o.foes)x.player.lanes[l].unit=unit('foe-'+l);
   for(const [l,d] of o.supports.entries())if(d)x.player.lanes[l].support={uid:'support-'+l,cardId:support,durability:d};
   return x;
  };
  const run=x=>{const before=structuredClone(x),y=engine.endPlayerTurn(x);assert.deepEqual(x,before);return y;};
  const logs=x=>x.log.filter(l=>l===card.name+'：固有効果').length;
  const mark=(uid='actor')=>card.effectProgram.memoryKey+':cpu:'+uid+':mark';
  const snap=x=>({sp:[x.cpu.sp,x.player.sp],life:[x.cpu.life,x.player.life],own:x.cpu.lanes.map(l=>l.unit&&{hp:l.unit.health,shield:l.unit.shield,a:l.unit.timedAttackBonuses??[]}),foes:x.player.lanes.map(l=>l.unit&&{hp:l.unit.health,stun:l.unit.stunned,ready:l.unit.ready,shield:l.unit.shield}),supports:x.player.lanes.map(l=>l.support?.durability??null),discard:x.player.discard,hand:x.cpu.hand,memory:Object.fromEntries(Object.entries(x.effectMemory).filter(([key])=>key.startsWith(card.effectProgram.memoryKey+':'))),logs:logs(x)});
  const cases=[];
  const check=(original,o,flags,prior=0)=>{
   const x=run(original),a=snap(x),has=c=>flags.includes(c),firstSupport=original.player.lanes.findIndex(l=>l.support);
   assert.equal(x.cpu.maxSp,Math.min(8,original.cpu.maxSp+1));assert.deepEqual(a.sp,[Math.min(8,x.cpu.maxSp+(has('p')?1:0)),o.rivalSp],id+' SP '+o.name);
   assert.deepEqual(a.hand,has('r')?[filler,second]:[filler],id+' draw');assert.deepEqual(a.life,[o.life,19],id+' life');
   assert.deepEqual(a.foes,original.player.lanes.map((l,j)=>{if(!l.unit)return null;const damage=has('D')?2:has('e')||has('n')&&j===o.lane?1:0;return {hp:l.unit.health-Math.max(0,damage-l.unit.shield),stun:has('S'),ready:!has('S'),shield:Math.max(0,l.unit.shield-damage)};}),id+' enemy '+o.name);
   const supports=original.player.lanes.map((l,j)=>{if(!l.support)return null;const hp=l.support.durability-(has('b')?1:has('B')&&j===firstSupport?1:has('X')&&j===firstSupport?2:0);return hp>0?hp:null;});
   assert.deepEqual(a.supports,supports,id+' support');assert.deepEqual(a.discard,original.player.lanes.flatMap((l,j)=>l.support&&supports[j]===null?[support]:[]));
   assert.deepEqual(a.own,original.cpu.lanes.map(l=>l.unit?{hp:l.unit.health,shield:l.unit.shield,a:has('A')?[{amount:1,expiresAtTurn:o.t+1}]:[]}:null),id+' own '+o.name);
   assert.equal(a.memory[mark(original.cpu.lanes[o.lane].unit.uid)]??0,prior+(has('m')?1:0),id+' mark '+o.name);
   assert.equal(a.logs,flags==='-'?0:1,id+' log '+o.name);cases.push({case:o.name,...a});return x;
  };
  for(const [i,o] of setups.entries())check(mk(o),o,expects[i]);
  const initial=run(mk()),memory=structuredClone(initial.effectMemory);
  const same=mk();same.effectMemory={...memory};check(same,{...setups[0],name:'same stamp same UID'},marked?expects[0]:'-',marked?1:0);
  const fresh=mk();fresh.effectMemory={...memory};fresh.cpu.lanes[1].unit.uid='fresh';check(fresh,{...setups[0],name:'fresh UID same stamp'},expects[0]);
  const laterO={...setups[0],t:3,name:'later owner turn'},later=mk(laterO);later.effectMemory={...memory};check(later,laterO,expects[0],marked?1:0);
  if(marked){
   const o={...setups[1],t:4,name:'previous mark stuns all despite tie'},a=mk(o);a.effectMemory={...memory};check(a,o,'S',1);
   const b=mk(o);b.effectMemory={...memory};b.cpu.lanes[o.lane].unit.uid='new';check(b,{...o,name:'no inherited mark'},'-');
   const safe=structuredClone(initial);safe.cpu.hand=[];safe.cpu.deck=[];safe.cpu.lanes.forEach(l=>{if(l.unit)l.unit.ready=false;});const x=engine.runCpuTurn(safe);
   for(const l of x.player.lanes)if(l.unit){assert.equal(l.unit.ready,false);assert.equal(l.unit.stunned,false);}
   // A living marked copy also stuns newly arrived opposing units next turn.
   const replacement=mk({...setups[1],t:5});replacement.effectMemory={...memory};replacement.player.lanes[2].unit.uid='new-foe';check(replacement,{...setups[1],t:5,name:'later new enemy also stunned'},'S',1);
  }
  if(short==='ENEMY_034'||short==='ENEMY_037'){
   const shielded=mk();shielded.player.lanes[0].unit.shield=1;shielded.player.lanes[1].unit.shield=2;shielded.player.lanes[2].unit.shield=3;
   check(shielded,{...setups[0],name:'damage against shields 1 2 3'},expects[0]);
  }
  if(short==='ENEMY_064'||short==='ENEMY_082'||short==='ENEMY_037'){
   const capped=mk();capped.cpu.maxSp=8;const x=run(capped);assert.equal(x.cpu.sp,8);cases.push({case:'SP gain cap8',...snap(x)});
  }
  if(short==='ENEMY_064'){
   const expiry=mk({...setups[0],t:2,lane:0,rivalSp:6,allies:[1,2]});
   expiry.cpu.lanes[0].unit.timedAttackBonuses=[{amount:1,expiresAtTurn:2}];assert.deepEqual(run(expiry).cpu.lanes[0].unit.timedAttackBonuses,[]);
  }
  const base=mk();base.player.lanes=Array.from({length:3},()=>({unit:null,support:null}));base.cpu.lanes=Array.from({length:3},()=>({unit:null,support:null}));base.player.sp=8;base.player.maxSp=8;base.player.hand=[id];base.player.life=10;base.player.deck=[filler,second];
  if(card.effect==='SUPPORT_BOND'){
   const lane={unit:unit('bond',id),support:null};const neutral=Array.from(cards.values()).find(c=>c.kind==='SUPPORT'&&c.effect!=='ATTACK_AURA'&&c.effect!=='HEALTH_AURA');assert.equal(engine.getUnitAttack({...lane,support:{uid:'support',cardId:neutral.id,durability:3}},0)-engine.getUnitAttack(lane,0),1);
  }else if(card.effect==='CENTER_POWER'){
   const lane={unit:unit('center',id),support:null};assert.equal(engine.getUnitAttack(lane,1)-engine.getUnitAttack(lane,0),1);assert.equal(engine.getUnitMaxHealth(lane,1)-engine.getUnitMaxHealth(lane,0),1);
  }else if(card.effect==='PIERCE'){
   base.player.lanes[1].unit=unit('base',id);base.player.lanes[1].unit.attackBonus=4;const victim=unit('weak');victim.health=1;base.cpu.lanes[1].unit=victim;const a=engine.attackPlacementLane(base,'player',1);assert(a.ok);assert.equal(a.battle.cpu.lanes[1].unit,null);assert.equal(a.battle.cpu.life,base.cpu.life-2);
  }else if(card.effect==='DEPLOY_DAMAGE'||card.effect==='DEPLOY_HEAL'){
   base.player.lanes[2].unit=unit('friend');base.cpu.lanes[0].unit=unit('defender');const a=engine.playPlacementCard(base,'player',0,0);assert(a.ok);assert.equal(a.battle.cpu.lanes[0].unit.health,card.effect==='DEPLOY_DAMAGE'?11:12);assert.equal(a.battle.player.lanes[2].unit.health,card.effect==='DEPLOY_HEAL'?14:12);
  }else if(card.effect==='REGEN'){
   base.player.lanes[0].unit=unit('regen',id);assert.equal(run(base).player.lanes[0].unit.health,13);
  }
  result.set(testId,id);observations.push({cardId:id,seed,testId,cases});
 }
 return {result,observations};
}
