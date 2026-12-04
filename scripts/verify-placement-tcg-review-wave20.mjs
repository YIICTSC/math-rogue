import assert from 'node:assert/strict';

// Explicit observations for five independent board setups; nothing derives expected effects from the DSL.
const checks = {
  HERO_BARD: ['0 d','-','0','- d','0 d'],
  ENEMY_006: ['0 p','-','- p','-','0 p'],
  ENEMY_021: ['0 s','-','0 s','-','0 s'],
  ENEMY_029: ['012 p','-','-','- p','012 p'],
  ENEMY_039: ['0 h','-','- h','-','1 h'],
  ENEMY_066: ['1 a','-','-','- a','1 a'],
  ENEMY_074: ['1 l','-','-','- l','1 l'],
  ENEMY_077: ['1 S','2','- S','-','1 S'],
  ENEMY_091: ['012 l','-','- l','-','012 l'],
  ENEMY_098: ['0 p','-','-','- p','0 p'],
  ENEMY_110: ['012 L','012','02','- L','012 L'],
  ENEMY_119: ['012 a','-','02','- a','012 a'],
};
const setups=[
  {name:'center-odd-sp-lead-half-life-empty', lane:1,t:1,playerSp:4,life:10,foes:[0,1,2]},
  {name:'edge-even-sp-tie-above-half-full', lane:2,t:2,playerSp:6,life:11,foes:[0,1,2],full:true},
  {name:'center-even-sp-tie-no-front-half-life', lane:1,t:2,playerSp:6,life:10,foes:[0,2]},
  {name:'edge-odd-sp-lead-no-enemy-full', lane:0,t:1,playerSp:4,life:11,foes:[],full:true},
  {name:'center-odd-sp-lead-first-foe-at-one', lane:1,t:1,playerSp:4,life:10,foes:[0,1,2],fragile:true},
];
const filler='MTCG_ELEMENTARY_ENEMY_010';
const neutralDraw='MTCG_ELEMENTARY_HERO_WARRIOR';
const unit=(uid,cardId=filler,health=12)=>({uid,cardId,health,healthBonus:20,attackBonus:0,shield:0,ready:true,stunned:false});

export function verifyReviewWave20(engine,cards,starters,rules) {
  const result=new Map(), observations=[];
  for(const [index,[short,expects]] of Object.entries(checks).entries()){
    const cardId='MTCG_ELEMENTARY_'+short, card=cards.get(cardId), seed=52001+index;
    const testId='WAVE20_ELEMENTARY_START_'+short;
    assert.equal(card.edition,'ELEMENTARY');
    assert.equal(card.effectProgram.trigger,'TURN_START');assert.equal(card.effectProgram.resetRule,'ONCE_PER_TURN');
    assert.deepEqual(card.rulesText,rules[cardId]);
    const mk=(o=setups[0])=>{
      const x=engine.createPlacementBattle(starters.ELEMENTARY,0,seed);
      for(const side of [x.player,x.cpu]) Object.assign(side,{lanes:Array.from({length:3},()=>({unit:null,support:null})),hand:[],deck:[],discard:[],maxSp:5,sp:1,life:20});
      x.turn='PLAYER';x.turnNumber=o.t;
      x.player.sp=o.playerSp;x.cpu.life=o.life;x.cpu.deck=[filler,neutralDraw];
      x.cpu.lanes[o.lane].unit=unit('actor',cardId);
      for(const l of o.full?[0,1,2]:[2])if(l!==o.lane)x.cpu.lanes[l].unit=unit('own-'+l);
      for(const l of o.foes)x.player.lanes[l].unit=unit('enemy-'+l,filler,o.fragile&&l===0?1:12);
      return x;
    };
    const observa=(x)=>({turn:x.turn, turnNumber:x.turnNumber, sp:[x.cpu.sp,x.player.sp],
      life:[x.cpu.life,x.player.life], enemy:x.player.lanes.map(l=>l.unit&&{hp:l.unit.health,stun:l.unit.stunned,ready:l.unit.ready}),
      shields:x.cpu.lanes.map(l=>l.unit?.shield??null), draw:x.cpu.hand, log:x.log.slice(0,6),
      ownMemory:Object.fromEntries(Object.entries(x.effectMemory).filter(([k])=>k.startsWith(card.effectProgram.memoryKey+':')))});
    const run=(s)=>{const previous=structuredClone(s),y=engine.endPlayerTurn(s);assert.deepEqual(s,previous);return y;};
    const isLog=(str)=>str===card.name+'：固有効果';
    const cases=[];
    for(const [i,o] of setups.entries()){
      const src=mk(o), next=run(src), [stun,...flags]=expects[i].split(' ');
      const has=s=>flags.includes(s);
      const actual=observa(next);
      assert.equal(next.cpu.maxSp,6);assert.equal(next.player.sp,o.playerSp);
      assert.deepEqual(actual.sp,[has('p')?7:6,o.playerSp],cardId+' / '+o.name);
      assert.deepEqual(actual.draw,has('d')?[filler,neutralDraw]:[filler],cardId+' draw plus routine draw');
      assert.deepEqual(actual.life,[o.life+(has('l')?1:0),has('l')||has('L')?19:20],cardId+' life');
      assert.deepEqual(actual.enemy,src.player.lanes.map((l,j)=>{
        if(!l.unit||has('h')&&l.unit.health===1)return null;
        const stunned=stun.includes(String(j));
        return {hp:l.unit.health-Number(has('h')),stun:stunned,ready:!stunned};
      }),cardId+' actual selection: '+o.name);
      assert.deepEqual(actual.shields,src.cpu.lanes.map((l,j)=>!l.unit?null:has('a')?1:j===o.lane&&has('s')?1:j===o.lane&&has('S')?2:0),cardId+' shields');
      // Enemy side and start are mirrored; no unique start trigger ran before endPlayerTurn.
      assert( !src.log.some(isLog));
      assert.equal(next.log.filter(isLog).length,expects[i]==='-'?0:1,cardId+' unique log');
      cases.push({case:o.name,...actual});
    }
    const initial=run(mk()), memory=structuredClone(initial.effectMemory);
    assert.ok(Object.keys(memory).some(k=>k.startsWith(card.effectProgram.memoryKey+':cpu:actor:turn')));
    const same=mk();same.effectMemory={...memory};
    assert.equal(run(same).log.filter(isLog).length,0,cardId+' same stamp/side/UID cannot replay');
    const other=mk();other.effectMemory={...memory};other.cpu.lanes[1].unit.uid='same-card-other-uid';
    assert.equal(run(other).log.filter(isLog).length,1,cardId+' another copy has its own slot');
    const later=mk({...setups[0],t:3});later.effectMemory={...memory};
    assert.equal(run(later).log.filter(isLog).length,1,cardId+' later owner start can fire');
    const capped=mk({...setups[0],playerSp:8});capped.cpu.maxSp=8;
    assert.equal(run(capped).cpu.sp,8,cardId+' SP cap');
    if(short==='ENEMY_029'){
      const x=run(mk({...setups[0],playerSp:6}));
      assert.equal(x.cpu.sp,7);assert.equal(x.player.lanes.some(l=>l.unit?.stunned),false,'Gain SP after a tie does not retry stun');
      cases.push({case:'odd-sp-tie-then-refill-does-not-stun',...observa(x)});
    }
    if(short==='ENEMY_039'||short==='ENEMY_021'){
      const x=run(mk({...setups[0],lane:0}));
      assert(x.player.lanes.every(l=>l.unit.health===12),'Edge lane cannot spread damage');
      if(short==='ENEMY_039')assert.equal(x.player.lanes[0].unit.stunned,true,'SP split still stuns on an edge');
      else {assert(x.player.lanes.every(l=>!l.unit.stunned));assert.equal(x.cpu.lanes[0].unit.shield,1);}
      cases.push({case:'edge-keeps-other-independent-condition',...observa(x)});
    }
    if(short==='ENEMY_119'){
      const x=run(mk({...setups[0],life:11}));assert.equal(x.player.lanes.some(l=>l.unit?.stunned),false);
      assert.equal(x.cpu.lanes[1].unit.shield,1,'Half-Life condition does not suppress the separate shield');
    }
    // Through the public CPU->PLAYER transition, one stunned player unit loses its ready event.
    const victim=initial.player.lanes.findIndex(l=>l.unit?.stunned);
    assert.notEqual(victim,-1);
    initial.cpu.hand=[];initial.cpu.deck=[];for(const l of initial.cpu.lanes)if(l.unit)l.unit.ready=false;
    const after=engine.runCpuTurn(initial);
    assert.equal(after.player.lanes[victim].unit.stunned,false);assert.equal(after.player.lanes[victim].unit.ready,false);
    const attack=engine.attackPlacementLane(after,'player',victim);
    assert.equal(attack.ok,false);assert.deepEqual(attack.battle,after);
    // With no intervening stun source, the following owner boundary readies the same victim normally.
    const missed=structuredClone(after);missed.cpu.lanes.forEach(l=>{l.unit=null;});missed.cpu.hand=[];missed.cpu.deck=[];
    const restored=engine.runCpuTurn(engine.endPlayerTurn(missed));
    assert.equal(restored.player.lanes[victim].unit.ready,true);
    cases.push({case:'next-player-start-consumes-stun',victim,after:observa(after), restored:observa(restored)});
    observations.push({cardId,seed,testId,cases}); result.set(testId,cardId);
  }
  return {result,observations};
}
