import assert from 'node:assert/strict';
import {createServer} from 'vite';

const server=await createServer({optimizeDeps:{noDiscovery:true},configFile:'./vite.config.ts',server:{middlewareMode:true},appType:'custom'});
try{
 const {recommendedTrickDefinitions:defs,recommendedTrickRules:rules,cancellationWinner,viraContracts}=await server.ssrLoadModule('/src/mini-games/card-club/recommendedTrickGames.ts');
 const {createClubGame,legalActions,applyAction,viewFor,cpuAction}=await server.ssrLoadModule('/src/mini-games/card-club/engine.ts');
 const {ClubSession,CARD_CLUB_HEROES}=await server.ssrLoadModule('/src/mini-games/card-club/session.ts');
 const {rank,suit,multiPack}=await server.ssrLoadModule('/src/mini-games/card-club/cards.ts');
 const {definition}=await server.ssrLoadModule('/src/mini-games/card-club/catalog.ts');
 const {actionKey}=await server.ssrLoadModule('/src/mini-games/card-club/model.ts');
 const {handStrength}=await server.ssrLoadModule('/src/mini-games/card-club/handOrdering.ts');
 const inputs=n=>Array.from({length:n},(_,i)=>({id:'p'+i,name:'Player '+i,hero:CARD_CLUB_HEROES[i].id,cpu:false}));
 const state=(id,n=definition(id).defaultPlayers,seed=921)=>createClubGame(id,inputs(n),seed);
 const card=(s,r,deck=0)=>deck*54+s*13+r-1;
 const move=(s,a)=>{assert(legalActions(s,s.turn).some(x=>actionKey(x)===actionKey(a)),s.game+': illegal intended action '+JSON.stringify(a));assert(applyAction(s,s.turn,a));};
 const take=(s,type)=>{const a=legalActions(s,s.turn).find(a=>a.type===type);assert(a,s.game+' missing '+type+' at '+s.extra.step);move(s,a);};
 const select=(s,n)=>{for(let k=0;k<n;k++){const selected=s.extra.recommended.selected;const a=legalActions(s,s.turn).find(a=>a.type==='discard'&&!selected.includes(a.cards[0]));assert(a);move(s,a);}take(s,'accept');};
 const physicalCards=s=>{
   const hidden=s.extra.recommended??{};
   // Some table elements are public mirror views, not separately owned cards.
   const table=s.game==='belote'?s.table:[];
   return [...s.stock,...s.discard,...table,...s.trick.map(t=>t.card),...s.players.flatMap(p=>[...p.hand,...p.taken]),...(s.game==='mizerka'?hidden.talon:s.game==='99'?hidden.selections.flat():s.game==='fipsen'?hidden.skat:[])];
 };
 const deckSize={fipsen:25,sheepshead:32,spady:36,belote:32,mittlere:36,botifarra:48,cansellation:104,'99':36,mizerka:52,vira:52};
 const verify=(s)=>{
   const cs=physicalCards(s);
   assert.equal(cs.length,deckSize[s.game],s.game+' card conservation at '+s.extra.step);
   assert.equal(new Set(cs).size,cs.length,s.game+' duplicated physical cards');
   for(let i=0;i<s.players.length;i++){
    const v=viewFor(s,i);
    assert.equal(v.seed,0);
    assert(!Object.hasOwn(v,'recommendedMatch'));assert(!Object.hasOwn(v.extra,'recommended'));
    if(s.phase!=='round'&&s.phase!=='result')v.players.forEach((p,k)=>{if(k!==i)assert.equal(p.hand.length,0,s.game+' opponent hand leaked');});
    if(i!==s.turn&&s.phase!=='round'&&s.phase!=='result')assert.equal(v.actions.length,0);
    if(i!==s.turn)assert(!v.extra.recommendedView?.rows?.some(r=>r.label[1]==='Selected'),s.game+' private unfinished selection leaked');
   }
 };
 assert.equal(defs.length,10);assert.deepEqual(new Set(defs.map(d=>d.id)),new Set(Object.keys(deckSize)));
 let games=0,commands=0,deals=0;
 for(const d of defs){assert.equal(definition(d.id).id,d.id);assert(rules[d.id]);
  for(const n of d.players)for(const seed of [1,15,77,231,921]){
   const s=state(d.id,n,seed);
   for(let step=0;step<25000;step++){
    verify(s);
    if(s.phase==='round'||s.phase==='result'){
      if(s.game==='mizerka'||s.game==='mittlere'||s.game==='sheepshead')assert.equal(s.players.reduce((q,p)=>q+p.score,0),0,s.game+' zero-sum score');
      if(s.game==='mittlere')assert.equal(s.extra.points.reduce((x,y)=>x+y,0),157,'Mittlere 157 points');
      if(s.game==='botifarra'){assert.equal(s.extra.points[0]+s.extra.points[1],72);assert.equal(s.players[0].score,s.players[2].score);assert.equal(s.players[1].score,s.players[3].score);}
      if(s.game==='spady'){assert.equal(s.extra.points[0]+s.extra.points[1],78);assert.equal(s.players[0].score+s.players[1].score,0);}
      if(s.game==='belote'&&s.extra.recommended.taker>=0)assert.equal(s.extra.points[0]+s.extra.points[1],162);
      if(s.game==='vira')assert.equal(s.players.reduce((x,p)=>x+p.score,0)+s.pool,0,'Vira virtual pool conservation');
      if(s.game==='99')assert.equal(s.players.reduce((q,p)=>q+p.tricks,0),9);
      deals++;
    }
    if(s.phase==='result'){assert(s.winners.length);break;}
    const who=s.turn,a=cpuAction(viewFor(s,who));assert(a,d.id+': no CPU action '+s.extra.step);
    const before=JSON.stringify(s);assert.equal(applyAction(s,(who+1)%n,a),false);assert.equal(JSON.stringify(s),before,'wrong-seat command mutated state');
    assert.equal(applyAction(s,who,{type:'play',cards:[999999]}),false);
    move(s,a);commands++;
   }
   assert.equal(s.phase,'result',d.id+' never finished at seed '+seed);
   if(s.game==='mizerka'){assert.equal(s.round+1,18);for(const used of s.recommendedMatch.used)assert.equal(new Set(used).size,6);}
   if(s.game==='mittlere')assert.equal(s.round+1,12);
   games++;
  }
 }
 // Cancellation: all matching lead cards cancel, off-suit rank cancels even across suits,
 // and a fully cancelled trick belongs to the original leader.
 const t=cs=>cs.map((c,i)=>({player:i,card:c}));
 assert.equal(cancellationWinner(t([card(1,6),card(1,11),card(0,1),card(1,11,1),card(1,8),card(1,4)])).player,4);
 assert.equal(cancellationWinner(t([card(3,1),card(3,4),card(2,4),card(3,1,1),card(1,6),card(3,4,1)])).player,4);
 assert.equal(cancellationWinner(t([card(0,3),card(2,5),card(0,3,1),card(1,5),card(2,5,1),card(3,2)])).player,5);
 assert.equal(cancellationWinner(t([card(2,11),card(2,5),card(0,10),card(2,5,1),card(3,10),card(2,11,1)])).player,0);
 assert.equal(multiPack(2,0).length,104);assert.equal(new Set(multiPack(2,0)).size,104);
 // Two-pass protocol: no incoming cards are seen before all have committed; passes go right.
 {const s=state('cansellation',5),first=s.turn,orig=s.players.map(p=>[...p.hand]);const passed=[];
 for(let k=0;k<5;k++){const i=s.turn;const a=s.players[i].hand.slice(0,2);for(const c of a)move(s,{type:'discard',cards:[c]});passed[i]=a;assert.equal(viewFor(s,(i+1)%5).extra.recommendedView.rows.some(r=>r.label[1]==='Selected'),false);take(s,'accept');if(k<4)assert.deepEqual(s.players.map(p=>p.hand),orig);}
 for(let i=0;i<5;i++){assert(passed[(i+1)%5].every(c=>s.players[i].hand.includes(c)));assert(passed[i].every(c=>!s.players[i].hand.includes(c)));}
 assert.equal(s.turn,first);assert.equal(s.extra.recommended.pass,1);for(let i=0;i<5;i++)select(s,1);assert.equal(s.phase,'play');}
 // Mizerka: contract using only first six, privately exchange 2, quota assignment.
 {const s=state('mizerka'),i=s.turn;assert(s.players.every(p=>p.hand.length===6));move(s,{type:'bid',value:5});assert(s.players.every(p=>p.hand.length===13));assert.equal(s.stock.length,13);assert.equal(s.extra.recommended.quotas[i],1);select(s,2);assert.equal(s.stock.length,11);assert.equal(s.players[i].hand.length,13);take(s,'accept');take(s,'accept');assert.equal(s.turn,i);assert.equal(s.phase,'play');}
 // Secret encoded bid; premium precedence; earlier declaration may raise to revelation.
 {const s=state('99'),first=s.turn;for(let n=0;n<3;n++){const i=s.turn;select(s,3);assert.equal(s.players[i].bid,null);assert.equal(s.extra.recommended.selections[i].length,3);const v=viewFor(s,(i+1)%3);assert(!v.extra.recommendedView.rows.some(r=>r.label[1].includes('revealed bid')));}
 assert.equal(s.turn,first);move(s,{type:'bid',value:1});const other=s.turn;move(s,{type:'bid',value:2});take(s,'pass');assert.equal(s.turn,first);assert.equal(s.extra.step,'premiumRaise');move(s,{type:'bid',value:2});assert.equal(s.extra.recommended.premiumSeat,first);assert.equal(s.phase,'play');assert.equal(viewFor(s,other).extra.recommendedView.rows.find(r=>r.label[1]==='Revealed hand').cards.length,9);assert.equal(s.players[other].bid,null);
 // Play full hand; verify all trick and declared premiums from underlying bids.
 while(s.phase==='play')move(s,cpuAction(viewFor(s,s.turn)));
 const r=s.extra.recommended;const ok=s.players.map((p,i)=>p.tricks===r.bids[i]);const c=ok.filter(Boolean).length;
 s.players.forEach((p,i)=>assert.equal(p.score,p.tricks+(ok[i]?40-10*c:0)+(ok[first]?(i===first?60:0):(i!==first?60:0))));
 assert.equal(s.recommendedMatch.trump,[1,3,2,0][c]);}
 // Mittlere: first legal off-suit creates trump; J alone is not compulsory.
 {const s=state('mittlere');s.turn=0;s.trump=-1;s.trick=[{player:2,card:card(0,1)}];s.players[0].hand=[card(2,6),card(3,6)];move(s,{type:'play',cards:[card(2,6)]});assert.equal(s.trump,2);
 s.turn=0;s.trick=[{player:2,card:card(2,1)}];s.players[0].hand=[card(2,11),card(0,6)];assert.equal(legalActions(s,0).length,2);const v=viewFor(s,0);assert(handStrength(v,card(2,11))>handStrength(v,card(0,6)));}
 // Sheepshead: blind exchange and the fixed trump suit (a queen is trump even if printed non-diamond).
 {const s=state('sheepshead'),i=s.turn;take(s,'take');assert.equal(s.players[i].hand.length,12);select(s,2);assert.equal(s.players[i].hand.length,10);assert.equal(s.players[i].taken.length,2);
 s.turn=0;s.trick=[{player:2,card:card(0,12)}];s.players[0].hand=[card(1,7),card(0,1),card(3,11)];assert.deepEqual(legalActions(s,0).map(a=>a.cards[0]).sort((a,b)=>a-b),[card(1,7),card(3,11)].sort((a,b)=>a-b));const v=viewFor(s,0);assert(handStrength(v,card(3,11))>handStrength(v,card(1,7)));}
 {const s=state('sheepshead');take(s,'pass');take(s,'pass');take(s,'pass');assert(s.extra.recommended.least);assert.equal(s.phase,'play');}
 // Botifarra: delegation, NT *2 and three escalating doubles to x16.
 {const s=state('botifarra');const dealer=s.dealer;take(s,'pass');assert.equal(s.turn,(dealer+2)%4);move(s,{type:'trump',suit:-1});assert.equal(s.extra.multiplier,2);take(s,'double');take(s,'double');take(s,'double');assert.equal(s.extra.multiplier,16);assert.equal(s.phase,'play');
 // Opponent winning: strict lowest-card in the led suit if unable to beat.
 s.turn=0;s.trick=[{player:1,card:card(0,9)}];s.players[0].hand=[card(0,2),card(0,7),card(0,1),card(3,2)];assert.deepEqual(legalActions(s,0),[{type:'play',cards:[card(0,2)]}]);s.players[0].hand.push(card(1,9));const v=viewFor(s,0);assert(handStrength(v,card(1,9))>handStrength(v,card(0,1)));}
 // Spady: no trump opening; each seat declares before the second actual play.
 {const s=state('spady');const first=s.turn,open=legalActions(s,first);assert(open.every(a=>suit(a.cards[0])!==s.trump));move(s,open[0]);assert.equal(s.extra.step,'declare');for(let i=0;i<4;i++)take(s,'pass');assert.equal(s.phase,'play');assert.equal(s.trick.length,1);}
 // Belote: two bidding rounds, turn-up goes to the taker even when choosing a different suit.
 {const s=state('belote'),c=s.table[0];for(let i=0;i<4;i++)take(s,'pass');assert(legalActions(s,s.turn).filter(a=>a.type==='trump').every(a=>a.suit!==suit(c)));const i=s.turn;take(s,'trump');assert(s.players.every(p=>p.hand.length===8));assert(s.players[i].hand.includes(c));assert.equal(s.extra.step,'declare');take(s,'pass');assert.equal(s.phase,'play');}
 // Made-up hand fixture: four jacks is a real declaration, three-card sequence also supported.
 {const s=state('belote');take(s,'trump');s.players[s.turn].hand=[card(0,11),card(1,11),card(2,11),card(3,11),card(0,12),card(0,13),card(0,1),card(3,7)];const melds=legalActions(s,s.turn).filter(a=>a.type==='meld');assert(melds.length>1);take(s,'meld');assert(s.extra.recommended.declarations.some(ms=>ms.some(m=>m.points===200)));}
 // Fipsen: duel raise and equal-strength hold; a declared Hand omits skat pickup.
 {const s=state('fipsen',4),first=s.turn;move(s,{type:'bid',value:2,index:0});const second=s.turn;move(s,{type:'bid',value:2,index:1});assert.equal(s.turn,first);move(s,{type:'bid',value:2,index:1});assert.equal(s.turn,second);take(s,'pass');take(s,'pass');take(s,'pass');assert.equal(s.extra.step,'trump');assert.equal(s.turn,first);assert.equal(s.players[first].hand.length,5);}
 // Locate a real Kieker, then verify the five-card discard flow.
 {let s;for(let seed=1;seed<2000;seed++){const x=state('fipsen',4,seed);if(legalActions(x,x.turn).some(a=>a.type==='bid'&&a.value===6)){s=x;break;}}assert(s);const i=s.turn;move(s,{type:'bid',value:6,index:0});take(s,'pass');take(s,'pass');take(s,'pass');assert.equal(s.extra.step,'discard');assert.equal(s.players[i].hand.length,10);select(s,5);assert.equal(s.players[i].hand.length,5);assert.equal(s.extra.step,'trump');}

 // Vira: all 40 Stockholm contracts, all permissible gaze/shortening alternatives,
 // actual hand lengths, real exchanges and surrender settlements (no mock outcomes).
 assert.deepEqual(viraContracts.map(x=>x.id),Array.from({length:40},(_,i)=>i+1));
 let viraHands=0,secondExchanges=0,royalViews=0,surrenders=0;
 function viraFixture(contract,{mis=false,reexchange=false,level=0,surrender=false}={}){
  const s=state('vira',3,151+contract.id),decl=s.turn;move(s,{type:'bid',value:contract.id,index:level});take(s,'pass');take(s,'pass');
  if(s.extra.step==='viraUpgrade')take(s,'accept');
  let didSecond=false,entered=false,prePlay=[];
  for(let k=0;k<300&&s.phase!=='round'&&s.phase!=='result';k++){
    verify(s);const r=s.extra.recommended,stage=s.extra.step;assert.equal(s.players.reduce((n,p)=>n+p.score,0)+s.pool,0);
    if(stage==='viraTrump'){
      const valid=legalActions(s,s.turn);if(r.offered.length)assert(valid.every(a=>r.offered.some(c=>suit(c)===a.suit)));
      if(level===2)assert(valid.every(a=>a.suit===r.preference));if(level===1)assert(valid.every(a=>[r.preference,r.secondPref].includes(a.suit)));
      move(s,valid[0]);continue;
    }
    if(stage==='viraSelect'){
      if(r.kind==='defender'&&contract.id===38){assert(viewFor(s,decl).extra.recommendedView.rows.every(row=>!row.label[1].includes('fellow defender')));assert(viewFor(s,s.turn).extra.recommendedView.rows.some(row=>row.label[1].includes('fellow defender')));royalViews++;}
      const count=r.kind==='draw'||r.kind==='defender'?Math.min(r.max,Math.max(r.min,1)):r.min;select(s,count);continue;
    }
    if(stage==='viraGaskDecision'){if(surrender){take(s,'pass');surrenders++;continue;}if(mis)move(s,{type:'bid',value:0});else take(s,'continue');continue;}
    if(stage==='viraDecision'){
      if(reexchange&&!didSecond&&legalActions(s,s.turn).some(a=>a.type==='exchange')){take(s,'exchange');didSecond=true;secondExchanges++;continue;}
      if(surrender){take(s,'pass');surrenders++;continue;}
      take(s,'continue');continue;
    }
    assert.equal(stage,'play');if(!entered){entered=true;prePlay=s.players.map(p=>p.hand.length);if(r.open!==0)assert(viewFor(s,(decl+1)%3).extra.recommendedView.rows.some(x=>x.label[1]==='Declarer open hand'));}
    move(s,cpuAction(viewFor(s,s.turn)));
  }
  assert.equal(s.phase,'round');verify(s);assert.equal(s.players.reduce((n,p)=>n+p.score,0)+s.pool,0);
  if(!surrender){assert(entered);assert.equal(prePlay[decl],13-(mis?[2,1,0,1,0][contract.n]:contract.short));assert.equal(s.players[decl].hand.length,0);for(let i=0;i<3;i++)if(i!==decl)assert.equal(s.players[i].hand.length,13-prePlay[decl]);}
  else assert(!entered);
  if(reexchange)assert(didSecond,contract.title[1]+' missing second exchange');
  viraHands++;
 }
 for(const c of viraContracts){viraFixture(c);if(c.kind==='gask'&&c.n<=4)viraFixture(c,{mis:true});if(c.again)viraFixture(c,{reexchange:true});if(['draw','turn','gok','solo','mis','kop','gask','vira'].includes(c.kind))viraFixture(c,{surrender:true});if(['draw','solo','vira','gask'].includes(c.kind))viraFixture(c,{level:2});}
 assert(viraHands>90&&secondExchanges>=10&&royalViews>0&&surrenders===40);
 // Equal hold by earlier seat outranks later bidder; forehand cannot pass initially.
 {const s=state('vira'),first=s.turn;assert(!legalActions(s,first).some(a=>a.type==='pass'));move(s,{type:'bid',value:1,index:0});const second=s.turn;move(s,{type:'bid',value:1,index:1});take(s,'pass');assert.equal(s.turn,first);move(s,{type:'bid',value:1,index:1});take(s,'pass');assert.equal(s.extra.recommended.bidder,first);assert.equal(s.extra.recommended.level,1);assert.equal(s.extra.step,'viraTrump');}
 console.log('vira-contract-proof',JSON.stringify({viraHands,secondExchanges,royalViews,surrenders}));

 // Session transport: seat identity, stale revision and private packets for every registered table.
 for(const d of defs){const n=d.defaultPlayers,packets=new Map,ss=new ClubSession('p0','123456',(id,p)=>packets.set(id,p));inputs(n).forEach(p=>assert(ss.join(p)));assert(ss.configure(d.id,n));assert(ss.start(77));const s=ss.state;const who=s.turn,a=cpuAction(viewFor(s,who)),revision=s.revision;assert(a);assert.equal(ss.command('p'+((who+1)%n),a,revision),false);assert(ss.command('p'+who,a,revision));assert.equal(ss.command('p'+who,a,revision),false);for(const p of packets.values()){assert.equal(p.phase,'game');assert(!Object.hasOwn(p.view,'recommendedMatch'));assert(!Object.hasOwn(p.view.extra,'recommended'));}}
 console.log('recommended-trick',JSON.stringify({games,commands,deals,fixtures:14,sessionTables:defs.length}));
}finally{await server.close();}

