import assert from 'node:assert/strict';

export function verifyReviewWave6(engine, catalog, starters, reviewedRules) {
  const evidence = new Map();
  const filler = catalog.get('MTCG_ELEMENTARY_ENEMY_010');
  const unit = (uid) => ({uid,cardId:filler.id,health:3,healthBonus:12,attackBonus:0,shield:0,ready:false,stunned:false});
  const test = (key, callback) => {
    const card = catalog.get('MTCG_EVENT_'+key);
    assert(card?.kind === 'EVENT' && ['EVENT_DRAW','EVENT_ENERGY'].includes(card.effect),key);
    const seed=45601+evidence.size;
    const make = (opts={}) => {
      const b=engine.createPlacementBattle(starters[card.edition],0,seed);
      for (const side of [b.player,b.cpu]) {
        side.lanes=Array.from({length:3},()=>({unit:null,support:null}));
        side.hand=[];side.deck=[];side.discard=[];
      }
      b.turnNumber=opts.even?2:1;
      b.player.life=opts.life??15;b.cpu.life=20;
      b.player.sp=opts.sp??7;b.player.maxSp=8;b.cpu.sp=opts.enemySp??0;b.cpu.maxSp=b.cpu.sp;
      b.player.hand=Array(opts.hand??0).fill(filler.id);
      b.player.deck=Array(18).fill(filler.id);
      if (!opts.noAllies) {
        if (!opts.onlyCenter) b.player.lanes[0].unit=unit('left');
        b.player.lanes[1].unit=unit('center');
        if(opts.full)b.player.lanes[2].unit=unit('right');
      }
      if(opts.enemy){b.cpu.lanes[0].unit=unit('enemy-left');b.cpu.lanes[2].unit=unit('enemy-right');}
      if(opts.supports){
        b.cpu.lanes[0].support={uid:'support-left',cardId:'MTCG_SUPPORT_MELOS_TRUST',durability:3};
        b.cpu.lanes[2].support={uid:'support-right',cardId:'MTCG_SUPPORT_MELOS_TRUST',durability:1};
      }
      return b;
    };
    const play=(b,l)=>{
      const r=engine.playPlacementCard({...b,player:{...b.player,hand:[card.id,...b.player.hand]}},'player',0,l);
      assert(r.ok,card.id+' '+r.message);return r.battle;
    };
    callback(card,make,play);
    evidence.set('WAVE6_RESOURCE_'+key,card.id);
  };
  const own=(b,k)=>b.player.lanes.map(l=>l.unit?.[k]);
  const foe=(b,k)=>b.cpu.lanes.map(l=>l.unit?.[k]);
  const durability=b=>b.cpu.lanes.map(l=>l.support?.durability);
  const hand=b=>b.player.hand.length;
  const review=(c,jp,en)=>{
    assert.deepEqual(c.rulesText,reviewedRules[c.id]);assert.match(c.rulesText.jp,jp);assert.match(c.rulesText.en,en);
  };

  test('KOKUGO_KOTONOHA',(c,b,p)=>{
    let state=p(b({enemy:true}),1);
    assert.equal(hand(state),3);assert.deepEqual(own(state,'uid'),['left',undefined,'center']);
    assert.equal(state.player.lanes[2].unit.ready,true);
    const left=p(b({onlyCenter:true}),1);
    assert.deepEqual(own(left,'uid'),['center',undefined,undefined]);assert.equal(hand(left),2);
    const tie=p(b({enemy:true,enemySp:5}),1);
    assert.equal(hand(tie),3);assert.deepEqual(own(tie,'uid'),['left','center',undefined]);
    const blocked=p(b({full:true}),1);
    assert.deepEqual(own(blocked,'uid'),['left','center','right']);assert.equal(hand(blocked),2);
    state=p(state,0);assert.equal(hand(state),5);assert.equal(state.player.lanes[0].unit.uid,'left');
    review(c,/指定レーンの味方ユニット.*左優先/,/chosen lane.*left first/);
  });
  test('KOKUGO_MOJI',(c,b,p)=>{
    assert.equal(p(b({life:10}),1).player.sp,6);
    assert.equal(p(b({life:11}),1).player.sp,5);
    const a=p(b({life:10}),2);
    assert.equal(p(a,0).player.sp,4);
    // No need to deploy a unit to resolve this resource event.
    assert.equal(p(b({life:10,noAllies:true}),1).player.sp,6);
  });
  test('SANSU_CALC_SPEED',(c,b,p)=>{
    const a=p(b(),0);assert.equal(hand(a),4);
    assert.equal(hand(p(b({enemySp:3}),0)),2);
    const repeat=p({...a,player:{...a.player,sp:8}},0);
    assert.equal(hand(repeat),6);
    const cap=p(b({hand:8}),2);assert.equal(hand(cap),9);
  });
  test('SANSU_MULTIPLICATION',(c,b,p)=>{
    const a=p(b({enemy:true}),1);
    assert.equal(a.player.sp,8);assert.deepEqual(foe(a,'stunned'),[true,undefined,true]);
    const even=p(b({enemy:true,even:true}),1);
    assert.equal(even.player.sp,8);assert.deepEqual(foe(even,'stunned'),[false,undefined,false]);
    const full=p(b({enemy:true,full:true}),1);
    assert.equal(full.player.sp,7);assert.deepEqual(foe(full,'stunned'),[true,undefined,true]);
    assert.equal(p(b({sp:8}),1).player.sp,8,'resource exceeds neither cap nor normal timing');
  });
  test('SANSU_PERCENT',(c,b,p)=>{
    const a=p(b({supports:true}),1);
    assert.equal(hand(a),3);assert.deepEqual(durability(a),[2,undefined,undefined]);
    assert.deepEqual(a.cpu.discard,['MTCG_SUPPORT_MELOS_TRUST']);
    const empty=p(b({supports:true,noAllies:true}),0);
    assert.equal(hand(empty),3);assert.deepEqual(durability(empty),[3,undefined,1]);
    const next=p(a,0);
    assert.equal(hand(next),5);assert.deepEqual(durability(next),[2,undefined,undefined]);
  });
  test('SANSU_LOGIC',(c,b,p)=>{
    const a=p(b(),1);
    assert.equal(a.player.sp,6);assert.deepEqual(own(a,'health'),[4,3,undefined]);
    const full=p(b({full:true}),1);
    assert.equal(full.player.sp,6);assert.deepEqual(own(full,'health'),[3,3,3]);
    const side=p(b(),0);
    assert.equal(side.player.sp,5);assert.deepEqual(own(side,'health'),[4,3,undefined]);
    review(c,/左端の味方ユニット/,/leftmost allied unit/);
  });
  test('RIKA_EXPERIMENTAL',(c,b,p)=>{
    const a=p(b({enemy:true}),1);
    assert.equal(hand(a),4); assert.deepEqual(own(a,'timedAttackBonuses').slice(0,2).map(x=>x[0].amount),[1,1]);
    const tie=p(b({enemy:true,enemySp:3}),1);
    assert.equal(hand(tie),4);assert.equal(tie.player.lanes[0].unit.timedAttackBonuses,undefined);
    const notUnit=p(b({supports:true}),1);
    assert.equal(hand(notUnit),2);assert.equal(notUnit.player.lanes[0].unit.timedAttackBonuses[0].amount,1);
    const next=engine.runCpuTurn(engine.endPlayerTurn(a));
    assert.deepEqual(next.player.lanes[1].unit.timedAttackBonuses,[]);
  });
  test('RIKA_ELECTRIC',(c,b,p)=>{
    const a=p(b(),1);assert.equal(a.player.sp,8);
    const even=p(b({even:true}),1);assert.equal(even.player.sp,7);
    assert.equal(p(a,1).player.sp,8);
    // Even play does not consume the signature. Odd replay below cap still grants both.
    const later=p({...even,turnNumber:3,player:{...even.player,sp:6}},1);
    assert.equal(later.player.sp,7);
  });
  test('SYAKAI_GEOGRAPHY',(c,b,p)=>{
    const a=p(b(),1);assert.equal(hand(a),3);assert.deepEqual(own(a,'shield'),[0,1,undefined]);
    const empty=p(b(),2);assert.equal(hand(empty),3);assert.deepEqual(own(empty,'shield'),[0,0,undefined]);
    const repeat=p({...a,player:{...a.player,sp:8}},0);
    assert.equal(hand(repeat),5);assert.deepEqual(own(repeat,'shield'),[0,1,undefined]);
    review(c,/指定レーンに味方ユニットがいれば/,/an allied unit is in the chosen lane/);
  });
  test('SYAKAI_VOTE',(c,b,p)=>{
    const a=p(b({enemy:true}),1);
    assert.equal(a.player.sp,8);assert.deepEqual(foe(a,'health'),[2,undefined,3]);
    const full=p(b({enemy:true,full:true}),1);
    assert.equal(full.player.sp,8);assert.deepEqual(foe(full,'health'),[3,undefined,3]);
    const edge=p(b({enemy:true}),0);
    assert.equal(edge.player.sp,7);assert.deepEqual(foe(edge,'health'),[2,undefined,3]);
    review(c,/左端の敵ユニット/,/leftmost enemy unit/);
  });
  test('SYAKAI_RICE',(c,b,p)=>{
    const a=p(b({enemy:true}),0);
    assert.equal(hand(a),3);assert.equal(a.player.life,16);assert.equal(a.cpu.life,19);
    const tie=p(b({enemy:true,enemySp:5}),0);
    assert.equal(hand(tie),3);assert.equal(tie.player.life,15);assert.equal(tie.cpu.life,20);
    const empty=p(b({supports:true}),0);
    assert.equal(hand(empty),2);assert.equal(empty.player.life,16);assert.equal(empty.cpu.life,19);
    const capped=p(b({life:20}),1);assert.equal(capped.player.life,20);assert.equal(capped.cpu.life,19);
  });
  test('EVENT_TRIP',(c,b,p)=>{
    const a=p(b({enemy:true}),1);
    assert.equal(a.player.sp,6);assert.deepEqual(own(a,'shield'),[1,1,undefined]);
    const edge=p(b({enemy:true}),0);
    assert.equal(edge.player.sp,5);assert.deepEqual(own(edge,'shield'),[1,1,undefined]);
    const notUnit=p(b({supports:true}),1);
    assert.equal(notUnit.player.sp,6);assert.deepEqual(own(notUnit,'shield'),[0,0,undefined]);
  });
  return evidence;
}
