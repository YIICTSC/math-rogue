import assert from 'node:assert/strict';
// Literal outcomes per card across eight actual deployment positions and SP states.
// G team attack+1; q/Q self/team shield; r draw1; S/s/t all/same/first stun;
// B/b all support -1/first -2; H/J/h self health+2 two turns/+2 one/+1 one;
// V team HP+1; z drain2; p SP+1; d same foe damage1; l team heal1; M adjacent move.
const checks={
 HERO_CHEF:['Gp','G','Gp','G','G','Gp','Gp','G'],
 ENEMY_009:['Sb','-','b','-','b','-','b','b'],
 ENEMY_021:['BH','-','BH','-','B','H','BH','B'],
 ENEMY_029:['zJ','-','z','J','z','-','z','zJ'],
 ENEMY_039:['Qr','-','Q','r','Q','-','Q','Qr'],
 ENEMY_044:['Bs','-','-','B','s','-','s','B'],
 ENEMY_059:['Gq','-','q','G','q','-','q','Gq'],
 ENEMY_070:['hd','d','-','h','d','-','d','h'],
 ENEMY_079:['MS','-','M','-','-','-','-','M'],
 ENEMY_085:['rG','r','r','rG','r','r','r','rG'],
 ENEMY_096:['lq','-','q','l','q','-','q','q'],
 ENEMY_099:['tr','-','t','r','t','-','t','r'],
 HERO_CHEF_VACATION:['Vp','V','Vp','V','V','Vp','Vp','V'],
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
const baseEffects=['KILL_DRAW','DEPLOY_HEAL','RUSH','DEPLOY_HEAL','DEPLOY_HEAL','CENTER_POWER','DEPLOY_HEAL','DEPLOY_DAMAGE','DEPLOY_HEAL','KILL_DRAW','SUPPORT_BOND','DEPLOY_HEAL','PIERCE'];
export function verifyReviewWave35(engine,cards,starters,rules){
 const result=new Map(),observations=[];
 const support=[...cards.values()].find(c=>c.kind==='SUPPORT'&&c.effect==='ATTACK_AURA').id;
 const extra=[...cards.values()].find(c=>c.kind==='EVENT').id;
 for(const [index,[short,expects]] of Object.entries(checks).entries()){
  const id='MTCG_HIGH_SCHOOL_'+short,card=cards.get(id),seed=67001+index,testId='WAVE35_HIGH_SCHOOL_DEPLOY_'+short;
  assert.equal(card.effectProgram.trigger,'DEPLOY');assert.equal(card.effectProgram.resetRule,'ONCE_PER_BATTLE');assert.equal(card.effect,baseEffects[index]);assert.deepEqual(card.rulesText,rules[id]);
  const mk=(o=setups[0])=>{
   const x=engine.createPlacementBattle(starters.HIGH_SCHOOL,0,seed);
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
   assert.deepEqual([y.player.life,y.cpu.life],[Math.min(20,o.life+(has('z')?2:0)),19-(has('z')?2:0)],id+' life');
   const expectedOwn=x.player.lanes.map(l=>l.unit&&{...l.unit,timedAttackBonuses:[],timedHealthBonuses:[]});
   expectedOwn[o.lane]={uid,cardId:id,health:card.health,healthBonus:0,attackBonus:0,shield:0,ready:card.effect==='RUSH',stunned:false,timedAttackBonuses:[],timedHealthBonuses:[]};
   const firstOwn=expectedOwn.findIndex(Boolean);
   if(card.effect==='DEPLOY_HEAL'){const i=o.allies.slice().sort()[0];if(i!==undefined)expectedOwn[i].health+=2;}
   const normalized=u=>u&&({uid:u.uid,cardId:u.cardId,health:u.health,shield:u.shield,ready:u.ready,stunned:u.stunned,attack:u.timedAttackBonuses??[],hp:u.timedHealthBonuses??[]});
   for(let j=0;j<3;j++){const u=expectedOwn[j];if(!u)continue;
    if(has('Q')||has('q')&&j===o.lane)u.shield++;if(has('L')&&j===firstOwn)u.shield++;if(has('W'))u.shield+=2;
    if(has('G'))u.timedAttackBonuses=[{amount:1,expiresAtTurn:o.t+1}];
    if(has('V')||j===o.lane&&(has('H')||has('J')||has('h'))){const amount=has('H')||has('J')?2:1;u.health+=amount;u.timedHealthBonuses=[{amount,expiresAtTurn:o.t+(has('H')?2:1)}];}
    if(has('l')&&j!==o.lane)u.health++;
   }
   if(has('M')){const j=[o.lane-1,o.lane+1].find(j=>j>=0&&j<3&&!expectedOwn[j]);assert.notEqual(j,undefined);expectedOwn[j]=expectedOwn[o.lane];expectedOwn[j].ready=true;expectedOwn[o.lane]=null;}
   assert.deepEqual(y.player.lanes.map(l=>normalized(l.unit)),expectedOwn.map(normalized),id+' own '+o.name);
   assert.deepEqual(y.cpu.lanes.map(l=>normalized(l.unit)),x.cpu.lanes.map((l,j)=>{if(!l.unit)return null;const dmg=(card.effect==='DEPLOY_DAMAGE'&&j===o.lane?1:0)+(has('d')&&j===o.lane?1:0),stun=has('S')||has('s')&&j===o.lane||has('t')&&j===first;return normalized({...l.unit,shield:Math.max(0,l.unit.shield-dmg),health:l.unit.health-Math.max(0,dmg-l.unit.shield),stunned:stun,ready:!stun});}),id+' foe '+o.name);
   const supports=x.cpu.lanes.map((l,j)=>{if(!l.support)return null;const hp=l.support.durability-(has('B')?1:has('b')&&j===firstSupport?2:0);return hp>0?hp:null;});
   assert.deepEqual(y.cpu.lanes.map(l=>l.support?.durability??null),supports,id+' support');
   assert.deepEqual(y.cpu.discard,x.cpu.lanes.flatMap((l,j)=>l.support&&supports[j]===null?[support]:[]));
   if(has('R')){assert.equal(y.player.hand.length,2);assert.deepEqual([...y.player.hand,...y.player.deck].sort(),[...x.player.hand.slice(1),...x.player.deck].sort());}
   else assert.deepEqual(y.player.hand,has('r')?[second,extra,filler]:[second,extra],id+' hand');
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
  if(card.effect==='KILL_DRAW'){
   base.player.lanes[0].unit.attackBonus=4;base.cpu.lanes[0].unit={...unit('weak'),health:1,attackBonus:-10};
   const killed=engine.attackPlacementLane(base,'player',0);assert(killed.ok);assert.equal(killed.battle.player.hand.length,1);assert.equal(killed.battle.cpu.lanes[0].unit,null);
   killed.battle.player.lanes[0].unit.ready=true;killed.battle.cpu.lanes[0].unit={...unit('weak2'),health:1,attackBonus:-10};
   const twice=engine.attackPlacementLane(killed.battle,'player',0);assert(twice.ok);assert.equal(twice.battle.player.hand.length,1);
  }
  if(card.effect==='PIERCE'){base.player.lanes[0].unit.attackBonus=5;base.cpu.lanes[0].unit={...unit('weak'),health:1};const a=engine.attackPlacementLane(base,'player',0);assert(a.ok);assert.equal(a.battle.cpu.lanes[0].unit,null);assert.equal(a.battle.cpu.life,17);}
  if(card.effect==='CENTER_POWER'){const deployed=run(mk(o),o,expects[0]);assert.equal(engine.getUnitAttack(deployed.player.lanes[1],1),card.attack+1);assert.equal(engine.getUnitMaxHealth(deployed.player.lanes[1],1),card.health+1);assert.equal(deployed.player.lanes[1].unit.health,card.health);}
  if(card.effect==='SUPPORT_BOND'){const l=base.player.lanes[0];const before=engine.getUnitAttack(l,0);const nonAura=[...cards.values()].find(c=>c.kind==='SUPPORT'&&c.effect!=='ATTACK_AURA');l.support={uid:'friendly',cardId:nonAura.id,durability:2};assert.equal(engine.getUnitAttack(l,0),before+1);}
  if(card.effect==='DEPLOY_HEAL'){const x=mk({...o,lane:0,allies:[1,2],foes:[],supports:[0,0,0],t:2,life:11,sp:3});const a=engine.playPlacementCard(x,'player',0,0);assert(a.ok);assert.equal(a.battle.player.lanes[1].unit.health,14);assert.equal(a.battle.player.lanes[2].unit.health,12);}
  if(short==='ENEMY_079'){const v={...o,allies:[],name:'both adjacent free prefers left'};run(mk(v),v,'MS');}
  if(short==='ENEMY_070'){const x=mk(o);x.cpu.lanes[1].unit.shield=2;run(x,{...o,name:'base plus unique damage absorbed'},expects[0]);}
  if(short==='ENEMY_021'||short==='HERO_CHEF_VACATION'){
   const x=structuredClone(initial);x.player.hand=[];x.player.deck=[];x.cpu.hand=[];x.cpu.deck=[];x.cpu.lanes.forEach(l=>{l.unit=null;l.support=null;});
   const y=engine.runCpuTurn(engine.endPlayerTurn(x));assert.deepEqual(y.player.lanes[o.lane].unit.timedHealthBonuses,short==='ENEMY_021'?[{amount:2,expiresAtTurn:o.t+2}]:[]);
   const z=engine.runCpuTurn(engine.endPlayerTurn(y));assert.deepEqual(z.player.lanes[o.lane].unit.timedHealthBonuses,[]);
  }
  if(short==='ENEMY_085'){const x=mk(o);x.player.hand=[id,...Array(9).fill(second)];const y=engine.playPlacementCard(x,'player',0,o.lane);assert(y.ok);assert.equal(y.battle.player.hand.length,9);assert.equal(y.battle.player.deck.length,3);}
  if(short==='ENEMY_009'){const x=structuredClone(initial);x.player.hand=[];x.player.deck=[];x.cpu.deck=[];const y=engine.endPlayerTurn(x);for(const [j,l] of initial.cpu.lanes.entries())if(l.unit?.stunned){assert.equal(y.cpu.lanes[j].unit.ready,false);assert.equal(y.cpu.lanes[j].unit.stunned,false);}}
  result.set(testId,id);observations.push({cardId:id,seed,testId,cases});
 }
 return {result,observations};
}
