import assert from 'node:assert/strict';

// Expected signatures predeclare the consequences, independent of the live DSL.
// m mark, p SP, h timed allied Health, s leftmost stun, S all stun, q self shield,
// a all allies shield, l leftmost ally shield, d Life drain, b all enemy supports.
const checks={
 HERO_REI_AFTER: ['EVERY_TRIGGER','mp','-','-','mp','-','p'],
 HERO_REN_AFTER: ['ONCE_PER_TURN','sp','s','-','p','-','sp'],
 HERO_LEON_AFTER:['EVERY_TRIGGER','mh','mh','-','-','-','mh'],
 ENEMY_004:     ['ONCE_PER_TURN','hq','-','hq','-','-','hq'],
 ENEMY_014:     ['ONCE_PER_TURN','al','a','-','l','-','al'],
 ENEMY_024:     ['EVERY_TRIGGER','ms','-','-','m','-','s'],
 ENEMY_034:     ['ONCE_PER_TURN','dp','p','dp','p','-','dp'],
 ENEMY_044:     ['EVERY_TRIGGER','mb','mb','-','-','-','mb'],
 ENEMY_054:     ['EVERY_TRIGGER','mq','-','-','mq','-','q'],
 ENEMY_064:     ['EVERY_TRIGGER','mS','-','m','-','-','S'],
};
const setup=[
 {name:'center-odd-sp-lead-at-half-open',l:1,t:1,life:10,sp:6,enemySp:4,allies:[0],enemies:[0,1,2],hp:10,shield:0,frontAfter:5,pierce:0},
 {name:'edge-even-sp-tie-over-half-shield-threshold',l:2,t:2,life:11,sp:6,enemySp:6,allies:[0,1],enemies:[0,2],hp:3,shield:2,frontAfter:0,pierce:0},
 {name:'center-even-sp-tie-last-enemy-defeated-capped-pierce',l:1,t:2,life:10,sp:6,enemySp:6,allies:[2],enemies:[1],hp:2,shield:0,frontAfter:0,pierce:2},
 {name:'edge-odd-sp-lead-last-enemy-defeated-one-pierce',l:0,t:1,life:11,sp:6,enemySp:4,allies:[1,2],enemies:[0],hp:4,shield:0,frontAfter:0,pierce:1},
 {name:'empty-facing-lane-direct-hit-is-not-combat',l:0,t:2,life:11,sp:6,enemySp:4,allies:[2],enemies:[2],hp:12,shield:0,frontAfter:0,pierce:5,direct:true},
 {name:'edge-even-existing-mark-living-target',l:2,t:2,life:10,sp:6,enemySp:4,allies:[1],enemies:[0,2],hp:12,shield:0,frontAfter:7,pierce:0,marked:true},
];
const filler='MTCG_ELEMENTARY_ENEMY_010', support='MTCG_SUPPORT_MELOS_TRUST';
const unit=(uid,cardId=filler,health=20,shield=0)=>({uid,cardId,health,healthBonus:32,attackBonus:0,shield,ready:true,stunned:false});
const markerCards=new Set(['HERO_REI_AFTER','HERO_LEON_AFTER','ENEMY_024','ENEMY_044','ENEMY_054','ENEMY_064']);

export function verifyReviewWave22(engine,cards,starters,rules){
 const result=new Map(),observations=[];
 for(const [i,[short,[reset,...expects]]] of Object.entries(checks).entries()){
  const id='MTCG_MAGIC_'+short, card=cards.get(id),seed=54001+i,testId='WAVE22_MAGIC_PIERCE_'+short,k=card.effectProgram.memoryKey+':player:actor';
  assert.equal(card.edition,'MAGIC');assert.equal(card.effect,'PIERCE');assert.equal(card.amount,2);
  assert.equal(card.effectProgram.trigger,'ATTACK');assert.equal(card.effectProgram.resetRule,reset);
  assert.deepEqual(card.rulesText,rules[id]);
  const mk=(o=setup[0])=>{
   const s=engine.createPlacementBattle(starters.MAGIC,0,seed);
   for(const side of [s.player,s.cpu]) Object.assign(side,{lanes:Array.from({length:3},()=>({unit:null,support:null})),hand:[],deck:[],discard:[],maxSp:7,sp:7,life:20});
   s.turn='PLAYER';s.turnNumber=o.t;s.player.life=o.life;s.player.sp=o.sp;s.cpu.sp=o.enemySp;
   s.player.lanes[o.l].unit={...unit('actor',id),attackBonus:5-card.attack};
   for(const j of o.allies)s.player.lanes[j].unit=unit('own'+j);
   for(const j of o.enemies)s.cpu.lanes[j].unit=unit('foe'+j,filler,j===o.l?o.hp:12,j===o.l?o.shield:0);
   for(const j of [0,2])s.cpu.lanes[j].support={uid:'sup'+j,cardId:support,durability:4};
   if(o.marked&&markerCards.has(short))s.effectMemory[k+':mark']=1;
   return s;
  };
  const log=x=>x.log.filter(v=>v===card.name+'：固有効果').length;
  const memory=x=>Object.fromEntries(Object.entries(x.effectMemory).filter(([key])=>key.startsWith(card.effectProgram.memoryKey+':')));
  const observe=x=>({life:[x.player.life,x.cpu.life],sp:[x.player.sp,x.cpu.sp],lastAction:x.lastAction,
   own:x.player.lanes.map(({unit:u})=>u&&{hp:u.health,shield:u.shield,timed:u.timedHealthBonuses??[]}),
   foes:x.cpu.lanes.map(({unit:u})=>u&&{hp:u.health,shield:u.shield,stun:u.stunned,ready:u.ready}),
   support:x.cpu.lanes.map(l=>l.support?.durability??null),memory:memory(x),log:x.log.slice(0,8)});
  const run=(s,l)=>{
   const original=structuredClone(s),r=engine.attackPlacementLane(s,'player',l);
   assert(r.ok,r.message);assert.deepEqual(s,original,'public attack does not mutate source');return r.battle;
  };
  const audit=[];
  for(const [j,o] of setup.entries()){
   const s=mk(o),x=run(s,o.l),a=observe(x),has=flag=>expects[j].includes(flag),ctx=id+' / '+o.name;
   assert.equal(a.lastAction.direct,!!o.direct,ctx);assert.equal(a.lastAction.amount,5,ctx);
   assert.deepEqual(a.life,[o.life+Number(has('d')),20-o.pierce-Number(has('d'))],ctx+' separate pierce and drain');
   assert.deepEqual(a.sp,[o.sp+Number(has('p')),o.enemySp],ctx);
   const firstOwn=Math.min(o.l,...o.allies);
   assert.deepEqual(a.own,s.player.lanes.map(({unit:u},lane)=>u?{
    hp:u.health-Number(lane===o.l&&!o.direct)*4+Number(has('h')),
    shield:Number(has('a'))+Number(has('l')&&lane===firstOwn)+Number(has('q')&&lane===o.l),
    timed:has('h')?[{amount:1,expiresAtTurn:o.t+1}]:[],
   }:null),ctx+' current/max Health and Shields');
   const survivors=o.enemies.filter(l=>l!==o.l||o.frontAfter);
   assert.deepEqual(a.foes,s.cpu.lanes.map(({unit:u},l)=>{
    if(!u||!survivors.includes(l))return null;
    const stun=has('S')||has('s')&&l===survivors[0];
    return {hp:l===o.l?o.frontAfter:12,shield:0,stun,ready:!stun};
   }),ctx+' surviving targets only');
   assert.deepEqual(a.support,[4-Number(has('b')),null,4-Number(has('b'))],ctx);
   assert.equal(a.memory[k+':mark']??0,Number(has('m'))+Number(!!o.marked&&markerCards.has(short)),ctx);
   assert.equal(log(x),Number(expects[j]!=='-'),ctx);
   audit.push({case:o.name,...a});
  }
  const first=run(mk(),1),same=mk();same.effectMemory={...first.effectMemory};
  assert.equal(log(run(same,1)),reset==='EVERY_TRIGGER'?1:0,id+' same-copy repetition within a turn');
  same.player.lanes[1].unit.uid='another-copy';
  assert.equal(log(run(same,1)),1,id+' new copy cannot inherit lock');
  const later=mk({...setup[0],t:3});later.effectMemory={...first.effectMemory};
  assert.equal(log(run(later,1)),1,id+' next turn can act');
  const capped=mk({...setup[0],sp:8});assert.equal(run(capped,1).player.sp,8,id+' SP cap');
  const noReady=mk();noReady.player.lanes[1].unit.ready=false;
  assert.equal(engine.attackPlacementLane(noReady,'player',1).battle,noReady);
  if(['HERO_REN_AFTER','ENEMY_024','ENEMY_064'].includes(short)){
   const next=engine.endPlayerTurn(first),j=first.cpu.lanes.findIndex(l=>l.unit?.stunned);
   assert(j>=0);assert.equal(next.cpu.lanes[j].unit.ready,false);assert.equal(next.cpu.lanes[j].unit.stunned,false);
   assert.equal(engine.attackPlacementLane(next,'cpu',j).ok,false);
   audit.push({case:'stunned-enemy-misses-next-ready',...observe(next)});
  }
  if(['HERO_LEON_AFTER','ENEMY_004'].includes(short)){
   const cpu=engine.endPlayerTurn(first);cpu.cpu.lanes.forEach(l=>{if(l.unit)l.unit.ready=false;});cpu.cpu.hand=[];
   const next=engine.runCpuTurn(cpu);
   assert(next.player.lanes.filter(l=>l.unit).every(l=>l.unit.timedHealthBonuses.length===0));
   audit.push({case:'allied-temporary-health-expires-at-owner-start',...observe(next)});
  }
  if(['HERO_LEON_AFTER','ENEMY_044'].includes(short)){
   const s=mk(setup[2]);s.effectMemory[k+':mark']=1;const x=run(s,1);
   assert.equal(log(x),1,id+' previously-marked copy still resolves after defeating the last enemy');
   assert.equal(x.effectMemory[k+':mark'],1);
   audit.push({case:'existing-mark-survives-last-enemy-defeat',...observe(x)});
  }
  if(['HERO_REI_AFTER','ENEMY_034'].includes(short)){
   const s=mk({...setup[3],allies:[]});s.player.lanes[0].unit.health=1;const x=run(s,0);
   assert.equal(x.player.lanes[0].unit,null);assert.equal(x.cpu.lanes[0].unit,null);
   assert.equal(x.player.sp,short==='HERO_REI_AFTER'?7:6);
   assert.deepEqual([x.player.life,x.cpu.life],short==='HERO_REI_AFTER'?[11,19]:[12,18]);
   audit.push({case:'combat-counter-causes-mutual-defeat',...observe(x)});
  }
  if(short==='HERO_REI_AFTER'){
   const s=mk({...setup[0],hp:4});
   s.cpu.lanes[1].support={uid:'ward',cardId:'MTCG_SUPPORT_HYOJU_RIFLE',durability:4};
   const x=run(s,1);
   assert.equal(x.cpu.lanes[1].unit.health,1,'the damage ward reduces the health loss, not the pierce comparison');
   assert.equal(x.cpu.life,19,'Pierce compares Attack to precombat Health+Shield even if the ward prevents defeat');
   audit.push({case:'damage-ward-saves-defender-but-pierce-remains',...observe(x)});
  }
  observations.push({testId,cardId:id,seed,cases:audit}); result.set(testId,id);
 }
 return {result,observations};
}
