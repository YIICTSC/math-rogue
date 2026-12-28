import assert from 'node:assert/strict';
// Literal outcomes per card across eight actual deployment positions and SP states.
// R reorder, q self shield, Q all shields, e all damage, f first damage, A all attack,
// r draw, s opposing stun, S all stun, t first stun, z Life drain, p SP gain,
// H all health+1, h all heal, k leftmost health+1, b first support, B all supports, M move.
const checks={
 HERO_ASSASSIN:['Rq','Rq','Rq','Rq','Rq','Rq','Rq','Rq'],
 ENEMY_010:['eq','e','eq','-','eq','-','eq','q'],
 ENEMY_023:['fA','-','f','A','f','-','f','A'],
 ENEMY_027:['Qr','-','r','Q','-','r','-','Qr'],
 ENEMY_034:['sz','s','z','-','sz','-','sz','z'],
 ENEMY_043:['Qp','-','Q','p','Q','-','Q','Qp'],
 ENEMY_047:['Hr','r','Hr','r','Hr','r','Hr','Hr'],
 ENEMY_061:['hk','-','-','k','-','h','h','k'],
 ENEMY_070:['Sb','Sb','Sb','-','Sb','-','Sb','-'],
 ENEMY_075:['Qp','Q','Q','Qp','Q','Q','Q','Qp'],
 ENEMY_087:['pQ','pQ','pQ','pQ','pQ','p','pQ','pQ'],
 ENEMY_094:['Bt','B','B','-','B','-','B','-'],
 ENEMY_099:['Mr','-','M','r','-','-','-','Mr'],
 ENEMY_104:['tr','-','t','r','tr','-','tr','-'],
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
const baseEffects=['REGEN','RUSH','CENTER_POWER','DIRECT_HEAL','KILL_DRAW','CENTER_POWER','DIRECT_HEAL','REGEN','RUSH','SUPPORT_BOND','DIRECT_HEAL','KILL_DRAW','DEPLOY_DAMAGE','KILL_DRAW'];
export function verifyReviewWave33(engine,cards,starters,rules){
 const result=new Map(),observations=[];
 const support=[...cards.values()].find(c=>c.kind==='SUPPORT'&&c.effect==='ATTACK_AURA').id;
 const extra=[...cards.values()].find(c=>c.kind==='EVENT').id;
 for(const [index,[short,expects]] of Object.entries(checks).entries()){
  const id='MTCG_ELEMENTARY_'+short,card=cards.get(id),seed=65001+index,testId='WAVE33_ELEMENTARY_DEPLOY_'+short;
  assert.equal(card.effectProgram.trigger,'DEPLOY');assert.equal(card.effectProgram.resetRule,'ONCE_PER_BATTLE');assert.equal(card.effect,baseEffects[index]);assert.deepEqual(card.rulesText,rules[id]);
  const mk=(o=setups[0])=>{
   const x=engine.createPlacementBattle(starters.ELEMENTARY,0,seed);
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
   const normalized=u=>u&&({uid:u.uid,cardId:u.cardId,health:u.health,shield:u.shield,ready:u.ready,stunned:u.stunned,attack:u.timedAttackBonuses??[],hp:u.timedHealthBonuses??[]});
   for(let j=0;j<3;j++){const u=expectedOwn[j];if(!u)continue;
    if(has('Q')||has('q')&&j===o.lane)u.shield++;
    if(has('h')&&j!==o.lane)u.health++; // newly deployed unit already has full base health
    if(has('A'))u.timedAttackBonuses=[{amount:1,expiresAtTurn:o.t+1}];
    if(has('H')||has('k')&&j===firstOwn){u.health++;u.timedHealthBonuses=[{amount:1,expiresAtTurn:o.t+1}];}
   }
   if(has('M')){const j=[o.lane-1,o.lane+1].find(j=>j>=0&&j<3&&!expectedOwn[j]);assert.notEqual(j,undefined);expectedOwn[j]=expectedOwn[o.lane];expectedOwn[j].ready=true;expectedOwn[o.lane]=null;}
   assert.deepEqual(y.player.lanes.map(l=>normalized(l.unit)),expectedOwn.map(normalized),id+' own '+o.name);
   assert.deepEqual(y.cpu.lanes.map(l=>normalized(l.unit)),x.cpu.lanes.map((l,j)=>{if(!l.unit)return null;const dmg=(card.effect==='DEPLOY_DAMAGE'&&j===o.lane?1:0)+(has('e')||has('f')&&j===first?1:0),stun=has('S')||has('s')&&j===o.lane||has('t')&&j===first;return normalized({...l.unit,shield:Math.max(0,l.unit.shield-dmg),health:l.unit.health-Math.max(0,dmg-l.unit.shield),stunned:stun,ready:!stun});}),id+' foe '+o.name);
   const supports=x.cpu.lanes.map((l,j)=>{if(!l.support)return null;const hp=l.support.durability-(has('B')||has('b')&&j===firstSupport?1:0);return hp>0?hp:null;});
   assert.deepEqual(y.cpu.lanes.map(l=>l.support?.durability??null),supports,id+' support');
   assert.deepEqual(y.cpu.discard,x.cpu.lanes.flatMap((l,j)=>l.support&&supports[j]===null?[support]:[]));
   if(has('R')){assert.equal(y.player.hand.length,2);assert.deepEqual([...y.player.hand,...y.player.deck].sort(),[...x.player.hand.slice(1),...x.player.deck].sort());}
   else assert.deepEqual(y.player.hand,has('r')?[second,extra,filler]:[second,extra],id+' hand');
   const log=y.log.filter(l=>l===card.name+'：固有効果').length,used=card.effectProgram.memoryKey+':player:'+uid+':used';
   assert.equal(log,flags==='-'?0:1,id+' log '+o.name);assert.equal(y.effectMemory[used]??0,blocked||flags!=='-'?1:0,id+' memory');
   assert.equal(y.lastAction.cardId,id);assert.equal(y.lastAction.laneIndex,o.lane);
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
  if(card.effect==='DIRECT_HEAL'){const a=engine.attackPlacementLane(base,'player',0);assert(a.ok);assert.equal(a.battle.player.life,11);}
  if(card.effect==='KILL_DRAW'){base.player.lanes[0].unit.attackBonus=5;base.cpu.lanes[0].unit={...unit('weak'),health:1};const a=engine.attackPlacementLane(base,'player',0);assert(a.ok);assert.equal(a.battle.cpu.lanes[0].unit,null);assert.deepEqual(a.battle.player.hand,[filler]);}
  if(card.effect==='CENTER_POWER'){const lane=base.player.lanes[0];assert.equal(engine.getUnitAttack(lane,1)-engine.getUnitAttack(lane,0),1);assert.equal(engine.getUnitMaxHealth(lane,1)-engine.getUnitMaxHealth(lane,0),1);}
  if(card.effect==='SUPPORT_BOND'){const lane=base.player.lanes[0],neutral=[...cards.values()].find(c=>c.kind==='SUPPORT'&&c.effect!=='ATTACK_AURA'&&c.effect!=='HEALTH_AURA');assert.equal(engine.getUnitAttack({...lane,support:{uid:'support',cardId:neutral.id,durability:3}},0)-engine.getUnitAttack(lane,0),1);}
  if(short==='HERO_ASSASSIN'){
   assert(cases.some(c=>c.hand.join(',')!==[second,extra].join(',')),'reorder changes actual hand in a fixed fixture');
   const x=mk(o);x.player.hand=[id];const a=engine.playPlacementCard(x,'player',0,o.lane);assert(a.ok);assert.equal(a.battle.player.lanes[o.lane].unit.shield,1);assert.deepEqual(a.battle.player.hand,[]);assert.deepEqual(a.battle.player.deck,x.player.deck);
  }
  if(short==='ENEMY_010'||short==='ENEMY_023'||short==='ENEMY_099'){
   const x=mk(o);x.cpu.lanes.forEach(l=>{if(l.unit)l.unit.shield=2;});run(x,{...o,name:'shield absorbs deployment damage'},expects[0]);
  }
  if(short==='ENEMY_034'||short==='ENEMY_070'||short==='ENEMY_094'||short==='ENEMY_104'){
   const x=structuredClone(initial);x.player.hand=[];x.player.deck=[];x.cpu.deck=[];const a=engine.endPlayerTurn(x);
   for(const [j,l] of initial.cpu.lanes.entries())if(l.unit?.stunned){assert.equal(a.cpu.lanes[j].unit.ready,false);assert.equal(a.cpu.lanes[j].unit.stunned,false);}
  }
  if(short==='ENEMY_099'){const m={...o,allies:[],name:'both neighbors free left first'};run(mk(m),m,'Mr');}
  if(short==='ENEMY_047'){const a=engine.endPlayerTurn(initial);const b=engine.runCpuTurn(a);for(const l of b.player.lanes)if(l.unit)assert.deepEqual(l.unit.timedHealthBonuses??[],[]);}
  result.set(testId,id);observations.push({cardId:id,seed,testId,cases});
 }
 return {result,observations};
}
