import assert from 'node:assert/strict';

// Hand-authored expectations; never use the card program to compute expected outcomes.
// Flags: m mark, b leftmost support, B all supports, s leftmost unit stun,
// S all stun, a all-unit damage, f same-lane damage, h self heal, q/Q self shields,
// X/Y all-allied shields (1/2), d/D discard 1/2 from hand.
const checks = {
  HERO_KOHARU_BEFORE:    ['mb','-','-','mb','m','mb'],
  HERO_MINATO_BEFORE:    ['qh','-','q','h','q','-'],
  HERO_SAKUYA_BEFORE:    ['sa','a','sa','-','-','sa'],
  ENEMY_007:             ['sD','s','s','D','d','sd'],
  ENEMY_017:             ['aB','-','a','B','-','-'],
  ENEMY_027:             ['mf','-','-','m','m','m'],
  ENEMY_037:             ['Sh','-','h','-','-','S'],
  ENEMY_047:             ['Qa','a','a','Q','Q','a'],
  ENEMY_057:             ['mh','-','-','mh','m','m'],
  ENEMY_067:             ['Yb','-','Yb','-','Y','b'],
  HERO_AKARI_VACATION:   ['mX','mX','mX','-','-','mX'],
};
const cases=[
  {name:'center-odd-sp-lead-half-health-aura',lane:1,t:1,enemySp:4,life:10,foes:[0,1,2],sup:[0,1,2],aura:true},
  {name:'edge-even-post-payment-sp-tie-over-half-full',lane:2,t:2,enemySp:6,life:11,foes:[0,1,2],sup:[0,1,2],full:true,aura:true},
  {name:'center-even-post-payment-sp-tie-half-no-opponent',lane:1,t:2,enemySp:6,life:10,foes:[0,2],sup:[0,1,2],aura:true},
  {name:'edge-odd-sp-lead-empty-enemy-units-full-own',lane:0,t:1,enemySp:4,life:11,foes:[],sup:[0,1,2],full:true,aura:true},
  {name:'center-odd-post-legacy-last-enemy-defeated',lane:1,t:1,enemySp:4,life:10,foes:[1],sup:[],fragile:true,shortHand:true},
  {name:'edge-even-single-enemy-on-right-support-on-left',lane:0,t:2,enemySp:4,life:11,foes:[2],sup:[0,1],shortHand:true},
];
const filler='MTCG_ELEMENTARY_ENEMY_010', support='MTCG_SUPPORT_MELOS_TRUST';
const starter='MTCG_ELEMENTARY_HERO_WARRIOR';
const unit=(uid,health=12)=>({uid,cardId:filler,health,healthBonus:20,attackBonus:0,shield:0,ready:true,stunned:false});

export function verifyReviewWave21(engine,cards,starters,rules) {
  const result=new Map(), observations=[];
  for(const [index,[short,expects]] of Object.entries(checks).entries()){
    const cardId='MTCG_MAGIC_'+short, card=cards.get(cardId), seed=53001+index;
    const testId='WAVE21_MAGIC_DEPLOY_'+short;
    assert.equal(card.edition,'MAGIC');
    assert.equal(card.effect,'DEPLOY_DAMAGE');assert.equal(card.amount,1);
    assert.equal(card.effectProgram.trigger,'DEPLOY');assert.equal(card.effectProgram.resetRule,'ONCE_PER_BATTLE');
    assert.deepEqual(card.rulesText,rules[cardId]);
    const mk=(o=cases[0])=>{
      const s=engine.createPlacementBattle(starters.MAGIC,0,seed);
      for(const side of [s.player,s.cpu]) Object.assign(side,{lanes:Array.from({length:3},()=>({unit:null,support:null})),hand:[],deck:[],discard:[],maxSp:7,sp:7,life:20});
      s.turn='PLAYER';s.turnNumber=o.t;s.player.life=o.life;s.cpu.sp=o.enemySp;
      s.player.hand=[cardId,...(o.shortHand?[filler]:[filler,support,starter])];
      for(const i of o.full?[0,1,2]:[2])if(i!==o.lane)s.player.lanes[i].unit=unit('own-'+i);
      if(o.aura)s.player.lanes[o.lane].support={uid:'own-aura',cardId:'MTCG_SUPPORT_GON_GITSUNE',durability:5};
      for(const i of o.foes)s.cpu.lanes[i].unit=unit('foe-'+i,o.fragile?1:12);
      for(const i of o.sup)s.cpu.lanes[i].support={uid:'support-'+i,cardId:support,durability:4};
      return s;
    };
    const log=x=>x.log.filter(v=>v===card.name+'：固有効果').length;
    const memory=x=>Object.fromEntries(Object.entries(x.effectMemory).filter(([key])=>key.startsWith(card.effectProgram.memoryKey+':')));
    const observation=(x,l)=>({placed:x.player.lanes[l].unit,sp:[x.player.sp,x.cpu.sp],life:[x.player.life,x.cpu.life],
      enemy:x.cpu.lanes.map(({unit:u})=>u&&{hp:u.health,stun:u.stunned,ready:u.ready}),shields:x.player.lanes.map(l=>l.unit?.shield??null),
      support:x.cpu.lanes.map(l=>l.support?.durability??null),hand:x.player.hand,discard:x.player.discard,enemyDiscard:x.cpu.discard,
      memory:memory(x),log:x.log.slice(0,7)});
    const run=(source,l)=>{
      const before=structuredClone(source), r=engine.playPlacementCard(source,'player',0,l);
      assert(r.ok,r.message);assert.deepEqual(source,before,'Play must not mutate its input');return r.battle;
    };
    const audit=[];
    for(const [i,o] of cases.entries()){
      const src=mk(o),l=o.lane,x=run(src,l),actual=observation(x,l),flags=expects[i];
      const context=cardId+' / '+o.name,has=c=>flags.includes(c);
      const surviving=o.foes.filter(j=>!o.fragile||j!==l);
      assert.deepEqual(actual.sp,[6,o.enemySp],context);assert.deepEqual(actual.life,[o.life,20],context);
      assert.equal(actual.placed.cardId,cardId,context);
      assert.equal(actual.placed.health,card.health+Number(has('h')),context+' self heal');
      const wantShield=j=>has('Y')?2:has('X')?1:j===l&&has('Q')?2:j===l&&has('q')?1:0;
      assert.deepEqual(actual.shields,src.player.lanes.map((q,j)=>q.unit||j===l?wantShield(j):null),context);
      assert.deepEqual(actual.enemy,src.cpu.lanes.map((q,j)=>{
        if(!surviving.includes(j))return null;
        const stunned=has('S')||has('s')&&j===surviving[0];
        return {hp:q.unit.health-Number(j===l)-2*Number(has('a')||has('f')&&j===l),stun:stunned,ready:!stunned};
      }),context+' damage/stun order');
      assert.deepEqual(actual.support,src.cpu.lanes.map((q,j)=>q.support?4-(has('B')?1:has('b')&&j===o.sup[0]?2:0):null),context);
      const remaining=src.player.hand.slice(1), d=has('D')?2:has('d')?1:0;
      assert.deepEqual(actual.hand,remaining.slice(0,remaining.length-d),context+' own hand');
      assert.deepEqual(actual.discard,d?remaining.slice(-d):[],context+' discard from end');
      assert.deepEqual(actual.enemyDiscard,o.fragile?[filler]:[],context);
      const k=card.effectProgram.memoryKey+':player:'+actual.placed.uid;
      assert.equal(actual.memory[k+':mark']??0,Number(has('m')),context);
      assert.equal(actual.memory[k+':used']??0,Number(flags!=='-'),context);
      assert.equal(log(x),Number(flags!=='-'),context);
      audit.push({case:o.name,...actual});
    }
    // Used memory is keyed by actual deployed UID. A later copy must not inherit it.
    const first=run(mk(),1);
    const forbidden=mk();forbidden.effectMemory={...first.effectMemory};
    const secondSerial=forbidden.serial+100;
    assert.equal(log(run(forbidden,1)),0,cardId+' same UID must not replay');
    forbidden.serial=secondSerial;
    assert.equal(log(run(forbidden,1)),1,cardId+' another copy independently fires');
    const insufficient=mk();insufficient.player.sp=0;
    const invalid=engine.playPlacementCard(insufficient,'player',0,1);
    assert.equal(invalid.ok,false);assert.equal(invalid.battle,insufficient);
    if(short==='HERO_KOHARU_BEFORE'||short==='ENEMY_067'){
      const s=mk();s.cpu.lanes[0].support.durability=2;
      const y=run(s,1);assert.equal(y.cpu.lanes[0].support,null);assert.deepEqual(y.cpu.discard,[support]);
      assert.equal(y.cpu.lanes[1].support.durability,4);
      audit.push({case:'leftmost-support-breaks-without-spillover',...observation(y,1)});
    }
    if(short==='HERO_SAKUYA_BEFORE'||short==='ENEMY_007'){
      const s=mk();s.cpu.lanes[1].unit.health=1;s.cpu.lanes[0].unit=null;
      const y=run(s,1);assert.equal(y.cpu.lanes[1].unit,null);assert.equal(y.cpu.lanes[2].unit.stunned,true);
      audit.push({case:'first-living-enemy-chosen-after-legacy-hit',...observation(y,1)});
    }
    if(['HERO_SAKUYA_BEFORE','ENEMY_007','ENEMY_037'].includes(short)){
      const stunned=first.cpu.lanes.findIndex(l=>l.unit?.stunned);
      assert.notEqual(stunned,-1);
      const next=engine.endPlayerTurn(first);
      assert.equal(next.cpu.lanes[stunned].unit.stunned,false);
      assert.equal(next.cpu.lanes[stunned].unit.ready,false);
      const refused=engine.attackPlacementLane(next,'cpu',stunned);
      assert.equal(refused.ok,false);assert.equal(refused.battle,next);
      audit.push({case:'stun-skips-enemy-next-ready-step',lane:stunned,...observation(next,1)});
    }
    observations.push({cardId,seed,testId,cases:audit});result.set(testId,cardId);
  }
  return {result,observations};
}
