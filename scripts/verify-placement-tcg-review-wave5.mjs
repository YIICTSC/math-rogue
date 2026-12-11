import assert from 'node:assert/strict';

export function verifyReviewWave5(engine, catalog, starters, reviewedRules) {
  const results = new Map();
  const fixture = catalog.get('MTCG_ELEMENTARY_ENEMY_010');
  const unit = (uid) => ({uid,cardId:fixture.id,health:3,healthBonus:12,attackBonus:0,shield:0,ready:true,stunned:false});
  const make = (d, seed, setup={}) => {
    const b=engine.createPlacementBattle(starters[d.edition],0,seed);
    for (const side of [b.player,b.cpu]) {
      side.lanes=Array.from({length:3},()=>({unit:null,support:null}));
      side.hand=[]; side.deck=[]; side.discard=[]; side.sp=8; side.maxSp=8;
    }
    b.player.lanes[0].unit=unit('left');b.player.lanes[1].unit=unit('center');
    b.player.deck=Array(8).fill(fixture.id);
    b.player.life=setup.life??20;b.cpu.life=20;b.cpu.sp=setup.tie?8-d.spCost:1;
    b.turnNumber=setup.even?2:1;
    if (setup.full) b.player.lanes[2].unit=unit('right');
    if (setup.enemy) {b.cpu.lanes[0].unit=unit('enemy-left');b.cpu.lanes[2].unit=unit('enemy-right');}
    if (setup.supportOnly) b.cpu.lanes[2].support={uid:'enemy-support',cardId:'MTCG_SUPPORT_MELOS_TRUST',durability:4};
    return b;
  };
  const run = (b,d,l) => engine.playPlacementCard({...b,player:{...b.player,hand:[d.id,...b.player.hand]}},'player',0,l);
  const inLane=(b,d,l)=>{const r=run(b,d,l);assert(r.ok,r.message);return r.battle;};
  const own=(b,k)=>b.player.lanes.map(l=>l.unit?.[k]);
  const foe=(b,k)=>b.cpu.lanes.map(l=>l.unit?.[k]);
  const check=(id,f)=>{
    const d=catalog.get('MTCG_EVENT_'+id); assert(d?.kind==='EVENT');
    const seed=44501+results.size;
    const fixtureArgs=(opts)=>make(d,seed,opts);
    f(d,fixtureArgs,(b,l)=>inLane(b,d,l));
    const none=fixtureArgs(); const reject=run(none,d,2);
    assert.equal(reject.ok,false,'must select a lane containing an allied unit');assert.equal(reject.battle.player.sp,8);
    results.set('WAVE5_DEFENSIVE_'+id,d.id);
  };
  check('KOKUGO_HAIKU',(d,b,p)=>{
    const central=p(b(),1), outer=p(b(),0);
    assert.deepEqual(own(central,'health'),[4,7,undefined]);assert.deepEqual(own(outer,'health'),[6,3,undefined]);
    assert.deepEqual(own(p(central,0),'health'),[7,7,undefined]);
    // An outer play does not use up the later central bonus.
    assert.deepEqual(own(p(outer,1),'health'),[7,7,undefined]);
  });
  check('SANSU_TRIANGLE',(d,b,p)=>{
    const both=p(b(),1);assert.equal(both.player.sp,9-d.spCost);assert.deepEqual(own(both,'health'),[4,7,undefined]);
    const evenFull=p(b({even:true,full:true}),1);assert.equal(evenFull.player.sp,8-d.spCost);assert.deepEqual(own(evenFull,'health'),[3,6,3]);
    assert.equal(p(b({full:true}),1).player.sp,9-d.spCost);
    assert.deepEqual(own(p(b({even:true}),1),'health'),[4,7,undefined]);
  });
  check('SANSU_GEOMETRY',(d,b,p)=>{
    const central=p(b({enemy:true}),1);
    assert.deepEqual(own(central,'health'),[4,7,undefined]);assert.deepEqual(foe(central,'health'),[2,undefined,3]);
    const sideFull=p(b({enemy:true,full:true}),0);
    assert.deepEqual(own(sideFull,'health'),[6,3,3]);assert.deepEqual(foe(sideFull,'health'),[3,undefined,3]);
    assert.deepEqual(foe(p(central,0),'health'),[2,undefined,3]);
    assert.match(reviewedRules[d.id].jp,/左端の敵ユニットに1ダメージ/);
  });
  check('RIKA_MICROSCOPE',(d,b,p)=>{
    assert.deepEqual(own(p(b({life:10}),1),'health'),[4,7,undefined]);
    assert.deepEqual(own(p(b({life:11}),1),'health'),[3,6,undefined]);
    const same=p(b({life:10}),1);
    assert.deepEqual(own(p(same,0),'health'),[7,7,undefined]);
    assert.match(reviewedRules[d.id].en,/your Life is half or lower/);
  });
  check('RIKA_RAINBOW',(d,b,p)=>{
    const odd=p(b(),1), even=p(b({even:true}),1);
    assert.equal(odd.cpu.life,19); assert.equal(even.cpu.life,20);
    assert.deepEqual(own(even,'health'),[4,7,undefined]);
    assert.deepEqual(own(p(b({full:true}),1),'health'),[3,6,3]);
    assert.equal(p(odd,0).cpu.life,19,'direct damage is an event signature, not base effect');
  });
  check('SYAKAI_HISTORY',(d,b,p)=>{
    const center=p(b(),1);assert.deepEqual(own(center,'health'),[4,7,undefined]);assert.deepEqual(own(center,'shield'),[1,1,undefined]);
    const centerFull=p(b({full:true}),1);assert.deepEqual(own(centerFull,'shield'),[0,0,0]);assert.deepEqual(own(centerFull,'health'),[4,7,4]);
    const edge=p(b(),0);assert.deepEqual(own(edge,'health'),[6,3,undefined]);assert.deepEqual(own(edge,'shield'),[1,1,undefined]);
    assert.deepEqual(own(p(center,0),'shield'),[1,1,undefined]);
  });
  check('SYAKAI_EXPLORER',(d,b,p)=>{
    const odd=p(b(),0);assert.deepEqual(own(odd,'health'),[7,4,undefined]);
    assert.deepEqual(own(p(b({even:true}),0),'health'),[6,3,undefined]);
    assert.deepEqual(own(p(odd,1),'health'),[7,7,undefined]);
  });
  check('PE_JUMP',(d,b,p)=>{
    const odd=p(b({enemy:true}),0);assert.deepEqual(own(odd,'health'),[7,4,undefined]);assert.deepEqual(foe(odd,'stunned'),[true,undefined,true]);
    const even=p(b({enemy:true,even:true}),0);assert.deepEqual(own(even,'health'),[7,4,undefined]);assert.deepEqual(foe(even,'stunned'),[false,undefined,false]);
    assert.deepEqual(own(p(b({enemy:true,full:true}),0),'health'),[6,3,3]);
  });
  check('PE_VAULTING',(d,b,p)=>{
    const center=p(b({enemy:true}),1);
    assert.deepEqual(own(center,'health'),[5,7,undefined]);
    assert.deepEqual(own(p(b({supportOnly:true}),1),'health'),[4,7,undefined]);
    assert.deepEqual(own(p(b({enemy:true}),0),'health'),[7,3,undefined]);
    assert.match(reviewedRules[d.id].en,/leftmost allied unit/);
  });
  check('KOKUGO_SYOSETSU',(d,b,p)=>{
    const odd=p(b(),1), even=p(b({even:true}),1);
    assert.deepEqual(own(odd,'shield'),[2,5,undefined]);assert.deepEqual(own(even,'shield'),[0,3,undefined]);
    assert.deepEqual(own(p(odd,0),'shield'),[5,5,undefined]);
  });
  check('KOKUGO_YOMITOKI',(d,b,p)=>{
    const init=b();
    // The placed unit itself meets HAS_OWN_UNIT if it is the only one.
    init.player.lanes[0].unit=null;
    const solo=p(init,1);assert.deepEqual(own(solo,'shield'),[undefined,4,undefined]);assert.equal(solo.player.hand.length,1);
    const team=p(b(),0); assert.deepEqual(own(team,'shield'),[4,1,undefined]);assert.equal(team.player.hand.length,1);
    const again=p(team,1);assert.deepEqual(own(again,'shield'),[4,4,undefined]);assert.equal(again.player.hand.length,1);
  });
  check('RIKA_CONSTELLATION',(d,b,p)=>{
    const effects=p(b({enemy:true}),1);
    assert.deepEqual(own(effects,'shield'),[1,4,undefined]);
    assert.deepEqual(own(effects,'timedAttackBonuses').slice(0,2).map(x=>x[0].amount),[1,1]);
    const tie=p(b({enemy:true,tie:true}),1);
    assert.deepEqual(own(tie,'shield'),[1,4,undefined]);assert.equal(tie.player.lanes[0].unit.timedAttackBonuses,undefined);
    const onlySupport=p(b({supportOnly:true}),1);
    assert.deepEqual(own(onlySupport,'shield'),[0,3,undefined]);assert.equal(onlySupport.player.lanes[0].unit.timedAttackBonuses[0].amount,1);
    const cpu=engine.endPlayerTurn(effects);
    const next=engine.runCpuTurn(cpu);
    assert.deepEqual(next.player.lanes[1].unit.timedAttackBonuses,[]);
  });
  return results;
}
