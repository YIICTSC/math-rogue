import assert from 'node:assert/strict';
// m adjacent move, b leftmost support damage, B all support damage, d draw,
// h self HP +1, a self attack +1, i enemy Life reduction1, l drain Life1,
// p SP1, q self shield1, Q all allied shield1.
const matrix={
 'HIGH_SCHOOL_HERO_ASSASSIN':['bm','-','m','b','b'],
 'ELEMENTARY_ENEMY_007':['md','-','m','d','d'],
 'ELEMENTARY_ENEMY_053':['m','-','m','-','h'],
 'ELEMENTARY_ENEMY_062':['im','-','im','-','i'],
 'ELEMENTARY_ENEMY_096':['da','-','a','d','da'],
 'ELEMENTARY_ENEMY_106':['pq','pq','pq','q','q'],
 'ELEMENTARY_ENEMY_115':['m','-','m','q','q'],
 'HIGH_SCHOOL_ENEMY_016':['bm','-','bm','-','b'],
 'HIGH_SCHOOL_ENEMY_041':['lm','-','lm','-','l'],
 'HIGH_SCHOOL_ENEMY_057':['iQ','-','Q','i','iQ'],
 'HIGH_SCHOOL_ENEMY_092':['mp','-','m','p','p'],
 'HIGH_SCHOOL_ENEMY_098':['m','-','m','a','a'],
 'HIGH_SCHOOL_HERO_ASSASSIN_VACATION':['Bm','-','m','B','B'],
};
const legacy=['RUSH','DIRECT_HEAL','CENTER_POWER','THORNS','PIERCE','PIERCE','SUPPORT_BOND','SUPPORT_BOND','RUSH','PIERCE','REGEN','DIRECT_HEAL','THORNS'];
const layouts=[
 {name:'center odd, left ally, low Life9, lead',lane:1,t:1,life:9,sp:4,foe:3,allies:[0]},
 {name:'right even, other ally, Life11, tie',lane:2,t:2,life:11,sp:3,foe:3,allies:[1]},
 {name:'center even, sole unit, Life10, tie',lane:1,t:2,life:10,sp:3,foe:3,allies:[]},
 {name:'left odd full, Life11, lead',lane:0,t:1,life:11,sp:4,foe:3,allies:[1,2]},
 {name:'center odd full, Life9, lead',lane:1,t:1,life:9,sp:4,foe:3,allies:[0,2]},
];
const filler='MTCG_ELEMENTARY_ENEMY_010',other='MTCG_ELEMENTARY_HERO_WARRIOR';
const norm=u=>u&&({uid:u.uid,cardId:u.cardId,health:u.health,shield:u.shield,ready:u.ready,stunned:u.stunned,attack:u.timedAttackBonuses??[],hp:u.timedHealthBonuses??[]});
export function verifyReviewWave49(engine,cards,starters,rules){
 const result=new Map(),observations=[],support=[...cards.values()].find(c=>c.kind==='SUPPORT'&&c.effect==='HEALTH_AURA').id;
 const unit=(uid,atk=0)=>({uid,cardId:filler,health:15,healthBonus:20,attackBonus:atk-cards.get(filler).attack,shield:0,ready:true,stunned:false});
 for(const [index,[short,flagsList]] of Object.entries(matrix).entries()){
  const id='MTCG_'+short,card=cards.get(id),testId='WAVE49_DIRECT_ATTACK_'+short,seed=81001+index;
  assert.equal(card.effectProgram.trigger,'DIRECT_ATTACK');assert.equal(card.effectProgram.resetRule,'ONCE_PER_TURN');assert.equal(card.effect,legacy[index]);assert.deepEqual(card.rulesText,rules[id]);
  const blank=()=>{const x=engine.createPlacementBattle(starters[short.startsWith('ELEMENTARY')?'ELEMENTARY':'HIGH_SCHOOL'],0,seed);x.turn='PLAYER';for(const s of [x.player,x.cpu])Object.assign(s,{lanes:Array.from({length:3},()=>({unit:null,support:null})),hand:[],deck:[],discard:[],sp:0,maxSp:8,life:20});return x;};
  const mk=(o,uid='target')=>{const x=blank();x.turnNumber=o.t;x.player.life=o.life;x.player.sp=o.sp;x.cpu.sp=o.foe;x.player.hand=[filler];x.player.deck=[other,filler,other,filler];for(const j of o.allies)x.player.lanes[j].unit=unit('ally'+j);
   x.player.lanes[o.lane].unit={uid,cardId:id,health:card.health,healthBonus:0,attackBonus:2-card.attack,shield:0,ready:true,stunned:false};
   x.cpu.lanes[o.lane===0?2:0].unit=unit('remote');for(const j of [0,1])x.cpu.lanes[j].support={uid:'support'+j,cardId:support,durability:j+1};return x;};
  const cases=[];
  const run=(x,o,flags,{blocked=false}={})=>{
   const old=x.player.lanes[o.lane].unit,stamp=o.t*2,key=card.effectProgram.memoryKey+':player:'+old.uid+':turn',before=structuredClone(x),r=engine.attackPlacementLane(x,'player',o.lane);
   assert(r.ok);assert.deepEqual(x,before);const y=r.battle,has=s=>flags.includes(s);
   const own=x.player.lanes.map(l=>l.unit&&structuredClone(l.unit)),u=own[o.lane];u.ready=false;
   if(has('h')){u.health++;(u.timedHealthBonuses??=[]).push({amount:1,expiresAtTurn:o.t+1});}
   if(has('a'))(u.timedAttackBonuses??=[]).push({amount:1,expiresAtTurn:o.t+1});
   if(has('q'))u.shield++;
   if(has('Q'))for(const v of own)if(v)v.shield++;
   if(has('m')){const dst=o.lane===1?(own[0]?2:0):1;assert(!own[dst]);own[dst]=u;own[o.lane]=null;u.ready=true;}
   assert.deepEqual(y.player.lanes.map(l=>norm(l.unit)),own.map(norm),id+' own '+o.name+' '+flags);
   assert.deepEqual(y.cpu.lanes.map(l=>norm(l.unit)),x.cpu.lanes.map(l=>norm(l.unit)),id+' enemy units unchanged '+o.name);
   const hp=x.cpu.lanes.map(l=>l.support?.durability??0),f=hp.findIndex(v=>v>0);
   if(has('b')&&f>=0)hp[f]=Math.max(0,hp[f]-(short==='HIGH_SCHOOL_ENEMY_016'?2:1));
   if(has('B'))for(let j=0;j<3;j++)hp[j]=Math.max(0,hp[j]-1);
   assert.deepEqual(y.cpu.lanes.map(l=>l.support?.durability??0),hp,id+' support '+o.name);
   assert.deepEqual(y.cpu.discard,[...x.cpu.discard,...x.cpu.lanes.flatMap((l,j)=>l.support&&!hp[j]?[support]:[])]);
   const expectedLife=Math.max(0,x.cpu.life-engine.getUnitAttack(x.player.lanes[o.lane],o.lane)-(has('i')||has('l')?1:0));
   assert.deepEqual([y.player.life,y.cpu.life,y.player.sp],[Math.min(20,x.player.life+(card.effect==='DIRECT_HEAL'?1:0)+(has('l')?1:0)),expectedLife,Math.min(8,x.player.sp+(has('p')?1:0))],id+' resources '+o.name);
   const n=has('d')?1:0;assert.deepEqual(y.player.hand,[...x.player.hand,...x.player.deck.slice(0,n)]);assert.deepEqual(y.player.deck,x.player.deck.slice(n));
   assert.equal(y.effectMemory[key]??0,blocked||flags!=='-'?stamp:(x.effectMemory[key]??0),id+' stamp '+o.name);
   const logs=b=>b.log.filter(l=>l===card.name+'：固有効果').length;assert.equal(logs(y)-logs(x),flags==='-'?0:1,id+' log '+o.name);
   assert.equal(y.effectDepth,0);assert(!Object.keys(y.effectMemory).some(k=>k.endsWith(':resolving')));
   cases.push({name:o.name,flags,own:y.player.lanes.map(l=>norm(l.unit)),supports:hp,life:y.player.life,enemyLife:y.cpu.life,sp:y.player.sp,hand:y.player.hand,stamp:y.effectMemory[key]??0});return y;
  };
  for(const [j,o] of layouts.entries())run(mk(o),o,flagsList[j]);
  const o=layouts[0],first=run(mk(o),o,flagsList[0]);
  const repeat=mk(o);repeat.effectMemory={...first.effectMemory};run(repeat,{...o,name:'same instance same turn'},'-',{blocked:true});
  const copy=mk(o,'copy');copy.effectMemory={...first.effectMemory};run(copy,{...o,name:'independent copy'},flagsList[0]);
  const next={...o,t:3,name:'next odd turn'},fresh=mk(next);fresh.effectMemory={...first.effectMemory};run(fresh,next,flagsList[0]);
  const b=structuredClone(first),lane=flagsList[0].includes('m')?2:1;b.player.lanes[lane].unit.ready=true;run(b,{...o,lane,name:'actual second direct strike'},'-',{blocked:true});
  // Unit combat, including defeating a unit, is not a DIRECT_ATTACK.
  const hit=mk(o);hit.cpu.lanes[1].unit={...unit('defender'),health:1};const h=engine.attackPlacementLane(hit,'player',1);assert(h.ok);assert.equal(h.battle.cpu.lanes[1].unit,null);assert(!h.battle.log.includes(card.name+'：固有効果'));
  if(card.effect==='PIERCE')assert.equal(h.battle.cpu.life,19);else assert.equal(h.battle.cpu.life,20);
  if(card.effect==='DIRECT_HEAL')assert.equal(h.battle.player.life,9);
  if(short==='ELEMENTARY_ENEMY_106'){const z=mk({...o,sp:8,foe:8});run(z,{...o,sp:8,foe:8,name:'tie at SP cap'},'-');}
  if(short==='ELEMENTARY_ENEMY_096'||short==='ELEMENTARY_ENEMY_007'){const z=mk(o);z.player.hand=Array(9).fill(filler);run(z,{...o,name:'hand cap'},short==='ELEMENTARY_ENEMY_096'?'a':'m');}
  if(['HIGH_SCHOOL_HERO_ASSASSIN','HIGH_SCHOOL_ENEMY_016','HIGH_SCHOOL_HERO_ASSASSIN_VACATION'].includes(short)){
   const z=mk(o);z.cpu.lanes[0].support.durability=3;run(z,{...o,name:'durability3'},flagsList[0]);const k=mk(o);k.cpu.lanes.forEach(l=>l.support=null);run(k,{...o,name:'no support to destroy'},'m');
  }
  if(['ELEMENTARY_ENEMY_053','ELEMENTARY_ENEMY_115','HIGH_SCHOOL_ENEMY_098'].includes(short)){
   assert.equal(first.player.lanes[2].unit.uid,'target');assert.equal(first.player.lanes[2].unit.shield,0);assert.deepEqual(first.player.lanes[2].unit.timedAttackBonuses??[],[]);assert.deepEqual(first.player.lanes[2].unit.timedHealthBonuses??[],[]);
   const z=run(mk(layouts[4]),layouts[4],flagsList[4]);assert.equal(z.player.lanes[1].unit.uid,'target');
  }
  if(short==='HIGH_SCHOOL_ENEMY_041'){const z=mk(o);z.cpu.life=2;const k=engine.attackPlacementLane(z,'player',1);assert(k.ok);assert.equal(k.battle.winner,'player');assert.equal(k.battle.player.life,9);assert.equal(k.battle.player.lanes[2].unit.uid,'target');const z2=mk(o);z2.cpu.life=3;const k2=engine.attackPlacementLane(z2,'player',1);assert(k2.ok);assert.equal(k2.battle.winner,'player');assert.equal(k2.battle.player.life,10);}
  if(['ELEMENTARY_ENEMY_062','HIGH_SCHOOL_ENEMY_057'].includes(short)){const z=mk(o);z.cpu.life=3;const k=engine.attackPlacementLane(z,'player',1);assert(k.ok);assert.equal(k.battle.winner,'player');}
  if(['ELEMENTARY_ENEMY_053','ELEMENTARY_ENEMY_096','HIGH_SCHOOL_ENEMY_098'].includes(short)){const z=run(mk(layouts[4]),layouts[4],flagsList[4]);z.cpu.lanes.forEach(l=>{l.unit=null;l.support=null;});z.player.hand=[];z.player.deck=[];z.cpu.hand=[];z.cpu.deck=[];const a=engine.runCpuTurn(engine.endPlayerTurn(z));assert.deepEqual(a.player.lanes[1].unit[short==='ELEMENTARY_ENEMY_053'?'timedHealthBonuses':'timedAttackBonuses'],[]);}
  if(card.effect==='RUSH'){const z=blank();z.player.sp=8;z.player.hand=[id];const played=engine.playPlacementCard(z,'player',0,1);assert(played.ok);assert(played.battle.player.lanes[1].unit.ready);}
  if(card.effect==='SUPPORT_BOND'){const z=mk(o);z.player.lanes[1].support={uid:'ownS',cardId:support,durability:2};assert.equal(engine.getUnitAttack(z.player.lanes[1],1),3);}
  if(card.effect==='CENTER_POWER'){const z=mk(o);assert.equal(engine.getUnitAttack(z.player.lanes[1],1),3);assert.equal(engine.getUnitMaxHealth(z.player.lanes[1],1),card.health+1);}
  if(card.effect==='REGEN'){const z=mk(o);z.player.lanes[1].unit.health=1;assert.equal(engine.endPlayerTurn(z).player.lanes[1].unit.health,2);}
  if(card.effect==='THORNS'){const z=mk(o);z.cpu.lanes[1].unit=unit('foe',1);const k=engine.attackPlacementLane(z,'player',1);assert(k.ok);assert.equal(k.battle.cpu.lanes[1].unit.health,11);assert(!k.battle.log.includes(card.name+'：固有効果'));}
  result.set(testId,id);observations.push({cardId:id,testId,seed,cases});
 }
 return {result,observations};
}
