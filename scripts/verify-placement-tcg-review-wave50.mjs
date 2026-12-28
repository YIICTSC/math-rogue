import assert from 'node:assert/strict';
const deploy={
 JACHI_BOGYAKU:['ak','-','ak','a','k'],
 GOKURAKU_HASU:['qe','-','q','q','e'],
 BOKKO_CHAN:['hr','-','hr','h','r'],
 HOSHI_PRESENT:['dr','d','dr','d','dr'],
 SWEET_CACAO:['rk','k','rk','-','k'],
 IRON_CYPRESS:['ak','k','ak','-','k'],
 FRAGRANT_JASMINE:['qe','e','q','-','e'],
};
const layouts=[
 {name:'center, same and left ally, right empty, foes',lane:1,own:[0,1],enemy:[0,2]},
 {name:'edge right, only remote ally, foes',lane:2,own:[0],enemy:[0,1]},
 {name:'center sole ally, no foes',lane:1,own:[1],enemy:[]},
 {name:'left full board, foes',lane:0,own:[0,1,2],enemy:[1,2]},
 {name:'center empty, left and right allies, foes',lane:1,own:[0,2],enemy:[1,2]},
];
const death={IRON_PUMPKIN:['mQ','-','m','mQ','mQ'],HOT_CHILI:['Dr','D','-','Dr','Dr'],GOLDEN_WHEAT:['Ab','-','b','Ab','b']};
const deathLayouts=[
 {name:'center life10 lead two survivors',lane:1,life:10,sp:4,foe:3,allies:[0,2]},
 {name:'right healthy tie left survivor',lane:2,life:11,sp:3,foe:3,allies:[0]},
 {name:'center Life9 tie no survivor',lane:1,life:9,sp:3,foe:3,allies:[]},
 {name:'left Life9 lead center survivor',lane:0,life:9,sp:4,foe:3,allies:[1]},
 {name:'center Life10 tie right survivor',lane:1,life:10,sp:3,foe:3,allies:[2]},
];
const filler='MTCG_ELEMENTARY_ENEMY_010',other='MTCG_ELEMENTARY_HERO_WARRIOR';
const norm=u=>u&&({uid:u.uid,cardId:u.cardId,health:u.health,shield:u.shield,ready:u.ready,stunned:u.stunned,attack:u.timedAttackBonuses??[],hp:u.timedHealthBonuses??[]});
export function verifyReviewWave50(engine,cards,starters,rules){
 const result=new Map(),observations=[],dummy='MTCG_SUPPORT_MELOS_TRUST';const unit=(uid,atk=0)=>({uid,cardId:filler,health:10,healthBonus:20,attackBonus:atk-cards.get(filler).attack,shield:0,ready:true,stunned:false});
 const blank=(seed)=>{const x=engine.createPlacementBattle(starters.ELEMENTARY,0,seed);x.turn='PLAYER';for(const s of [x.player,x.cpu])Object.assign(s,{lanes:Array.from({length:3},()=>({unit:null,support:null})),hand:[],deck:[],discard:[],sp:0,maxSp:8,life:20});return x;};
 for(const [index,[short,flagsList]] of Object.entries(deploy).entries()){
  const id='MTCG_SUPPORT_'+short,card=cards.get(id),testId='WAVE50_SUPPORT_DEPLOY_'+short,seed=82001+index,every=index>=4;
  assert.equal(card.kind,'SUPPORT');assert.equal(card.effectProgram.trigger,'DEPLOY');assert.equal(card.effectProgram.resetRule,every?'EVERY_TRIGGER':'ONCE_PER_BATTLE');assert.deepEqual(card.rulesText,rules[id]);
  const mk=o=>{const x=blank(seed);x.player.sp=8;x.player.hand=[id];x.player.deck=[other,filler,other];for(const j of o.own)x.player.lanes[j].unit=unit('ally'+j);
   for(const j of o.enemy)x.cpu.lanes[j].unit=unit('foe'+j);return x;};
  const cases=[];
  const run=(x,o,flags,{absorbed=false}={})=>{
   const before=structuredClone(x),a=engine.playPlacementCard(x,'player',0,o.lane);assert(a.ok);assert.deepEqual(x,before);const y=a.battle,has=s=>flags.includes(s);
   const own=x.player.lanes.map(l=>l.unit&&structuredClone(l.unit)),enemy=x.cpu.lanes.map(l=>l.unit&&structuredClone(l.unit)),u=own[o.lane],first=own.find(Boolean);
   if(has('a'))(u.timedAttackBonuses??=[]).push({amount:2,expiresAtTurn:x.turnNumber+1});
   if(has('h')){u.health+=2;(u.timedHealthBonuses??=[]).push({amount:2,expiresAtTurn:x.turnNumber+1});}
   if(has('q'))u.shield++;
   if(has('k'))first.shield++;
   if(has('r')){const target=short==='SWEET_CACAO'?u:first;target.health++;}
   if(has('e')||absorbed){const target=enemy.find(Boolean);target.health-=Math.max(0,1-target.shield);target.shield=Math.max(0,target.shield-1);}
   assert.deepEqual(y.player.lanes.map(l=>norm(l.unit)),own.map(norm),id+' own '+o.name+' '+flags);
   assert.deepEqual(y.cpu.lanes.map(l=>norm(l.unit)),enemy.map(norm),id+' enemy '+o.name);
   assert.equal(y.player.lanes[o.lane].support.cardId,id);assert.equal(y.player.lanes[o.lane].support.durability,card.durability);
   assert.equal(y.player.sp,x.player.sp-card.spCost);
   const n=has('d')?1:0;assert.deepEqual(y.player.hand,[...x.player.hand.slice(1),...x.player.deck.slice(0,n)]);assert.deepEqual(y.player.deck,x.player.deck.slice(n));
   const key=card.effectProgram.memoryKey+':player:'+y.player.lanes[o.lane].support.uid+':used';assert.equal(y.effectMemory[key]??0,every||flags==='-'?0:1);
   const logs=b=>b.log.filter(l=>l===card.name+'：固有効果').length;assert.equal(logs(y)-logs(x),flags==='-'?0:1);
   cases.push({name:o.name,flags,own:y.player.lanes.map(l=>norm(l.unit)),enemy:y.cpu.lanes.map(l=>norm(l.unit)),hand:y.player.hand,sp:y.player.sp,uid:y.player.lanes[o.lane].support.uid,used:y.effectMemory[key]??0});return y;
  };
  for(const [i,o] of layouts.entries())run(mk(o),o,flagsList[i]);
  const no={name:'no allied or enemy units',lane:1,own:[],enemy:[]};run(mk(no),no,'-');
  const o=layouts[0],first=run(mk(o),o,flagsList[0]);
  // Distinct copy installed in another lane; it has an independent physical UID.
  const copy=structuredClone(first);copy.player.sp=8;copy.player.hand=[id];const alt={...o,lane:0,name:'second physical copy same turn'};
  const secondFlags={JACHI_BOGYAKU:'a',GOKURAKU_HASU:'q',BOKKO_CHAN:'h',HOSHI_PRESENT:'d',SWEET_CACAO:'k',IRON_CYPRESS:'k',FRAGRANT_JASMINE:'e'};const next=run(copy,alt,secondFlags[short]);assert.notEqual(next.player.lanes[0].support.uid,first.player.lanes[1].support.uid);
  if(card.effect==='ATTACK_AURA'){assert.equal(engine.getUnitAttack(first.player.lanes[1],1),card.amount+2);const z=structuredClone(first);z.cpu.lanes.forEach(l=>{l.unit=null;l.support=null;});z.cpu.hand=[];z.cpu.deck=[];const later=engine.runCpuTurn(engine.endPlayerTurn(z));assert.equal(engine.getUnitAttack(later.player.lanes[1],1),card.amount);}
  if(card.effect==='HEALTH_AURA'){assert.equal(engine.getUnitMaxHealth(first.player.lanes[1],1),cards.get(filler).health+20+card.amount+2);const z=structuredClone(first);z.cpu.lanes.forEach(l=>{l.unit=null;l.support=null;});z.cpu.hand=[];z.cpu.deck=[];const later=engine.runCpuTurn(engine.endPlayerTurn(z));assert.equal(engine.getUnitMaxHealth(later.player.lanes[1],1),cards.get(filler).health+20+card.amount);}
  if(card.effect==='DAMAGE_WARD'){const z=structuredClone(first);z.turn='CPU';z.cpu.lanes[1].unit=unit('atk',3);const k=engine.attackPlacementLane(z,'cpu',1);assert(k.ok);const y=k.battle;assert.equal(y.player.lanes[1].support.durability,card.durability-1);assert.equal(y.player.lanes[1].unit.health,first.player.lanes[1].unit.health-1);y.cpu.lanes[1].unit.ready=true;const second=engine.attackPlacementLane(y,'cpu',1);assert(second.ok);assert.equal(second.battle.player.lanes[1].support.durability,card.durability-1);assert.equal(second.battle.player.lanes[1].unit.health,y.player.lanes[1].unit.health-3);}
  if(card.effect==='DRAW_ON_DEFEAT'){const z=structuredClone(first);z.turn='CPU';z.cpu.lanes[1].unit=unit('atk',2);z.player.lanes[1].unit.health=1;const k=engine.attackPlacementLane(z,'cpu',1);assert(k.ok);assert.equal(k.battle.player.lanes[1].unit,null);assert.equal(k.battle.player.hand.length,first.player.hand.length+1);assert.equal(k.battle.player.lanes[1].support.durability,card.durability-1);}
  const busy=mk(o);busy.player.lanes[1].support={uid:'existing',cardId:dummy,durability:2};const denied=engine.playPlacementCard(busy,'player',0,1);assert(!denied.ok);assert.deepEqual(denied.battle,busy);
  const broke=mk(o);broke.player.sp=0;const noSP=engine.playPlacementCard(broke,'player',0,1);assert(!noSP.ok);assert.deepEqual(noSP.battle,broke);
  if(card.effect==='TURN_HEAL'){const z=structuredClone(first);z.cpu.lanes.forEach(l=>{l.unit=null;l.support=null;});z.cpu.hand=[];z.cpu.deck=[];const later=engine.runCpuTurn(engine.endPlayerTurn(z));assert.equal(later.player.lanes[1].unit.health,first.player.lanes[1].unit.health+1);}
  if(short==='GOKURAKU_HASU'||short==='FRAGRANT_JASMINE'){const z=mk(o);z.cpu.lanes[0].unit.shield=3;run(z,{...o,name:'shielded deploy damage'},flagsList[0].replace('e',''),{absorbed:true});}
  result.set(testId,id);observations.push({cardId:id,testId,seed,cases});
 }
 for(const [index,[short,flagsList]] of Object.entries(death).entries()){
  const id='MTCG_SUPPORT_'+short,card=cards.get(id),testId='WAVE50_SUPPORT_DEFEAT_'+short,seed=82101+index;assert.equal(card.effectProgram.trigger,'ALLY_DEFEATED');assert.equal(card.effectProgram.resetRule,'ONCE_PER_TURN');assert.deepEqual(card.rulesText,rules[id]);
  const mk=(o,uid='target-support')=>{const x=blank(seed);x.turn='CPU';x.turnNumber=1;x.player.life=o.life;x.player.sp=o.sp;x.cpu.sp=o.foe;x.player.deck=[other,filler,other,filler,other];x.player.hand=[filler];
   for(const j of o.allies)x.player.lanes[j].unit=unit('ally'+j);x.player.lanes[o.lane].unit={...unit('victim'),health:1};x.player.lanes[o.lane].support={uid,cardId:id,durability:4};
   x.cpu.lanes[o.lane].unit=unit('atk',5);for(const j of [0,1])x.cpu.lanes[j].support={uid:'foeS'+j,cardId:dummy,durability:j+1};return x;};
  const cases=[],run=(x,o,flags,{blocked=false,wardUsed=false}={})=>{
   const old=x.player.lanes[o.lane].support,key=card.effectProgram.memoryKey+':player:'+old.uid,stamp=x.turnNumber*2+1,before=structuredClone(x),a=engine.attackPlacementLane(x,'cpu',o.lane);assert(a.ok);assert.deepEqual(x,before);const y=a.battle,has=s=>flags.includes(s);
   const own=x.player.lanes.map(l=>l.unit&&structuredClone(l.unit));own[o.lane]=null;const f=own.find(Boolean);
   if(has('Q'))for(const v of own)if(v)v.shield++;
   if(has('r'))f.health++;
   if(has('A'))for(const v of own)if(v)(v.timedAttackBonuses??=[]).push({amount:1,expiresAtTurn:x.turnNumber+2});
   assert.deepEqual(y.player.lanes.map(l=>norm(l.unit)),own.map(norm),id+' '+o.name);
   const ward=short==='IRON_PUMPKIN'&&!wardUsed?1:0,ld=short==='HOT_CHILI'?1:0,remaining=old.durability-ward-ld;
   assert.equal(y.player.lanes[o.lane].support?.durability??0,remaining);
   const n=Math.min(x.player.deck.length,9-x.player.hand.length,ld+(has('D')?2:0));assert.deepEqual(y.player.hand,[...x.player.hand,...x.player.deck.slice(0,n)]);assert.deepEqual(y.player.deck,x.player.deck.slice(n));
   const hp=x.cpu.lanes.map(l=>l.support?.durability??0),j=hp.findIndex(v=>v>0);if(has('b')&&j>=0)hp[j]--;
   assert.deepEqual(y.cpu.lanes.map(l=>l.support?.durability??0),hp);assert.deepEqual(y.cpu.discard,[...x.cpu.discard,...x.cpu.lanes.flatMap((l,i)=>l.support&&!hp[i]?[dummy]:[])]);
   assert.equal(y.effectMemory[key+':mark']??0,(x.effectMemory[key+':mark']??0)+(has('m')?1:0));assert.equal(y.effectMemory[key+':turn']??0,blocked||flags!=='-'?stamp:(x.effectMemory[key+':turn']??0));
   const logs=b=>b.log.filter(l=>l===card.name+'：固有効果').length;assert.equal(logs(y)-logs(x),flags==='-'?0:1);
   cases.push({name:o.name,flags,own:y.player.lanes.map(l=>norm(l.unit)),hand:y.player.hand,durability:remaining,mark:y.effectMemory[key+':mark']??0,stamp:y.effectMemory[key+':turn']??0});return y;
  };
  for(const [i,o] of deathLayouts.entries())run(mk(o),o,flagsList[i]);
  const o=deathLayouts[0],first=run(mk(o),o,flagsList[0]);
  const repeat=structuredClone(first);repeat.cpu.lanes[1].unit.ready=true;repeat.player.lanes[1].unit={...unit('new-victim'),health:1};run(repeat,{...o,name:'actual repeat same turn'},'-',{blocked:true,wardUsed:true});
  const copy=mk(o,'different');copy.effectMemory={...first.effectMemory};run(copy,{...o,name:'separate physical copy'},flagsList[0]);
  const next=mk(o);next.turnNumber=2;next.effectMemory={...first.effectMemory};run(next,{...o,name:'next enemy turn'},flagsList[0]);
  if(short==='IRON_PUMPKIN'){
   const z=mk({...o,life:11});z.turnNumber=2;z.effectMemory={...first.effectMemory};run(z,{...o,life:11,name:'marked after Life recovered'},'Q');
   const fresh=mk({...o,life:11},'fresh');fresh.effectMemory={...first.effectMemory};run(fresh,{...o,life:11,name:'new support cannot inherit mark'},'-');
   const exhausted=mk(o);exhausted.player.lanes[1].support.durability=1;const k=engine.attackPlacementLane(exhausted,'cpu',1);assert(k.ok);assert.equal(k.battle.player.lanes[1].support,null);assert(!k.battle.log.includes(card.name+'：固有効果'));
  }
  if(short==='HOT_CHILI'){const z=mk(o);z.player.hand=Array(8).fill(filler);run(z,{...o,name:'one remaining hand slot'},'Dr');
   const full=mk(o);full.player.hand=Array(9).fill(filler);full.player.lanes[0].unit.health=engine.getUnitMaxHealth(full.player.lanes[0],0);const k=engine.attackPlacementLane(full,'cpu',1);assert(k.ok);assert.equal(k.battle.player.hand.length,9);assert.equal(k.battle.player.lanes[1].support.durability,3);assert(!k.battle.log.includes(card.name+'：固有効果'));}
  const selfTurn=mk(o);selfTurn.turn='PLAYER';selfTurn.cpu.lanes[1].unit.health=15;const counter=engine.attackPlacementLane(selfTurn,'player',1);assert(counter.ok);assert.equal(counter.battle.player.lanes[1].unit,null);assert.equal(counter.battle.effectMemory[card.effectProgram.memoryKey+':player:target-support:turn'],2);
  if(short==='GOLDEN_WHEAT')assert.equal(counter.battle.player.lanes[0].unit.timedAttackBonuses[0].expiresAtTurn,2);
  if(short==='IRON_PUMPKIN')assert.equal(counter.battle.player.lanes[1].support.durability,4);
  if(short==='GOLDEN_WHEAT'){const z=structuredClone(first);z.cpu.lanes.forEach(l=>{l.unit=null;l.support=null;});z.player.hand=[];z.player.deck=[];z.cpu.hand=[];z.cpu.deck=[];const next=engine.runCpuTurn(z);assert.equal(next.player.lanes[0].unit.timedAttackBonuses[0].expiresAtTurn,3);const later=engine.runCpuTurn(engine.endPlayerTurn(next));assert.deepEqual(later.player.lanes[0].unit.timedAttackBonuses,[]);}
  const wrong=mk(o);wrong.player.lanes[0].unit.health=1;wrong.cpu.lanes[0].unit=unit('other-atk',5);const a=engine.attackPlacementLane(wrong,'cpu',0);assert(a.ok);assert(!a.battle.log.includes(card.name+'：固有効果'));
  const survived=mk(o);survived.player.lanes[1].unit.health=20;const b=engine.attackPlacementLane(survived,'cpu',1);assert(b.ok);assert(!b.battle.log.includes(card.name+'：固有効果'));
  result.set(testId,id);observations.push({cardId:id,testId,seed,cases});
 }
 return {result,observations};
}
