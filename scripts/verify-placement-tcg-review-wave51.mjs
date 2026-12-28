import assert from 'node:assert/strict';
// Outcomes after legacy effect: M extra adjacent move, m mark, q original-lane shield1,
// Q allied team shield2, A team attack+1 current own turn, e remaining enemies damage1.
// X is rejection by legacy move because no adjacent empty lane.
const matrix={
 KOKUGO_SYODO:['M','q','M','q','q'],
 SANSU_PROTRACTOR:['m','X','-','X','X'],
 SANSU_ZERO:['QM','Q','Q','Q','Q'],
 RIKA_LITMUS:['M','-','-','-','-'],
 RIKA_FOSSIL:['m','X','m','X','X'],
 RIKA_WEATHER:['mM','-','mM','-','m'],
 SYAKAI_GLOBAL:['MA','-','-','A','A'],
 PE_BALL:['AM','A','A','A','A'],
 PE_SWIM:['m','X','-','X','X'],
 PE_GYM_MAT:['Me','e','M','e','e'],
 EVENT_HOME:['M','q','M','-','-'],
};
const legacy=['EVENT_BOUNCE','EVENT_MOVE','EVENT_SHIELD','EVENT_BOUNCE','EVENT_MOVE','EVENT_BOUNCE','EVENT_BOUNCE','EVENT_BUFF','EVENT_MOVE','EVENT_BOUNCE','EVENT_BOUNCE'];
const layouts=[
 {name:'center odd, left allied, right free, low Life9, lead, foe elsewhere',lane:1,t:1,life:9,lead:true,allies:[0],foes:[0,1]},
 {name:'right even, adjacent blocked, remote hole, Life11, tie',lane:2,t:2,life:11,lead:false,allies:[1],foes:[0,2]},
 {name:'center even, adjacent both free, Life10, tie, sole foe',lane:1,t:2,life:10,lead:false,allies:[],foes:[1]},
 {name:'left odd, full, Life11, lead',lane:0,t:1,life:11,lead:true,allies:[1,2],foes:[0,2]},
 {name:'center odd, full, Life9, lead',lane:1,t:1,life:9,lead:true,allies:[0,2],foes:[0,1,2]},
];
const filler='MTCG_ELEMENTARY_ENEMY_010',cheap='MTCG_ELEMENTARY_ENEMY_054';
const norm=u=>u&&({uid:u.uid,cardId:u.cardId,health:u.health,shield:u.shield,ready:u.ready,stunned:u.stunned,attackBonus:u.attackBonus,healthBonus:u.healthBonus,attack:u.timedAttackBonuses??[],hp:u.timedHealthBonuses??[]});
export function verifyReviewWave51(engine,cards,starters,rules){
 const result=new Map(),pending=new Map(),observations=[];
 const unit=(uid,cardId=filler)=>({uid,cardId,health:10,healthBonus:20,attackBonus:0,shield:0,ready:false,stunned:false});
 for(const [index,[short,flagsList]] of Object.entries(matrix).entries()){
  const id='MTCG_EVENT_'+short,card=cards.get(id),testId='WAVE51_EVENT_PLAY_'+short,seed=83001+index;
  assert.equal(card.kind,'EVENT');assert.equal(card.effectProgram.trigger,'EVENT_PLAY');assert.equal(card.effectProgram.resetRule,'ONCE_PER_BATTLE');assert.equal(card.effect,legacy[index]);const open=['SANSU_PROTRACTOR','RIKA_FOSSIL','PE_SWIM'].includes(short);if(open)assert(!rules[id]);else assert.deepEqual(card.rulesText,rules[id]);
  const blank=()=>{const x=engine.createPlacementBattle(starters[card.edition],0,seed);x.turn='PLAYER';for(const s of [x.player,x.cpu])Object.assign(s,{lanes:Array.from({length:3},()=>({unit:null,support:null})),hand:[],deck:[],discard:[],sp:0,maxSp:8,life:20});return x;};
  const mk=o=>{const x=blank();x.turnNumber=o.t;x.player.life=o.life;x.player.sp=8;x.cpu.sp=8-card.spCost-(o.lead?1:0);x.player.hand=[id];x.player.deck=[filler,cheap];for(const j of o.allies)x.player.lanes[j].unit=unit('ally'+j);x.player.lanes[o.lane].unit=unit('source');
   for(const j of o.foes)x.cpu.lanes[j].unit=unit('foe'+j,cheap);return x;};
  const mem=card.effectProgram.memoryKey+':player:event:'+id,cases=[];
  const run=(x,o,flags,{blocked=false,absorbed=false}={})=>{
   const before=structuredClone(x),r=engine.playPlacementCard(x,'player',0,o.lane);assert.deepEqual(x,before);
   if(flags==='X'){assert(!r.ok,id+' rejected '+o.name);assert.deepEqual(r.battle,before);cases.push({name:o.name,rejected:true});return r.battle;}
   assert(r.ok,id+' accepted '+o.name);const y=r.battle,has=s=>flags.includes(s);
   const own=x.player.lanes.map(l=>l.unit&&structuredClone(l.unit)),enemy=x.cpu.lanes.map(l=>l.unit&&structuredClone(l.unit)),u=own[o.lane];
   const doMove=()=>{const dst=[o.lane-1,o.lane+1].find(j=>j>=0&&j<3&&!own[j]);assert.notEqual(dst,undefined);own[dst]=own[o.lane];own[dst].ready=true;own[o.lane]=null;};
   if(card.effect==='EVENT_MOVE')doMove();
   if(card.effect==='EVENT_BOUNCE')enemy[o.lane]=null;
   if(card.effect==='EVENT_SHIELD')u.shield+=3;
   if(card.effect==='EVENT_BUFF'){u.attackBonus+=2;u.healthBonus+=2;u.health+=2;}
   if(has('A'))for(const v of own)if(v)(v.timedAttackBonuses??=[]).push({amount:1,expiresAtTurn:o.t+1});
   if(has('Q'))for(const v of own)if(v)v.shield+=2;
   if(has('M'))doMove();
   if(has('q'))own[o.lane].shield++;
   if(has('e')||absorbed)for(const v of enemy)if(v){v.health-=Math.max(0,1-v.shield);v.shield=Math.max(0,v.shield-1);}
   assert.deepEqual(y.player.lanes.map(l=>norm(l.unit)),own.map(norm),id+' own '+o.name+' '+flags);
   assert.deepEqual(y.cpu.lanes.map(l=>norm(l.unit)),enemy.map(norm),id+' enemy '+o.name);
   assert.deepEqual(y.cpu.hand,[...x.cpu.hand,...(card.effect==='EVENT_BOUNCE'?[x.cpu.lanes[o.lane].unit.cardId]:[])]);
   assert.deepEqual(y.player.hand,x.player.hand.slice(1));assert.deepEqual(y.player.discard,[...x.player.discard,id]);assert.equal(y.player.sp,x.player.sp-card.spCost);
   assert.equal(y.effectMemory[mem+':mark']??0,(x.effectMemory[mem+':mark']??0)+(has('m')?1:0));
   assert.equal(y.effectMemory[mem+':used']??0,blocked||flags!=='-'?1:0);
   const logs=b=>b.log.filter(l=>l===card.name+'：固有効果').length;assert.equal(logs(y)-logs(x),flags==='-'?0:1,id+' log '+o.name);
   assert.equal(y.effectDepth,0);assert(!Object.keys(y.effectMemory).some(k=>k.endsWith(':resolving')));
   cases.push({name:o.name,flags,own:y.player.lanes.map(l=>norm(l.unit)),enemy:y.cpu.lanes.map(l=>norm(l.unit)),enemyHand:y.cpu.hand,playerDiscard:y.player.discard,sp:y.player.sp,mark:y.effectMemory[mem+':mark']??0,used:y.effectMemory[mem+':used']??0});return y;
  };
  for(const [j,o] of layouts.entries())run(mk(o),o,flagsList[j]);
  const o=layouts[0],first=run(mk(o),o,flagsList[0]);assert.equal(first.effectMemory[mem+':used'],1);
  const duplicate=mk(o);duplicate.effectMemory={...first.effectMemory};run(duplicate,{...o,name:'second copy in same battle legacy only'},'-',{blocked:true});
  const later=mk({...o,t:3});later.effectMemory={...first.effectMemory};run(later,{...o,t:3,name:'later turn same battle legacy only'},'-',{blocked:true});
  run(mk(o),{...o,name:'new battle no shared event stamp'},flagsList[0]);
  // If the first use had no actual unique change, a later successful use still gets the effect.
  const emptyIndex=flagsList.findIndex(v=>v==='-');
  if(emptyIndex>=0){const prior=run(mk(layouts[emptyIndex]),layouts[emptyIndex],'-');const z=mk(o);z.effectMemory={...prior.effectMemory};run(z,{...o,name:'previous no-op did not spend battle use'},flagsList[0]);}
  if(card.effect==='EVENT_BOUNCE'){
   const expensive=mk(o);expensive.cpu.lanes[1].unit=unit('expensive',filler);run(expensive,{...o,name:'enemy cost4 invalid'},'X');
   const full=mk(o);full.cpu.hand=Array(9).fill(cheap);run(full,{...o,name:'enemy hand cap'},'X');
   const none=mk(o);none.cpu.lanes[1].unit=null;run(none,{...o,name:'no opposing unit'},'X');
   const noOwn=mk(o);noOwn.player.lanes[1].unit=null;
   const expected={KOKUGO_SYODO:'-',RIKA_LITMUS:'-',RIKA_WEATHER:'m',SYAKAI_GLOBAL:'A',PE_GYM_MAT:'e',EVENT_HOME:'-'};
   run(noOwn,{...o,name:'selected allied lane already empty'},expected[short]);
  }
  if(card.effect==='EVENT_MOVE'||card.effect==='EVENT_SHIELD'||card.effect==='EVENT_BUFF'){
   const none=mk(o);none.player.lanes[1].unit=null;run(none,{...o,name:'no allied target for legacy'},'X');
  }
  const noSP=mk(o);noSP.player.sp=0;run(noSP,{...o,name:'insufficient SP'},'X');
  if(short==='RIKA_LITMUS'){const z=mk({...layouts[2],lead:true});run(z,{...layouts[2],lead:true,name:'last enemy bounced, lead still moves once'},'M');}
  if(short==='PE_GYM_MAT'){const z=mk(o);z.cpu.lanes[0].unit.shield=2;run(z,{...o,name:'remaining enemy shield absorbs area damage'},'M',{absorbed:true});}
  if(short==='PE_BALL'){const z=structuredClone(first);z.cpu.lanes.forEach(l=>{l.unit=null;l.support=null;});z.player.hand=[];z.player.deck=[];z.cpu.hand=[];z.cpu.deck=[];const after=engine.runCpuTurn(engine.endPlayerTurn(z));assert.deepEqual(after.player.lanes[2].unit.timedAttackBonuses,[]);assert.equal(after.player.lanes[2].unit.attackBonus,2);assert.equal(after.player.lanes[2].unit.healthBonus,22);}
  if(['SANSU_PROTRACTOR','RIKA_FOSSIL','PE_SWIM','KOKUGO_SYODO','RIKA_LITMUS','EVENT_HOME'].includes(short)){
   const z=mk(o);z.player.lanes[1].unit.stunned=true;const moved=run(z,{...o,name:'move retains stunned status'},flagsList[0]);assert(moved.player.lanes[2].unit.ready);assert(moved.player.lanes[2].unit.stunned);assert(!engine.attackPlacementLane(moved,'player',2).ok);
  }
  (open?pending:result).set(testId,id);observations.push({cardId:id,testId,seed,cases});
 }
 return {result,pending,observations};
}
