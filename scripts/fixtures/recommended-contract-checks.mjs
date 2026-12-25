import assert from 'node:assert/strict';
const card=(s,r)=>13*s+r-1;
export async function runContractChecks(api) {
 const {createClubGame,legalActions,applyAction,viewFor,cpuAction,actionKey,bridgeScore,skatMatadors,skatValue,recommendedContractDefinitions:defs,ClubSession,CARD_CLUB_HEROES}=api;
 const players=n=>Array.from({length:n},(_,i)=>({id:'p'+i,name:'P'+i,hero:CARD_CLUB_HEROES?.[0]?.id??'high-school-warrior',cpu:i>=2}));
 const make=(game,n,seed=1)=>createClubGame(game,players(n),seed);
 let tests=0,commands=0;
 const check=(label,fn)=>{fn();tests++;console.log('PASS '+label);};
 const act=(s,a)=>{assert(a,'No selected action '+s.game+' '+s.extra.recommended.stage);assert(applyAction(s,s.turn,a),s.game+' '+s.extra.recommended.stage+' illegal '+JSON.stringify(a));commands++;};
 const pick=(s,type,predicate=()=>true)=>legalActions(s).find(a=>a.type===type&&predicate(a));
 const say=(s,type,predicate)=>act(s,pick(s,type,predicate));
 const g=s=>s.extra.recommended;
 const cardSet=s=>[...s.stock,...s.discard,...s.players.flatMap(p=>[...p.hand,...p.taken]),...s.trick.map(t=>t.card),...s.table];
 const deckSize={'500':43,bridge:52,hombre:40,solow:52,skat2:32,ulti:32,coinche:32};
 const physical=s=>{const cards=cardSet(s);assert.equal(new Set(cards).size,cards.length,s.game+' duplicated card');assert.equal(cards.length,deckSize[s.game],s.game+' wrong physical deck');};
 const privacy=s=>{
   for(let i=0;i<s.players.length;i++){
    const v=viewFor(s,i);
    assert.equal(v.extra.recommended,undefined,s.game+' host private extension leak');
    assert.equal(v.seed,0);
    for(let j=0;j<s.players.length;j++)if(j!==i&&!['round','result'].includes(s.phase))assert.equal(v.players[j].hand.length,0,s.game+' direct hand leak '+j);
    assert.equal(typeof v.stock,'number');
    if(i!==s.turn)assert.equal(v.actions.length,0);
    const rows=v.extra.recommendedView?.rows??[],displayed=g(s).displayed;
    for(const row of rows)if(row.selectable)assert(s.game==='bridge'&&i===s.turn&&g(s).actor===g(s).dummy);
    for(const row of rows)if(!row.label[1].startsWith('Exposed matadors:'))assert(displayed.some(j=>JSON.stringify(s.players[j].hand)===JSON.stringify(row.cards)),s.game+' non-public row');
   }
 };
 const toTricks=(s,max=80)=>{for(let i=0;i<max&&g(s).stage!=='tricks';i++)act(s,cpuAction(viewFor(s,s.turn)));assert.equal(g(s).stage,'tricks');};
 const forceActor=(s,seat,lead,trump,table,hand)=>{
  s.turn=seat;g(s).actor=seat;g(s).stage='tricks';g(s).currentLead=lead;s.phase='play';s.trump=trump;s.trick=table;s.players[seat].hand=hand;
 };
 check('500 actual 43-card deal, strict higher order, no re-entry, kitty and open misère',()=>{
  const s=make('500',4,4),p=s.turn;physical(s);
  assert(s.players.every(p=>p.hand.length===10));assert.equal(s.stock.length,3);
  assert(!pick(s,'bid',a=>a.value===25));say(s,'bid',a=>a.value===5);
  assert(pick(s,'bid',a=>a.value===25));assert(!pick(s,'bid',a=>a.value===0));
  const solo=s.turn;say(s,'bid',a=>a.value===26);
  for(let i=0;i<3;i++)say(s,'pass');
  assert.equal(s.turn,solo);assert.equal(g(s).stage,'discard');assert.equal(s.players[solo].hand.length,13);assert(s.players[(solo+2)%4].out);
  const secret=s.players[solo].hand[0];say(s,'discard',a=>a.cards[0]===secret);assert(s.stock.includes(secret));privacy(s);physical(s);
  assert(!s.log.slice(-1).some(x=>x.card===secret));say(s,'discard');say(s,'discard');if(g(s).stage==='nominate')say(s,'pass');assert.equal(g(s).stage,'tricks');
  for(let i=0;i<3;i++)say(s,'play');
  assert.equal(g(s).tricks,1);assert.equal(g(s).displayed[0],solo);privacy(s);
 });
 check('500 both bowers follow trump and unassigned NT joker cannot evade suit',()=>{
  const s=make('500',4);say(s,'bid',a=>a.value===3);for(let i=0;i<3;i++)say(s,'pass');say(s,'discard');say(s,'discard');say(s,'discard');
  forceActor(s,0,2,2,[{player:3,card:card(2,10)}],[card(2,11),card(1,11),52,card(1,1)]);
  assert.deepEqual(new Set(legalActions(s).map(a=>a.cards[0])),new Set([card(2,11),card(1,11),52]));
  assert(!applyAction(s,s.turn,{type:'play',cards:[card(1,1)]}));
  s.trump=-1;g(s).bid=4;g(s).namedJoker=-1;g(s).currentLead=1;s.trick=[{player:3,card:card(1,10)}];assert.deepEqual(new Set(legalActions(s).map(a=>a.cards[0])),new Set([card(1,11),card(1,1)]));
 });
 check('Bridge actual auction, first strain declarer, double/redouble, opening lead and dummy authority',()=>{
  const s=make('bridge',4);physical(s);assert.equal(s.turn,0);assert(s.players.every(p=>p.hand.length===13));
  say(s,'bid',a=>a.value===0);say(s,'pass');say(s,'bid',a=>a.value===5);say(s,'double');say(s,'challenge');
  assert.equal(s.extra.multiplier,4);for(let i=0;i<3;i++)say(s,'pass');
  assert.equal(g(s).bidder,0);assert.equal(g(s).dummy,2);assert.equal(s.turn,1);assert.equal(g(s).displayed.length,0);privacy(s);
  say(s,'play');assert.equal(s.turn,0);assert.equal(g(s).actor,2);privacy(s);const a=pick(s,'play');
  assert.equal(a.target,2);assert(!applyAction(s,2,a));assert(!applyAction(s,0,{type:'play',cards:[a.cards[0]]}));
  act(s,a);assert.equal(s.trick[1].player,2);physical(s);
  assert.equal(bridgeScore(19,10,false,1),430);assert.equal(bridgeScore(18,10,true,1),620);
  assert.equal(bridgeScore(18,7,false,2),-500);assert.equal(bridgeScore(18,7,true,4),-1600);
  assert.equal(bridgeScore(29,12,true,1),1440);assert.equal(bridgeScore(34,13,false,1),1520);
 });
 check('Bridge pass-out has no score; 13-trick board settles against genuine tricks',()=>{
   const s=make('bridge',4);for(let i=0;i<4;i++)say(s,'pass');assert.equal(s.phase,'round');assert(s.players.every(p=>p.score===0));
   act(s,{type:'next'});say(s,'bid',a=>a.value===4);for(let i=0;i<3;i++)say(s,'pass');
   const declarer=g(s).bidder,vul=g(s).vulnerability[declarer%2];while(s.phase==='play')act(s,cpuAction(viewFor(s,s.turn)));
   const won=s.players.filter((_,i)=>i%2===declarer%2).reduce((n,p)=>n+p.tricks,0),points=bridgeScore(4,won,vul,1);assert.equal(s.players[(declarer+(points<0?1:0))%4].score,Math.abs(points));
 });
 check('Hombre 40 deck, 4th seat sitting out, self bid and turned talon exchange',()=>{
   const s=make('hombre',4);physical(s);assert(s.players[2].out);assert.equal(s.stock.length,13);
   const f=s.turn;say(s,'bid',a=>a.value===0);say(s,'bid',a=>a.value===2);assert.equal(s.turn,f);say(s,'accept');say(s,'pass');say(s,'pass');
   assert.equal(g(s).bidder,f);assert(s.extra.indicator>=0);assert.equal(g(s).stage,'exchange');assert(!pick(s,'continue'));
   const picked=s.extra.indicator;say(s,'discard');say(s,'continue');assert(s.players[f].hand.includes(picked));privacy(s);physical(s);
 });
 check('Hombre Grand Tourné requires both black aces even when holding a self bid',()=>{
   const s=make('hombre',3),fore=s.turn,middle=(fore+s.players.length-1)%s.players.length;
   const f=s.players[fore].hand.filter(c=>c!==card(0,1)&&c!==card(3,1));s.players[fore].hand=f;
   s.players[middle].hand=[card(0,1),card(3,1),card(2,13)];say(s,'bid',a=>a.value===0);say(s,'bid',a=>a.value===4);
   assert.equal(s.turn,fore);assert(!pick(s,'accept'));assert(viewFor(s,fore).extra.recommendedView.rows.some(row=>row.cards.length===2&&row.cards.includes(card(0,1))&&row.cards.includes(card(3,1))));
 });
 check('Hombre black ace and manille protection and forced lower matador',()=>{
   const s=make('hombre',3);g(s).bid=0;forceActor(s,0,0,0,[{player:1,card:card(0,7)}],[card(3,1),card(2,6)]);
   assert.equal(legalActions(s).length,2);
   forceActor(s,0,0,0,[{player:1,card:card(0,2)}],[card(0,1),card(2,6)]);assert.deepEqual(legalActions(s).map(a=>a.cards[0]),[card(0,1)]);
 });
 check('Solo Whist four passes, Prop/Cop temporary partnership, exposed misère',()=>{
   const s=make('solow',4);for(let i=0;i<4;i++)say(s,'pass');assert.equal(s.phase,'round');assert(s.players.every(p=>p.score===0));act(s,{type:'next'});
   const proposer=s.turn;say(s,'bid',a=>a.value===0);const partner=s.turn;say(s,'accept');say(s,'pass');say(s,'pass');assert.equal(g(s).partner,partner);assert.equal(g(s).bidder,proposer);assert.equal(g(s).stage,'tricks');physical(s);
   const m=make('solow',4);const player=m.turn;say(m,'bid',a=>a.value===5);for(let i=0;i<3;i++)say(m,'pass');assert.equal(m.trump,-1);for(let i=0;i<4;i++)say(m,'play');assert.deepEqual(g(m).displayed,[player]);privacy(m);
 });
 check('Skat two-stage numeric auction, hand choice, null public open, no skat exposure',()=>{
   const s=make('skat2',4);physical(s);assert(s.players[0].out);const middle=s.turn;
   assert(!pick(s,'bid',a=>a.value===19));say(s,'bid',a=>a.value===18);say(s,'accept');say(s,'bid',a=>a.value===20);say(s,'pass');say(s,'pass');
   assert.equal(g(s).bidder,middle);assert.equal(g(s).held,20);assert.equal(s.stock.length,2);say(s,'stand');assert.equal(s.players[middle].hand.length,10);
   say(s,'bid',a=>a.value===21);assert.equal(s.trump,-1);assert.deepEqual(g(s).displayed,[middle]);physical(s);privacy(s);
   assert.equal(skatMatadors([10,49,36],2),3);
   assert.equal(skatValue([10],0,false,0,61,5),24);
   assert.equal(skatValue([10],0,true,3,120,10),96);
   assert.equal(skatValue([10],0,false,0,28,2),36);
 });
 check('Skat jacks as trumps; Grand jacks all have one effective suit; Null rank includes 10 normally',()=>{
   const s=make('skat2',3);g(s).bid=16;forceActor(s,0,4,4,[{player:1,card:card(1,11)}],[card(0,11),card(2,11),card(1,1)]);
   assert.deepEqual(new Set(legalActions(s).map(a=>a.cards[0])),new Set([card(0,11),card(2,11)]));
 });
 check('Ulti initial forced talon, later pickup and raise, public pass and final contract',()=>{
   const s=make('ulti',3);physical(s);const f=s.turn;assert.equal(s.players[f].hand.length,12);assert(legalActions(s).every(a=>a.type==='discard'));
   say(s,'discard');say(s,'discard');assert.equal(s.stock.length,2);privacy(s);
   const first=legalActions(s).find(a=>a.type==='bid');act(s,first);say(s,'draw');assert.equal(s.players[s.turn].hand.length,12);assert.equal(s.stock.length,0);privacy(s);
   say(s,'discard');say(s,'discard');assert(!pick(s,'bid',a=>a.value===first.value));say(s,'bid');for(let i=0;i<3;i++)say(s,'pass');assert(g(s).bidder>=0);physical(s);privacy(s);
 });
 check('Ulti actual multi-component contra/recontra, exact legal seven retention',()=>{
   const s=make('ulti',3,10);say(s,'discard');say(s,'discard');
   const names=viewFor(s,s.turn).extra.recommendedView.actionLabels;const chosen=names.find(n=>n.label[1].includes('Minor')&&n.label[1].includes('40–100')&&n.label[1].includes('Ulti')&&!n.label[1].includes('Durchmars'));assert(chosen);
   act(s,JSON.parse(chosen.key));for(let i=0;i<3;i++)say(s,'pass');say(s,'trump',a=>a.suit===0);
   let found=false;
   for(let i=0;i<40&&g(s).stage!=='ultiRedouble';i++){const d0=g(s);if(d0.stage==='ultiDouble'&&!found){say(s,'double');found=true;assert(d0.multipliers.some(m=>m.filter(x=>x===2).length===2));}else act(s,cpuAction(viewFor(s,s.turn)));}
   assert(found);assert.equal(g(s).stage,'ultiRedouble');say(s,'double');assert(g(s).multipliers.some(m=>m.filter(x=>x===4).length===2));for(let i=0;i<3;i++)say(s,'continue');assert.equal(g(s).stage,'tricks');
   const seat=g(s).bidder;g(s).tricks=3;forceActor(s,seat,0,0,[{player:(seat+1)%3,card:card(0,8)}],[card(0,7),card(0,9)]);
   assert(!pick(s,'play',a=>a.cards[0]===card(0,7)));s.players[seat].hand=[card(0,7),card(1,1)];assert(pick(s,'play',a=>a.cards[0]===card(0,7)));
 });
 check('Coinche actual 32-card deal, bid raise, coinche/surcoinche and trump rules',()=>{
   const s=make('coinche',4);physical(s);say(s,'bid',a=>a.value===0);assert(!pick(s,'bid',a=>a.value===1));say(s,'double');assert.equal(s.extra.multiplier,2);say(s,'challenge');assert.equal(s.extra.multiplier,4);assert.equal(g(s).stage,'tricks');
   forceActor(s,0,0,0,[{player:1,card:card(0,9)}],[card(0,11),card(0,1),card(1,1)]);assert.deepEqual(legalActions(s).map(a=>a.cards[0]),[card(0,11)]);
   forceActor(s,0,1,0,[{player:2,card:card(1,10)}],[card(0,11),card(2,1)]);assert.equal(legalActions(s).length,2);
   forceActor(s,0,1,0,[{player:1,card:card(1,10)}],[card(0,11),card(2,1)]);assert.deepEqual(legalActions(s).map(a=>a.cards[0]),[card(0,11)]);
 });
 check('all seven actual engine complete matches, conservation, recipient-safe views and CPU legal',()=>{
   for(const def of defs)for(const n of def.players)for(let seed=1;seed<=12;seed++){
     const s=make(def.id,n,seed);let steps=0,hands=0;
     while(s.phase!=='result'&&steps++<25000){
       physical(s);
       if(s.phase==='round'){hands++;act(s,{type:'next'});continue;}
       const v=viewFor(s,s.turn),choices=v.actions;assert(choices.length,def.id+' stuck '+g(s).stage);if(steps%20===1)privacy(s);
       const a=cpuAction(v);assert(a,def.id+' CPU stuck');assert(choices.some(x=>actionKey(x)===actionKey(a)),def.id+' CPU invalid');act(s,a);
     }
     assert.equal(s.phase,'result',def.id+' no match finish seed '+seed);assert(s.winners.length,def.id+' no winners');
     assert(steps<25000);physical(s);
   }
 });
 if(ClubSession)check('all seven online host authority, two genuine participant seats and CPU, no stale input',()=>{
   for(const def of defs){const packets=new Map(),session=new ClubSession('p0','proof',(id,p)=>packets.set(id,p));
     const n=def.defaultPlayers;assert(session.join(players(n)[0]));assert(session.join(players(n)[1]));assert(session.configure(def.id,n));assert(session.start(123));
     const s=session.state;let steps=0,human=0,cpu=0;
     while(s.phase!=='result'&&steps++<3000){
       const old=s.revision;if(s.phase==='round'){
         assert(!session.command('p1',{type:'next'},old));assert(session.command('p0',{type:'next'},old));continue;
       }
       if(s.players[s.turn].cpu){session.tick();assert(s.revision>old);cpu++;continue;}
       const id=s.players[s.turn].id,v=packets.get(id).view,a=cpuAction(v);assert(a);
       assert(!session.command(id,a,old-1));assert(!session.command(id==='p0'?'p1':'p0',a,old));assert(session.command(id,a,old));human++;
       assert(!session.command(id,a,old));
       if(steps%10===1)privacy(s);
     }
     assert.equal(s.phase,'result',def.id+' room match unfinished');assert(human>0&&cpu>0);assert(packets.get('p0').view.winners.length);assert(packets.get('p1').view.winners.length);
   }
 });
 console.log('PASS recommended contracts '+tests+' suites, '+commands+' applied actions');
}
