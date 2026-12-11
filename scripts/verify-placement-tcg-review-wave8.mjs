import assert from 'node:assert/strict';

export function verifyReviewWave8(engine,catalog,starters,reviewedRules){
  const result=new Map(), observation=[];
  const filler=catalog.get('MTCG_ELEMENTARY_ENEMY_010');
  const support='MTCG_SUPPORT_MELOS_TRUST';
  const unit=(uid,health=6,shield=0)=>({uid,cardId:filler.id,health,healthBonus:12,attackBonus:0,shield,ready:true,stunned:false});
  const make=(d,seed,opts={})=>{
    const b=engine.createPlacementBattle(starters[d.edition],0,seed);
    for(const side of [b.player,b.cpu]){
      side.lanes=Array.from({length:3},()=>({unit:null,support:null}));
      side.hand=[];side.deck=[];side.discard=[];side.sp=8;side.maxSp=8;
    }
    b.player.sp=7;b.cpu.sp=opts.enemySp??0;
    b.player.life=15;b.cpu.life=20;b.turnNumber=opts.even?2:1;
    b.player.lanes[0].unit=unit('ally-left',3);
    b.player.lanes[2].unit=unit('ally-right',3);
    if(opts.full)b.player.lanes[1].unit=unit('ally-center',3);
    if(!opts.noEnemyUnits) (opts.hp??[6,6,6]).forEach((h,i)=>{
      if(h!==null)b.cpu.lanes[i].unit=unit('enemy-'+i,h,opts.shields?.[i]??0);
    });
    if(opts.supports)(opts.dur??[4,4,1]).forEach((durability,i)=>{
      if(durability!==null)b.cpu.lanes[i].support={uid:'supp-'+i,cardId:support,durability};
    });
    return b;
  };
  const run=(b,d,l)=>engine.playPlacementCard({...b,player:{...b.player,hand:[d.id,...b.player.hand]}},'player',0,l);
  const play=(b,d,l=1)=>{const r=run(b,d,l);assert(r.ok,d.id+' '+r.message);return r.battle;};
  const lanes=(b,side,k)=>b[side].lanes.map(x=>x.unit?.[k]??null);
  const hp=b=>lanes(b,'cpu','health'), ownHealth=b=>lanes(b,'player','health'), ownShield=b=>lanes(b,'player','shield');
  const dur=b=>b.cpu.lanes.map(l=>l.support?.durability??null);
  const mem=(b,d)=>Object.fromEntries(Object.entries(b.effectMemory).filter(([k])=>k.startsWith(d.effectProgram.memoryKey+':')));
  const used=(b,d)=>Object.keys(mem(b,d)).some(k=>k.endsWith(':used'));
  const summary=(b,d)=>({hp:hp(b),support:dur(b),alliedHp:ownHealth(b),alliedShields:ownShield(b),
    stun:lanes(b,'cpu','stunned'),sp:b.player.sp,life:b.cpu.life,effectMemory:mem(b,d),log:b.log.slice(0,8)});
  const test=(key,kind,callback)=>{
    const d=catalog.get('MTCG_EVENT_'+key);
    assert.equal(d.effect,kind);
    const seed=47801+result.size;
    const b=(opts)=>make(d,seed,opts);
    const p=(input,l)=>play(input,d,l);
    // Generic validator for every individual: a different occupied lane must not make an empty selected lane valid.
    const invalid=b({supports:true});
    if(kind==='EVENT_DAMAGE')invalid.cpu.lanes[1].unit=null;
    else invalid.cpu.lanes[1].support=null;
    const rejected=run(invalid,d,1);
    assert.equal(rejected.ok,false);assert.equal(rejected.battle.player.sp,7);
    const facts=callback(d,b,p);
    const testId='WAVE8_OFFENSE_'+key;
    result.set(testId,d.id);
    observation.push({cardId:d.id,testId,seed,invalidLane:1,invalidReason:rejected.message,facts});
  };
  const desc=(d,jp,en)=>{
    assert.deepEqual(d.rulesText,reviewedRules[d.id]);assert.match(d.rulesText.jp,jp);assert.match(d.rulesText.en,en);
  };

  test('KOKUGO_TENREI','EVENT_DAMAGE',(d,b,p)=>{
    const center=p(b());assert.deepEqual(hp(center),[5,3,5]);assert.deepEqual(ownHealth(center),[4,null,3]);
    const edge=p(b(),2);assert.deepEqual(hp(edge),[6,6,4]);assert.deepEqual(ownHealth(edge),[4,null,3]);
    const full=p(b({full:true}));assert.deepEqual(hp(full),[5,3,5]);assert.deepEqual(ownHealth(full),[3,3,3]);
    const again=p(center);assert.deepEqual(hp(again),[5,1,5]);assert.deepEqual(ownHealth(again),[4,null,3]);
    desc(d,/味方の左端のユニットの体力を1回復/,/leftmost allied unit/);
    return {center:summary(center,d),edge:summary(edge,d),full:summary(full,d),repeat:summary(again,d)};
  });
  test('SANSU_INFINITY','EVENT_DAMAGE',(d,b,p)=>{
    const survivors=p(b({hp:[6,2,6]}));
    assert.deepEqual(hp(survivors),[5,null,5]);assert(used(survivors,d));
    const last=p(b({hp:[null,2,null]}));assert.deepEqual(hp(last),[null,null,null]);assert(!used(last,d));
    const shield=p(b({shields:[0,2,0]}));assert.deepEqual(hp(shield),[5,5,5]);assert.deepEqual(lanes(shield,'cpu','shield'),[0,0,0]);
    desc(d,/そのあと敵ユニットが残っていれば/,/If an enemy unit remains after that damage/);
    return {survivors:summary(survivors,d),last:summary(last,d),shield:summary(shield,d)};
  });
  test('SANSU_ABACUS_MASTER','EVENT_DAMAGE',(d,b,p)=>{
    const a=p(b());assert.deepEqual(hp(a),[5,4,6]); assert.equal(a.player.sp,7);
    const deadFirst=p(b({hp:[2,6,6]}),0);assert.deepEqual(hp(deadFirst),[null,5,6]);
    const fullEven=p(b({full:true,even:true}));assert.deepEqual(hp(fullEven),[6,4,6]);assert.equal(fullEven.player.sp,6);
    const even=p(b({even:true}));assert.deepEqual(hp(even),[5,4,6]);assert.equal(even.player.sp,6);
    desc(d,/左端の敵ユニット/,/leftmost remaining enemy unit/);
    return {normal:summary(a,d),deadFirst:summary(deadFirst,d),fullEven:summary(fullEven,d),even:summary(even,d)};
  });
  test('RIKA_EVOLUTION','EVENT_DAMAGE',(d,b,p)=>{
    const a=p(b());assert.deepEqual(hp(a),[4,3,5]);
    const reselect=p(b({hp:[1,6,6]}));assert.deepEqual(hp(reselect),[null,2,5]);
    const full=p(b({full:true}));assert.deepEqual(hp(full),[5,3,5]);
    const edge=p(b(),2);assert.deepEqual(hp(edge),[5,6,4]);
    desc(d,/その時点で残っている左端の敵ユニット/,/leftmost enemy unit still in play/);
    return {normal:summary(a,d),reselect:summary(reselect,d),full:summary(full,d),edge:summary(edge,d)};
  });
  test('RIKA_ROBOT','EVENT_DAMAGE',(d,b,p)=>{
    const a=p(b());assert.deepEqual(hp(a),[5,3,5]);
    const tie=p(b({enemySp:6}));assert.deepEqual(hp(tie),[6,4,6]);assert(!used(tie,d));
    const last=p(b({hp:[null,2,null]}));assert.deepEqual(hp(last),[null,null,null]);assert(used(last,d));
    return {normal:summary(a,d),tie:summary(tie,d),last:summary(last,d)};
  });
  test('SYAKAI_TEMPLE','EVENT_DAMAGE',(d,b,p)=>{
    const a=p(b());assert.deepEqual(hp(a),[5,4,6]);assert.equal(a.cpu.life,19);
    const even=p(b({even:true}));assert.deepEqual(hp(even),[5,4,6]);assert.equal(even.cpu.life,20);
    const full=p(b({full:true}));assert.deepEqual(hp(full),[6,4,6]);assert.equal(full.cpu.life,19);
    desc(d,/左端の敵ユニット/,/leftmost remaining enemy unit/);
    return {normal:summary(a,d),even:summary(even,d),full:summary(full,d)};
  });
  test('SYAKAI_HERITAGE','EVENT_DAMAGE',(d,b,p)=>{
    const a=p(b());assert.deepEqual(hp(a),[5,3,5]);assert.deepEqual(ownShield(a),[1,null,1]);
    const full=p(b({full:true}));assert.deepEqual(hp(full),[5,3,5]);assert.deepEqual(ownShield(full),[0,0,0]);
    const edge=p(b(),2);assert.deepEqual(hp(edge),[6,6,4]);assert.deepEqual(ownShield(edge),[1,null,1]);
    return {normal:summary(a,d),full:summary(full,d),edge:summary(edge,d)};
  });
  test('EVENT_FESTIVAL','EVENT_DAMAGE',(d,b,p)=>{
    const a=p(b());assert.deepEqual(hp(a),[5,3,5]);
    const edge=p(b(),2);assert.deepEqual(hp(edge),[6,6,4]);assert(!used(edge,d));
    const last=p(b({hp:[null,2,null]}));assert.deepEqual(hp(last),[null,null,null]);assert(used(last,d));
    return {normal:summary(a,d),edge:summary(edge,d),last:summary(last,d)};
  });
  test('PE_CHAMPION','EVENT_DAMAGE',(d,b,p)=>{
    const a=p(b({hp:[1,6,6]}));assert.deepEqual(hp(a),[null,4,6]);
    assert.deepEqual(lanes(a,'cpu','stunned'),[null,true,true]);
    assert.deepEqual(lanes(a,'cpu','ready'),[null,false,false]);
    const full=p(b({full:true}));assert.deepEqual(hp(full),[6,4,6]);assert.deepEqual(lanes(full,'cpu','stunned'),[true,true,true]);
    desc(d,/残っている敵ユニット全体を気絶/,/stun all remaining enemy units/);
    return {normal:summary(a,d),full:summary(full,d)};
  });
  test('KOKUGO_GOKO','EVENT_BREAK',(d,b,p)=>{
    const a=p(b({supports:true,noEnemyUnits:true,dur:[1,4,4]}),0);assert.deepEqual(dur(a),[null,3,4]);assert.equal(a.cpu.life,19);
    const full=p(b({supports:true,noEnemyUnits:true,full:true}));assert.deepEqual(dur(full),[4,3,1]);assert.equal(full.cpu.life,19);
    const even=p(b({supports:true,even:true}));assert.deepEqual(dur(even),[3,3,1]);assert.equal(even.cpu.life,20);
    desc(d,/左端に残っている敵サポートの耐久を1減らす/,/leftmost remaining enemy Support’s Durability by 1/);
    return {normal:summary(a,d),full:summary(full,d),even:summary(even,d)};
  });
  test('SANSU_SOROBAN','EVENT_BREAK',(d,b,p)=>{
    const a=p(b({supports:true,noEnemyUnits:true}));assert.deepEqual(dur(a),[3,2,null]);assert.deepEqual(ownShield(a),[1,null,1]);
    const edge=p(b({supports:true}),2);assert.deepEqual(dur(edge),[4,4,null]);assert.deepEqual(ownShield(edge),[1,null,1]);
    const full=p(b({supports:true,full:true}));assert.deepEqual(dur(full),[3,2,null]);assert.deepEqual(ownShield(full),[0,0,0]);
    assert(a.cpu.discard.includes(support));
    return {normal:summary(a,d),edge:summary(edge,d),full:summary(full,d)};
  });
  test('SANSU_FORMULA','EVENT_BREAK',(d,b,p)=>{
    const a=p(b({supports:true}));assert.deepEqual(dur(a),[3,2,null]);
    const tie=p(b({supports:true,enemySp:6}));assert.deepEqual(dur(tie),[4,3,1]);assert(!used(tie,d));
    const last=p(b({supports:true,noEnemyUnits:true,dur:[null,1,null]}));assert.deepEqual(dur(last),[null,null,null]);assert(used(last,d));
    return {normal:summary(a,d),tie:summary(tie,d),last:summary(last,d)};
  });
  return {result,observation};
}
