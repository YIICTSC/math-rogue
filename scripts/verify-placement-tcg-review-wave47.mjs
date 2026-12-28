import assert from 'node:assert/strict';
// Independent expected outcomes for actual lethal damage: r self heal, R heal leftmost,
// h/H self HP +1/2, g leftmost HP +1, f leftmost attack +1, A all attack+1,
// p/P SP +1/2, d/D draw1/2 (independent legacy draw), b leftmost support, B all support,
// Q shield1 all allies, i drain Life1.
const matrix={
 'ELEMENTARY_ENEMY_014':['rh','r','rh','r','rh'],
 'ELEMENTARY_ENEMY_051':['Ad','-','A','d','Ad'],
 'ELEMENTARY_ENEMY_057':['rp','r','r','rp','rp'],
 'ELEMENTARY_ENEMY_065':['pA','-','A','p','pA'],
 'ELEMENTARY_ENEMY_114':['RA','-','R','A','RA'],
 'HIGH_SCHOOL_ENEMY_005':['fp','f','f','fp','fp'],
 'HIGH_SCHOOL_ENEMY_015':['PD','-','D','P','PD'],
 'HIGH_SCHOOL_ENEMY_036':['Hb','-','b','H','Hb'],
 'HIGH_SCHOOL_ENEMY_042':['dQ','-','dQ','-','dQ'],
 'HIGH_SCHOOL_ENEMY_051':['bg','-','g','b','bg'],
 'HIGH_SCHOOL_ENEMY_055':['pf','-','pf','f','pf'],
 'HIGH_SCHOOL_ENEMY_065':['iB','-','B','i','iB'],
 'HIGH_SCHOOL_ENEMY_087':['Ap','-','p','A','Ap'],
};
const legacy=['KILL_DRAW','REGEN','DIRECT_HEAL','SUPPORT_BOND','KILL_DRAW','KILL_DRAW','KILL_DRAW','SUPPORT_BOND','REGEN','RUSH','KILL_DRAW','KILL_DRAW','PIERCE'];
const layouts=[
 {name:'center odd, left ally, low Life9, lead',lane:1,t:1,life:9,sp:4,foe:3,allies:[0]},
 {name:'right even, other ally, Life11, tie',lane:2,t:2,life:11,sp:3,foe:3,allies:[1]},
 {name:'center even, sole unit, Life10, tie',lane:1,t:2,life:10,sp:3,foe:3,allies:[]},
 {name:'left odd full, Life11, lead',lane:0,t:1,life:11,sp:4,foe:3,allies:[1,2]},
 {name:'center odd full, Life9, lead',lane:1,t:1,life:9,sp:4,foe:3,allies:[0,2]},
];
const filler='MTCG_ELEMENTARY_ENEMY_010',other='MTCG_ELEMENTARY_HERO_WARRIOR',thorns='MTCG_ELEMENTARY_ENEMY_002';
const norm=u=>u&&({uid:u.uid,cardId:u.cardId,health:u.health,shield:u.shield,ready:u.ready,stunned:u.stunned,attack:u.timedAttackBonuses??[],hp:u.timedHealthBonuses??[]});
export function verifyReviewWave47(engine,cards,starters,rules){
 const result=new Map(),observations=[],support=[...cards.values()].find(c=>c.kind==='SUPPORT'&&c.effect==='HEALTH_AURA').id;
 const unit=(uid,atk=0)=>({uid,cardId:filler,health:15,healthBonus:20,attackBonus:atk-cards.get(filler).attack,shield:0,ready:true,stunned:false});
 for(const [index,[short,flagsList]] of Object.entries(matrix).entries()){
  const id='MTCG_'+short,card=cards.get(id),testId='WAVE47_DEFEAT_'+short,seed=79001+index;assert.equal(card.effectProgram.trigger,'DEFEAT');assert.equal(card.effectProgram.resetRule,'ONCE_PER_TURN');assert.equal(card.effect,legacy[index]);assert.deepEqual(card.rulesText,rules[id]);
  const blank=()=>{const x=engine.createPlacementBattle(starters[short.startsWith('ELEMENTARY')?'ELEMENTARY':'HIGH_SCHOOL'],0,seed);x.turn='PLAYER';for(const s of [x.player,x.cpu])Object.assign(s,{lanes:Array.from({length:3},()=>({unit:null,support:null})),hand:[],deck:[],discard:[],sp:0,maxSp:8,life:20});return x;};
  const mk=(o,uid='target')=>{const x=blank();x.turnNumber=o.t;x.player.life=o.life;x.player.sp=o.sp;x.cpu.sp=o.foe;x.player.hand=[filler];x.player.deck=[other,filler,other,filler,other];for(const j of o.allies)x.player.lanes[j].unit=unit('ally'+j);
   x.player.lanes[o.lane].unit={uid,cardId:id,health:card.health-2,healthBonus:0,attackBonus:2-card.attack,shield:0,ready:true,stunned:false};
   x.cpu.lanes[o.lane].unit={...unit('victim',1),health:1};x.cpu.lanes[o.lane===0?2:0].unit=unit('remote');
   for(const j of [0,1])x.cpu.lanes[j].support={uid:'support'+j,cardId:support,durability:j+1};return x;};
  const cases=[];
  const run=(x,o,flags,{blocked=false}={})=>{
   const old=x.player.lanes[o.lane].unit,stamp=o.t*2,key=card.effectProgram.memoryKey+':player:'+old.uid+':turn',legacyKey='legacy:kill-draw:'+old.uid+':turn',before=structuredClone(x),r=engine.attackPlacementLane(x,'player',o.lane);
   assert(r.ok);assert.deepEqual(x,before);const y=r.battle,has=s=>flags.includes(s);
   const own=x.player.lanes.map(l=>l.unit&&structuredClone(l.unit)),u=own[o.lane],enemy=x.cpu.lanes.map(l=>l.unit&&structuredClone(l.unit));const first=own.findIndex(Boolean);
   enemy[o.lane]=null;u.ready=false;
   if(has('r'))u.health=Math.min(engine.getUnitMaxHealth(x.player.lanes[o.lane],o.lane),u.health+(short.endsWith('014')?2:1));
   if(has('R'))own[first].health=Math.min(engine.getUnitMaxHealth(x.player.lanes[first],first),own[first].health+1);
   if(has('h')||has('H')){let n=has('H')?2:1;u.health+=n;(u.timedHealthBonuses??=[]).push({amount:n,expiresAtTurn:o.t+1});}
   if(has('g')){own[first].health++;(own[first].timedHealthBonuses??=[]).push({amount:1,expiresAtTurn:o.t+1});}
   if(has('f'))(own[first].timedAttackBonuses??=[]).push({amount:1,expiresAtTurn:o.t+1});
   if(has('A'))for(const a of own)if(a)(a.timedAttackBonuses??=[]).push({amount:1,expiresAtTurn:o.t+1});
   if(has('Q'))for(const a of own)if(a)a.shield++;
   const counter=engine.getUnitAttack(x.cpu.lanes[o.lane],o.lane);u.health-=Math.max(0,counter-u.shield);u.shield=Math.max(0,u.shield-counter);
   assert.deepEqual(y.player.lanes.map(l=>norm(l.unit)),own.map(norm),id+' own '+o.name);
   assert.deepEqual(y.cpu.lanes.map(l=>norm(l.unit)),enemy.map(norm),id+' enemy '+o.name);
   const supportHP=x.cpu.lanes.map(l=>l.support?.durability??0),firstS=supportHP.findIndex(v=>v>0);
   if(has('b')&&firstS>=0)supportHP[firstS]=Math.max(0,supportHP[firstS]-(short.endsWith('036')?2:1));
   if(has('B'))for(let j=0;j<3;j++)supportHP[j]=Math.max(0,supportHP[j]-1);
   assert.deepEqual(y.cpu.lanes.map(l=>l.support?.durability??0),supportHP,id+' supports '+o.name);
   assert.deepEqual(y.cpu.discard,[...x.cpu.discard,filler,...x.cpu.lanes.flatMap((l,j)=>l.support&&!supportHP[j]?[support]:[])]);
   const ld=card.effect==='KILL_DRAW'&&!blocked?1:0,n=Math.min(9-x.player.hand.length,ld+(has('D')?2:has('d')?1:0),x.player.deck.length);
   assert.deepEqual(y.player.hand,[...x.player.hand,...x.player.deck.slice(0,n)],id+' hand '+o.name);assert.deepEqual(y.player.deck,x.player.deck.slice(n));
   assert.deepEqual([y.player.life,y.cpu.life,y.player.sp],[Math.min(20,x.player.life+(has('i')?1:0)),x.cpu.life-(has('i')?1:0)-(card.effect==='PIERCE'?Math.min(2,engine.getUnitAttack(x.player.lanes[o.lane],o.lane)-1):0),Math.min(8,x.player.sp+(has('P')?2:has('p')?1:0))],id+' resources '+o.name);
   assert.equal(y.effectMemory[key]??0,blocked?(x.effectMemory[key]??0):flags==='-'?(x.effectMemory[key]??0):stamp,id+' stamp '+o.name);
   assert.equal(y.effectMemory[legacyKey]??0,card.effect==='KILL_DRAW'?stamp:0);
   const logs=b=>b.log.filter(l=>l===card.name+'：固有効果').length;assert.equal(logs(y)-logs(x),flags==='-'?0:1,id+' log '+o.name);
   assert.equal(y.effectDepth,0);assert(!Object.keys(y.effectMemory).some(k=>k.endsWith(':resolving')));
   cases.push({name:o.name,flags,own:y.player.lanes.map(l=>norm(l.unit)),supports:supportHP,life:y.player.life,enemyLife:y.cpu.life,sp:y.player.sp,hand:y.player.hand,stamp:y.effectMemory[key]??0});return y;
  };
  for(const [j,o] of layouts.entries())run(mk(o),o,flagsList[j]);
  const o=layouts[0],first=run(mk(o),o,flagsList[0]);
  const repeat=mk(o);repeat.effectMemory={...first.effectMemory};run(repeat,{...o,name:'same UID same turn'},'-',{blocked:true});
  const copy=mk(o,'copy');copy.effectMemory={...first.effectMemory};run(copy,{...o,name:'different card instance'},flagsList[0]);
  const next={...o,t:3,name:'next odd turn'},fresh=mk(next);fresh.effectMemory={...first.effectMemory};run(fresh,next,flagsList[0]);
  // Actual second lethal strike in same turn. Retain all memory and remaining supports.
  const actual=structuredClone(first);actual.player.lanes[1].unit.ready=true;actual.cpu.lanes[1].unit={...unit('new-victim',0),health:1};run(actual,{...o,name:'actual second lethal strike'},'-',{blocked:true});
  // A defensive counterattack can defeat the acting CPU unit. Effects in the enemy turn
  // are stamped separately and buffs cover the next available own-turn window.
  {const b=mk(o);b.turn='CPU';const flags=flagsList[0],has=f=>flags.includes(f);
   const k=engine.attackPlacementLane(b,'cpu',1);assert(k.ok);const y=k.battle;
   assert.equal(y.cpu.lanes[1].unit,null);assert(y.log.includes(card.name+'：固有効果'));
   const own=b.player.lanes.map(l=>l.unit&&structuredClone(l.unit)),u=own[1],f=own[0];u.health--;
   if(has('r'))u.health=Math.min(engine.getUnitMaxHealth(b.player.lanes[1],1),u.health+(short.endsWith('014')?2:1));
   if(has('R'))f.health=Math.min(engine.getUnitMaxHealth(b.player.lanes[0],0),f.health+1);
   if(has('h')||has('H')){const n=has('H')?2:1;u.health+=n;u.timedHealthBonuses=[{amount:n,expiresAtTurn:o.t+2}];}
   if(has('g')){f.health++;f.timedHealthBonuses=[{amount:1,expiresAtTurn:o.t+2}];}
   if(has('f'))f.timedAttackBonuses=[{amount:1,expiresAtTurn:o.t+2}];
   if(has('A'))for(const v of own)if(v)v.timedAttackBonuses=[{amount:1,expiresAtTurn:o.t+2}];
   if(has('Q'))for(const v of own)if(v)v.shield++;
   assert.deepEqual(y.player.lanes.map(l=>norm(l.unit)),own.map(norm),id+' enemy-turn counter defeat');
   assert.equal(y.effectMemory[card.effectProgram.memoryKey+':player:target:turn'],o.t*2+1);
   const n=(card.effect==='KILL_DRAW'?1:0)+(has('D')?2:has('d')?1:0);assert.equal(y.player.hand.length,1+n);
   assert.deepEqual([y.player.life,y.cpu.life,y.player.sp],[9+(has('i')?1:0),20-(has('i')?1:0),4+(has('P')?2:has('p')?1:0)]);
   assert.deepEqual(y.cpu.lanes.map(l=>l.support?.durability??0),has('B')?[0,1,0]:has('b')?[0,2,0]:[1,2,0]);
   if(['h','H','g','f','A'].some(c=>has(c))){
    const z=structuredClone(y);z.cpu.lanes.forEach(l=>{l.unit=null;l.support=null;});z.player.hand=[];z.player.deck=[];z.cpu.hand=[];z.cpu.deck=[];
    const next=engine.runCpuTurn(z);for(const j of [0,1]){assert.deepEqual(next.player.lanes[j].unit.timedAttackBonuses??[],own[j].timedAttackBonuses??[]);assert.deepEqual(next.player.lanes[j].unit.timedHealthBonuses??[],own[j].timedHealthBonuses??[]);}
    const after=engine.runCpuTurn(engine.endPlayerTurn(next));for(const j of [0,1]){assert.deepEqual(after.player.lanes[j].unit.timedAttackBonuses??[],[]);assert.deepEqual(after.player.lanes[j].unit.timedHealthBonuses??[],[]);}
   }
   cases.push({name:'enemy-turn defensive counterattack defeats attacker',life:y.player.life,sp:y.player.sp,own:y.player.lanes.map(l=>norm(l.unit)),stamp:y.effectMemory[card.effectProgram.memoryKey+':player:target:turn']});
  }
  // No defeat after a nonlethal or fully shielded strike; no direct trigger.
  for(const shield of [0,9]){const z=mk(o);z.cpu.lanes[1].unit.health=15;z.cpu.lanes[1].unit.shield=shield;const k=engine.attackPlacementLane(z,'player',1);assert(k.ok);assert(k.battle.cpu.lanes[1].unit);assert(!k.battle.log.includes(card.name+'：固有効果'));assert.equal(k.battle.player.hand.length,1);}
  const d=mk(o);d.cpu.lanes[1].unit=null;const direct=engine.attackPlacementLane(d,'player',1);assert(direct.ok);assert(!direct.battle.log.includes(card.name+'：固有効果'));assert.equal(direct.battle.player.life,card.effect==='DIRECT_HEAL'?10:9);
  // Defender reflects and destroys source before its own lethal removal: no DEFEAT or legacy draw.
  const simultaneous=mk(o);simultaneous.player.lanes[1].unit.health=1;simultaneous.cpu.lanes[1].unit={...unit('thorn-victim'),cardId:thorns,attackBonus:-cards.get(thorns).attack,health:1};const mutual=engine.attackPlacementLane(simultaneous,'player',1);assert(mutual.ok);assert.equal(mutual.battle.player.lanes[1].unit,null);assert.equal(mutual.battle.cpu.lanes[1].unit,null);assert(!mutual.battle.log.includes(card.name+'：固有効果'));assert.equal(mutual.battle.player.hand.length,1);
  // Normal decisive blow executes DEFEAT before the precomputed counterattack, even if counter is lethal.
  const lethal=mk(o);lethal.player.lanes[1].unit.health=1;lethal.cpu.lanes[1].unit.attackBonus=9-cards.get(filler).attack;const l=engine.attackPlacementLane(lethal,'player',1);assert(l.ok);assert.equal(l.battle.player.lanes[1].unit,null);assert(l.battle.log.includes(card.name+'：固有効果'));if(card.effect==='KILL_DRAW')assert(l.battle.player.hand.length>=2);
  if(short==='HIGH_SCHOOL_ENEMY_015'){const z=mk(o);z.player.hand=Array(8).fill(filler);run(z,{...o,name:'legacy draw fills last hand slot before DSL draw'},'P');}
  if(short==='HIGH_SCHOOL_ENEMY_055'){const z=mk({...o,sp:3,foe:3});run(z,{...o,sp:3,foe:3,name:'center SP gain creates lead before buff'},'pf');const cap=mk({...o,sp:8,foe:8});run(cap,{...o,sp:8,foe:8,name:'tie at SP cap blocks both'},'-');}
  if(short==='HIGH_SCHOOL_ENEMY_065'){const z=mk({...o,life:20});run(z,{...o,life:20,name:'drain at Life cap'},'iB');}
  if(short==='HIGH_SCHOOL_ENEMY_036'){const z=mk(o);z.cpu.lanes[0].support.durability=3;run(z,{...o,name:'durability 3 loses 2'},'Hb');}
  if(card.effect==='REGEN'){const z=mk(o);z.player.lanes[1].unit.health=1;assert.equal(engine.endPlayerTurn(z).player.lanes[1].unit.health,2);}
  if(card.effect==='SUPPORT_BOND'){const z=mk(o);z.player.lanes[1].support={uid:'ownS',cardId:support,durability:2};assert.equal(engine.getUnitAttack(z.player.lanes[1],1),3);}
  if(card.effect==='RUSH'){const z=blank();z.player.sp=8;z.player.hand=[id];const played=engine.playPlacementCard(z,'player',0,1);assert(played.ok);assert(played.battle.player.lanes[1].unit.ready);}
  if(card.effect==='PIERCE'){const z=mk(o);z.player.lanes[1].unit.attackBonus+=4;const p=engine.attackPlacementLane(z,'player',1);assert(p.ok);assert.equal(p.battle.cpu.life,18);}
  if(['ELEMENTARY_ENEMY_014','ELEMENTARY_ENEMY_051','ELEMENTARY_ENEMY_065','ELEMENTARY_ENEMY_114','HIGH_SCHOOL_ENEMY_005','HIGH_SCHOOL_ENEMY_036','HIGH_SCHOOL_ENEMY_051','HIGH_SCHOOL_ENEMY_055','HIGH_SCHOOL_ENEMY_087'].includes(short)){
   const z=structuredClone(first);z.cpu.lanes.forEach(l=>{l.unit=null;l.support=null;});z.player.hand=[];z.player.deck=[];z.cpu.hand=[];z.cpu.deck=[];const after=engine.runCpuTurn(engine.endPlayerTurn(z));
   for(const lane of after.player.lanes)if(lane.unit){assert.deepEqual(lane.unit.timedAttackBonuses??[],[]);assert.deepEqual(lane.unit.timedHealthBonuses??[],[]);}
  }
  cases.push({name:'reflected mutual defeat',hand:mutual.battle.player.hand});cases.push({name:'normal victim killed before lethal counterattack',hand:l.battle.player.hand,sp:l.battle.player.sp,life:l.battle.player.life});
  result.set(testId,id);observations.push({cardId:id,testId,seed,cases});
 }
 return {result,observations};
}
