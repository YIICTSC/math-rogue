import assert from 'node:assert/strict';

export function verifyReviewWave7(engine,catalog,starters,reviewedRules) {
  const reviewed=new Map(), pending=new Map(), repro=[];
  const mover=catalog.get('MTCG_ELEMENTARY_ENEMY_010');
  const affordable=catalog.get('MTCG_ELEMENTARY_HERO_WARRIOR');
  const support='MTCG_SUPPORT_MELOS_TRUST';
  const unit=(uid,d=mover)=>({uid,cardId:d.id,health:3,healthBonus:12,attackBonus:0,shield:0,ready:false,stunned:false});
  const make=(d,seed,opts={})=>{
    const b=engine.createPlacementBattle(starters[d.edition],0,seed);
    for(const side of [b.player,b.cpu]){
      side.lanes=Array.from({length:3},()=>({unit:null,support:null}));
      side.hand=[];side.deck=[];side.discard=[];side.sp=8;side.maxSp=8;
    }
    b.player.sp=7;b.cpu.sp=opts.enemySp??0;
    b.player.life=15;b.cpu.life=20;
    b.player.deck=Array(14).fill(mover.id);
    b.turnNumber=opts.even?2:1;
    if(!opts.noAllies)b.player.lanes[1].unit=unit('selected');
    if(opts.full){b.player.lanes[0].unit=unit('left');b.player.lanes[2].unit=unit('right');}
    if(opts.blockLeft)b.player.lanes[0].unit=unit('left');
    if(opts.enemy){b.cpu.lanes[0].unit=unit('enemy-left');b.cpu.lanes[2].unit=unit('enemy-right');}
    if(opts.bounce)b.cpu.lanes[1].unit=unit('enemy-center',affordable);
    if(opts.supports){
      b.cpu.lanes[0].support={uid:'supp-left',cardId:support,durability:4};
      b.cpu.lanes[2].support={uid:'supp-right',cardId:support,durability:1};
    }
    return b;
  };
  const run=(b,d,l)=>engine.playPlacementCard({...b,player:{...b.player,hand:[d.id,...b.player.hand]}},'player',0,l);
  const apply=(b,d,l)=>{const r=run(b,d,l);assert(r.ok,r.message);return r.battle;};
  const lanes=(b,k,side='player')=>b[side].lanes.map(l=>l.unit?.[k]??null);
  const marks=(b,d)=>Object.fromEntries(Object.entries(b.effectMemory).filter(([k])=>k.startsWith(d.effectProgram.memoryKey+':')));
  const witness=(b,d)=>({
    units:lanes(b,'uid'),ready:lanes(b,'ready'),health:lanes(b,'health'),shields:lanes(b,'shield'),
    opponentUnits:lanes(b,'uid','cpu'),opponentHealth:lanes(b,'health','cpu'),opponentStunned:lanes(b,'stunned','cpu'),
    lives:[b.player.life,b.cpu.life],sp:[b.player.sp,b.cpu.sp],effectMemory:marks(b,d),log:b.log.slice(0,10),
  });
  const opened=(key,observations,opts={})=>{
    const d=catalog.get('MTCG_EVENT_'+key);
    assert.equal(d.effect,'EVENT_MOVE');assert(d.effectProgram.steps.some(x=>x.action==='MOVE'&&x.target==='SELF'));
    const seed=46701+pending.size;
    const b=make(d,seed,{enemy:true,...opts}),out=apply(b,d,1);
    assert.deepEqual(lanes(b,'uid'),[null,'selected',null]);
    assert.deepEqual(lanes(out,'uid'),['selected',null,null]);
    assert.equal(out.player.lanes[0].unit.ready,true);
    // Both adjacent lanes were empty before the play, so the legacy move goes left.
    // Lane 1 is vacant after that move. No second move returns the unit to lane 1.
    const right=apply(make(d,seed,{blockLeft:true,enemy:true,...opts}),d,1);
    assert.deepEqual(lanes(right,'uid'),['left',null,'selected']);
    const blocked=run(make(d,seed,{full:true,enemy:true}),d,1);
    assert.equal(blocked.ok,false);assert.equal(blocked.battle.player.sp,7);
    const compare=(options)=>apply(make(d,seed,{enemy:true,...options}),d,1);
    observations(out,compare,d);
    const testId='WAVE7_OPEN_'+key;
    pending.set(testId,d.id);
    repro.push({cardId:d.id,testId,seed,selectedLaneZeroBased:1,
      before:witness(b,d),after:witness(out,d),leftBlockedAfter:witness(right,d),allBlocked:{ok:blocked.ok,message:blocked.message,sp:blocked.battle.player.sp}});
  };
  const hasMark=(b,d)=>Object.keys(marks(b,d)).some(k=>k.endsWith(':mark'));
  const used=(b,d)=>Object.keys(marks(b,d)).some(k=>k.endsWith(':used'));
  opened('KOKUGO_KANJI_TEST',(a,test,d)=>{
    assert.equal(a.player.sp,8-d.spCost);assert.equal(test({even:true}).player.sp,7-d.spCost);
  });
  opened('KOKUGO_BUNPO',(a,test)=>{
    assert.deepEqual(lanes(a,'health','cpu'),[2,null,3]);
    assert.deepEqual(lanes(test({enemy:false}),'health','cpu'),[null,null,null]);
  });
  opened('SANSU_PROTRACTOR',(a,test,d)=>{
    assert(hasMark(a,d)&&used(a,d));assert.equal(hasMark(test({even:true}),d),false);
  });
  opened('SANSU_CHART',(a,test)=>{
    assert.equal(a.cpu.life,19);assert.equal(test({even:true}).cpu.life,20);
  });
  opened('RIKA_PHOTOSYNTHESIS',(a,test)=>{
    assert.deepEqual(lanes(a,'shield'),[1,null,null]);
    assert.deepEqual(lanes(test({blockLeft:true}),'shield'),[1,null,1]);
  });
  opened('RIKA_FOSSIL',(a,test,d)=>{
    assert(hasMark(a,d)&&used(a,d));assert.equal(hasMark(test({enemy:false}),d),false);
  });
  opened('SYAKAI_LAW',(a,test)=>{
    assert.deepEqual(lanes(a,'stunned','cpu'),[true,null,true]);assert.deepEqual(lanes(test({even:true}),'stunned','cpu'),[false,null,false]);
  });
  opened('SYAKAI_NEWS',(a,test)=>{
    assert.deepEqual(lanes(a,'health'),[4,null,null]);assert.deepEqual(lanes(test({blockLeft:true}),'health'),[4,null,3]);
  });
  opened('PE_SWIM',(a,test,d)=>{
    assert(hasMark(a,d)&&used(a,d));assert.equal(hasMark(test({enemySp:7-d.spCost}),d),false);
  });
  opened('PE_MARATHON',(a,test,d)=>{
    assert.equal(a.player.sp,8-d.spCost);assert.equal(test({even:true}).player.sp,8-d.spCost);
  });

  const settled=(key,fn)=>{
    const d=catalog.get('MTCG_EVENT_'+key);assert.equal(d.effect,'EVENT_BOUNCE');
    const seed=46711+reviewed.size;
    fn(d,opts=>make(d,seed,{bounce:true,...opts}),(b,l=1)=>apply(b,d,l));
    const invalid=make(d,seed);invalid.cpu.lanes[1].unit=unit('high-cost');
    const r=run(invalid,d,1);assert.equal(r.ok,false);assert.equal(r.battle.player.sp,7);
    const full=make(d,seed,{bounce:true});full.cpu.hand=Array(9).fill(mover.id);
    assert.equal(run(full,d,1).ok,false);
    reviewed.set('WAVE7_BOUNCE_'+key,d.id);
  };
  const desc=(d,jp,en)=>{
    assert.deepEqual(d.rulesText,reviewedRules[d.id]);assert.match(d.rulesText.jp,jp);assert.match(d.rulesText.en,en);
  };
  settled('SANSU_DIVISION',(d,b,p)=>{
    const a=p(b());
    assert.deepEqual(a.cpu.hand,[affordable.id]);assert.deepEqual(lanes(a,'uid'),['selected',null,null]);
    assert.equal(a.player.lanes[0].unit.ready,true);assert(hasMark(a,d)&&used(a,d));
    const noncenter=b();noncenter.cpu.lanes[0].unit=unit('enemy-side',affordable);noncenter.player.lanes[0].unit=unit('selected-side');noncenter.player.lanes[1].unit=null;
    const side=p(noncenter,0);assert.equal(side.player.lanes[0].unit.uid,'selected-side');assert(!used(side,d));
    const soloAway=p(b({noAllies:true}));assert(used(soloAway,d));assert.deepEqual(lanes(soloAway,'uid'),[null,null,null]);
    desc(d,/中央指定.*隣の空きレーン.*左優先/,/center lane.*adjacent empty unit lane.*left first/);
  });
  settled('SANSU_GRID',(d,b,p)=>{
    const a=p(b());assert.deepEqual(lanes(a,'uid'),['selected',null,null]);assert.equal(a.player.hand.length,1);
    const full=p(b({full:true}));assert.deepEqual(lanes(full,'uid'),['left','selected','right']);assert.equal(full.player.hand.length,1);
    const stunned=b();stunned.player.lanes[1].unit.stunned=true;
    const moved=p(stunned);assert.equal(moved.player.lanes[0].unit.ready,true);assert.equal(moved.player.lanes[0].unit.stunned,true);
    assert.equal(engine.attackPlacementLane(moved,'player',0).ok,false);
    const none=p(b({noAllies:true}));assert.equal(none.player.hand.length,0);assert(!used(none,d));
    desc(d,/指定レーンの味方ユニット.*左優先/,/allied unit in the chosen lane.*left first/);
  });
  settled('SYAKAI_TRADE',(d,b,p)=>{
    const a=p(b({supports:true}));assert.deepEqual(lanes(a,'uid'),['selected',null,null]);
    assert.deepEqual(a.cpu.lanes.map(l=>l.support?.durability??null),[3,null,null]);
    assert(a.cpu.discard.includes(support));
    const none=p(b({supports:true,noAllies:true}));assert.deepEqual(none.cpu.lanes.map(l=>l.support?.durability??null),[4,null,1]);
    desc(d,/敵の全サポートの耐久を1減らす/,/every enemy Support’s Durability by 1/);
  });
  settled('KOKUGO_SAKUBUN',(d,b,p)=>{
    const both=p(b({enemy:true}));assert.deepEqual(lanes(both,'uid'),['selected',null,null]);assert.equal(both.cpu.life,19);assert.equal(both.player.life,16);
    const alone=p(b());assert.deepEqual(lanes(alone,'uid'),[null,'selected',null]);assert.equal(alone.cpu.life,19);
    const tie=p(b({enemy:true,enemySp:7-d.spCost}));assert.deepEqual(lanes(tie,'uid'),['selected',null,null]);assert.equal(tie.cpu.life,20);
    desc(d,/戻したあとも敵ユニットがいるなら/,/If an enemy unit remains after the return/);
  });
  return {reviewed,pending,repro};
}
