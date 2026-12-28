import assert from 'node:assert/strict';
// Independent outcomes for five actual attacks: stun=s, draw=d, extra same-lane damage=x,
// shield=q, drain=l, SP=p, attack buff=a, move=m, Life damage=i, HP buff=h, all damage=e, break=b.
const matrix={
 '002':['sd','s','s','sd','sd'],
 '005':['xq','x','xq','x','xq'],
 '032':['lp','l','l','l','lp'],
 '035':['sp','s','s','sp','sp'],
 '037':['xa','x','xa','x','xa'],
 '042':['mi','-','m','i','i'],
 '048':['hm','h','hm','h','h'],
 '054':['mp','-','m','p','p'],
 '064':['ea','e','e','ea','ea'],
 '067':['sb','s','s','sb','sb'],
};
const layouts=[
 {name:'center odd, left blocked, right free, life9, lead',lane:1,t:1,life:9,sp:4,foe:3,allies:[0]},
 {name:'right even, remote hole, blocked adjacent, life11, tie',lane:2,t:2,life:11,sp:3,foe:3,allies:[1]},
 {name:'center even, both adjacent free, life10, tie',lane:1,t:2,life:10,sp:3,foe:3,allies:[]},
 {name:'left odd full, life11, lead',lane:0,t:1,life:11,sp:4,foe:3,allies:[1,2]},
 {name:'center odd full, life9, lead',lane:1,t:1,life:9,sp:4,foe:3,allies:[0,2]},
];
const legacy=['THORNS','SUPPORT_BOND','THORNS','SUPPORT_BOND','DIRECT_HEAL','THORNS','DEPLOY_HEAL','KILL_DRAW','KILL_DRAW','DIRECT_HEAL'];
const filler='MTCG_ELEMENTARY_ENEMY_010',otherCard='MTCG_ELEMENTARY_HERO_WARRIOR';
const norm=u=>u&&({uid:u.uid,cardId:u.cardId,health:u.health,shield:u.shield,ready:u.ready,stunned:u.stunned,attack:u.timedAttackBonuses??[],hp:u.timedHealthBonuses??[]});
export function verifyReviewWave41(engine,cards,starters,rules){
 const result=new Map(),observations=[],support=[...cards.values()].find(c=>c.kind==='SUPPORT'&&c.effect==='HEALTH_AURA').id;
 const unit=(uid,atk=0)=>({uid,cardId:filler,health:15,healthBonus:20,attackBonus:atk-cards.get(filler).attack,shield:0,ready:true,stunned:false});
 for(const [index,[short,flagsList]] of Object.entries(matrix).entries()){
  const id='MTCG_ELEMENTARY_ENEMY_'+short,card=cards.get(id),testId='WAVE41_ELEMENTARY_ATTACK_ENEMY_'+short,seed=73001+index;
  assert.equal(card.effectProgram.trigger,'ATTACK');assert.equal(card.effectProgram.resetRule,'ONCE_PER_TURN');assert.equal(card.effect,legacy[index]);assert.deepEqual(card.rulesText,rules[id]);
  const blank=()=>{const x=engine.createPlacementBattle(starters.ELEMENTARY,0,seed);x.turn='PLAYER';for(const s of [x.player,x.cpu])Object.assign(s,{lanes:Array.from({length:3},()=>({unit:null,support:null})),hand:[],deck:[],discard:[],sp:0,maxSp:8,life:20});return x;};
  const mk=(o,uid='target')=>{const x=blank();x.turnNumber=o.t;x.player.life=o.life;x.player.sp=o.sp;x.cpu.sp=o.foe;x.player.hand=[filler];x.player.deck=[otherCard,filler,otherCard];for(const j of o.allies)x.player.lanes[j].unit=unit('ally'+j);
   x.player.lanes[o.lane].unit={uid,cardId:id,health:card.health,healthBonus:0,attackBonus:2-card.attack,shield:0,ready:true,stunned:false};
   x.cpu.lanes[o.lane].unit=unit('foe',1);x.cpu.lanes[o.lane].support={uid:'support',cardId:support,durability:1};
   x.cpu.lanes[o.lane===0?2:0].unit=unit('remote');return x;};
  const cases=[];
  const run=(x,o,flags,{blocked=false,absorbed=false}={})=>{
   const old=x.player.lanes[o.lane].unit,stamp=o.t*2,key=card.effectProgram.memoryKey+':player:'+old.uid+':turn',before=structuredClone(x);
   const r=engine.attackPlacementLane(x,'player',o.lane);assert(r.ok);assert.deepEqual(x,before);const y=r.battle,has=s=>flags.includes(s);
   const own=x.player.lanes.map(l=>l.unit&&structuredClone(l.unit)),enemy=x.cpu.lanes.map(l=>l.unit&&structuredClone(l.unit)),u=own[o.lane],v=enemy[o.lane];
   const attack=engine.getUnitAttack(x.player.lanes[o.lane],o.lane),counter=engine.getUnitAttack(x.cpu.lanes[o.lane],o.lane);
   const hpDamage=Math.max(0,attack-v.shield);v.health-=hpDamage;v.shield=Math.max(0,v.shield-attack);
   u.health-=Math.max(0,counter-u.shield);if(card.effect==='THORNS'&&counter>u.shield)v.health-=2;u.shield=Math.max(0,u.shield-counter);u.ready=false;
   if(has('x')||has('l')||has('e')||absorbed){const n=1;v.health-=Math.max(0,n-v.shield);v.shield=Math.max(0,v.shield-n);}
   if(has('e'))for(const [j,w] of enemy.entries())if(j!==o.lane&&w){w.health-=Math.max(0,1-w.shield);w.shield=Math.max(0,w.shield-1);}
   if(has('s')){v.stunned=true;v.ready=false;}
   if(has('q'))u.shield+=2;
   if(has('h')){u.health++;(u.timedHealthBonuses??=[]).push({amount:1,expiresAtTurn:o.t+1});}
   if(has('a'))(u.timedAttackBonuses??=[]).push({amount:1,expiresAtTurn:o.t+1});
   if(has('m')){const dst=o.lane===1?(own[0]?2:0):1;assert(!own[dst]);own[dst]=u;own[o.lane]=null;u.ready=true;}
   assert.deepEqual(y.player.lanes.map(l=>norm(l.unit)),own.map(norm),id+' own '+o.name+' '+flags);
   assert.deepEqual(y.cpu.lanes.map(l=>norm(l.unit)),enemy.map(norm),id+' enemy '+o.name+' '+flags);
   assert.equal(y.cpu.lanes[o.lane].support?.durability??0,has('b')?0:(x.cpu.lanes[o.lane].support?.durability??0));
   assert.deepEqual(y.cpu.discard,[...x.cpu.discard,...(has('b')?[support]:[])]);
   assert.deepEqual([y.player.life,y.cpu.life,y.player.sp],[Math.min(20,x.player.life+(has('l')?1:0)),x.cpu.life-(has('i')?1:0),Math.min(8,x.player.sp+(has('p')?1:0))],id+' resources '+o.name);
   const n=has('d')?1:0;assert.deepEqual(y.player.hand,[...x.player.hand,...x.player.deck.slice(0,n)]);assert.deepEqual(y.player.deck,x.player.deck.slice(n));
   assert.equal(y.effectMemory[key]??0,blocked||flags!=='-'?stamp:0,id+' stamp '+o.name);
   const logs=b=>b.log.filter(l=>l===card.name+'：固有効果').length;assert.equal(logs(y)-logs(x),flags==='-'?0:1,id+' log '+o.name);
   assert.equal(y.effectDepth,0);assert(!Object.keys(y.effectMemory).some(k=>k.endsWith(':resolving')));
   cases.push({name:o.name,flags,own:y.player.lanes.map(l=>norm(l.unit)),enemy:y.cpu.lanes.map(l=>norm(l.unit)),life:y.player.life,enemyLife:y.cpu.life,sp:y.player.sp,hand:y.player.hand,stamp:y.effectMemory[key]??0});return y;
  };
  for(const [j,o] of layouts.entries())run(mk(o),o,flagsList[j]);
  const o=layouts[0],first=run(mk(o),o,flagsList[0]);
  const repeat=mk(o);repeat.effectMemory={...first.effectMemory};run(repeat,{...o,name:'same UID, same turn'},'-',{blocked:true});
  const copy=mk(o,'other-copy');copy.effectMemory={...first.effectMemory};run(copy,{...o,name:'independent copy same turn'},flagsList[0]);
  const next={...o,t:3,name:'next odd turn'},fresh=mk(next);fresh.effectMemory={...first.effectMemory};run(fresh,next,flagsList[0]);
  if(!['042','048','054','067'].includes(short)){
   const b=structuredClone(first);b.player.lanes[o.lane].unit.ready=true;
   run(b,{...o,name:'second attack actual board'},'-',{blocked:true});
  }
  if(['042','048','054'].includes(short)){
   const b=structuredClone(first);assert.equal(b.player.lanes[2].unit.uid,'target');b.cpu.lanes[2].unit=unit('new-foe',1);b.cpu.lanes[2].support={uid:'new-support',cardId:support,durability:1};
   run(b,{...o,lane:2,name:'immediately attack again after actual move'},'-',{blocked:true});
  }
  if(short==='032'){
   const b=mk(layouts[2]);b.cpu.lanes[1].unit.shield=8;run(b,{...layouts[2],name:'whole base and drain absorbed; Life stays 10'},'p',{absorbed:true});
   const capped=mk({...o,life:20});run(capped,{...o,life:20,name:'drain at Life cap'},'l');
  }
  if(short==='005'){const b=mk(o);b.cpu.lanes[1].unit.shield=8;run(b,{...o,name:'shield absorbs extra damage'},'q',{absorbed:true});}
  if(short==='035'||short==='054'){const b=mk({...o,sp:8});run(b,{...o,sp:8,name:'SP capped'},short==='035'?'s':'m');}
  if(short==='067'){const b=mk(o);b.cpu.lanes[1].support=null;run(b,{...o,name:'no opposing support'},'s');}
  if(short==='002'){const b=mk(o);b.player.hand=Array(9).fill(filler);run(b,{...o,name:'hand already full'},'s');}
  // If the base strike defeats the target, ATTACK still runs, even after attacker dies.
  // The two KILL_DRAW cards draw exactly one, regardless of amount 2.
  const killed=mk(o);killed.cpu.lanes[1].unit.health=1;killed.cpu.lanes[0].unit=null;
  const kill=engine.attackPlacementLane(killed,'player',1);assert(kill.ok);assert.equal(kill.battle.cpu.lanes[1].unit,null);assert(kill.battle.cpu.discard.includes(filler));
  const killExpected={'002':true,'005':true,'032':true,'035':true,'037':true,'042':true,'048':true,'054':true,'064':true,'067':true};
  assert.equal(kill.battle.log.includes(card.name+'：固有効果'),killExpected[short]);
  if(card.effect==='KILL_DRAW'){
   assert.equal(kill.battle.player.hand.length,2);assert.equal(kill.battle.effectMemory['legacy:kill-draw:target:turn'],2);
   const z=structuredClone(kill.battle),lane=short==='054'?2:1;
   z.player.lanes[lane].unit.ready=true;z.cpu.lanes[lane].unit=unit('second-victim',0);z.cpu.lanes[lane].unit.health=1;
   const again=engine.attackPlacementLane(z,'player',lane);assert(again.ok);assert.equal(again.battle.cpu.lanes[lane].unit,null);assert.equal(again.battle.player.hand.length,2);
  }
  if(short==='064'){
    const z=mk(o);z.cpu.lanes[0].unit.health=1;const mass=engine.attackPlacementLane(z,'player',1);assert(mass.ok);assert.equal(mass.battle.cpu.lanes[0].unit,null);assert.equal(mass.battle.player.hand.length,2);
  }
  if(short==='067'){assert.equal(kill.battle.cpu.lanes[1].support,null);assert.equal(kill.battle.cpu.discard.filter(v=>v===support).length,1);}
  if(short==='005')assert.equal(kill.battle.player.lanes[1].unit.shield,2);
  if(short==='048')assert.equal((kill.battle.player.lanes[2].unit.timedHealthBonuses??[]).length,0);
  if(short==='032')assert.equal(kill.battle.player.life,9);
  if(short==='064')assert.equal(kill.battle.player.lanes[1].unit.timedAttackBonuses[0].amount,1);
  const dead=mk(o);dead.player.lanes[1].unit.health=1;const loss=engine.attackPlacementLane(dead,'player',1);assert(loss.ok);assert.equal(loss.battle.player.lanes[1].unit,null);
  const deadFlags={'002':true,'005':true,'032':true,'035':true,'037':true,'042':true,'048':false,'054':true,'064':true,'067':true};
  assert.equal(loss.battle.log.includes(card.name+'：固有効果'),deadFlags[short],id+' posthumous ATTACK');
  if(short==='042')assert.equal(loss.battle.cpu.life,19);
  if(short==='032')assert.equal(loss.battle.player.life,10);
  if(short==='002')assert.equal(loss.battle.player.hand.length,2);
  if(short==='005'||short==='037')assert.equal(loss.battle.cpu.lanes[1].unit.health,12);
  if(short==='035'||short==='054')assert.equal(loss.battle.player.sp,5);
  if(short==='064'){assert.equal(loss.battle.cpu.lanes[0].unit.health,14);assert.equal(loss.battle.cpu.lanes[1].unit.health,12);}
  if(short==='067')assert.equal(loss.battle.cpu.lanes[1].support,null);
  cases.push({name:'base strike defeats the last enemy',final:kill.battle.player.lanes.map(l=>norm(l.unit)),life:kill.battle.player.life,sp:kill.battle.player.sp,hand:kill.battle.player.hand});
  cases.push({name:'counterstrike defeats attacker, attack program may still resolve',enemy:loss.battle.cpu.lanes.map(l=>norm(l.unit)),life:loss.battle.player.life,sp:loss.battle.player.sp,hand:loss.battle.player.hand});
  // Direct attacks never invoke ATTACK, even if enemies remain in other lanes.
  const direct=mk(o);direct.cpu.lanes[1].unit=null;const d=engine.attackPlacementLane(direct,'player',1);assert(d.ok);assert(!d.battle.log.includes(card.name+'：固有効果'));
  assert.equal(d.battle.cpu.life,18);assert.equal(d.battle.player.life,card.effect==='DIRECT_HEAL'?10:9);
  if(card.effect==='SUPPORT_BOND'){const z=mk(o);z.player.lanes[1].support={uid:'ownSupport',cardId:support,durability:2};assert.equal(engine.getUnitAttack(z.player.lanes[1],1),3);}
  if(card.effect==='DEPLOY_HEAL'){const z=blank();z.player.sp=8;z.player.hand=[id];z.player.lanes[0].unit=unit('ally');const played=engine.playPlacementCard(z,'player',0,1);assert(played.ok);assert.equal(played.battle.player.lanes[0].unit.health,17);}
  if(['037','048','064'].includes(short)){const z=structuredClone(first);z.cpu.lanes.forEach(l=>{l.unit=null;l.support=null;});z.player.hand=[];z.player.deck=[];z.cpu.hand=[];z.cpu.deck=[];const after=engine.runCpuTurn(engine.endPlayerTurn(z));const j=short==='048'?2:1,field=short==='048'?'timedHealthBonuses':'timedAttackBonuses';assert.deepEqual(after.player.lanes[j].unit[field],[]);}
  if(['002','035','067'].includes(short)){assert(!engine.attackPlacementLane(first,'cpu',1).ok);const after=engine.endPlayerTurn(first);assert.equal(after.cpu.lanes[1].unit.ready,false);}
  result.set(testId,id);observations.push({cardId:id,testId,seed,cases});
 }
 return {result,observations};
}
