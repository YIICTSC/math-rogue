import assert from 'node:assert/strict';
// Literal outcomes per card across eight actual deployment positions and SP states.
// m mark, q self shield, Q all shields, L leftmost shield, W all shields +2,
// e all damage, G all attack +1 for two turns, k leftmost attack +1 for one turn,
// r draw two, S all stun, z Life drain, p SP gain, H self health+1, M move.
const checks={
 HERO_MADOKA_AFTER:['Mp','p','Mp','p','p','p','p','Mp'],
 HERO_SOMA_AFTER:['mL','-','-','mL','mL','-','mL','-'],
 HERO_ELLIOT_AFTER:['QL','L','L','Q','QL','-','QL','-'],
 ENEMY_006:['mq','-','-','mq','mq','-','mq','-'],
 ENEMY_016:['GQ','-','Q','G','-','Q','Q','G'],
 ENEMY_026:['zp','p','p','z','zp','-','zp','-'],
 ENEMY_036:['mk','-','-','mk','mk','-','mk','-'],
 ENEMY_046:['eL','-','eL','-','-','L','e','L'],
 ENEMY_056:['mH','mH','mH','-','mH','-','mH','-'],
 ENEMY_066:['mQ','-','-','mQ','mQ','-','mQ','-'],
 HERO_REN_VACATION:['mL','mL','mL','mL','mL','mL','mL','mL'],
 HERO_AKARI_VACATION_AFTER:['mS','mS','mS','-','mS','-','mS','-'],
 HERO_MADOKA_VACATION_AFTER:['mr','-','mr','-','-','mr','-','mr'],
 HERO_SOMA_VACATION_AFTER:['mS','-','-','m','-','-','-','m'],
 HERO_ELLIOT_VACATION_AFTER:['mW','mW','mW','mW','mW','mW','mW','mW'],
};
const setups=[
 {name:'center odd lead life10',lane:1,t:1,life:10,sp:2,allies:[0],foes:[0,1,2],supports:[1,3,2]},
 {name:'edge even tie full',lane:2,t:2,life:11,sp:3,allies:[0,1],foes:[0,1,2],supports:[3,1,2]},
 {name:'center even tie remote foe',lane:1,t:2,life:10,sp:3,allies:[],foes:[2],supports:[1,0,3]},
 {name:'edge odd lead full no foes',lane:0,t:1,life:11,sp:2,allies:[1,2],foes:[],supports:[2,2,2]},
 {name:'center odd tie full',lane:1,t:1,life:11,sp:3,allies:[0,2],foes:[0,1,2],supports:[3,3,3]},
 {name:'edge even behind gap not adjacent',lane:2,t:2,life:10,sp:4,allies:[1],foes:[],supports:[2,4,0]},
 {name:'center odd tie low Life',lane:1,t:1,life:10,sp:3,allies:[0,2],foes:[0,1,2],supports:[1,3,2]},
 {name:'center even lead Life20 alone',lane:1,t:2,life:20,sp:2,allies:[],foes:[],supports:[0,0,3]},
];
const filler='MTCG_ELEMENTARY_ENEMY_010', second='MTCG_ELEMENTARY_HERO_WARRIOR';
const unit=(uid)=>({uid,cardId:filler,health:12,healthBonus:20,attackBonus:0,shield:0,ready:true,stunned:false});
const baseEffects=[...Array(11).fill('DEPLOY_HEAL'),'PIERCE','REGEN','PIERCE','REGEN'];
export function verifyReviewWave34(engine,cards,starters,rules){
 const result=new Map(),observations=[];
 const support=[...cards.values()].find(c=>c.kind==='SUPPORT'&&c.effect==='ATTACK_AURA').id;
 const extra=[...cards.values()].find(c=>c.kind==='EVENT').id;
 for(const [index,[short,expects]] of Object.entries(checks).entries()){
  const id='MTCG_MAGIC_'+short,card=cards.get(id),seed=66001+index,testId='WAVE34_MAGIC_DEPLOY_'+short;
  assert.equal(card.effectProgram.trigger,'DEPLOY');assert.equal(card.effectProgram.resetRule,'ONCE_PER_BATTLE');assert.equal(card.effect,baseEffects[index]);assert.deepEqual(card.rulesText,rules[id]);
  const mk=(o=setups[0])=>{
   const x=engine.createPlacementBattle(starters.MAGIC,0,seed);
   for(const side of [x.player,x.cpu])Object.assign(side,{lanes:Array.from({length:3},()=>({unit:null,support:null})),hand:[],deck:[],discard:[],sp:0,maxSp:8,life:20});
   x.turn='PLAYER';x.turnNumber=o.t;x.player.sp=card.spCost+3;x.cpu.sp=o.sp;x.player.life=o.life;x.cpu.life=19;x.player.hand=[id,second,extra];x.player.deck=[filler,extra,second];
   for(const l of o.allies)x.player.lanes[l].unit=unit('ally-'+l);
   for(const l of o.foes)x.cpu.lanes[l].unit=unit('foe-'+l);
   for(const [l,d] of o.supports.entries())if(d)x.cpu.lanes[l].support={uid:'support-'+l,cardId:support,durability:d};
   return x;
  };
  const cases=[];
  const run=(x,o,flags,blocked=false)=>{
   const before=structuredClone(x),a=engine.playPlacementCard(x,'player',0,o.lane);assert(a.ok);assert.deepEqual(x,before);
   const y=a.battle,has=c=>flags.includes(c),uid='unit-'+x.serial,first=x.cpu.lanes.findIndex(l=>l.unit),firstSupport=x.cpu.lanes.findIndex(l=>l.support);
   assert.equal(y.player.sp,Math.min(8,x.player.sp-card.spCost+(has('p')?1:0)),id+' SP '+o.name);
   assert.deepEqual([y.player.life,y.cpu.life],[Math.min(20,o.life+(has('z')?1:0)),19-(has('z')?1:0)],id+' life');
   const expectedOwn=x.player.lanes.map(l=>l.unit&&{...l.unit,timedAttackBonuses:[],timedHealthBonuses:[]});
   expectedOwn[o.lane]={uid,cardId:id,health:card.health,healthBonus:0,attackBonus:0,shield:0,ready:card.effect==='RUSH',stunned:false,timedAttackBonuses:[],timedHealthBonuses:[]};
   const firstOwn=expectedOwn.findIndex(Boolean);
   if(card.effect==='DEPLOY_HEAL'){const i=o.allies.slice().sort()[0];if(i!==undefined)expectedOwn[i].health+=2;}
   const normalized=u=>u&&({uid:u.uid,cardId:u.cardId,health:u.health,shield:u.shield,ready:u.ready,stunned:u.stunned,attack:u.timedAttackBonuses??[],hp:u.timedHealthBonuses??[]});
   for(let j=0;j<3;j++){const u=expectedOwn[j];if(!u)continue;
    if(has('Q')||has('q')&&j===o.lane)u.shield++;if(has('L')&&j===firstOwn)u.shield++;if(has('W'))u.shield+=2;
    if(has('G')||has('k')&&j===firstOwn)u.timedAttackBonuses=[{amount:1,expiresAtTurn:o.t+(has('G')?2:1)}];
    if(has('H')&&j===o.lane){u.health++;u.timedHealthBonuses=[{amount:1,expiresAtTurn:o.t+1}];}
   }
   if(has('M')){const j=[o.lane-1,o.lane+1].find(j=>j>=0&&j<3&&!expectedOwn[j]);assert.notEqual(j,undefined);expectedOwn[j]=expectedOwn[o.lane];expectedOwn[j].ready=true;expectedOwn[o.lane]=null;}
   assert.deepEqual(y.player.lanes.map(l=>normalized(l.unit)),expectedOwn.map(normalized),id+' own '+o.name);
   assert.deepEqual(y.cpu.lanes.map(l=>normalized(l.unit)),x.cpu.lanes.map((l,j)=>{if(!l.unit)return null;const dmg=(card.effect==='DEPLOY_DAMAGE'&&j===o.lane?1:0)+(has('e')||has('f')&&j===first?1:0),stun=has('S')||has('s')&&j===o.lane||has('t')&&j===first;return normalized({...l.unit,shield:Math.max(0,l.unit.shield-dmg),health:l.unit.health-Math.max(0,dmg-l.unit.shield),stunned:stun,ready:!stun});}),id+' foe '+o.name);
   const supports=x.cpu.lanes.map((l,j)=>{if(!l.support)return null;const hp=l.support.durability-(has('B')||has('b')&&j===firstSupport?1:0);return hp>0?hp:null;});
   assert.deepEqual(y.cpu.lanes.map(l=>l.support?.durability??null),supports,id+' support');
   assert.deepEqual(y.cpu.discard,x.cpu.lanes.flatMap((l,j)=>l.support&&supports[j]===null?[support]:[]));
   if(has('R')){assert.equal(y.player.hand.length,2);assert.deepEqual([...y.player.hand,...y.player.deck].sort(),[...x.player.hand.slice(1),...x.player.deck].sort());}
   else assert.deepEqual(y.player.hand,has('r')?[second,extra,filler,extra]:[second,extra],id+' hand');
   const log=y.log.filter(l=>l===card.name+'：固有効果').length,used=card.effectProgram.memoryKey+':player:'+uid+':used';
   assert.equal(log,flags==='-'?0:1,id+' log '+o.name);assert.equal(y.effectMemory[used]??0,blocked||flags!=='-'?1:0,id+' memory');
   assert.equal(y.effectMemory[card.effectProgram.memoryKey+':player:'+uid+':mark']??0,(x.effectMemory[card.effectProgram.memoryKey+':player:'+uid+':mark']??0)+(has('m')?1:0),id+' mark');assert.equal(y.lastAction.cardId,id);assert.equal(y.lastAction.laneIndex,o.lane);
   cases.push({case:o.name,flags,sp:y.player.sp,life:[y.player.life,y.cpu.life],own:y.player.lanes.map(l=>normalized(l.unit)),foes:y.cpu.lanes.map(l=>normalized(l.unit)),supports,hand:y.player.hand,log,used:y.effectMemory[used]??0});
   return y;
  };
  for(const [i,o] of setups.entries())run(mk(o),o,expects[i]);
  const o=setups[0],initial=run(mk(o),o,expects[0]);
  const blocked=mk(o);blocked.effectMemory={...initial.effectMemory};run(blocked,{...o,name:'same physical UID already used'},'-',true);
  const fresh=mk(o);fresh.effectMemory={...initial.effectMemory};fresh.serial+=10;run(fresh,{...o,name:'different physical UID'},expects[0]);
  for(const reject of ['occupied','insufficient SP','wrong turn']){const x=mk(o);if(reject==='occupied')x.player.lanes[o.lane].unit=unit('occupied');if(reject==='insufficient SP')x.player.sp=card.spCost-1;if(reject==='wrong turn')x.turn='CPU';const prior=structuredClone(x),a=engine.playPlacementCard(x,'player',0,o.lane);assert(!a.ok);assert.deepEqual(a.battle,prior);}
  const base=mk({...o,lane:0,allies:[],foes:[],supports:[0,0,0]});base.player.life=10;
  base.player.lanes[0].unit={...unit('base'),cardId:id};base.player.hand=[];base.player.deck=[filler,second];
  if(card.effect==='REGEN'){assert.equal(engine.endPlayerTurn(base).player.lanes[0].unit.health,13);}
  if(card.effect==='PIERCE'){base.player.lanes[0].unit.attackBonus=5;base.cpu.lanes[0].unit={...unit('weak'),health:1};const a=engine.attackPlacementLane(base,'player',0);assert(a.ok);assert.equal(a.battle.cpu.lanes[0].unit,null);assert.equal(a.battle.cpu.life,17);}
  if(card.effect==='DEPLOY_HEAL'){
   const x=mk({...o,lane:0,allies:[1,2],foes:[],supports:[0,0,0],t:2,life:11,sp:3});const a=engine.playPlacementCard(x,'player',0,0);assert(a.ok);assert.equal(a.battle.player.lanes[1].unit.health,14);assert.equal(a.battle.player.lanes[2].unit.health,12);
  }
  if(short==='HERO_MADOKA_AFTER'){const v={...o,allies:[],name:'both adjacent free prefers left'};run(mk(v),v,'Mp');}
  if(short==='ENEMY_046'){const x=mk(o);x.cpu.lanes.forEach(l=>{if(l.unit)l.unit.shield=2;});run(x,{...o,name:'all damage absorbed but shield applied'},expects[0]);}
  if(short==='HERO_AKARI_VACATION_AFTER'||short==='HERO_SOMA_VACATION_AFTER'){
   const x=structuredClone(initial);x.player.hand=[];x.player.deck=[];x.cpu.deck=[];
   const y=engine.endPlayerTurn(x);for(const [j,l] of initial.cpu.lanes.entries())if(l.unit?.stunned){assert.equal(y.cpu.lanes[j].unit.ready,false);assert.equal(y.cpu.lanes[j].unit.stunned,false);}
  }
  if(short==='ENEMY_016'){
   const x=structuredClone(initial);x.player.hand=[];x.player.deck=[];x.cpu.hand=[];x.cpu.deck=[];x.cpu.lanes.forEach(l=>{l.unit=null;l.support=null;});
   const y=engine.runCpuTurn(engine.endPlayerTurn(x));assert.deepEqual(y.player.lanes[o.lane].unit.timedAttackBonuses,[{amount:1,expiresAtTurn:o.t+2}]);
   const z=engine.runCpuTurn(engine.endPlayerTurn(y));assert.deepEqual(z.player.lanes[o.lane].unit.timedAttackBonuses,[]);
  }
  if(short==='HERO_MADOKA_VACATION_AFTER'){
   const x=mk(o);x.player.hand=[id,...Array(8).fill(second)];
   const y=engine.playPlacementCard(x,'player',0,o.lane);assert(y.ok);assert.equal(y.battle.player.hand.length,9);assert.equal(y.battle.player.deck.length,2);
  }
  if(short==='HERO_ELLIOT_AFTER'){
   const x=mk(o);x.player.lanes[0].unit.health=engine.getUnitMaxHealth(x.player.lanes[0],0)-1;
   const y=engine.playPlacementCard(x,'player',0,o.lane);assert(y.ok);assert.equal(y.battle.player.lanes[0].unit.health,engine.getUnitMaxHealth(y.battle.player.lanes[0],0));
   assert.equal(y.battle.player.lanes[0].unit.shield,2);assert.equal(y.battle.player.lanes[1].unit.shield,1);
  }
  result.set(testId,id);observations.push({cardId:id,seed,testId,cases});
 }
 return {result,observations};
}
